import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { reviewClient } from '../api/client'
import { notify } from '../components/Toast'
import SpeechPlayer from '../components/SpeechPlayer'
import SpeechCapture from '../components/SpeechCapture'

const SAMPLES = {
  'Daily Scrum': 'Ayesha: I will finish the onboarding screens and add the password strength indicator today.\nHamza: The password reset email is failing for some users, I will investigate and fix it as a high priority.\nSara: I need to add regression tests for the signup flow before the release.\nOmar: I will share the updated empty state designs for review.',
  'FDD Domain Walkthrough': 'Hamza will design the password authentication verification flow for AuthService.\nAyesha will build the client password strength feedback indicator for AuthFormValidator.\nSara will inspect the signup validation error handling for QualitySuite.\nOmar will walkthrough the account layout navigation models for SettingsController.',
  'XP Pair Sync': 'Ayesha and Hamza will pair to fix the password reset email timeout.\nSara and Omar will pair to write automated Playwright acceptance tests for onboarding.\nHamza will spike passkey authentication compatibility for modern browsers.\nAyesha will refactor legacy CSS layout styles into design tokens.',
}

const samplesByName = new Map(Object.entries(SAMPLES))
const emptyTicket = () => ({
  id: `new-${Date.now()}-${Math.random()}`,
  type: 'Story',
  summary: '',
  description: '',
  priority: 'Medium',
  points: 3,
  assignee: '',
  status: 'Draft',
  workflow_status: 'To Do',
  fdd_milestone: 'Design',
  class_name: 'GeneralService',
  xp_type: 'User Story',
})

export default function NewMeetingPage() {
  const navigate = useNavigate()
  const [ceremony, setCeremony] = useState('Daily Scrum')
  const [title, setTitle] = useState('Sprint 14 Daily Standup · Nov 18')
  const [transcript, setTranscript] = useState(SAMPLES['Daily Scrum'])
  const [members, setMembers] = useState([])
  const [sprints, setSprints] = useState([])
  const [featureSets, setFeatureSets] = useState([])
  const [selectedSprint, setSelectedSprint] = useState('')
  const [selectedFeatureSet, setSelectedFeatureSet] = useState('')
  const [busy, setBusy] = useState(false)
  const [pushing, setPushing] = useState(false)
  const [error, setError] = useState('')
  const [meeting, setMeeting] = useState(null)
  const [tickets, setTickets] = useState([])
  const [recording, setRecording] = useState(false)
  const [offline, setOffline] = useState(false)
  const [search,setSearch] = useState('')
  const [kind,setKind] = useState('')
  const [level,setLevel] = useState('')
  const [batch,setBatch] = useState('')
  const [notice,setNotice] = useState('')
  const priorities = ['Highest','High','Medium','Low','Lowest']
  const matches = tickets.filter(ticket => {
    const owner = members.find(m => m.id === ticket.assignee)?.name || 'Unassigned'
    return (!kind || kind === ticket.type) && (!level || level === ticket.priority) &&
      [ticket.summary, ticket.description, owner].some(s => s?.toLowerCase().includes(search.trim().toLowerCase()))
  })
  function clearFilters() {
    setSearch(''); setKind(''); setLevel(''); setNotice(''); setBatch('')
  }
  function applyPriority() {
    const ids = new Set(matches.map(ticket => ticket.id))
    setTickets(items => items.map(t => ids.has(t.id) ? {...t, priority:batch} : t))
    notify('Updated priority for ' + ids.size + ' drafts. Send to save.')
    setNotice('Set ' + ids.size + ' of ' + tickets.length + ' drafts to ' + batch + '. Send to save changes.')
    setBatch('')
  }
  const [removed, setRemoved] = useState([])
  const [pushed, setPushed] = useState(false)

  useEffect(() => {
    client.get('/workspace').then(({ data }) => {
      setMembers(data.members || [])
      setSprints(data.sprints || [])
      setFeatureSets(data.featureSets || [])
      if (data.activeSprint) setSelectedSprint(data.activeSprint.id)
      if (data.featureSets?.length) setSelectedFeatureSet(data.featureSets[0].id)
    }).catch(() => setError('Could not load workspace context.'))
  }, [])

  const handleCeremonyChange = (val) => {
    setCeremony(val)
    if (val === 'Daily Scrum') {
      setTitle('Daily Scrum · Standup')
      setTranscript(SAMPLES['Daily Scrum'])
    } else if (val === 'FDD Domain Walkthrough') {
      setTitle('FDD Feature Walkthrough · Auth & Security')
      setTranscript(SAMPLES['FDD Domain Walkthrough'])
    } else if (val === 'XP Pair Sync') {
      setTitle('XP Iteration Planning & Pair Allocation')
      setTranscript(SAMPLES['XP Pair Sync'])
    }
  }

  const tooLong = title.length > 180 || transcript.length > 24000
  const process = async () => {
    if (!title.trim() || !transcript.trim()) {
      notify('Enter a meeting title and notes.', true)
      setError('Add a meeting title and transcript to continue.')
      return
    }
    setError('')
    setBusy(true)
    try {
      const { data, fallback } = await client.post('/meetings', {
        title: title.trim(),
        transcript: transcript.trim(),
        ceremony_type: ceremony,
        methodology: ceremony.includes('FDD') ? 'FDD' : ceremony.includes('XP') ? 'XP' : 'Scrum',
        sprint_id: selectedSprint || null,
        feature_set_id: selectedFeatureSet || null,
      })
      setOffline(Boolean(fallback))
      clearFilters()
      setRemoved([])
      setMeeting(data.meeting)
      setTickets(data.tickets || [])
      notify((data.tickets || []).length + ' drafts ready for review.')
    } catch (e) {
      setError(e.response?.data?.message || 'Could not process the meeting. Verify that the Express API is running.')
    } finally {
      setBusy(false)
    }
  }

  const update = (id, field, value) => {
    setTickets((ts) => ts.map((t) => (t.id === id ? { ...t, [field]: value } : t)))
  }

  const send = async () => {
    if (!meeting || pushing) return
    setPushing(true)
    setError('')
    try {
      const api = reviewClient(offline)
      const { data: saved } = await api.get('/meetings/' + meeting.id)
      const published = saved.tickets.filter(t => t.status === 'Pushed')
      // A previous push may have succeeded even if its response was lost.
      if (published.length) {
        if (published.length !== tickets.length || !tickets.every(t => published.some(p => p.id === t.id && p.summary === t.summary))) {
          throw new Error('The saved issues differ from this review. Open the meeting to check them.')
        }
        setTickets(published)
        setPushed(true)
        return
      }
      const approved = []
      for (const id of removed) {
        const draft = saved.tickets.find(t => t.id === id || t.client_id === id)
        if (draft) await api.delete('/tickets/' + draft.id)
        setRemoved(ids => ids.filter(value => value !== id))
      }
      for (const ticket of tickets) {
        const payload = {
          type: ticket.type,
          summary: ticket.summary,
          description: ticket.description,
          priority: ticket.priority,
          points: ticket.points,
          assignee: ticket.assignee,
          sprint_id: ticket.sprint_id || selectedSprint || null,
          feature_set_id: ticket.feature_set_id || selectedFeatureSet || 'fs-1',
          class_name: ticket.class_name,
          fdd_milestone: ticket.fdd_milestone,
          xp_type: ticket.xp_type,
          workflow_status: ticket.workflow_status || 'To Do',
        }
        if (String(ticket.id).startsWith('new-')) {
          const { data, status } = await api.post(`/meetings/${meeting.id}/tickets`, { ...payload, client_id: ticket.id })
          approved.push(data.ticket.id)
          if (status === 200) await api.put('/tickets/' + data.ticket.id, payload)
          setTickets(items => items.map(item => item.id === ticket.id ? { ...item, id: data.ticket.id } : item))
        } else {
          await api.put(`/tickets/${ticket.id}`, payload)
          approved.push(ticket.id)
        }
      }
      const { data } = await api.post('/jira/push', { meeting_id: meeting.id, approved_ids: approved })
      notify('Saved ' + data.pushed_tickets.length + ' simulated issues.')
      setTickets(data.pushed_tickets || [])
      setPushed(true)
    } catch (e) {
      setError(e.response?.data?.message || (e.isAxiosError ? 'Connection interrupted. Reconnect and send again to check saved tickets.' : e.message))
    } finally {
      setPushing(false)
    }
  }

  return (
    <main className="flow-page">
      <button className="back-link" onClick={() => navigate('/')}>
        ← &nbsp;Back to workspace
      </button>

      {!meeting ? (
        <>
          <div className="flow-heading">
            <div className="eyebrow">AGILE CEREMONIES & MEETINGS</div>
            <h1>Give the conversation<br /><em>a place to go.</em></h1>
            <p>Paste notes, dictate speech, or load a ceremony transcript to extract Jira tickets across Scrum, FDD, or XP.</p>
          </div>

          <div className="stepper">
            <span className="step-active"><b>1</b> Ceremony & notes</span>
            <i />
            <span><b>2</b> Review tickets</span>
            <i />
            <span><b>3</b> Send to Jira simulator</span>
          </div>

          <section className="input-card">
            {/* Ceremony Selector */}
            <div className="ceremony-select-strip">
              <label>AGILE CEREMONY TYPE</label>
              <div className="ceremony-buttons">
                {['Daily Scrum', 'FDD Domain Walkthrough', 'XP Pair Sync'].map((c) => (
                  <button
                    key={c} disabled={recording}
                    type="button"
                    className={`ceremony-btn ${ceremony === c ? 'active' : ''}`}
                    onClick={() => handleCeremonyChange(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="meeting-config-grid">
              <div className="field">
                <label>MEETING NAME</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Daily Standup · Nov 18"
                />
              </div>

              <div className="field">
                <label>TARGET SPRINT (SCRUM)</label>
                <select value={selectedSprint} onChange={(e) => setSelectedSprint(e.target.value)}>
                  <option value="">Product Backlog (No sprint)</option>
                  {sprints.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>FEATURE SET (FDD)</label>
                <select value={selectedFeatureSet} onChange={(e) => setSelectedFeatureSet(e.target.value)}>
                  {featureSets.map((fs) => (
                    <option key={fs.id} value={fs.id}>
                      {fs.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label>
                MEETING NOTES OR TRANSCRIPT{' '}
                <small>Paste notes or record live speech</small>
              </label>
              <SpeechCapture text={transcript === samplesByName.get(ceremony) ? '' : transcript} onText={setTranscript} onRecording={setRecording} />
              <textarea
                readOnly={recording} value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste the conversation here…"
                rows={9}
              />
              <SpeechPlayer text={transcript} label="Listen to transcript" />
              <div className="textarea-meta">
                <span>✳ &nbsp;Names help identify assignees & pairs</span>
                <span>{transcript.length.toLocaleString()} / 24,000 characters</span>
              </div>
            </div>

            <div className="input-bottom">
              <button className="text-link" type="button" disabled={recording} onClick={() => setTranscript(samplesByName.get(ceremony))}>
                Reset to {ceremony} sample <span>↗</span>
              </button>
              <span>✦ &nbsp;Supports Scrum story points, FDD milestones, and XP pairing</span>
            </div>

            {error && <p className="error-note">{error}</p>}

            {tooLong && <p role="alert" className="error-note">Shorten the title to 180 characters and the transcript to 24,000 before continuing.</p>}
            <button className="button button-primary process-button"  onClick={process} disabled={busy || recording || tooLong}>
              {busy ? (
                <>
                  <span className="tiny-spin" /> Analyzing conversation…
                </>
              ) : (
                <>
                  ✳ &nbsp; Find action items <span>→</span>
                </>
              )}
            </button>
          </section>
        </>
      ) : (
        <>
          <div className="flow-heading review-title">
            <div className="eyebrow">{offline ? 'BROWSER DEMO' : 'LOCAL API'} · MEETING REVIEW · {tickets.length} ACTION ITEMS</div>
            <h1>
              {pushed ? 'You’re all set.' : 'Review & Tailor'}<br />
              <em>{pushed ? 'Tickets saved in the Jira simulator.' : 'Refine story points, owners, and milestones.'}</em>
            </h1>
            <p>
              {pushed
                ? 'Your reviewed tickets have been added to the simulated Jira project and connected sprints.'
                : 'Review suggested user stories, bugs, and spikes before dispatching to Jira.'}
            </p>
          </div>

          {error && <p className="error-note">{error}</p>}

          {pushed ? (
            <section className="success-card">
              <span className="success-mark">✓</span>
              <h2>Simulated Jira issues created</h2>
              <p>{tickets.length} simulated Jira issues created in <b>MeetingToJira (MTJ)</b>.</p>
              <div className="jira-keys">
                {tickets.map((t) => (
                  <div key={t.id}>
                    <span>{t.jiraKey}</span>
                    <b>[{t.type}]</b> {t.summary} · {t.points} pts
                  </div>
                ))}
              </div>
              <div className="success-nav-buttons">
                <button className="button button-outline" onClick={() => navigate('/meetings/' + meeting.id)}>View saved meeting</button>
                <button className="button button-primary" onClick={() => navigate('/board')}>
                  Open Scrum Board →
                </button>
                <button className="button button-outline" onClick={() => navigate('/')}>
                  Back to workspace
                </button>
              </div>
            </section>
          ) : (
            <>
              <div className="review-top">
                <div>
                  <h2>Suggested action items <span>{tickets.length}</span></h2>
                  <p>Editable story points, issue types, class ownership, and pair allocations.</p>
                </div>
                <button className="button button-outline" disabled={pushing} onClick={() => { clearFilters(); setTickets(ts => [...ts, emptyTicket()]) }}>
                  ＋ Add ticket
                </button>
              </div>

              {tickets.length > 0 && <fieldset disabled={pushing} className="review-tools">
                <div className="tools-row">
                  <input type="search" aria-label="Search drafts" placeholder="Search tasks or owners" value={search} onChange={e=>setSearch(e.target.value)}/>
                  <select aria-label="Filter type" value={kind} onChange={e=>setKind(e.target.value)}>
                    <option value="">All types</option>
                    {['Story','Task','Bug','Epic','Spike'].map(v=><option key={v}>{v}</option>)}
                  </select>
                  <select aria-label="Filter priority" value={level} onChange={e=>setLevel(e.target.value)}>
                    <option value="">All priorities</option>
                    {priorities.map(v=><option key={v}>{v}</option>)}
                  </select>
                  <button className="text-link" onClick={clearFilters}>Clear filters</button>
                </div>
                <div className="tools-row">
                  <strong aria-live="polite">{matches.length} of {tickets.length} drafts</strong>
                  <select aria-label="Batch priority" value={batch} onChange={e=>setBatch(e.target.value)}>
                    <option value="">Set priority…</option>
                    {priorities.map(v=><option key={v}>{v}</option>)}
                  </select>
                  <button className="button button-outline" disabled={!batch || !matches.length} onClick={applyPriority}>Apply to {matches.length} shown</button>
                </div>
                {notice && <small role="status">{notice}</small>}
                {!matches.length && <small>No matching drafts. Clear filters to see all tickets.</small>}
              </fieldset>}
              {!tickets.length && <p role="status">No actions to send. Add a ticket or edit the transcript to include a commitment.</p>}
              <div className="review-list" inert={pushing ? "" : undefined}>
                {matches.map((t, i) => (
                  <article className="review-ticket" key={t.id}>
                    <div className="ticket-index">{String(i + 1).padStart(2, '0')}</div>
                    <div className="ticket-edit">
                      <div className="ticket-fields">
                        <select
                          aria-label="Issue type"
                          value={t.type}
                          onChange={(e) => update(t.id, 'type', e.target.value)}
                        >
                          {['Story', 'Task', 'Bug', 'Epic', 'Spike'].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                        <select
                          aria-label="Priority"
                          value={t.priority}
                          onChange={(e) => update(t.id, 'priority', e.target.value)}
                        >
                          {['Highest', 'High', 'Medium', 'Low', 'Lowest'].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                        <select
                          aria-label="Story points"
                          value={t.points}
                          onChange={(e) => update(t.id, 'points', Number(e.target.value))}
                        >
                          {[1, 2, 3, 5, 8, 13].map((x) => (
                            <option key={x} value={x}>{x} pts</option>
                          ))}
                        </select>
                      </div>

                      <input
                        className="ticket-summary"
                        value={t.summary}
                        onChange={(e) => update(t.id, 'summary', e.target.value)}
                        placeholder="Ticket summary"
                      />
                      <textarea
                        className="ticket-description"
                        rows={2}
                        value={t.description}
                        onChange={(e) => update(t.id, 'description', e.target.value)}
                      />

                      <div className="ticket-agile-meta">
                        <div className="meta-chip">
                          <small>FDD Class:</small>
                          <input
                            value={t.class_name || 'GeneralService'}
                            onChange={(e) => update(t.id, 'class_name', e.target.value)}
                            className="mini-input"
                          />
                        </div>
                        <div className="meta-chip">
                          <small>XP Type:</small>
                          <span>{t.xp_type || 'User Story'}</span>
                        </div>
                      </div>

                      <div className="ticket-owner">
                        <label>PRIMARY OWNER (DRIVER)</label>
                        <select
                          value={t.assignee || ''}
                          onChange={(e) => update(t.id, 'assignee', e.target.value)}
                        >
                          <option value="">Choose a teammate</option>
                          {members.map((m) => (
                            <option value={m.id} key={m.id}>
                              {m.name} · {m.role}
                            </option>
                          ))}
                        </select>
                        <button
                          className="remove-ticket"
                          title="Remove ticket"
                          disabled={pushing}
                          onClick={() => {
                            setRemoved(ids => [...ids, t.id])
                            setTickets(ts => ts.filter(x => x.id !== t.id))
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="review-actions">
                <button className="button button-outline" disabled={pushing} onClick={() => { setMeeting(null); setTickets([]) }}>
                  ← Edit transcript
                </button>
                <div>
                  <span>{matches.length !== tickets.length ? 'Clear filters to review all drafts before sending.' : 'Send all reviewed drafts to the Jira simulator'}</span>
                  <button
                    disabled={pushing || matches.length !== tickets.length || !tickets.length || tickets.some((t) => !t.summary.trim())}
                    className="button button-primary"
                    onClick={send}
                  >
                    {pushing ? 'Sending…' : `Send ${tickets.length} tickets to Jira & Sprint`} <span>↗</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </main>
  )
}
