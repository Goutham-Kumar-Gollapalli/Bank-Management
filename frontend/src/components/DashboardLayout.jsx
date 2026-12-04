import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import './DashboardLayout.css'

const navigation = [
  { to: '/', label: 'Overview', icon: '⌂', end: true },
  { to: '/customers', label: 'Customers', icon: '◉' },
  { to: '/accounts', label: 'Accounts', icon: '▤' },
  { to: '/transactions', label: 'Transfers', icon: '⇄' },
]

function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    try {
      await logout()
      navigate('/staff/login', { replace: true })
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/" aria-label="Northstar Bank home">
          <span className="brand-mark">N</span>
          <span>
            <strong>northstar</strong>
            <small>BUSINESS BANKING</small>
          </span>
        </NavLink>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}
            >
              <span className="side-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-support">
            <span className="support-dot" />
            <span><strong>Customer operations</strong><small>Accounts and profile records</small></span>
          </div>
          <div className="profile">
            <span className="profile-avatar">{user?.name?.charAt(0) || 'S'}</span>
            <span className="profile-copy"><strong>{user?.name || 'Staff'}</strong><small>Administrator</small></span>
            <button className="profile-menu" type="button" aria-label="Sign out" title="Sign out" onClick={handleLogout}>↪</button>
          </div>
        </div>
      </aside>

      <div className="main-column">
        {logoutError && <div className="staff-logout-error" role="alert">{logoutError}</div>}
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>Bank management</strong></div>
          <div className="topbar-right">
            <span className="secure-label"><span aria-hidden="true">▣</span> Operations workspace</span>
            <span className="topbar-divider" />
            <span className="topbar-date">{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date())}</span>
          </div>
        </header>
        <main className="main-content"><Outlet /></main>
      </div>
    </div>
  )
}

export default DashboardLayout
