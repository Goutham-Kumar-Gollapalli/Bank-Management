import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const initialForm = {
  name: '',
  age: '',
  phone: '',
  email: '',
  address: '',
  password: '',
  confirmPassword: '',
}

function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await register({
        name: form.name,
        age: Number(form.age),
        phone: form.phone,
        email: form.email,
        address: form.address,
        password: form.password,
      })
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page auth-page-register">
      <Link className="auth-brand" to="/login"><span className="brand-mark">N</span><strong>northstar</strong></Link>
      <section className="auth-card auth-card-wide">
        <div className="auth-card-heading">
          <span className="modal-kicker">OPEN A CUSTOMER ACCOUNT</span>
          <h1>Join Northstar</h1>
          <p>Register one mobile number and get one savings account.</p>
        </div>
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="field field-wide">Full name<input required maxLength="120" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your full name" /></label>
            <label className="field">Mobile number<input required type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+91 98765 43210" /></label>
            <label className="field">Age<input required type="number" min="0" max="130" value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} placeholder="Your age" /></label>
            <label className="field field-wide">Email address<input required type="email" autoComplete="email" maxLength="254" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
            <label className="field field-wide">Address<input required maxLength="250" autoComplete="street-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Street, city, postal code" /></label>
            <label className="field">Password<input required type="password" autoComplete="new-password" minLength="12" maxLength="72" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 12 characters" /></label>
            <label className="field">Confirm password<input required type="password" autoComplete="new-password" minLength="12" maxLength="72" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} placeholder="Re-enter password" /></label>
          </div>
          <div className="auth-security-note">Your password is stored as a secure hash. Your new savings account starts with a zero balance.</div>
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? 'Creating account...' : 'Create account'}</button>
        </form>
        <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
      <p className="auth-footnote">One customer profile · One registered mobile number · One bank account</p>
    </main>
  )
}

export default Register
