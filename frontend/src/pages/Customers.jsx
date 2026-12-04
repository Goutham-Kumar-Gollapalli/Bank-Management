import { useCallback, useEffect, useMemo, useState } from 'react'
import { bankApi } from '../api'

const blankCustomer = { name: '', age: '', phone: '', email: '', address: '' }

function dateLabel(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date)
}

function Customers() {
  const [customers, setCustomers] = useState([])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankCustomer)
  const [modalOpen, setModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadCustomers = useCallback(async () => {
    try {
      setCustomers(await bankApi.customers.list())
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    bankApi.customers.list()
      .then((rows) => {
        if (active) {
          setCustomers(rows)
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

  const filteredCustomers = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) return customers
    return customers.filter((customer) =>
      [customer.name, customer.email, customer.phone, customer.address]
        .some((value) => value?.toLowerCase().includes(search))
    )
  }, [customers, query])

  function openCreate() {
    setEditing(null)
    setForm(blankCustomer)
    setError('')
    setModalOpen(true)
  }

  function openEdit(customer) {
    setEditing(customer)
    setForm({
      name: customer.name || '',
      age: customer.age ?? '',
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
    })
    setError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const customer = { ...form, age: Number(form.age) }
    try {
      if (editing) {
        await bankApi.customers.update(editing.id, customer)
        setSuccess('Customer details updated.')
      } else {
        await bankApi.customers.create(customer)
        setSuccess('Customer added successfully.')
      }
      setModalOpen(false)
      await loadCustomers()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(customer) {
    if (!window.confirm(`Delete ${customer.name}? This cannot be undone.`)) return
    setError('')
    setSuccess('')
    try {
      await bankApi.customers.delete(customer.id)
      setCustomers((current) => current.filter((entry) => entry.id !== customer.id))
      setSuccess('Customer deleted.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="page">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> CUSTOMER DIRECTORY</div>
          <h1>Customers</h1>
          <p className="page-subtitle">Keep customer information accurate and up to date.</p>
        </div>
        <button className="button button-primary" onClick={openCreate} type="button"><span aria-hidden="true">＋</span> Add customer</button>
      </div>

      {error && !modalOpen && <div className="notice notice-error" role="alert">{error}</div>}
      {success && <div className="notice notice-success" role="status">{success}<button type="button" aria-label="Dismiss message" onClick={() => setSuccess('')}>×</button></div>}

      <section className="panel directory-panel">
        <div className="directory-toolbar">
          <div className="directory-title"><h2>All customers</h2><span className="count-pill">{customers.length}</span></div>
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search customers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search customers..." />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>×</button>}
          </label>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Customer</th><th>Phone</th><th>Address</th><th>Joined</th><th className="actions-heading">Actions</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="table-message" colSpan="5">Loading customers...</td></tr>
              ) : filteredCustomers.length ? filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <div className="table-person">
                      <span className="customer-avatar">{customer.name?.trim().charAt(0).toUpperCase() || '?'}</span>
                      <span><strong>{customer.name}</strong><small>{customer.email}</small></span>
                    </div>
                  </td>
                  <td>{customer.phone || '—'}</td>
                  <td className="address-cell">{customer.address || '—'}</td>
                  <td>{dateLabel(customer.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button className="icon-button" type="button" title={`Edit ${customer.name}`} aria-label={`Edit ${customer.name}`} onClick={() => openEdit(customer)}>✎</button>
                      <button className="icon-button icon-button-danger" type="button" title={`Delete ${customer.name}`} aria-label={`Delete ${customer.name}`} onClick={() => handleDelete(customer)}>⌫</button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td className="table-message" colSpan="5">{query ? 'No customers match your search.' : error ? 'Customer records could not be loaded.' : 'No customers have been added yet.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span>Showing <strong>{filteredCustomers.length}</strong> of <strong>{customers.length}</strong> customers</span><span>Customer records</span></div>
      </section>

      {modalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false) }}>
          <section className="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-modal-title">
            <div className="modal-heading">
              <div><span className="modal-kicker">{editing ? 'UPDATE RECORD' : 'NEW RECORD'}</span><h2 id="customer-modal-title">{editing ? 'Edit customer' : 'Add a customer'}</h2><p>Enter the customer’s contact and profile details.</p></div>
              <button className="modal-close" type="button" onClick={() => setModalOpen(false)} aria-label="Close dialog">×</button>
            </div>
            {error && <div className="notice notice-error" role="alert">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <label className="field field-wide">Full name<input autoFocus required maxLength="120" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Maya Patel" /></label>
                <label className="field">Email address<input required type="email" maxLength="254" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="maya@example.com" /></label>
                <label className="field">Phone number<input required type="tel" maxLength="30" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+91 98765 43210" /></label>
                <label className="field">Age<input required type="number" min="0" max="130" value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} placeholder="e.g. 32" /></label>
                <label className="field field-wide">Address<input required maxLength="250" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Street, city, postal code" /></label>
              </div>
              <div className="modal-actions"><button className="button button-secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Add customer'}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default Customers
