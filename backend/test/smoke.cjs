const fs = require('node:fs')
const dir = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'mtj-'))
process.env.MTJ_DATA_DIR = dir
process.on('exit', () => fs.rmSync(dir, {recursive:true, force:true}))
const {test, after} = require('node:test')
const assert = require('node:assert/strict')
const server = require('../src/server').listen(0,'127.0.0.1')
after(() => server.close())
async function request(method, path, body, expected=200) {
  const response = await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
    method, headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  })
  const data = await response.json()
  assert.equal(response.status, expected, JSON.stringify(data))
  return data
}
test('Reject blank notes',()=>request('POST','meetings',{title:'Review',transcript:' '},400))
test('Reject unknown meeting',()=>request('POST','jira/push',{meeting_id:'missing'},404))
test('Review, remove, publish once and reopen',async()=>{
  const {meeting,tickets} = await request('POST','meetings',{
    title:'Release', transcript:'Hamza will fix the login bug.\nSara will test the signup form.'
  },201)
  assert.ok(tickets.length>=2)
  const summary='Fix login after session expiry'
  await request('PUT','tickets/'+tickets[0].id,{summary})
  await request('DELETE','tickets/'+tickets[1].id)
  const body={meeting_id:meeting.id}
  const {pushed_tickets:issues}=await request('POST','jira/push',body)
  assert.equal(issues.length,tickets.length-1)
  assert.equal(issues[0].summary,summary)
  assert.match(issues[0].jiraKey,/^MTJ-\d+$/)
  await request('POST','jira/push',body,400)
  const saved=await request('GET','meetings/'+meeting.id)
  assert.deepEqual(saved.tickets.map(t=>t.jiraKey),issues.map(t=>t.jiraKey))
  assert.ok(!saved.tickets.some(t=>t.id===tickets[1].id))
})

test('Short commitments retain owners in speaking order, without assigning unrelated people', async () => {
  const {tickets} = await request('POST','meetings',{
    title:'Voice test', transcript:'Good morning everyone.\nFix login.\nSara and Hamza will pair on tests.'
  },201)
  assert.equal(tickets.length,2)
  assert.equal(tickets[0].assignee,'')
  assert.equal(tickets[1].assignee,'u3')
  assert.equal(tickets[1].pair_navigator_id,'u2')
})

test('Conversation without commitments creates no drafts', async () => {
  const {tickets} = await request('POST','meetings',{
    title:'Intro', transcript:'Good morning everyone. Thanks for joining today.'
  },201)
  assert.deepEqual(tickets,[])
})

test('Retrying a manual ticket after a lost response returns its original ID', async () => {
  const {meeting} = await request('POST','meetings',{title:'Retry', transcript:'Hello everyone.'},201)
  const path='meetings/'+meeting.id+'/tickets'
  const body={summary:'Check release notes',client_id:'new-review-1'}
  const first=await request('POST',path,body,201)
  const retry=await request('POST',path,body)
  assert.equal(retry.ticket.id,first.ticket.id)
  const saved=await request('GET','meetings/'+meeting.id)
  assert.equal(saved.tickets.length,1)
})

test('Publishing skips nothing silently when another draft appears', async () => {
  const {meeting,tickets}=await request('POST','meetings',{title:'Review',transcript:'Test signup.'},201)
  const body={meeting_id:meeting.id,approved_ids:tickets.map(t=>t.id)}
  const extra=await request('POST','meetings/'+meeting.id+'/tickets',{summary:'Extra draft'},201)
  await request('POST','jira/push',body,409)
  const saved=await request('GET','meetings/'+meeting.id)
  assert.ok(saved.tickets.every(t=>!t.jiraKey))
  await request('DELETE','tickets/'+extra.ticket.id)
  const result=await request('POST','jira/push',body)
  assert.equal(result.pushed_tickets.length,1)
})

const {summarize} = require('../src/services/summary')
test('Gemini request uses the selected model and returns provider text', async () => {
  const result = await summarize('Sara will test login.',[],{
    key:'test-key',model:'test-model',send:async (url,options)=>{
      assert.ok(url.endsWith('/test-model:generateContent'))
      assert.equal(options.headers['x-goog-api-key'],'test-key')
      assert.equal(JSON.parse(options.body).contents[0].parts[0].text,'Sara will test login.')
      return Response.json({candidates:[{content:{parts:[{text:'Sara owns login testing.'}]}}]})
    }
  })
  assert.deepEqual(result,{source:'gemini',text:'Sara owns login testing.'})
})
for (const [label,send] of [
  ['rate limit',async()=>new Response(null,{status:429})],
  ['empty response',async()=>Response.json({candidates:[]})],
  ['timeout',async()=>{throw new DOMException('Timed out','TimeoutError')}]
]) test('Local recap after provider '+label, async()=>{
  const result=await summarize('Notes',[{jiraKey:'MTJ-99',summary:'Verify login'}],{key:'test',model:'test',send})
  assert.equal(result.source,'local')
  assert.match(result.text,/MTJ-99 · Verify login/)
})
test('Summary job persists a local result when no key is configured',async()=>{
  delete process.env.GEMINI_API_KEY
  const {meeting}=await request('POST','meetings',{title:'Recap',transcript:'Sara will test login.'},201)
  const path='meetings/'+meeting.id
  assert.equal((await request('GET',path+'/summary')).state,'idle')
  await request('POST',path+'/summary',{},202)
  let status
  for(let i=0;i<20;i++){
    status=await request('GET',path+'/summary')
    if(status.state==='ready') break
    await new Promise(resolve=>setTimeout(resolve,25))
  }
  assert.equal(status.digest.source,'local')
  assert.deepEqual((await request('GET',path)).meeting.digest,status.digest)
})
test('Summary rejects unknown meeting',()=>request('POST','meetings/missing/summary',{},404))
