import { useCallback, useEffect, useMemo, useState } from 'react'
import { bankApi, formatMoney } from '../api'

const blankAccount = { accountNumber: '', accountType: 'SAVINGS', balance: '0.00', status: 'ACTIVE', customerId: '' }

function Accounts() {
  const [accounts, setAccounts] = useState([])
  const [customers, setCustomers] = useState([])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankAccount)
  const [modalOpen, setModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [accountRows, customerRows] = await Promise.all([bankApi.accounts.list(), bankApi.customers.list()])
      setAccounts(accountRows)
      setCustomers(customerRows)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([bankApi.accounts.list(), bankApi.customers.list()])
      .then(([accountRows, customerRows]) => {
        if (active) {
          setAccounts(accountRows)
          setCustomers(customerRows)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filteredAccounts = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) return accounts
    return accounts.filter((account) =>
      [account.accountNumber, account.accountType, account.status, account.customerName]
        .some((value) => String(value || '').toLowerCase().includes(search))
    )
  }, [accounts, query])

  function openCreate() {
    setEditing(null)
    setForm({ ...blankAccount, customerId: customers[0] ? String(customers[0].id) : '' })
    setError('')
    setModalOpen(true)
  }

  function openEdit(account) {
    setEditing(account)
    setForm({
      accountNumber: account.accountNumber,
      accountType: account.accountType,
      balance: String(account.balance),
      status: account.status,
      customerId: String(account.customerId),
    })
    setError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const account = { ...form, balance: Number(form.balance), customerId: Number(form.customerId) }
    try {
      if (editing) {
        await bankApi.accounts.update(editing.id, account)
        setSuccess('Account details updated.')
      } else {
        await bankApi.accounts.create(account)
        setSuccess('Account created successfully.')
      }
      setModalOpen(false)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(account) {
    if (!window.confirm(`Delete account ${account.accountNumber}? This cannot be undone.`)) return
    setError('')
    setSuccess('')
    try {
      await bankApi.accounts.delete(account.id)
      setAccounts((current) => current.filter((entry) => entry.id !== account.id))
      setSuccess('Account deleted.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="page">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> ACCOUNT OPERATIONS</div>
          <h1>Accounts</h1>
          <p className="page-subtitle">Manage account ownership, balances, and status.</p>
        </div>
        <button className="button button-primary" onClick={openCreate} type="button"><span aria-hidden="true">＋</span> Open account</button>
      </div>

      {error && !modalOpen && <div className="notice notice-error" role="alert">{error}</div>}
      {success && <div className="notice notice-success" role="status">{success}<button type="button" aria-label="Dismiss message" onClick={() => setSuccess('')}>×</button></div>}

      <section className="panel directory-panel">
        <div className="directory-toolbar">
          <div className="directory-title"><h2>All accounts</h2><span className="count-pill">{accounts.length}</span></div>
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search accounts" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search accounts..." />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>×</button>}
          </label>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Account</th><th>Customer</th><th>Type</th><th>Balance</th><th>Status</th><th className="actions-heading">Actions</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="table-message" colSpan="6">Loading accounts...</td></tr>
              ) : filteredAccounts.length ? filteredAccounts.map((account) => (
                <tr key={account.id}>
                  <td><div className="account-cell"><span className="account-icon">▤</span><span><strong>{account.accountNumber}</strong><small>Account #{String(account.id).padStart(4, '0')}</small></span></div></td>
                  <td>{account.customerName || '—'}</td>
                  <td><span className="type-label">{account.accountType?.replaceAll('_', ' ')}</span></td>
                  <td className="balance-cell">{formatMoney(account.balance)}</td>
                  <td><span className={`status-pill status-${account.status?.toLowerCase()}`}>{account.status}</span></td>
                  <td><div className="row-actions">
                    <button className="icon-button" type="button" title={`Edit ${account.accountNumber}`} aria-label={`Edit ${account.accountNumber}`} onClick={() => openEdit(account)}>✎</button>
                    <button className="icon-button icon-button-danger" type="button" title={`Delete ${account.accountNumber}`} aria-label={`Delete ${account.accountNumber}`} onClick={() => handleDelete(account)}>⌫</button>
                  </div></td>
                </tr>
              )) : (
                <tr><td className="table-message" colSpan="6">{query ? 'No accounts match your search.' : error ? 'Account records could not be loaded.' : 'No accounts have been opened yet.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span>Showing <strong>{filteredAccounts.length}</strong> of <strong>{accounts.length}</strong> accounts</span><span>Account records</span></div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false) }}>
          <section className="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="account-modal-title">
            <div className="modal-heading">
              <div><span className="modal-kicker">{editing ? 'UPDATE RECORD' : 'NEW RECORD'}</span><h2 id="account-modal-title">{editing ? 'Edit account' : 'Open an account'}</h2><p>Set up the account details and choose its owner.</p></div>
              <button className="modal-close" type="button" onClick={() => setModalOpen(false)} aria-label="Close dialog">×</button>
            </div>
            {error && <div className="notice notice-error" role="alert">{error}</div>}
            {!customers.length && <div className="notice notice-error" role="alert">Add a customer before opening an account.</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <label className="field field-wide">Account number<input autoFocus required maxLength="32" value={form.accountNumber} onChange={(event) => setForm({ ...form, accountNumber: event.target.value })} placeholder="e.g. 0048210092" /></label>
                <label className="field">Account type<select value={form.accountType} onChange={(event) => setForm({ ...form, accountType: event.target.value })}><option value="SAVINGS">Savings</option><option value="CURRENT">Current</option><option value="FIXED_DEPOSIT">Fixed deposit</option></select></label>
                <label className="field">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="ACTIVE">Active</option><option value="BLOCKED">Blocked</option><option value="CLOSED">Closed</option></select></label>
                <label className="field">{editing ? 'Current balance' : 'Opening balance'}<input required type="number" min="0" step="0.01" value={form.balance} readOnly={Boolean(editing)} onChange={(event) => setForm({ ...form, balance: event.target.value })} />{editing && <small className="form-hint">Balances change through completed transfers.</small>}</label>
                <label className="field">Account owner<select required value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}><option value="" disabled>Select a customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.email}</option>)}</select></label>
              </div>
              <div className="modal-actions"><button className="button button-secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving || !customers.length}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Open account'}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default Accounts
