import { useEffect, useMemo, useState } from 'react'
import { bankApi, formatMoney } from '../api'

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    bankApi.transactions.list()
      .then((rows) => { if (active) setTransactions(rows) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const filteredTransactions = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) return transactions
    return transactions.filter((transaction) =>
      [
        transaction.reference,
        transaction.senderName,
        transaction.senderPhone,
        transaction.recipientName,
        transaction.recipientPhone,
        transaction.note,
      ].some((value) => String(value || '').toLowerCase().includes(search))
    )
  }, [transactions, query])

  const totalTransferred = transactions.reduce(
    (total, transaction) => total + Number(transaction.amount || 0),
    0
  )

  return (
    <div className="page">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> BANK TRANSFERS</div>
          <h1>Transactions</h1>
          <p className="page-subtitle">Review customer transfers and their processing status.</p>
        </div>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}

      <section className="stats-grid transaction-stats" aria-label="Transaction summary">
        <article className="stat-card">
          <div className="stat-top"><span className="stat-icon stat-icon-blue">⇄</span><span className="stat-caption">ALL TIME</span></div>
          <p className="stat-label">Completed transfers</p>
          <div className="stat-value">{loading || error ? '—' : transactions.length.toLocaleString()}</div>
          <div className="stat-foot"><span className="stat-foot-dot" /> Successful internal transfers</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span className="stat-icon stat-icon-teal">₹</span><span className="stat-caption">ALL TIME</span></div>
          <p className="stat-label">Total transferred</p>
          <div className="stat-value stat-value-currency">{loading || error ? '—' : formatMoney(totalTransferred)}</div>
          <div className="stat-foot"><span className="stat-foot-dot teal" /> Value moved between customers</div>
        </article>
        <article className="stat-card transfer-info-card">
          <div className="stat-top"><span className="stat-icon stat-icon-gold">◇</span><span className="stat-caption">TRANSFER TYPE</span></div>
          <p className="stat-label">Internal transfers</p>
          <div className="transfer-info-value">Within Northstar</div>
          <div className="stat-foot"><span className="stat-foot-dot gold" /> Initiated by signed-in customers</div>
        </article>
      </section>

      <section className="panel directory-panel">
        <div className="directory-toolbar">
          <div className="directory-title"><h2>Transfer history</h2><span className="count-pill">{transactions.length}</span></div>
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search transfer history" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or reference..." />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>×</button>}
          </label>
        </div>
        <div className="table-scroll">
          <table className="data-table transaction-table">
            <thead><tr><th>Reference</th><th>From customer</th><th>To customer</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {loading ? <tr><td className="table-message" colSpan="6">Loading transaction history...</td></tr>
                : filteredTransactions.length ? filteredTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td><span className="transaction-reference">{transaction.reference?.slice(0, 8).toUpperCase()}</span></td>
                    <td><div className="transaction-person"><strong>{transaction.senderName}</strong><small>{transaction.senderPhone} · {transaction.senderAccountNumber}</small></div></td>
                    <td><div className="transaction-person"><strong>{transaction.recipientName}</strong><small>{transaction.recipientPhone} · {transaction.recipientAccountNumber}</small></div></td>
                    <td className="balance-cell">{formatMoney(transaction.amount)}</td>
                    <td><span className="status-pill status-active">{transaction.status?.toLowerCase()}</span></td>
                    <td>{formatDate(transaction.createdAt)}</td>
                  </tr>
                )) : <tr><td className="table-message" colSpan="6">{query ? 'No transfers match your search.' : error ? 'Transfer history could not be loaded.' : 'No transfers have been made yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span>Showing <strong>{filteredTransactions.length}</strong> of <strong>{transactions.length}</strong> transfers</span><span>Staff view · Internal transfers only</span></div>
      </section>
    </div>
  )
}

export default Transactions
