import React, { useEffect, useState } from 'react'
import client from '../api/client'

const COLUMNS = ['To Do', 'In Progress', 'In Review', 'Done']

export default function ScrumBoardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSprintId, setSelectedSprintId] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [quickTitle, setQuickTitle] = useState('')
  const [addingToCol, setAddingToCol] = useState(null)

  const loadBoard = async (sprintId = '') => {
    try {
      setLoading(true)
      const query = sprintId ? `?sprint_id=${sprintId}` : ''
      const res = await client.get(`/scrum/board${query}`)
      setData(res.data)
      if (res.data?.sprint && !selectedSprintId) {
        setSelectedSprintId(res.data.sprint.id)
      }
    } catch {
      setError('Could not load Scrum board. Refresh or verify API.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBoard(selectedSprintId)
  }, [selectedSprintId])

  const moveTicket = async (ticketId, nextColumn) => {
    try {
      await client.put(`/tickets/${ticketId}`, { workflow_status: nextColumn })
      await loadBoard(selectedSprintId)
    } catch {
      setError('Failed to update ticket status.')
    }
  }

  const addQuickTicket = async (column) => {
    if (!quickTitle.trim() || !data?.sprint) return
    try {
      const payload = {
        summary: quickTitle.trim(),
        workflow_status: column,
        sprint_id: data.sprint.id,
        type: 'Story',
        priority: 'Medium',
        points: 3,
      }
      await client.post(`/meetings/${data.sprint.id}/tickets`, payload)
      setQuickTitle('')
      setAddingToCol(null)
      await loadBoard(selectedSprintId)
    } catch {
      setError('Failed to create ticket.')
    }
  }

  if (loading && !data) {
    return <main className="flow-page"><p className="empty-note">Loading Scrum board…</p></main>
  }

  const sprint = data?.sprint
  const sprints = data?.sprints || []
  const members = data?.members || []
  const columnsByName = new Map(Object.entries(data?.columns || {}))
  const metrics = data?.metrics || { totalPoints: 0, completedPoints: 0, progressPercent: 0 }

  return (
    <main className="scrum-page">
      {/* Header */}
      <div className="scrum-header">
        <div>
          <div className="eyebrow">SCRUM METHODOLOGY</div>
          <h1>{sprint?.name || 'Active Sprint'}</h1>
          <p>{sprint?.goal || 'Deliver sprint commitments and unblock action items.'}</p>
        </div>

        <div className="scrum-actions">
          <select
            className="sprint-picker"
            value={selectedSprintId}
            onChange={(e) => setSelectedSprintId(e.target.value)}
          >
            {sprints.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sprint Progress Strip */}
      <section className="sprint-progress-bar">
        <div className="progress-info">
          <span>
            <b>{metrics.completedPoints}</b> of <b>{metrics.totalPoints}</b> story points completed
          </span>
          <span className="percent-chip">{metrics.progressPercent}% DONE</span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${Math.min(metrics.progressPercent, 100)}%` }}
          />
        </div>
      </section>

      {/* Filter row */}
      <div className="board-filters">
        <div className="filter-group">
          <label>Filter member:</label>
          <button
            className={`filter-chip ${assigneeFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setAssigneeFilter('ALL')}
          >
            All members
          </button>
          {members.map((m) => (
            <button
              key={m.id}
              className={`filter-chip ${assigneeFilter === m.id ? 'active' : ''}`}
              onClick={() => setAssigneeFilter(m.id)}
            >
              <span className="chip-dot" style={{ background: m.color }} />
              {m.name.split(' ')[0]}
            </button>
          ))}
        </div>

        <div className="filter-group">
          <label>Type:</label>
          {['ALL', 'Story', 'Bug', 'Task', 'Spike'].map((t) => (
            <button
              key={t}
              className={`filter-chip ${typeFilter === t ? 'active' : ''}`}
              onClick={() => setTypeFilter(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="error-note">{error}</p>}

      {/* Kanban Columns */}
      <div className="kanban-grid">
        {COLUMNS.map((colName) => {
          const colTickets = (columnsByName.get(colName) || []).filter((t) => {
            const matchAssignee = assigneeFilter === 'ALL' || t.assignee === assigneeFilter
            const matchType = typeFilter === 'ALL' || t.type === typeFilter
            return matchAssignee && matchType
          })
          const colPoints = colTickets.reduce((acc, t) => acc + (Number(t.points) || 0), 0)

          return (
            <div className="kanban-column" key={colName}>
              <div className="column-header">
                <div className="col-title">
                  <span className={`col-indicator col-${colName.toLowerCase().replace(/\s+/g, '-')}`} />
                  <h3>{colName}</h3>
                  <span className="count-badge">{colTickets.length}</span>
                </div>
                <span className="pts-badge">{colPoints} pts</span>
              </div>

              <div className="column-body">
                {colTickets.map((t) => (
                  <article className="kanban-card" key={t.id}>
                    <div className="card-top">
                      <div className="card-badges">
                        <span className={`badge-type type-${t.type?.toLowerCase()}`}>{t.type}</span>
                        {t.jiraKey && <span className="jira-chip">↗ {t.jiraKey}</span>}
                      </div>
                      <span className="points-pill">{t.points} pts</span>
                    </div>

                    <h4 className="card-summary">{t.summary}</h4>

                    <div className="card-bottom">
                      <div className="card-assignee" title={`Assigned to ${t.assignee_name}`}>
                        <span
                          className="member-avatar-xs"
                          style={{ background: t.assignee_color || '#6859e8' }}
                        >
                          {t.assignee_avatar}
                        </span>
                        <small>{t.assignee_name?.split(' ')[0]}</small>
                      </div>

                      <select
                        aria-label="Move ticket"
                        className="move-selector"
                        value={colName}
                        onChange={(e) => moveTicket(t.id, e.target.value)}
                      >
                        {COLUMNS.map((c) => (
                          <option key={c} value={c}>
                            → {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                ))}

                {addingToCol === colName ? (
                  <div className="quick-add-form">
                    <input
                      autoFocus
                      placeholder="Ticket summary…"
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addQuickTicket(colName)
                        if (e.key === 'Escape') setAddingToCol(null)
                      }}
                    />
                    <div className="quick-add-actions">
                      <button className="button button-primary btn-xs" onClick={() => addQuickTicket(colName)}>
                        Add
                      </button>
                      <button className="button button-outline btn-xs" onClick={() => setAddingToCol(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="add-task-btn" onClick={() => setAddingToCol(colName)}>
                    ＋ Add task
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}
