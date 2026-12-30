import React from 'react'

export default function StatCard({ icon, title, value, subtitle, color = 'var(--primary)' }) {
  return (
    <div className="card card-sm" style={styles.card}>
      <div style={{ ...styles.iconWrap, background: `${color}22`, border: `1px solid ${color}44` }}>
        <span style={styles.icon}>{icon}</span>
      </div>
      <div style={styles.body}>
        <div style={styles.title}>{title}</div>
        <div style={{ ...styles.value, color }}>{value}</div>
        {subtitle && <div style={styles.subtitle}>{subtitle}</div>}
      </div>
    </div>
  )
}

const styles = {
  card: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '20px 20px',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    cursor: 'default',
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  icon: {
    fontSize: '1.4rem',
  },
  body: {
    minWidth: 0,
  },
  title: {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: 4,
  },
  value: {
    fontSize: '1.6rem',
    fontWeight: 700,
    lineHeight: 1.2,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: '0.75rem',
    color: 'var(--text-dim)',
  },
}
