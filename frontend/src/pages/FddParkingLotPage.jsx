import React, { useEffect, useState } from 'react'
import client from '../api/client'

const MILESTONES = [
  'Domain Walkthrough',
  'Design',
  'Design Inspection',
  'Code',
  'Code Inspection',
  'Promote to Build',
]

export default function FddParkingLotPage() {
  const [data, setData] = useState({ featureSets: [], members: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeSetId, setActiveSetId] = useState(null)

  const loadParkingLot = async () => {
    try {
      setLoading(true)
      const res = await client.get('/fdd/parking-lot')
      setData(res.data)
      if (res.data?.featureSets?.length && !activeSetId) {
        setActiveSetId(res.data.featureSets[0].id)
      }
    } catch {
      setError('Could not load FDD Parking Lot. Refresh to retry.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadParkingLot()
  }, [])

  const advanceMilestone = async (ticketId, milestone) => {
    try {
      await client.put(`/fdd/milestone/${ticketId}`, { milestone })
      await loadParkingLot()
    } catch {
      setError('Failed to update milestone.')
    }
  }

  if (loading && !data.featureSets.length) {
    return <main className="flow-page"><p className="empty-note">Loading FDD Parking Lot…</p></main>
  }

  const activeSet = data.featureSets.find((fs) => fs.id === activeSetId) || data.featureSets[0]

  return (
    <main className="fdd-page">
      <div className="scrum-header">
        <div>
          <div className="eyebrow">FEATURE-DRIVEN DEVELOPMENT (FDD)</div>
          <h1>Parking Lot Report</h1>
          <p>Domain-oriented progress tracking across feature sets, class ownership, and 6-stage milestones.</p>
        </div>
      </div>

      {error && <p className="error-note">{error}</p>}

      {/* High-level Parking Lot Grid */}
      <section className="parking-lot-grid">
        {data.featureSets.map((fs) => {
          const isSelected = fs.id === activeSet?.id
          const percent = fs.progress_percent || 0
          return (
            <article
              key={fs.id}
              className={`parking-lot-card ${isSelected ? 'selected' : ''}`}
              onClick={() => setActiveSetId(fs.id)}
            >
              <div className="card-header-fdd">
                <span className="owner-avatar" style={{ background: fs.owner_color }}>
                  {fs.owner_initials}
                </span>
                <span className="due-date">Target: {fs.targetDate}</span>
              </div>

              <h3>{fs.name}</h3>
              <p className="fs-desc">{fs.description}</p>

              <div className="fs-metrics">
                <div className="big-percent">{percent}%</div>
                <div className="fs-meta">
                  <span><b>{fs.completed_features}</b> / {fs.total_features} done</span>
                  <small>Owner: {fs.owner_name}</small>
                </div>
              </div>

              <div className="fdd-progress-track">
                <div className="fdd-progress-bar" style={{ width: `${percent}%` }} />
              </div>
            </article>
          )
        })}
      </section>

      {/* Selected Feature Set Deep-Dive */}
      {activeSet && (
        <section className="fdd-detail-section">
          <div className="detail-header">
            <div>
              <div className="eyebrow">FEATURE SET DETAIL</div>
              <h2>{activeSet.name}</h2>
              <p>{activeSet.description} · Domain owner: <b>{activeSet.owner_name}</b></p>
            </div>
            <span className="pill-large">{activeSet.progress_percent}% Overall Progress</span>
          </div>

          <div className="fdd-features-table">
            <div className="table-header-fdd">
              <span>Feature & Client Function</span>
              <span>Domain Class</span>
              <span>Owner</span>
              <span>Milestone Progress (6 Stages)</span>
            </div>

            {activeSet.features?.map((f) => (
              <div className="table-row-fdd" key={f.id}>
                <div className="feature-main">
                  <strong>{f.summary}</strong>
                  {f.jiraKey && <span className="jira-chip">↗ {f.jiraKey}</span>}
                </div>

                <div className="feature-class">
                  <code>{f.class_name || 'GeneralService'}</code>
                </div>

                <div className="feature-owner">
                  <span>{f.assignee_name}</span>
                </div>

                <div className="feature-milestones">
                  <select
                    className="milestone-select"
                    value={f.fdd_milestone || 'Design'}
                    onChange={(e) => advanceMilestone(f.id, e.target.value)}
                  >
                    {MILESTONES.map((m, idx) => (
                      <option key={m} value={m}>
                        {idx + 1}. {m}
                      </option>
                    ))}
                    <option value="Completed">✓ Completed / Promoted</option>
                  </select>

                  <div className="milestone-dots">
                    {MILESTONES.map((m, idx) => {
                      const currentIdx = MILESTONES.indexOf(f.fdd_milestone)
                      const isComplete = f.fdd_milestone === 'Completed' || (currentIdx >= 0 && idx <= currentIdx)
                      return (
                        <span
                          key={m}
                          title={`${idx + 1}. ${m}`}
                          className={`milestone-dot ${isComplete ? 'active' : ''}`}
                        />
                      )
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
