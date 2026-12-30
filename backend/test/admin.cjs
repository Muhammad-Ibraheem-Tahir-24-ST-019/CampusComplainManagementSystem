const {test,after}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'mtj-role-'))
process.env.MTJ_DATA_DIR=dir
delete process.env.MTJ_ADMIN_KEY
delete process.env.MTJ_AUDITOR_KEY
const app=require('../src/server')
const server=app.listen(0,'127.0.0.1')
after(async()=>{await new Promise(resolve=>server.close(resolve));fs.rmSync(dir,{recursive:true})})
const session='/admin/session', overview='/admin/overview', reset='/demo/reset'
const admin='admin-test-secret-only', auditor='audit-test-secret-only'
async function call(path,status,token,body,method=body?'POST':'GET'){
  const res=await fetch('http://127.0.0.1:'+server.address().port+'/api'+path,{
    method, headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)
  })
  assert.equal(res.status,status)
  if(status!==204)return res.json()
}
test('Missing or identical role keys disable sign-in',async()=>{
  await call(session,503,null,{key:admin})
  process.env.MTJ_ADMIN_KEY=admin
  process.env.MTJ_AUDITOR_KEY=admin
  await call(session,503,null,{key:admin})
  process.env.MTJ_AUDITOR_KEY=auditor
})
test('Guest cannot access metrics or reset by claiming an admin role',async()=>{
  await call(overview,401)
  await call(reset,401,'demo',{role:'admin',confirm:'RESET'})
  await call(session,401,null,{key:'bad',role:'admin'})
})
test('Auditor can read aggregates but cannot reset',async()=>{
  const {token}=await call(session,200,null,{key:auditor,role:'admin'})
  const result=await call(overview,200,token)
  assert.equal(result.role,'auditor')
  assert.equal(Object.values(result.codes).reduce((a,b)=>a+b,0),result.total)
  assert.equal(Object.values(result.priority).reduce((a,b)=>a+b,0),result.tickets)
  assert.ok(!JSON.stringify(result).includes('transcript'))
  await call(reset,403,token,{confirm:'RESET'})
})
test('Admin sees denial and must confirm before resetting test data',async()=>{
  const {token}=await call(session,200,null,{key:admin})
  const before=await call(overview,200,token)
  assert.ok(before.events.some(e=>e.action==='Reset denied'))
  await call('/meetings',201,null,{title:'Temporary',transcript:'Fix login.'})
  await call(reset,400,token,{})
  const changed=await call(overview,200,token)
  assert.equal(changed.meetings,before.meetings+1)
  assert.equal(changed.unassigned,before.unassigned+1)
  await call(reset,200,token,{confirm:'RESET'})
  assert.equal((await call(overview,200,token)).meetings,before.meetings)
})
test('Sign-out invalidates the bearer token',async()=>{
  const {token}=await call(session,200,null,{key:admin})
  await call(session,204,token,undefined,'DELETE')
  await call(overview,401,token)
})
test('Expired token cannot read overview',async t=>{
  const {token,expires}=await call(session,200,null,{key:admin})
  t.mock.method(Date,'now',()=>expires+1)
  await call(overview,401,token)
})
test('Sixth consecutive invalid sign-in is throttled',async()=>{
  for(let i=0;i<5;i++)await call(session,401,null,{key:'invalid'})
  await call(session,429,null,{key:'invalid'})
})

