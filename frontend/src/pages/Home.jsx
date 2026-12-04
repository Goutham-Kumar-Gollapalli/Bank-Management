import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { bankApi, formatMoney } from '../api'

function Home() {
  const [customers, setCustomers] = useState([])
  const [accounts, setAccounts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([bankApi.customers.list(), bankApi.accounts.list()])
      .then(([customerRows, accountRows]) => {
        setCustomers(customerRows)
        setAccounts(accountRows)
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  const totalBalance = accounts.reduce((total, account) => total + Number(account.balance || 0), 0)
  const recentCustomers = [...customers].slice(-5).reverse()

  return (
    <div className="page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> BANK OPERATIONS</div>
          <h1>Good morning, Alex <span className="wave">✦</span></h1>
          <p className="page-subtitle">A clear view of your customer and account portfolio.</p>
        </div>
        <Link className="button button-primary" to="/customers">
          <span aria-hidden="true">＋</span> Add customer
        </Link>
      </div>

      {error && <div className="notice notice-error" role="alert">{error}. Make sure the Spring Boot API is running on port 8090.</div>}

      <section className="stats-grid" aria-label="Portfolio summary">
        <article className="stat-card">
          <div className="stat-top"><span className="stat-icon stat-icon-blue">◉</span><span className="stat-caption">ALL TIME</span></div>
          <p className="stat-label">Total customers</p>
          <div className="stat-value">{loading || error ? '—' : customers.length.toLocaleString()}</div>
          <div className="stat-foot"><span className="stat-foot-dot" /> Registered customers</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span className="stat-icon stat-icon-teal">▤</span><span className="stat-caption">ALL TIME</span></div>
          <p className="stat-label">Open accounts</p>
          <div className="stat-value">{loading || error ? '—' : accounts.length.toLocaleString()}</div>
          <div className="stat-foot"><span className="stat-foot-dot teal" /> Across your portfolio</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span className="stat-icon stat-icon-gold">₹</span><span className="stat-caption">CURRENT TOTAL</span></div>
          <p className="stat-label">Combined balances</p>
          <div className="stat-value stat-value-currency">{loading || error ? '—' : formatMoney(totalBalance)}</div>
          <div className="stat-foot"><span className="stat-foot-dot gold" /> Total account balances</div>
        </article>
      </section>

      <section className="dashboard-lower">
        <article className="panel recent-panel">
          <div className="panel-heading">
            <div><h2>Recent customers</h2><p>Your latest customer records</p></div>
            <Link className="text-link" to="/customers">View all <span aria-hidden="true">→</span></Link>
          </div>
          {recentCustomers.length ? (
            <div className="recent-list">
              {recentCustomers.map((customer) => (
                <div className="recent-item" key={customer.id}>
                  <span className="customer-avatar">{customer.name?.trim().charAt(0).toUpperCase() || '?'}</span>
                  <span className="recent-copy"><strong>{customer.name}</strong><small>{customer.email}</small></span>
                  <span className="customer-id">ID {String(customer.id).padStart(4, '0')}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-compact">
              <span className="empty-symbol">◉</span>
              <strong>{loading ? 'Loading portfolio...' : error ? 'Customer data unavailable' : 'No customers yet'}</strong>
              {!loading && !error && <Link to="/customers">Create your first customer <span aria-hidden="true">→</span></Link>}
            </div>
          )}
        </article>

        <article className="panel shortcuts-panel">
          <div className="panel-heading">
            <div><h2>Quick actions</h2><p>Get straight to the essentials</p></div>
          </div>
          <Link className="shortcut" to="/customers">
            <span className="shortcut-icon shortcut-blue">◉</span>
            <span><strong>Manage customers</strong><small>Add, edit, and review customer details</small></span>
            <span className="shortcut-arrow" aria-hidden="true">→</span>
          </Link>
          <Link className="shortcut" to="/accounts">
            <span className="shortcut-icon shortcut-teal">▤</span>
            <span><strong>Manage accounts</strong><small>Open, update, and maintain accounts</small></span>
            <span className="shortcut-arrow" aria-hidden="true">→</span>
          </Link>
          <div className="security-note"><span aria-hidden="true">▣</span><span><strong>One place for your portfolio</strong><small>Manage customer profiles and linked accounts.</small></span></div>
        </article>
      </section>
    </div>
  )
}

export default Home
