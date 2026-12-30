import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import client from '../api/client'

const date = (value) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export default function DashboardPage() {
  const navigate = useNavigate()
  const [workspace, setWorkspace] = useState({
    meetings: [],
    members: [],
    sprints: [],
    activeSprint: null,
    featureSets: [],
    ticket_count: 0,
    pushed_count: 0,
  })
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [storageMode, setStorageMode] = useState('API')

  useEffect(() => {
    client
      .get('/workspace')
      .then(({ data, fallback }) => {
        setWorkspace(data)
        setStorageMode(fallback ? 'LOCAL SIMULATION' : 'EXPRESS API')
      })
      .catch(() => setError('Could not load the workspace. Refresh to try again.'))
      .finally(() => setLoading(false))
  }, [])

  const meetings = useMemo(
    () => workspace.meetings.filter((m) => m.title.toLowerCase().includes(query.toLowerCase())),
    [workspace.meetings, query]
  )
  const pending = (workspace.ticket_count || 0) - (workspace.pushed_count || 0)
  const activeSprint = workspace.activeSprint || workspace.sprints?.[0]

  return (
    <main className="dashboard-page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">AGILE WORKSPACE · SCRUM · FDD · XP</div>
          <h1>Meeting overview <span>✦</span></h1>
          <p>{import.meta.env.MODE === 'hosted' ? 'Interactive demo · Meetings stay in this browser. Use sample notes only.' : import.meta.env.PROD ? 'Shared demonstration workspace · Use sample notes only. This is not private storage.' : 'Turn meetings into structured agile deliverables across sprints, feature sets, and pairing boards.'}</p>
        </div>
        <Link to="/meetings/new" className="button button-primary">
          <span>＋</span> New meeting
        </Link>
      </div>

      <section className="hero-card">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="live-dot" /> MULTI-METHODOLOGY AGILITY
          </div>
          <h2>
            Less note-taking.<br />
            <em>More moving forward.</em>
          </h2>
          <p>
            Capture standups and design sessions, derive user stories, manage Scrum sprints, track FDD parking lots, and synchronize XP pairs.
          </p>
          <div className="hero-button-row">
            <Link to="/meetings/new" className="button button-light">
              Turn a meeting into tickets <span>→</span>
            </Link>
            <Link to="/board" className="button button-hero-secondary">
              Open Scrum board <span>↗</span>
            </Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-a" />
          <div className="orbit orbit-b" />
          <div className="orbit-center">✳</div>
          <div className="orbit-tag tag-a">◈ Scrum Sprints</div>
          <div className="orbit-tag tag-b">♙ FDD Features</div>
          <div className="orbit-tag tag-c">⇄ XP Pairing</div>
        </div>
        <div className="hero-foot">
          <span>✳ &nbsp;Supports Daily Standups, Planning, & Retrospectives</span>
          <span>Synced with Simulated Jira MTJ</span>
        </div>
      </section>

      {error && <div className="api-error">{error}</div>}

      {/* Agile Quick Shortcuts */}
      <section className="methodology-shortcuts">
        <article className="shortcut-card" onClick={() => navigate('/board')}>
          <div className="shortcut-icon lilac">◈</div>
          <div>
            <strong>Scrum Sprint Board</strong>
            <small>{activeSprint ? `${activeSprint.name} (${activeSprint.status})` : 'Active sprint & Kanban'}</small>
          </div>
          <span className="shortcut-arrow">→</span>
        </article>

        <article className="shortcut-card" onClick={() => navigate('/backlog')}>
          <div className="shortcut-icon mint">◷</div>
          <div>
            <strong>Backlog & Sprints</strong>
            <small>{workspace.sprints?.length || 0} planned sprints · Capacity planning</small>
          </div>
          <span className="shortcut-arrow">→</span>
        </article>

        <article className="shortcut-card" onClick={() => navigate('/fdd')}>
          <div className="shortcut-icon blue">♙</div>
          <div>
            <strong>FDD Parking Lot</strong>
            <small>{workspace.featureSets?.length || 0} feature sets · 6-stage milestones</small>
          </div>
          <span className="shortcut-arrow">→</span>
        </article>

        <article className="shortcut-card" onClick={() => navigate('/xp')}>
          <div className="shortcut-icon peach">⇄</div>
          <div>
            <strong>XP & Pair Board</strong>
            <small>Driver-Navigator allocation & TDD test rates</small>
          </div>
          <span className="shortcut-arrow">→</span>
        </article>
      </section>

      {/* Metrics Grid */}
      <section className="metric-grid">
        <article className="metric-card">
          <span className="metric-icon lilac">◷</span>
          <span className="metric-label">Meetings captured</span>
          <strong>{loading ? '—' : workspace.meetings.length}</strong>
          <small>Standups, planning & retros</small>
        </article>
        <article className="metric-card">
          <span className="metric-icon mint">✳</span>
          <span className="metric-label">Action items found</span>
          <strong>{loading ? '—' : workspace.ticket_count}</strong>
          <small>Derived from conversations</small>
        </article>
        <article className="metric-card">
          <span className="metric-icon blue">↗</span>
          <span className="metric-label">Sent to Jira</span>
          <strong>{loading ? '—' : workspace.pushed_count}</strong>
          <small>{loading ? 'Loading…' : `${pending} ready for review`}</small>
        </article>
        <article className="metric-card">
          <span className="metric-icon peach">♙</span>
          <span className="metric-label">Team members</span>
          <strong>{loading ? '—' : workspace.members.length}</strong>
          <small>Active developers & pairs</small>
        </article>
      </section>

      {/* Recent Meetings */}
      <section className="meeting-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">YOUR ACTIVITY</div>
            <h2>Recent meetings</h2>
          </div>
          <div className="meeting-tools">
            <label className="search-box">
              <span>⌕</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search meetings"
              />
            </label>
            <Link className="text-link" to="/meetings/new">
              New meeting <span>→</span>
            </Link>
          </div>
        </div>

        <div className="meeting-list">
          {loading ? (
            <p className="empty-note">Loading meetings…</p>
          ) : meetings.length ? (
            meetings.map((m) => {
              const total = m.ticket_count || 0
              const sent = m.status === 'Pushed to Jira'
              return (
                <button
                  className="meeting-row"
                  key={m.id}
                  onClick={() => navigate(`/meetings/${m.id}`)}
                >
                  <span className="meeting-symbol">
                    {m.ceremony_type?.includes('FDD')
                      ? '♙'
                      : m.ceremony_type?.includes('XP')
                      ? '⇄'
                      : m.title.includes('Sprint')
                      ? '◈'
                      : '◷'}
                  </span>
                  <span className="meeting-name">
                    <strong>{m.title}</strong>
                    <small>
                      {date(m.date || m.created_at)} <i>·</i> {total} action items <i>·</i> {m.ceremony_type || 'Daily Scrum'}
                    </small>
                  </span>
                  <span className={`row-status ${sent ? 'complete' : ''}`}>
                    <span />
                    {sent ? 'Sent to Jira' : `${total} to review`}
                  </span>
                  <span className="row-arrow">↗</span>
                </button>
              )
            })
          ) : (
            <p className="empty-note">No meetings yet. Start one to generate your first tickets.</p>
          )}
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>Made for agile engineering teams combining Scrum, FDD, and XP.</span>
        <span>{storageMode} <i>·</i> SIMULATED MTJ JIRA</span>
      </footer>
    </main>
  )
}
