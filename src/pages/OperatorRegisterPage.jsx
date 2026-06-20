import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../auth.jsx'

export default function OperatorRegisterPage() {
  const { registerOperator } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    operatorName: '',
    name: '',
    email: '',
    mobile: '',
    password: '',
    licenseNumber: '',
    pan: '',
    gstin: '',
    address: '',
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
      await registerOperator(form)
      navigate('/operator', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card auth-card-wide" onSubmit={handleSubmit}>
        <h2>List your business on Bengal Tiger</h2>
        <p className="muted">
          Register as a bus operator. Your application is reviewed by our team before your buses go
          live — usually within a day.
        </p>

        <h4 className="form-subhead">Business details</h4>
        <label className="field-label">Business / operator name</label>
        <input value={form.operatorName} onChange={(e) => update('operatorName', e.target.value)} placeholder="e.g. Sunrise Travels" />

        <div className="form-row">
          <div className="form-field grow">
            <label>Transport license number</label>
            <input value={form.licenseNumber} onChange={(e) => update('licenseNumber', e.target.value)} placeholder="e.g. TN-STA-2024-0192" />
          </div>
          <div className="form-field grow">
            <label>PAN</label>
            <input value={form.pan} onChange={(e) => update('pan', e.target.value.toUpperCase())} placeholder="ABCDE1234F" />
          </div>
        </div>

        <div className="form-row">
          <div className="form-field grow">
            <label>GSTIN (optional)</label>
            <input value={form.gstin} onChange={(e) => update('gstin', e.target.value.toUpperCase())} placeholder="27ABCDE1234F1Z5" />
          </div>
          <div className="form-field grow">
            <label>Business address</label>
            <input value={form.address} onChange={(e) => update('address', e.target.value)} placeholder="City, State" />
          </div>
        </div>

        <h4 className="form-subhead">Login & contact</h4>
        <label className="field-label">Contact person name</label>
        <input value={form.name} onChange={(e) => update('name', e.target.value)} />

        <div className="form-row">
          <div className="form-field grow">
            <label>Email (used to log in)</label>
            <input value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="owner@business.com" />
          </div>
          <div className="form-field grow">
            <label>Mobile (10 digits)</label>
            <input value={form.mobile} onChange={(e) => update('mobile', e.target.value)} placeholder="9876543210" />
          </div>
        </div>

        <label className="field-label">Password (min 6 characters)</label>
        <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} />

        {error && <p className="error-banner">{error}</p>}

        <button type="submit" className="btn btn-primary full" disabled={busy}>
          {busy ? 'Submitting application…' : 'Submit application'}
        </button>

        <p className="auth-switch">
          Booking a ticket instead? <Link to="/register">Create a customer account</Link>
        </p>
      </form>
    </div>
  )
}
