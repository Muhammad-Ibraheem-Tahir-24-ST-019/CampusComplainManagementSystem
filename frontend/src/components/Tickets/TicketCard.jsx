import React from 'react'

const TYPE_COLORS = {
  Story: { border: '#6C63FF', badge: 'badge-story', icon: '📖' },
  Task: { border: '#3B82F6', badge: 'badge-task', icon: '✅' },
  Bug: { border: '#EF4444', badge: 'badge-bug', icon: '🐛' },
  Epic: { border: '#F59E0B', badge: 'badge-epic', icon: '🚀' },
}

const PRIORITY_CLASS = {
  Highest: 'priority-highest',
  High: 'priority-high',
  Medium: 'priority-medium',
  Low: 'priority-low',
  Lowest: 'priority-lowest',
}

const PRIORITY_ICON = {
  Highest: '🔴',
  High: '🟠',
  Medium: '🟡',
  Low: '🟢',
  Lowest: '⚪',
}

const AVATAR_COLORS = ['#6C63FF', '#00D4AA', '#F59E0B', '#EF4444', '#10B981', '#3B82F6']

export default function TicketCard({ ticket, teamMembers = [], onEdit, onDelete, showActions = true }) {
  const typeInfo = TYPE_COLORS[ticket.issue_type] || TYPE_COLORS.Task
  const priorityClass = PRIORITY_CLASS[ticket.priority] || 'priority-medium'
  const priorityIcon = PRIORITY_ICON[ticket.priority] || '🟡'

  const assignee = teamMembers.find((m) => m.id === ticket.assignee_id)
  const avatarColor = assignee
    ? AVATAR_COLORS[teamMembers.indexOf(assignee) % AVATAR_COLORS.length]
    : '#64748B'

  const getInitials = (name = '') =>
    name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div style={{ ...styles.card, borderLeft: `3px solid ${typeInfo.border}` }}>
      {/* Header row */}
      <div style={styles.header}>
        <div style={styles.badges}>
          <span className={`badge ${typeInfo.badge}`}>
            {typeInfo.icon} {ticket.issue_type}
          </span>
          <span className={`priority-badge ${priorityClass}`}>
            {priorityIcon} {ticket.priority}
          </span>
          {ticket.jira_issue_key && (
            <span style={styles.jiraKey}>🔗 {ticket.jira_issue_key}</span>
          )}
        </div>
        {showActions && (
          <div style={styles.actions}>
            <button
              className="btn btn-ghost btn-sm btn-icon"
              onClick={() => onEdit?.(ticket)}
              title="Edit ticket"
            >
              ✏️
            </button>
            <button
              className="btn btn-danger btn-sm btn-icon"
              onClick={() => onDelete?.(ticket.id)}
              title="Delete ticket"
            >
              🗑️
            </button>
          </div>
        )}
      </div>

      {/* Summary */}
      <div style={styles.summary}>{ticket.summary}</div>

      {/* Description */}
      {ticket.description && (
        <div style={styles.description}>{ticket.description}</div>
      )}

      {/* Footer */}
      <div style={styles.footer}>
        {/* Story points */}
        {ticket.story_points && (
          <div style={styles.storyPoints} title="Story Points">
            <span style={styles.spChip}>{ticket.story_points} pts</span>
          </div>
        )}

        {/* Assignee */}
        <div style={styles.assignee}>
          {assignee ? (
            <>
              <div
                className="avatar avatar-sm"
                style={{ background: avatarColor }}
              >
                {getInitials(assignee.name)}
              </div>
              <span style={styles.assigneeName}>{assignee.name}</span>
            </>
          ) : (
            <span style={styles.unassigned}>Unassigned</span>
          )}
        </div>

        {/* Status */}
        <span
          className={`status-badge ${ticket.status === 'pushed' ? 'status-pushed' : 'status-draft'}`}
        >
          {ticket.status === 'pushed' ? '✅ Pushed' : '📝 Draft'}
        </span>
      </div>
    </div>
  )
}

const styles = {
  card: {
    background: 'rgba(26, 26, 46, 0.6)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 10,
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    animation: 'fadeIn 0.3s ease',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  badges: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  jiraKey: {
    fontSize: '0.72rem',
    fontWeight: 600,
    background: 'rgba(108,99,255,0.15)',
    color: '#A5B4FC',
    border: '1px solid rgba(108,99,255,0.3)',
    padding: '2px 8px',
    borderRadius: 4,
    letterSpacing: '0.3px',
  },
  actions: {
    display: 'flex',
    gap: 4,
    flexShrink: 0,
  },
  summary: {
    fontWeight: 600,
    fontSize: '0.9rem',
    color: 'var(--text)',
    lineHeight: 1.4,
  },
  description: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    lineHeight: 1.5,
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
    marginTop: 4,
  },
  storyPoints: {
    display: 'flex',
  },
  spChip: {
    fontSize: '0.72rem',
    fontWeight: 600,
    background: 'rgba(255,255,255,0.08)',
    color: 'var(--text-muted)',
    padding: '2px 8px',
    borderRadius: 10,
    border: '1px solid var(--border)',
  },
  assignee: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  assigneeName: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
  },
  unassigned: {
    fontSize: '0.78rem',
    color: 'var(--text-dim)',
    fontStyle: 'italic',
  },
}
