import React from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import Toast from '../Toast'
import { useAuth } from '../../contexts/AuthContext'

export default function AppLayout() {
  const { user } = useAuth()
  const location = useLocation()

  const getPageTitle = () => {
    const path = location.pathname
    if (path === '/') return 'Overview'
    if (path === '/board') return 'Scrum Board'
    if (path === '/backlog') return 'Backlog & Sprints'
    if (path === '/fdd') return 'FDD Parking Lot'
    if (path === '/xp') return 'XP & Pair Programming'
    if (path === '/meetings/new') return 'New Meeting'
    if (path.startsWith('/meetings/')) return 'Meeting Detail'
    if (path === '/admin') return 'Admin portal'
    if (path === '/settings') return 'Settings'
    return 'Agile Workspace'
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" end className="brand">
          <span className="brand-icon">✳</span>
          <span>
            meeting<span className="brand-accent">to</span>jira
            <small>AGILE MEETINGS, ACTIONABLE</small>
          </span>
        </NavLink>

        <div className="workspace-label">CORE WORKFLOW</div>
        <nav className="main-nav">
          <NavLink to="/" end>
            <span>◫</span> Overview
          </NavLink>
          <NavLink to="/meetings/new">
            <span>＋</span> New meeting <i>↗</i>
          </NavLink>
        </nav>

        <div className="workspace-label">AGILE METHODOLOGIES</div>
        <nav className="main-nav">
          <NavLink to="/board">
            <span>◈</span> Scrum Board
          </NavLink>
          <NavLink to="/backlog">
            <span>◷</span> Backlog & Sprints
          </NavLink>
          <NavLink to="/fdd">
            <span>♙</span> FDD Parking Lot
          </NavLink>
          <NavLink to="/xp">
            <span>⇄</span> XP & Pairing
          </NavLink>
        </nav>

        {import.meta.env.MODE !== 'hosted' && <nav className="main-nav"><NavLink to="/admin"><span>◉</span> Admin portal</NavLink></nav>}
        <div className="sidebar-bottom">
          <div className="jira-project">
            <span className="jira-logo">↗</span>
            <div>
              <small>CONNECTED JIRA</small>
              <b>MeetingToJira</b>
              <span>
                <i /> MTJ Project
              </span>
            </div>
          </div>
          <NavLink className="settings-link" to="/settings">
            <span>⚙</span> Settings
          </NavLink>
          <div className="profile-row">
            <span className="profile-avatar">
              {user?.name?.split(' ').map((x) => x[0]).join('').slice(0, 2)}
            </span>
            <span>
              <b>{user?.name || 'Demo manager'}</b>
              <small>{user?.email || 'manager@demo.com'}</small>
            </span>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div>
            <span className="crumb-muted">Workspace</span>
            <span className="crumb-sep">/</span>
            <span>{getPageTitle()}</span>
          </div>
          <div className="top-right">
            <span className="methodology-pill">Scrum · FDD · XP Enabled</span>
            <span className="today-dot" /> Demo workspace
          </div>
        </header>
        <div className="content-wrap">
          <Outlet />
          <Toast />
        </div>
      </div>
    </div>
  )
}
