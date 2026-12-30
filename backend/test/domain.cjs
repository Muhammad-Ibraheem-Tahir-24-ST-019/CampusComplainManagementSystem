const {test,after} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const dir = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'mtj-domain-'))
process.env.MTJ_DATA_DIR = dir
const server = require('../src/server').listen(0,'127.0.0.1')
after(async()=>{
  await new Promise(resolve=>server.close(resolve))
  fs.rmSync(dir,{recursive:true,force:true})
})
async function api(path,method='GET',body,status=200,type='application/json'){
  const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
    method,headers:{'Content-Type':type},body:typeof body==='string'?body:JSON.stringify(body)
  })
  assert.equal(response.status,status,path)
  assert.equal(response.headers.get('x-content-type-options'),'nosniff')
  assert.equal(response.headers.get('cache-control'),'no-store')
  assert.equal(response.headers.get('x-powered-by'),null)
  return response.json()
}
const create=transcript=>api('meetings','POST',{title:'Quality review',transcript,sprint_id:'s-1',feature_set_id:'fs-1'},201)

test('Workspace and team counts match the meeting list',async()=>{
  const state=await api('workspace')
  assert.deepEqual(state.members,(await api('team')).members)
  assert.deepEqual(state.meetings,(await api('meetings')).meetings)
  assert.equal(state.meetings.reduce((sum,m)=>sum+m.ticket_count,0),state.ticket_count)
})
test('Scrum sprint lifecycle and completed points reconcile',async()=>{
  const {sprint}=await api('sprints','POST',{name:'Review',capacity:20,startDate:'2026-12-01',endDate:'2026-12-14'},201)
  const ref='sprints/'+sprint.id
  await api(ref+'/start','POST')
  assert.equal((await api('sprints')).sprints.find(s=>s.id===sprint.id).status,'active')
  const {meeting}=await create('Good morning.')
  const {ticket}=await api('meetings/'+meeting.id+'/tickets','POST',{summary:'Test login',sprint_id:sprint.id,points:5},201)
  await api('tickets/'+ticket.id,'PUT',{workflow_status:'Done'})
  const board=await api('scrum/board?sprint_id='+sprint.id)
  assert.equal(board.metrics.progressPercent,100)
  assert.equal(board.columns.Done[0].id,ticket.id)
  assert.equal((await api('sprints')).sprints.find(s=>s.id===sprint.id).completed_points,5)
  await api(ref+'/complete','POST')
  assert.equal((await api('sprints')).sprints.find(s=>s.id===sprint.id).status,'completed')
})
test('Explicit null sprint keeps a new item in backlog',async()=>{
  const {meeting}=await create('Hello.')
  const {ticket}=await api('meetings/'+meeting.id+'/tickets','POST',{summary:'Plan onboarding',sprint_id:null},201)
  assert.ok((await api('scrum/backlog')).backlog.some(t=>t.id===ticket.id))
})
test('FDD promotion changes feature count and board state',async()=>{
  const {tickets:[t]}=await create('Hamza will design login.')
  const group=async()=> (await api('fdd/parking-lot')).featureSets.find(f=>f.id==='fs-1')
  const before=await group()
  const {ticket}=await api('fdd/milestone/'+t.id,'PUT',{milestone:'Promote to Build'})
  assert.equal(ticket.workflow_status,'Done')
  assert.equal((await group()).completed_features,before.completed_features+1)
})
test('XP pairing, research, refactoring and test progress',async()=>{
  const {tickets:[a,b]}=await create('Sara will investigate login.\nOmar will refactor checkout.')
  await api('xp/pair/'+a.id,'PUT',{driver_id:'u3',navigator_id:'u2'})
  const before=await api('xp/iteration')
  assert.ok(before.spikes.some(t=>t.id===a.id))
  assert.ok(before.refactorings.some(t=>t.id===b.id))
  assert.ok(before.pairMatrix.some(pair=>pair.tickets.some(t=>t.id===a.id)))
  await api('xp/test/'+a.id+'/'+a.acceptance_tests[0].id,'PUT')
  const next=await api('xp/iteration')
  assert.equal(next.tddStats.passedTests,before.tddStats.passedTests+1)
})
test('Bad input leaves meeting count unchanged',async()=>{
  const before=await api('meetings')
  for(const body of [[],{title:3,transcript:'Notes'},{title:'Notes',transcript:'a'.repeat(24001)},
    {title:'A\nB',transcript:'Notes'},{title:'Meeting',transcript:'Hello',extra:true}]){
    await api('meetings','POST',body,400)
  }
  assert.deepEqual(await api('meetings'),before)
})
test('JSON parsing and payload limits return consistent errors',async()=>{
  await api('meetings','POST','{',400)
  await api('meetings','POST','ordinary text',415,'text/plain')
  await api('meetings','POST',{title:'Long',transcript:'a'.repeat(140000)},413)
})
test('Ticket updates preserve server-owned fields and validated values',async()=>{
  const {meeting,tickets:[ticket]}=await create('Sara will test signup.')
  for(const body of [{status:'Pushed'},{points:-3},{priority:'Unknown'},{summary:' '},{acceptance_tests:[]}]){
    await api('tickets/'+ticket.id,'PUT',body,400)
  }
  const saved=(await api('meetings/'+meeting.id)).tickets[0]
  assert.equal(saved.status,'Draft')
  assert.equal(saved.points,ticket.points)
})
test('Reject duplicate selections and invalid cross-field combinations',async()=>{
  await api('jira/push','POST',{meeting_id:'m-1',approved_ids:['a','a']},400)
  await api('sprints','POST',{name:'Plan',startDate:'2026-11-10',endDate:'2026-11-01'},400)
  await api('xp/pair/t-1','PUT',{driver_id:'u2',navigator_id:'u2'},400)
  await api('fdd/milestone/t-1','PUT',{milestone:'Unknown'},400)
  await api('scrum/board?sprint_id=s-1&sprint_id=s-2','GET',undefined,400)
})
test('Transcript boundary preserves punctuation and multilingual notes',async()=>{
  const text='Sara will test A & B. آج'.padEnd(24000,'x')
  const {meeting}=await create(text)
  assert.equal(meeting.transcript,text)
})

test('References must belong to the current workspace',async()=>{
  await api('meetings','POST',{title:'Planning',transcript:'Test login.',sprint_id:'unknown'},400)
  await api('tickets/t-1','PUT',{assignee:'unknown'},400)
  await api('tickets/t-1','PUT',{feature_set_id:'unknown'},400)
  await api('jira/push','POST',{meetingId:'m-1',meeting_id:'m-2'},400)
})
test('Story classification preserves owner and feature context',async()=>{
  const {tickets}=await create('Ayesha will build onboarding screens.')
  assert.equal(tickets[0].type,'Story')
  assert.equal(tickets[0].assignee,'u1')
  assert.equal(tickets[0].feature_set_id,'fs-1')
})
