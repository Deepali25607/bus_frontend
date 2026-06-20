import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../auth.jsx'

const roleHome = {
  admin: '/admin',
  operator: '/operator',
  driver: '/driver',
  conductor: '/conductor',
  customer: '/my-bookings',
}

// Which roles may open each protected area (mirrors the route guards in App.jsx).
const ROUTE_ROLES = {
  '/admin': ['admin'],
  '/operator': ['operator', 'admin'],
  '/driver': ['driver', 'admin'],
  '/conductor': ['conductor', 'admin'],
  '/my-bookings': ['customer'],
  '/wallet': ['customer'],
  '/reschedule': ['customer'],
}

// Can this role open the page they were originally heading to?
function canAccess(role, path) {
  const key = Object.keys(ROUTE_ROLES).find((k) => path === k || path.startsWith(k + '/'))
  return !key || ROUTE_ROLES[key].includes(role)
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = await login(identifier, password)
      const from = location.state?.from
      // Only return to the original page if this role is actually allowed there;
      // otherwise send the user to their own home so they don't hit "no access".
      const dest = from && canAccess(user.role, from) ? from : roleHome[user.role] || '/'
      navigate(dest, { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Log in</h2>
        <p className="muted">Welcome back to Bengal Tiger.</p>

        <label className="field-label">Email or mobile</label>
        <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="you@example.com" />

        <label className="field-label">Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

        {error && <p className="error-banner">{error}</p>}

        <button type="submit" className="btn btn-primary full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>

        <p className="auth-switch">
          New here? <Link to="/register">Create an account</Link> · <Link to="/register-operator">List your business</Link>
        </p>

        <div className="demo-creds">
          <strong>Demo logins</strong>
          <span>👤 Customer: ravi@test.com / customer123</span>
          <span>🚌 Operator: vrl@op.com / operator123</span>
          <span>🧑‍✈️ Driver: vrl.driver@bt.com / driver123</span>
          <span>🎫 Conductor: vrl.cond@bt.com / conductor123</span>
          <span>🛡️ Admin: admin@bengaltiger.com / admin123</span>
        </div>
      </form>
    </div>
  )
}
