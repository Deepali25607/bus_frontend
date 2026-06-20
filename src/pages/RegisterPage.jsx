import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../auth.jsx'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    gender: 'male',
    dob: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(form)
      navigate('/my-bookings', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Create your account</h2>
        <p className="muted">Sign up to book and manage tickets.</p>

        <label className="field-label">Full name</label>
        <input value={form.name} onChange={(e) => update('name', e.target.value)} />

        <label className="field-label">Email</label>
        <input value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" />

        <label className="field-label">Mobile (10 digits)</label>
        <input value={form.mobile} onChange={(e) => update('mobile', e.target.value)} placeholder="9876543210" />

        <div className="form-row">
          <div className="form-field grow">
            <label>Gender</label>
            <select value={form.gender} onChange={(e) => update('gender', e.target.value)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="form-field grow">
            <label>Date of birth</label>
            <input type="date" value={form.dob} onChange={(e) => update('dob', e.target.value)} />
          </div>
        </div>

        <label className="field-label">Password (min 6 characters)</label>
        <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} />

        {error && <p className="error-banner">{error}</p>}

        <button type="submit" className="btn btn-primary full" disabled={busy}>
          {busy ? 'Creating account…' : 'Sign up'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
        <p className="auth-switch">
          Run a bus service? <Link to="/register-operator">List your business</Link>
        </p>
      </form>
    </div>
  )
}
