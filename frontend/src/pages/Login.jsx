import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { bankApi } from '../api'
import { useAuth } from '../context/useAuth'

function Login({ role }) {
  const isStaff = role === 'STAFF'
  const { user, loading, loginCustomer, loginStaff } = useAuth()
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [staffConfigured, setStaffConfigured] = useState(!isStaff)

  useEffect(() => {
    if (isStaff) {
      bankApi.auth.staffStatus()
        .then(setStaffConfigured)
        .catch((requestError) => setError(requestError.message))
    }
  }, [isStaff])

  useEffect(() => {
    if (!loading && user) {
      navigate(user.role === 'STAFF' ? '/' : '/portal', { replace: true })
    }
  }, [loading, user, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const credentials = { phone, password }
      if (isStaff) await loginStaff(credentials)
      else await loginCustomer(credentials)
      navigate(isStaff ? '/' : '/portal', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <Link className="auth-brand" to="/"><span className="brand-mark">N</span><strong>northstar</strong></Link>
      <section className="auth-card">
        <div className="auth-card-heading">
          <span className="modal-kicker">{isStaff ? 'STAFF WORKSPACE' : 'CUSTOMER BANKING'}</span>
          <h1>{isStaff ? 'Staff sign in' : 'Welcome back'}</h1>
          <p>{isStaff ? 'Sign in to manage bank customers and accounts.' : 'Sign in with your registered mobile number.'}</p>
        </div>
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        {isStaff && !staffConfigured && !error && (
          <div className="notice notice-error" role="alert">Staff login is not configured. Set BANK_STAFF_PHONE and BANK_STAFF_PASSWORD on the backend.</div>
        )}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="field">Mobile number<input required autoComplete="username" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91 98765 43210" /></label>
          <label className="field">Password<input required autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /></label>
          <button className="button button-primary auth-submit" type="submit" disabled={submitting || !staffConfigured}>{submitting ? 'Signing in...' : 'Sign in'}</button>
        </form>
        {!isStaff ? (
          <p className="auth-switch">New to Northstar? <Link to="/signup">Create an account</Link></p>
        ) : (
          <p className="auth-switch"><Link to="/login">Customer sign in</Link></p>
        )}
      </section>
      <p className="auth-footnote">Secure session · Never share your password with anyone.</p>
    </main>
  )
}

export default Login
