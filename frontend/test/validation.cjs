// Run from frontend after npm run build with Playwright and Google Chrome installed.
const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')

test('Transcript limits, plain-text display and local validation',async t => {
  delete process.env.GEMINI_API_KEY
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
  const capture = async (name,selector) => {
    if (!process.env.MTJ_EVIDENCE) return
    const region=page.locator(selector).first()
    await region.screenshot({path:path.join(process.env.MTJ_EVIDENCE,'mtj10-'+name+'.png')})
  }
  await page.goto(base+'/meetings/new')
  const notes=page.locator('textarea').first()
  await page.locator('input[placeholder^="e.g."]').fill('Week 10 quality review')
  await notes.fill('Planning notes. '.repeat(1500)+'A')
  await page.getByRole('alert').waitFor()
  assert.equal((await notes.inputValue()).length,24001)
  assert.ok(await page.isDisabled('.process-button'))
  await capture('limit','.input-card')
  const text='Sara will test A & B in <em>checkout</em>.\nHamza will investigate login failures.'
  await notes.fill(text)
  assert.ok(await page.isEnabled('.process-button'))
  await capture('valid','.input-card')
  await page.click('.process-button')
  await page.waitForSelector('.review-ticket')
  assert.equal(await page.locator('.review-ticket').count(),2)
  await capture('draft','.review-ticket')
  await page.getByRole('button',{name:/Send .*tickets/}).click()
  await page.waitForSelector('.success-card')
  await page.locator('.mtj-toast').waitFor({state:'hidden',timeout:9000})
  await capture('issues','.success-card')
  await page.getByText('View saved meeting').click()
  await page.waitForSelector('.detail-summary')
  assert.match(await page.locator('.detail-summary').first().innerText(),/<em>checkout<\/em>/)
  assert.equal(await page.locator('.detail-summary em').count(),0)
  await capture('saved','.review-ticket')
  await page.getByText('Meeting transcript',{exact:false}).first().click()
  await capture('notes','.transcript-box')
  await page.route('**/api/**',route=>route.abort())
  await page.goto(base+'/meetings/new')
  await page.locator('input[placeholder^="e.g."]').fill('Browser demo')
  await notes.fill('Sara will test login.')
  await page.click('.process-button')
  await page.waitForSelector('.review-ticket')
  await page.getByPlaceholder('Ticket summary').fill('x'.repeat(501))
  await page.getByRole('button',{name:/Send .*tickets/}).click()
  await page.getByText('Invalid value for summary.').waitFor()
  assert.equal(await page.locator('.success-card').count(),0)
})

