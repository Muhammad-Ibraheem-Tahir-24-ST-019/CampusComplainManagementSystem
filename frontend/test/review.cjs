// Run from frontend after npm run build with Playwright and Google Chrome installed.
const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')

test('Dictate, edit, remove and recover lost save and push responses',async t => {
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
  let lostSave=false, lostPush=false
  await page.route('**/*',async route => {
    const url = new URL(route.request().url())
    if (url.origin !== base) return route.abort()
    if (!url.pathname.startsWith('/api/')) {
      const file = url.pathname.startsWith('/assets/') ? path.basename(url.pathname) : null
      return route.fulfill({path:path.resolve(__dirname,'../dist',file?'assets/'+file:'index.html')})
    }
    const create = url.pathname.endsWith('/tickets') && !lostSave
    const push = url.pathname.endsWith('/jira/push') && !lostPush
    if (create || push) {
      const response = await route.fetch()
      assert.ok(response.ok())
      if (create) lostSave=true
      else lostPush=true
      return route.abort()
    }
    return route.continue()
  })
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onresult({results:[{0:{transcript:'Incomplete phrase'},isFinal:false}]})
      }
      stop() {
        const lines=['Hamza will fix login','Sara will test signup','Omar will update the dashboard']
        this.onresult({results:lines.map(transcript=>({0:{transcript},isFinal:true}))})
        this.onend()
      }
    }
  })
  await page.goto(base+'/meetings/new')
  const notes = page.locator('textarea').first()
  await notes.fill('Release planning')
  await page.click('.record-button')
  assert.equal(await notes.inputValue(),'Release planning')
  assert.ok(await page.isDisabled('.process-button'))
  await page.click('.record-button')
  assert.equal((await notes.inputValue()).split('\n').length,4)
  await page.click('.process-button')
  const rows = page.getByPlaceholder('Ticket summary')
  await rows.first().waitFor()
  assert.equal(await rows.count(),3)
  await rows.first().fill('Fix expired sessions')
  await page.locator('.remove-ticket').last().click()
  await page.getByRole('button',{name:/Add ticket/}).click()
  await rows.last().fill('Publish release notes')
  const send = page.getByRole('button',{name:/Send .*tickets/})
  for (let attempt=0;attempt<2;attempt++) {
    await send.click()
    await page.getByText(/Connection interrupted/).waitFor()
  }
  assert.ok(lostSave && lostPush)
  await send.click()
  await page.getByText('View saved meeting').click()
  await page.getByText('Fix expired sessions',{exact:true}).waitFor()
  const saved = await (await fetch(base+'/api'+new URL(page.url()).pathname)).json()
  assert.equal(saved.tickets.length,3)
  assert.equal(new Set(saved.tickets.map(t=>t.jiraKey)).size,3)
  assert.ok(saved.tickets.every(t=>t.status==='Pushed' && !/dashboard/i.test(t.summary)))
  assert.equal(saved.tickets.filter(t=>t.summary==='Publish release notes').length,1)
})


