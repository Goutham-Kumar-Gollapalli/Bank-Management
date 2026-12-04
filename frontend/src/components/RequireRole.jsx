import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function RequireRole({ role, children }) {
  const { user, loading, authError } = useAuth()

  if (loading) {
    return <div className="auth-loading" role="status">Checking your session...</div>
  }
  if (authError) {
    return <main className="auth-loading"><div className="notice notice-error" role="alert">{authError}. Check the backend connection, then reload.</div></main>
  }
  if (!user) {
    return <Navigate to={role === 'STAFF' ? '/staff/login' : '/login'} replace />
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'STAFF' ? '/' : '/portal'} replace />
  }
  return children
}

export default RequireRole
