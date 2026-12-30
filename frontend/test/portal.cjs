// Run from frontend after npm run build with Playwright and Google Chrome installed.
const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')

test('Portal roles and mobile review',async t => {
  process.env.MTJ_ADMIN_KEY='temporary-admin-test'
  process.env.MTJ_AUDITOR_KEY='temporary-audit-test'
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mtj-browser-'))
  process.env.MTJ_DATA_DIR = dir
  const app = require('../../backend/src/server')
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    fs.rmSync(dir,{recursive:true,force:true})
  })
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  const base = 'http://127.0.0.1:'+server.address().port

  await page.route('**/*',async route => {
    const url = new URL(route.request().url())
    if (url.origin !== base) return route.abort()
    if (!url.pathname.startsWith('/api/')) {
      const file = url.pathname.startsWith('/assets/') ? path.basename(url.pathname) : null
      return route.fulfill({path:path.resolve(__dirname,'../dist',file?'assets/'+file:'index.html')})
    }
    return route.continue()
  })
  async function shot(name,selector){
    if(!process.env.MTJ_EVIDENCE)return
    const pathName=path.join(process.env.MTJ_EVIDENCE,'mtj9-'+name+'.png')
    if(selector)await page.locator(selector).first().screenshot({path:pathName})
    else await page.screenshot({path:pathName})
  }
  async function fits(label){
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
    if(overflow)console.log(label,overflow,await page.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(e=>e.className)))
    assert.equal(overflow,0,label)
  }
  await page.goto(base+'/admin')
  const sign=async key=>{
    await page.getByLabel('Access key').fill(key)
    await page.getByText('Sign in',{exact:true}).click()
  }
  await sign('invalid')
  await page.waitForSelector('[role=alert]')
  await shot('gate','.gate')
  await sign(process.env.MTJ_AUDITOR_KEY)
  await page.waitForSelector('.charts')
  assert.equal(await page.getByText('Reset workspace').count(),0)
  await shot('audit','.portal')
  await page.getByText('Sign out').click()
  await page.getByLabel('Dismiss notification').click()
  await sign(process.env.MTJ_ADMIN_KEY)
  await page.waitForSelector('.policy')
  assert.ok(await page.getByText('Reset workspace').isDisabled())
  await shot('metrics','.portal')
  await shot('controls','.portal > section:last-child')
  for(const width of [768,390,360]){
    await page.setViewportSize({width,height:844})
    await fits('portal '+width)
    if(width===390)await shot('phoneadmin')
  }
  await page.getByText('Sign out').click()
  await page.goto(base+'/')
  await page.waitForSelector('.meeting-row')
  await shot('home')
  await fits('home')
  await page.goto(base+'/meetings/new')
  const notes=page.locator('textarea').first()
  await notes.fill('')
  await page.click('.process-button')
  await page.waitForSelector('.mtj-toast.problem')
  await shot('error')
  await page.getByLabel('Dismiss notification').click()
  await notes.fill('Sara will test login.\nHamza will fix the login bug.')
  await fits('form')
  await page.click('.process-button')
  await page.waitForSelector('.review-ticket')
  await page.evaluate(()=>scrollTo(0,0))
  await shot('review')
  await fits('review')
  await page.getByLabel('Batch priority').selectOption('High')
  await page.getByText('Apply to 2 shown').click()
  await page.getByText(/Updated priority for/).waitFor()
  await shot('batch')
  await page.getByRole('button',{name:/Send .*tickets/}).click()
  await page.waitForSelector('.success-card')
  await page.evaluate(()=>scrollTo(0,0))
  await shot('sent')
  await fits('success')
  await page.getByText('View saved meeting').click()
  await page.waitForSelector('.detail-summary')
  await fits('detail')
  await shot('detail')
})


