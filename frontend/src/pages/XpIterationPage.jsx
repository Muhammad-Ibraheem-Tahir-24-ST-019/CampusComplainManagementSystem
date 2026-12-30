import React, { useEffect, useState } from 'react'
import client from '../api/client'

export default function XpIterationPage() {
  const [data, setData] = useState({
    iteration: null,
    tickets: [],
    pairMatrix: [],
    spikes: [],
    refactorings: [],
    tddStats: { totalTests: 0, passedTests: 0, passRate: 0 },
    members: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadXp = async () => {
    try {
      setLoading(true)
      const res = await client.get('/xp/iteration')
      setData(res.data)
    } catch {
      setError('Could not load XP Iteration data. Refresh to retry.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadXp()
  }, [])

  const toggleTest = async (ticketId, testId) => {
    try {
      await client.put(`/xp/test/${ticketId}/${testId}`)
      await loadXp()
    } catch {
      setError('Failed to toggle test status.')
    }
  }

  const updatePair = async (ticketId, driverId, navigatorId) => {
    try {
      await client.put(`/xp/pair/${ticketId}`, { driver_id: driverId, navigator_id: navigatorId })
      await loadXp()
    } catch {
      setError('Failed to update pair assignments.')
    }
  }

  if (loading && !data.tickets.length) {
    return <main className="flow-page"><p className="empty-note">Loading XP Iteration…</p></main>
  }

  const members = data.members || []
  const tdd = data.tddStats || { totalTests: 0, passedTests: 0, passRate: 0 }

  return (
    <main className="xp-page">
      <div className="scrum-header">
        <div>
          <div className="eyebrow">EXTREME PROGRAMMING (XP)</div>
          <h1>Iteration & Pair Programming</h1>
          <p>Continuous feedback, collaborative pair programming, TDD acceptance tests, and spikes.</p>
        </div>

        <div className="xp-badges-header">
          <span className="xp-core-tag">Communication</span>
          <span className="xp-core-tag">Simplicity</span>
          <span className="xp-core-tag">Feedback</span>
          <span className="xp-core-tag">Courage</span>
        </div>
      </div>

      {error && <p className="error-note">{error}</p>}

      {/* TDD and Velocity Strip */}
      <section className="xp-summary-strip">
        <div className="summary-metric">
          <small>TDD ACCEPTANCE PASS RATE</small>
          <div className="metric-num-row">
            <strong>{tdd.passRate}%</strong>
            <span>({tdd.passedTests} of {tdd.totalTests} tests passing)</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill mint-fill" style={{ width: `${tdd.passRate}%` }} />
          </div>
        </div>

        <div className="summary-metric">
          <small>ACTIVE PAIR ASSIGNMENTS</small>
          <div className="metric-num-row">
            <strong>{data.pairMatrix?.length || 0}</strong>
            <span>active collaborative pairs</span>
          </div>
        </div>

        <div className="summary-metric">
          <small>TECHNICAL RISK CONTROL</small>
          <div className="metric-num-row">
            <strong>{data.spikes?.length || 0} Spikes</strong>
            <span>· {data.refactorings?.length || 0} Refactorings</span>
          </div>
        </div>
      </section>

      {/* Pair Programming Allocation Matrix */}
      <section className="xp-section">
        <div className="section-title-row">
          <div>
            <h3>Pair Programming Allocations</h3>
            <p>Every story is driven and reviewed synchronously by a collaborative pair.</p>
          </div>
        </div>

        <div className="pair-cards-grid">
          {data.tickets.map((t) => (
            <article className="pair-card" key={t.id}>
              <div className="pair-card-top">
                <span className={`badge-type type-${t.type?.toLowerCase()}`}>{t.type}</span>
                <span className="pts-pill">{t.points} pts</span>
                {t.jiraKey && <span className="jira-chip">↗ {t.jiraKey}</span>}
              </div>

              <h4>{t.summary}</h4>

              <div className="pair-selector-row">
                <div className="pair-col">
                  <label>DRIVER (Keyboard)</label>
                  <select
                    value={t.pair_driver_id || t.assignee || ''}
                    onChange={(e) => updatePair(t.id, e.target.value, t.pair_navigator_id || '')}
                  >
                    <option value="">Select driver</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.initials})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pair-connector">⇄</div>

                <div className="pair-col">
                  <label>NAVIGATOR (Reviewer)</label>
                  <select
                    value={t.pair_navigator_id || ''}
                    onChange={(e) => updatePair(t.id, t.pair_driver_id || t.assignee || '', e.target.value)}
                  >
                    <option value="">Select navigator</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.initials})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* TDD Acceptance Checklist for this Ticket */}
              {t.acceptance_tests?.length > 0 && (
                <div className="tdd-checklist">
                  <label>TDD ACCEPTANCE CRITERIA</label>
                  {t.acceptance_tests.map((test) => (
                    <div
                      key={test.id}
                      className={`tdd-item ${test.passed ? 'passed' : 'pending'}`}
                      onClick={() => toggleTest(t.id, test.id)}
                    >
                      <input
                        type="checkbox"
                        checked={test.passed}
                        onChange={() => toggleTest(t.id, test.id)}
                      />
                      <span>{test.title}</span>
                      <small className="test-state">{test.passed ? 'PASS' : 'RED'}</small>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Spikes & Refactoring section */}
      <section className="xp-section">
        <div className="section-title-row">
          <div>
            <h3>Spikes & Continuous Refactoring</h3>
            <p>Time-boxed proof-of-concept experiments and continuous code quality improvements.</p>
          </div>
        </div>

        <div className="spikes-grid">
          {data.spikes.concat(data.refactorings).map((item) => (
            <div className="spike-card" key={item.id}>
              <div className="spike-meta">
                <span className={`badge-type type-${item.type?.toLowerCase()}`}>{item.type}</span>
                <span className="pts-pill">{item.points} pts</span>
                {item.jiraKey && <span className="jira-chip">↗ {item.jiraKey}</span>}
              </div>
              <h4>{item.summary}</h4>
              <p>{item.description}</p>
              <div className="spike-assignee">
                <small>Assigned Pair:</small>
                <span>{item.driver_name} & {item.navigator_name}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
