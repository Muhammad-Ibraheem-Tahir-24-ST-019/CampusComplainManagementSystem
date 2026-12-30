const { randomBytes, timingSafeEqual } = require('node:crypto')

function registerAdmin(app, db, reset) {
  const sessions = new Map()
  const events = []
  const failures = new Map()
  const started = new Date().toISOString()
  const codes = {'2xx':0,'3xx':0,'4xx':0,'5xx':0}
  let elapsed = 0
  const record = (role, action) => {
    events.unshift({at:new Date().toISOString(), role, action})
    events.length = Math.min(events.length, 50)
  }
  app.use('/api', (req,res,next) => {
    const start = performance.now()
    res.once('finish', () => {
      codes[Math.floor(res.statusCode / 100)+'xx']++
      elapsed += performance.now()-start
    })
    next()
  })
  app.use(['/api/admin','/api/demo/reset'], (req,res,next) => {
    res.set('Cache-Control','no-store')
    next()
  })
  app.post('/api/admin/session', (req,res) => {
    const keys = {admin:process.env.MTJ_ADMIN_KEY, auditor:process.env.MTJ_AUDITOR_KEY}
    if (!keys.admin || keys.admin.length < 16 || keys.admin === keys.auditor) {
      return res.status(503).json({message:'Configure a distinct MTJ_ADMIN_KEY of at least 16 characters on the server.'})
    }
    const now = Date.now()
    for (const [ip,f] of failures) if (f.until <= now) failures.delete(ip)
    const attempts = failures.get(req.ip) || {count:0,until:now+60000}
    if (attempts.count >= 5) return res.status(429).json({message:'Too many attempts. Wait one minute.'})
    const input = Buffer.from(typeof req.body?.key === 'string' ? req.body.key : '')
    const role = Object.entries(keys).find(([,key]) => {
      return key && key.length >= 16 && input.length === Buffer.byteLength(key) &&
        timingSafeEqual(input, Buffer.from(key))
    })?.[0]
    if (!role) {
      attempts.count++
      failures.set(req.ip, attempts)
      record('guest','Sign-in denied')
      return res.status(401).json({message:'Access key not recognized.'})
    }
    failures.delete(req.ip)
    for (const [token,s] of sessions) if (s.expires <= now) sessions.delete(token)
    const token = randomBytes(32).toString('hex')
    const expires = now+30*60000
    sessions.set(token,{role,expires})
    record(role,'Signed in')
    res.json({token,role,expires})
  })

  function authorize(req,res,next) {
    const token = /^Bearer ([a-f0-9]{64})$/.exec(req.get('Authorization') || '')?.[1]
    const session = sessions.get(token)
    if (!session || session.expires <= Date.now()) {
      sessions.delete(token)
      record('guest','Protected request denied')
      return res.status(401).json({message:'Sign in to the admin portal.'})
    }
    req.portal = {...session,token}
    next()
  }
  app.delete('/api/admin/session',authorize,(req,res)=>{
    sessions.delete(req.portal.token)
    record(req.portal.role,'Signed out')
    res.sendStatus(204)
  })
  app.get('/api/admin/overview',authorize,(req,res)=>{
    const tickets = db.get('tickets').value()
    const meetings = db.get('meetings').value()
    const owners = new Set(db.get('members').map('id').value())
    const count = test => tickets.filter(test).length
    const total = Object.values(codes).reduce((a,b)=>a+b,0)
    const priority = Object.fromEntries(['Highest','High','Medium','Low','Lowest'].map(p =>
      [p,count(t=>t.priority===p)]))
    res.json({
      role:req.portal.role,started,codes,total,meanMs:total?Math.round(elapsed/total):0,
      meetings:meetings.length,tickets:tickets.length,priority,
      drafts:count(t=>t.status!=='Pushed'),unassigned:count(t=>!owners.has(t.assignee)),
      missingKeys:count(t=>t.status==='Pushed'&&!t.jiraKey),
      localRecaps:meetings.filter(m=>m.digest?.source==='local').length,
      events
    })
  })
  app.post('/api/demo/reset',authorize,(req,res)=>{
    if(req.portal.role!=='admin'){
      record(req.portal.role,'Reset denied')
      return res.status(403).json({message:'Only administrators may reset demo data.'})
    }
    if(req.body?.confirm!=='RESET') return res.status(400).json({message:'Type RESET to confirm.'})
    reset()
    record('admin','Demo workspace reset')
    res.json({message:'Demo workspace reset.'})
  })
}
module.exports = {registerAdmin}

