// Run from frontend after npm run build with Playwright and Google Chrome installed.
const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')

test('Search, filter, change only visible priorities and reopen the recap',async t => {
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
    await region.screenshot({path:path.join(process.env.MTJ_EVIDENCE,'mtj8-'+name+'.png')})
  }
  await page.goto(base+'/meetings/new')
  await page.locator('input[placeholder^="e.g."]').fill('Week 8 release planning')
  await page.locator('textarea').first().fill([
    'Hamza will fix the login bug.',
    'Sara will test the login page.',
    'Omar will update the dashboard layout.',
    'Ayesha will build the checkout page.'
  ].join('\n'))
  await capture('notes','.input-card')
  await page.click('.process-button')
  const rows=page.getByPlaceholder('Ticket summary')
  await rows.first().waitFor()
  assert.equal(await rows.count(),4)
  const search=page.getByLabel('Search drafts')
  await search.fill('Sara')
  assert.equal(await rows.count(),1)
  await capture('owner','.review-tools')
  await search.fill('login')
  assert.equal(await rows.count(),2)
  await page.getByLabel('Filter type').selectOption('Bug')
  assert.equal(await rows.count(),1)
  await capture('bug','.review-tools')
  await page.getByLabel('Filter type').selectOption('')
  await page.getByLabel('Batch priority').selectOption('High')
  const send=page.getByRole('button',{name:/Send .*tickets/})
  assert.ok(await send.isDisabled())
  await capture('batch','.review-tools')
  await page.getByText('Apply to 2 shown').click()
  await page.getByLabel('Filter priority').selectOption('High')
  assert.equal(await rows.count(),2)
  await capture('done','.review-tools')
  await capture('card','.review-ticket')
  await search.fill('no matching words')
  assert.equal(await rows.count(),0)
  await capture('empty','.review-tools')
  await page.getByText('Clear filters',{exact:true}).click()
  assert.equal(await rows.count(),4)
  await send.click()
  await page.waitForSelector('.success-card')
  await capture('issues','.success-card')
  await page.getByText('View saved meeting').click()
  await page.getByText('Generate summary').waitFor()
  await capture('before','.review-tools')
  await page.getByText('Generate summary').click()
  await page.getByText('Local recap').waitFor()
  await page.reload()
  await page.getByText('Local recap').waitFor()
  await capture('after','.review-tools')
  await capture('saved','.review-ticket')
  const saved=await (await fetch(base+'/api'+new URL(page.url()).pathname)).json()
  assert.deepEqual(saved.tickets.map(t=>t.priority),['High','High','Medium','Medium'])
  assert.equal(saved.meeting.digest.source,'local')
  console.log(saved.tickets.map(t=>[t.jiraKey,t.summary,t.priority]))
})

