import React, { useEffect, useState } from 'react'
import client from '../api/client'

export default function BacklogPage() {
  const [data, setData] = useState({ backlog: [], sprints: [], members: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateSprint, setShowCreateSprint] = useState(false)
  const [newSprint, setNewSprint] = useState({ name: '', goal: '', capacity: 20 })
  const [quickBacklogItem, setQuickBacklogItem] = useState('')

  const loadBacklog = async () => {
    try {
      setLoading(true)
      const res = await client.get('/scrum/backlog')
      setData(res.data)
    } catch {
      setError('Could not load backlog. Refresh to retry.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBacklog()
  }, [])

  const startSprint = async (sprintId) => {
    try {
      await client.post(`/sprints/${sprintId}/start`)
      await loadBacklog()
    } catch {
      setError('Could not start sprint.')
    }
  }

  const completeSprint = async (sprintId) => {
    try {
      await client.post(`/sprints/${sprintId}/complete`)
      await loadBacklog()
    } catch {
      setError('Could not complete sprint.')
    }
  }

  const moveTicketToSprint = async (ticketId, targetSprintId) => {
    try {
      await client.put(`/tickets/${ticketId}`, { sprint_id: targetSprintId || null })
      await loadBacklog()
    } catch {
      setError('Could not move ticket.')
    }
  }

  const createSprint = async (e) => {
    e.preventDefault()
    if (!newSprint.name.trim()) return
    try {
      await client.post('/sprints', newSprint)
      setNewSprint({ name: '', goal: '', capacity: 20 })
      setShowCreateSprint(false)
      await loadBacklog()
    } catch {
      setError('Failed to create sprint.')
    }
  }

  const addBacklogItem = async () => {
    if (!quickBacklogItem.trim()) return
    try {
      await client.post('/meetings/m-1/tickets', {
        summary: quickBacklogItem.trim(),
        sprint_id: null,
        type: 'Story',
        points: 3,
        priority: 'Medium',
      })
      setQuickBacklogItem('')
      await loadBacklog()
    } catch {
      setError('Could not add backlog item.')
    }
  }

  if (loading && !data.sprints.length) {
    return <main className="flow-page"><p className="empty-note">Loading Backlog…</p></main>
  }

  return (
    <main className="backlog-page">
      <div className="scrum-header">
        <div>
          <div className="eyebrow">AGILE PLANNING</div>
          <h1>Backlog & Sprints</h1>
          <p>Plan upcoming sprints, prioritize product backlog, and balance team capacity.</p>
        </div>

        <button className="button button-primary" onClick={() => setShowCreateSprint(!showCreateSprint)}>
          <span>＋</span> {showCreateSprint ? 'Close form' : 'Create sprint'}
        </button>
      </div>

      {showCreateSprint && (
        <form className="create-sprint-card" onSubmit={createSprint}>
          <h3>New Sprint</h3>
          <div className="sprint-form-grid">
            <div className="field">
              <label>SPRINT NAME</label>
              <input
                placeholder="e.g. Sprint 16 · Identity & Security"
                value={newSprint.name}
                onChange={(e) => setNewSprint({ ...newSprint, name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>STORY POINT CAPACITY</label>
              <input
                type="number"
                value={newSprint.capacity}
                onChange={(e) => setNewSprint({ ...newSprint, capacity: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label>SPRINT GOAL</label>
            <input
              placeholder="What is the key business outcome for this sprint?"
              value={newSprint.goal}
              onChange={(e) => setNewSprint({ ...newSprint, goal: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="button button-primary">Save sprint</button>
            <button type="button" className="button button-outline" onClick={() => setShowCreateSprint(false)}>Cancel</button>
          </div>
        </form>
      )}

      {error && <p className="error-note">{error}</p>}

      {/* Sprints list */}
      <section className="sprints-stack">
        {data.sprints.map((sprint) => {
          const isCurrent = sprint.status === 'active'
          const isComplete = sprint.status === 'completed'
          return (
            <div className={`sprint-box ${isCurrent ? 'active-sprint-box' : ''}`} key={sprint.id}>
              <div className="sprint-box-header">
                <div className="sprint-header-meta">
                  <span className={`status-tag status-${sprint.status}`}>{sprint.status}</span>
                  <h3>{sprint.name}</h3>
                  <small>{sprint.goal || 'No sprint goal set'}</small>
                </div>

                <div className="sprint-stats-actions">
                  <span className="sprint-pts">
                    <b>{sprint.total_points}</b> / {sprint.capacity} pts
                  </span>
                  {sprint.status === 'planned' && (
                    <button className="button button-primary btn-xs" onClick={() => startSprint(sprint.id)}>
                      Start sprint
                    </button>
                  )}
                  {sprint.status === 'active' && (
                    <button className="button button-outline btn-xs" onClick={() => completeSprint(sprint.id)}>
                      Complete sprint
                    </button>
                  )}
                </div>
              </div>

              <div className="sprint-tickets-list">
                {sprint.tickets?.length ? (
                  sprint.tickets.map((t) => (
                    <div className="backlog-ticket-row" key={t.id}>
                      <span className={`badge-type type-${t.type?.toLowerCase()}`}>{t.type}</span>
                      <span className="ticket-title">{t.summary}</span>
                      <span className="pts-pill">{t.points} pts</span>
                      <span className="member-tag" style={{ borderLeft: `3px solid ${t.assignee_color}` }}>
                        {t.assignee_name}
                      </span>
                      <select
                        aria-label="Move ticket"
                        className="sprint-assign-select"
                        value={sprint.id}
                        onChange={(e) => moveTicketToSprint(t.id, e.target.value)}
                      >
                        <option value="">Move to Backlog</option>
                        {data.sprints.map((s) => (
                          <option key={s.id} value={s.id}>
                            Move to {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))
                ) : (
                  <p className="empty-subnote">No tickets in this sprint yet. Move items here from backlog.</p>
                )}
              </div>
            </div>
          )
        })}
      </section>

      {/* Product Backlog Section */}
      <section className="product-backlog-card">
        <div className="backlog-header">
          <div>
            <h3>Product Backlog</h3>
            <p>Unassigned tasks awaiting prioritization into future sprints.</p>
          </div>
          <span className="count-pill">{data.backlog?.length || 0} items</span>
        </div>

        <div className="quick-backlog-input">
          <input
            placeholder="＋ Add new story to backlog and hit Enter…"
            value={quickBacklogItem}
            onChange={(e) => setQuickBacklogItem(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addBacklogItem()}
          />
          <button className="button button-outline btn-sm" onClick={addBacklogItem}>
            Add
          </button>
        </div>

        <div className="backlog-list">
          {data.backlog?.length ? (
            data.backlog.map((t) => (
              <div className="backlog-ticket-row" key={t.id}>
                <span className={`badge-type type-${t.type?.toLowerCase()}`}>{t.type}</span>
                <span className="ticket-title">{t.summary}</span>
                <span className="pts-pill">{t.points} pts</span>
                <span className="member-tag" style={{ borderLeft: `3px solid ${t.assignee_color}` }}>
                  {t.assignee_name}
                </span>
                <select
                  aria-label="Move ticket"
                  className="sprint-assign-select"
                  value=""
                  onChange={(e) => moveTicketToSprint(t.id, e.target.value)}
                >
                  <option value="" disabled>
                    Assign to sprint…
                  </option>
                  {data.sprints.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            ))
          ) : (
            <p className="empty-subnote">All tickets are currently scheduled in sprints.</p>
          )}
        </div>
      </section>
    </main>
  )
}
