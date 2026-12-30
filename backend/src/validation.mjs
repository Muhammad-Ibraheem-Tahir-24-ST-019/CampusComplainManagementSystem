// Shared by the Express API and the browser-only demo. Preserve prose as plain text.
const id = v => typeof v === 'string' && /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,127}$/.test(v)
const text = (max, multi=false) => v => typeof v === 'string' && v.length <= max &&
  ![...v].some(c => (c.charCodeAt(0)<32 && !(multi && '\t\r\n'.includes(c))) || c.charCodeAt(0)===127)
const required = (max,multi) => v => text(max,multi)(v) && !!v.trim()
const optionalId = v => v === null || v === '' || id(v)
const oneOf = (...options) => v => options.includes(v)
const positive = max => v => (Number.isInteger(v) || (typeof v==='string' && /^[1-9]\d{0,4}$/.test(v))) && +v>0 && +v<=max
const date = v => typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) &&
  Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v
const milestone = oneOf('Domain Walkthrough','Design','Design Inspection','Code','Code Inspection','Promote to Build','Completed')
const ticket = {
  summary:required(500), description:text(30000,true), type:oneOf('Bug','Task','Story','Epic','Spike'),
  priority:oneOf('Lowest','Low','Medium','High','Highest'), points:positive(100),story_points:positive(100),
  assignee:optionalId,assignee_id:optionalId,sprint_id:optionalId,feature_set_id:optionalId,
  workflow_status:oneOf('To Do','In Progress','In Review','Done'),class_name:text(150),
  fdd_milestone:milestone,xp_type:oneOf('User Story','Spike','Refactoring','Defect'),
  pair_driver_id:optionalId,pair_navigator_id:optionalId
}
const routes = [
  ['POST','meetings',{title:required(180),transcript:required(24000,true),ceremony_type:required(80),
    methodology:oneOf('Scrum','FDD','XP'),sprint_id:optionalId,feature_set_id:optionalId},['title','transcript']],
  ['POST','meetings/:/tickets',{...ticket,client_id:id},['summary']],
  ['PUT','tickets/:',ticket],
  ['POST','jira/push',{meeting_id:id,meetingId:id,approved_ids:v=>Array.isArray(v)&&v.length<=200&&v.every(id)&&new Set(v).size===v.length}],
  ['POST','sprints',{name:required(120),goal:text(2000,true),capacity:positive(10000),startDate:date,endDate:date},['name']],
  ['PUT','fdd/milestone/:',{milestone},['milestone']],
  ['PUT','xp/pair/:',{driver_id:optionalId,navigator_id:optionalId},['driver_id','navigator_id']],
  ['POST','admin/session',{key:required(1024),role:text(32)},['key']],
  ['POST','demo/reset',{confirm:text(16),role:text(32)}]
]

export function invalidInput(method,path,body,query=''){
  const parts=path.toLowerCase().split('/').filter(Boolean)
  if(!parts.every(id))return 'Invalid path identifier.'
  const params=new URLSearchParams(query)
  if(params.size && !(parts.join('/')==='scrum/board' && params.size===1 && id(params.get('sprint_id'))))
    return 'Invalid query parameters.'
  if(body===undefined)body={}
  if(!body || typeof body!=='object' || Array.isArray(body))return 'Expected a JSON object.'
  const rule=routes.find(([verb,pattern])=>{
    const tokens=pattern.split('/')
    return method===verb && parts.length===tokens.length && tokens.every((s,i)=>s===':'||s===parts.at(i))
  })
  const [, ,fields={},mandatory=[]]=rule||[]
  for(const name of mandatory)if(!Object.hasOwn(body,name))return 'Required field: '+name
  const allowed=new Map(Object.entries(fields))
  for(const [name,value] of Object.entries(body)){
    if(!allowed.has(name))return 'Unexpected request field.'
    if(!allowed.get(name)(value))return 'Invalid value for '+name+'.'
  }
  if(body.meetingId && body.meeting_id && body.meetingId!==body.meeting_id)return 'Conflicting meeting IDs.'
  if(body.startDate && body.endDate && body.endDate<body.startDate)return 'End date precedes start date.'
  if(body.driver_id && body.driver_id===body.navigator_id)return 'Choose two different teammates.'
  return null
}

