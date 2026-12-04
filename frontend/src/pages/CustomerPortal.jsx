import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { bankApi, formatMoney } from '../api'
import { useAuth } from '../context/useAuth'

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function CustomerPortal() {
  const { user, refreshUser, logout } = useAuth()
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [recipientPhone, setRecipientPhone] = useState('')
  const [recipient, setRecipient] = useState(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    bankApi.transactions.list()
      .then((rows) => { if (active) setTransactions(rows) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const visibleTransactions = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return transactions
    return transactions.filter((transaction) =>
      [transaction.reference, transaction.senderName, transaction.recipientName, transaction.note]
        .some((value) => String(value || '').toLowerCase().includes(query))
    )
  }, [transactions, search])

  async function handleRecipientLookup(event) {
    event.preventDefault()
    setLookingUp(true)
    setRecipient(null)
    setError('')
    setSuccess('')
    try {
      const found = await bankApi.transactions.findRecipient(recipientPhone.trim())
      setRecipient(found)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLookingUp(false)
    }
  }

  async function handleTransfer(event) {
    event.preventDefault()
    if (!recipient) {
      setError('Look up and confirm the recipient before sending money.')
      return
    }
    setSending(true)
    setError('')
    setSuccess('')
    try {
      const transfer = await bankApi.transactions.transfer({
        recipientPhone: recipientPhone.trim(),
        amount: Number(amount),
        note: note.trim() || null,
      })
      setTransactions((current) => [transfer, ...current])
      setSuccess(`Transfer sent to ${transfer.recipientName}. Reference: ${transfer.reference}`)
      setRecipientPhone('')
      setRecipient(null)
      setAmount('')
      setNote('')
      await refreshUser()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSending(false)
    }
  }

  async function handleLogout() {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="customer-portal">
      <header className="portal-header">
        <Link className="auth-brand" to="/portal"><span className="brand-mark">N</span><strong>northstar</strong></Link>
        <div className="portal-user">
          <div className="portal-user-copy"><strong>{user?.name}</strong><small>Personal banking</small></div>
          <span className="profile-avatar">{user?.name?.trim().charAt(0).toUpperCase() || 'U'}</span>
          <button className="button button-secondary portal-logout" type="button" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <main className="portal-main">
        <div className="portal-welcome">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR BANKING</div>
            <h1>Hello, {user?.name?.split(' ')[0]}</h1>
            <p className="page-subtitle">Your personal account overview and transfers.</p>
          </div>
          <span className="portal-secure"><span aria-hidden="true">▣</span> Private customer session</span>
        </div>

        {error && <div className="notice notice-error" role="alert">{error}</div>}
        {success && <div className="notice notice-success" role="status">{success}<button type="button" aria-label="Dismiss message" onClick={() => setSuccess('')}>×</button></div>}

        <section className="portal-account-card">
          <div className="portal-account-top">
            <span className="portal-account-label">AVAILABLE ACCOUNT BALANCE</span>
            <span className="portal-account-type">{user?.accountType?.replaceAll('_', ' ')} ACCOUNT</span>
          </div>
          <div className="portal-balance">{formatMoney(user?.balance)}</div>
          <div className="portal-account-bottom"><span>Account ending in {user?.maskedAccountNumber?.slice(-4)}</span><span>{user?.phone}</span></div>
        </section>

        <section className="portal-content-grid">
          <article className="panel portal-transfer-card">
            <div className="panel-heading">
              <div><h2>Send money</h2><p>Transfer to another registered Northstar customer.</p></div>
              <span className="shortcut-icon shortcut-blue">⇄</span>
            </div>
            <form className="portal-transfer-form" onSubmit={handleTransfer}>
              <div className="recipient-lookup-row">
                <label className="field">Recipient mobile number<input required type="tel" value={recipientPhone} onChange={(event) => { setRecipientPhone(event.target.value); setRecipient(null); setError('') }} placeholder="+91 98765 43210" /></label>
                <button className="button button-secondary recipient-find-button" type="button" disabled={!recipientPhone.trim() || lookingUp} onClick={handleRecipientLookup}>{lookingUp ? 'Checking...' : 'Find recipient'}</button>
              </div>

              {recipient && (
                <div className="recipient-confirmation">
                  <span className="recipient-avatar">{recipient.name?.trim().charAt(0).toUpperCase() || '?'}</span>
                  <span><strong>{recipient.name}</strong><small>{recipient.maskedPhone} · {recipient.accountType?.replaceAll('_', ' ')} · {recipient.maskedAccountNumber}</small></span>
                  <span className="recipient-verified">✓ Confirmed</span>
                </div>
              )}

              <label className="field">Amount (INR)<span className="amount-input-wrap"><span>₹</span><input required type="number" min="0.01" step="0.01" max={user?.balance} value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></span></label>
              <label className="field">Payment note <span className="optional-label">Optional</span><input maxLength="140" value={note} onChange={(event) => setNote(event.target.value)} placeholder="What is this transfer for?" /></label>
              <button className="button button-primary auth-submit" type="submit" disabled={sending || !recipient || !amount}>{sending ? 'Sending securely...' : 'Review and send'}</button>
              <p className="transfer-form-footnote">The transfer is checked against your available balance before it is processed.</p>
            </form>
          </article>

          <article className="panel portal-profile-card">
            <div className="panel-heading"><div><h2>Account details</h2><p>Your registered information</p></div></div>
            <div className="profile-detail-list">
              <div><span>Account holder</span><strong>{user?.name}</strong></div>
              <div><span>Registered mobile</span><strong>{user?.phone}</strong></div>
              <div><span>Email address</span><strong>{user?.email}</strong></div>
              <div><span>Account number</span><strong>{user?.maskedAccountNumber}</strong></div>
              <div><span>Account status</span><strong><span className="status-pill status-active">Active</span></strong></div>
            </div>
            <div className="portal-help"><span aria-hidden="true">◇</span><span><strong>Keep your account safe</strong><small>Never share your password or approve a transfer you did not initiate.</small></span></div>
          </article>
        </section>

        <section className="panel directory-panel portal-history">
          <div className="directory-toolbar">
            <div className="directory-title"><h2>Recent activity</h2><span className="count-pill">{transactions.length}</span></div>
            <label className="search-box"><span aria-hidden="true">⌕</span><input aria-label="Search transaction history" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search transfers..." /></label>
          </div>
          <div className="table-scroll">
            <table className="data-table transaction-table">
              <thead><tr><th>Activity</th><th>Reference</th><th>Account</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {loading ? <tr><td className="table-message" colSpan="6">Loading your transactions...</td></tr>
                  : visibleTransactions.length ? visibleTransactions.map((transaction) => {
                    const sent = transaction.direction === 'SENT'
                    const counterparty = sent ? transaction.recipientName : transaction.senderName
                    const account = sent ? transaction.recipientAccountNumber : transaction.senderAccountNumber
                    return (
                      <tr key={transaction.id}>
                        <td><div className="transaction-person"><strong>{sent ? 'Sent to' : 'Received from'} {counterparty}</strong><small>{transaction.note || 'Internal bank transfer'}</small></div></td>
                        <td><span className="transaction-reference">{transaction.reference?.slice(0, 8).toUpperCase()}</span></td>
                        <td>{account}</td>
                        <td className={sent ? 'amount-debit' : 'amount-credit'}>{sent ? '−' : '+'}{formatMoney(transaction.amount)}</td>
                        <td><span className="status-pill status-active">{transaction.status?.toLowerCase()}</span></td>
                        <td>{formatDate(transaction.createdAt)}</td>
                      </tr>
                    )
                  }) : <tr><td className="table-message" colSpan="6">{search ? 'No transfers match your search.' : 'Your transfer history will appear here.'}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="table-footer"><span>Showing <strong>{visibleTransactions.length}</strong> of <strong>{transactions.length}</strong> transactions</span><span>Account activity</span></div>
        </section>
      </main>
      <footer className="portal-footer">Northstar Bank · Customer banking portal</footer>
    </div>
  )
}

export default CustomerPortal
