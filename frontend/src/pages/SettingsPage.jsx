import React, { useEffect, useState } from 'react'
import client from '../api/client'
export default function SettingsPage(){
 const [workspace,setWorkspace]=useState(null),[error,setError]=useState('')
 const load=()=>client.get('/workspace').then(({data})=>setWorkspace(data)).catch(()=>setError('Start the Express backend to load demo settings.'))
 useEffect(()=>{load()},[])
 return <main className="flow-page"><div className="flow-heading"><div className="eyebrow">WORKSPACE PREFERENCES</div><h1>Settings</h1><p>Manage the simulated team and Jira workspace.</p></div><section className="settings-card"><h2>Jira connection</h2><p>This prototype uses a local demo project. Tickets you send receive sample issue keys and are stored {import.meta.env.MODE === 'hosted' ? 'in this browser only.' : 'in the current demo workspace.'}</p><div className="connection-state"><span className="live-dot"/> Demo project connected <b>MTJ</b></div><h2>Your team</h2>{workspace?.members.map(m=><div className="member-row" key={m.id}><span className="member-avatar" style={{background:m.color}}>{m.initials}</span><span><b>{m.name}</b><small>{m.role}</small></span></div>)}{error&&<p className="error-note">{error}</p>}<div className="settings-divider"/>{import.meta.env.MODE !== 'hosted' && <a href="/admin">Manage workspace in the admin portal</a>}</section></main>
}
