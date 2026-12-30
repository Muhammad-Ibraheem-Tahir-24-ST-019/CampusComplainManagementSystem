import React, { useState, useEffect } from 'react'

const ISSUE_TYPES = ['Story', 'Task', 'Bug', 'Epic']
const PRIORITIES = ['Highest', 'High', 'Medium', 'Low', 'Lowest']
const STORY_POINTS = [1, 2, 3, 5, 8, 13]

export default function TicketEditModal({ ticket, teamMembers = [], onSave, onClose }) {
  const [form, setForm] = useState({
    issue_type: 'Task',
    summary: '',
    description: '',
    priority: 'Medium',
    story_points: 3,
    assignee_id: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (ticket) {
      setForm({
        issue_type: ticket.issue_type || 'Task',
        summary: ticket.summary || '',
        description: ticket.description || '',
        priority: ticket.priority || 'Medium',
        story_points: ticket.story_points || 3,
        assignee_id: ticket.assignee_id || '',
      })
    }
  }, [ticket])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: name === 'story_points' ? Number(value) : value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.summary.trim()) return
    setSaving(true)
    try {
      await onSave({ ...ticket, ...form })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">✏️ Edit Ticket</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Issue Type + Priority row */}
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Issue Type</label>
              <select
                name="issue_type"
                value={form.issue_type}
                onChange={handleChange}
                className="form-select"
              >
                {ISSUE_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Priority</label>
              <select
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className="form-select"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Summary */}
          <div className="form-group">
            <label className="form-label">Summary *</label>
            <input
              type="text"
              name="summary"
              value={form.summary}
              onChange={handleChange}
              className="form-input"
              placeholder="Brief ticket summary"
              required
            />
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="form-textarea"
              placeholder="Detailed description..."
              rows={4}
            />
          </div>

          {/* Story Points + Assignee */}
          <div className="grid-2">
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Story Points</label>
              <select
                name="story_points"
                value={form.story_points}
                onChange={handleChange}
                className="form-select"
              >
                {STORY_POINTS.map((sp) => (
                  <option key={sp} value={sp}>{sp}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Assignee</label>
              <select
                name="assignee_id"
                value={form.assignee_id}
                onChange={handleChange}
                className="form-select"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <><span className="spinner spinner-sm" /> Saving...</>
              ) : (
                '💾 Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
