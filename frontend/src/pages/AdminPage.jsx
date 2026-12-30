import React,{useEffect,useState} from 'react'
import axios from 'axios'
import {notify} from '../components/Toast'

const api=axios.create({baseURL:'/api',timeout:6000})
const headers=s=>({headers:{Authorization:'Bearer '+s.token}})

function Chart({title,values}){
  const max=Math.max(1,...Object.values(values))
  return <section><h2>{title}</h2>{Object.entries(values).map(([label,value])=>
    <div key={label} className="barline"><span>{label}</span>
      <div><i style={{width:(100*value/max)+'%'}}/></div><b>{value}</b>
    </div>)}</section>
}

export default function AdminPage(){
  const [session,setSession]=useState(null)
  const [stats,setStats]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [version,setVersion]=useState(0)
  const [confirmation,setConfirmation]=useState('')
  function lock(){
    setSession(null)
    setStats(null)
    setConfirmation('')
  }
  useEffect(()=>{
    if(!session)return
    const timer=setTimeout(()=>{lock();notify('Portal session expired.',true)},session.expires-Date.now())
    return ()=>clearTimeout(timer)
  },[session])
  useEffect(()=>{
    if(!session)return
    const controller=new AbortController()
    async function load(){
      try{
        const {data}=await api.get('/admin/overview',{...headers(session),signal:controller.signal})
        if(!controller.signal.aborted){setStats(data);setError('')}
      }catch(e){
        if(controller.signal.aborted)return
        if(e.response?.status===401)lock()
        setError('Could not refresh. Check the API and your session.')
      }
    }
    load()
    const timer=setInterval(load,15000)
    return ()=>{controller.abort();clearInterval(timer)}
  },[session,version])
  async function login(e){
    e.preventDefault()
    const key=e.currentTarget.elements.access.value
    e.currentTarget.reset()
    setBusy(true);setError('')
    try{
      const {data}=await api.post('/admin/session',{key})
      setSession(data)
    }catch(e){setError(e.response?.data?.message||'Admin API unavailable.')}
    finally{setBusy(false)}
  }
  async function logout(){
    lock()
    try{await api.delete('/admin/session',headers(session));notify('Signed out of the portal.')}
    catch{notify('Portal closed. Server sign-out could not be confirmed.',true)}
  }
  async function reset(){
    setBusy(true)
    try{
      await api.post('/demo/reset',{confirm:confirmation},headers(session))
      setConfirmation('');setVersion(v=>v+1);notify('Demo workspace reset.')
    }catch(e){
      if(e.response?.status===401)lock()
      notify(e.response?.data?.message||'Reset could not be confirmed.',true)
    }finally{setBusy(false)}
  }
  if(!session)return <main className="portal"><form onSubmit={login} className="gate">
    <div className="eyebrow">RESTRICTED WORKSPACE</div>
    <h1>Admin portal</h1><p>Use your administrator or auditor access key to open workspace analytics.</p>
    <label htmlFor="access">Access key</label>
    <input name="access" id="access" type="password" required autoComplete="off"/>
    {error && <p role="alert">{error}</p>}
    <button className="button button-primary" disabled={busy}>Sign in</button>
  </form></main>
  return <main className="portal">
    <header><div><div className="eyebrow">{session.role==='admin'?'ADMINISTRATOR':'AUDITOR · READ ONLY'}</div>
      <h1>Workspace health</h1></div>
      <button className="button button-outline" onClick={logout}>Sign out</button></header>
    {error && <p role="alert">{error}</p>}
    {stats && <>
      <p>API activity since {new Date(stats.started).toLocaleString()} · Refreshes every 15 seconds</p>
      <div className="health">{[['Requests',stats.total],['Mean response',stats.meanMs+' ms'],['Meetings',stats.meetings],['Tickets',stats.tickets]].map(([k,v])=>
        <section key={k}>{k}<strong>{v}</strong></section>)}</div>
      <div className="charts"><Chart title="HTTP responses" values={stats.codes}/>
        <Chart title="Ticket priorities" values={stats.priority}/></div>
      <section className="policy"><h2>Governance checks</h2>
        {[[stats.drafts,'Unpublished drafts'],[stats.unassigned,'Tickets without a valid owner'],[stats.missingKeys,'Published tickets missing keys'],[stats.localRecaps,'Local meeting recaps']].map(([v,k])=>
          <div key={k}><span>{k}</span><b>{v}</b></div>)}</section>
      <section className="audit"><h2>Recent access events</h2>
        {stats.events.map((e,i)=><div key={i}><time>{new Date(e.at).toLocaleTimeString()}</time><span>{e.role}</span><b>{e.action}</b></div>)}</section>
      {session.role==='admin' && <section><h2>Reset demo workspace</h2>
        <p>This replaces meetings and tickets with sample data for everyone. Type RESET to continue.</p>
        <input aria-label="Confirm reset" value={confirmation} onChange={e=>setConfirmation(e.target.value)}/>
        <button className="button button-outline" disabled={busy||confirmation!=='RESET'} onClick={reset}>Reset workspace</button></section>}
    </>}
  </main>
}

