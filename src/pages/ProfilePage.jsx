import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../auth.jsx'
import { changePassword, getMyPassengers, addMyPassenger, deleteMyPassenger } from '../api.js'

export default function ProfilePage() {
  const { user, saveProfile } = useAuth()

  return (
    <div className="container profile-page">
      <h2>My Account</h2>
      <p className="muted">
        {user.email} · <span className="role-badge">{user.role}</span>
        {user.operatorName ? ` · ${user.operatorName}` : ''}
      </p>

      <div className="profile-grid">
        <ProfileForm user={user} saveProfile={saveProfile} />
        <PasswordForm />
      </div>

      <SavedTravellers />
    </div>
  )
}

function SavedTravellers() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', age: '', gender: 'male' })
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getMyPassengers()
      .then((d) => setList(d.passengers))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function add(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      await addMyPassenger({ name: form.name, age: form.age, gender: form.gender })
      setForm({ name: '', age: '', gender: 'male' })
      setMsg('Traveller saved.')
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(id) {
    await deleteMyPassenger(id)
    load()
  }

  return (
    <div className="panel saved-travellers">
      <h3>Saved travellers</h3>
      <p className="muted small">Save people you often book for — they'll be one tap to fill at checkout (up to 10).</p>

      {loading ? (
        <p>Loading…</p>
      ) : list.length === 0 ? (
        <p className="muted">No saved travellers yet.</p>
      ) : (
        <div className="traveller-list">
          {list.map((t) => (
            <div key={t.id} className="traveller-chip">
              <span>
                <strong>{t.name}</strong> · {t.age} · <span className="cap">{t.gender}</span>
              </span>
              <button className="link-btn" onClick={() => remove(t.id)}>Remove</button>
            </div>
          ))}
        </div>
      )}

      <form className="traveller-add form-row" onSubmit={add}>
        <div className="form-field grow">
          <label>Name</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="form-field">
          <label>Age</label>
          <input type="number" min="1" max="120" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
        </div>
        <div className="form-field">
          <label>Gender</label>
          <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary">Add</button>
      </form>
      {error && <p className="error-banner">{error}</p>}
      {msg && <p className="success-msg">{msg}</p>}
    </div>
  )
}

function ProfileForm({ user, saveProfile }) {
  const [form, setForm] = useState({
    name: user.name || '',
    mobile: user.mobile || '',
    gender: user.gender || '',
    dob: user.dob || '',
  })
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (f, v) => setForm((s) => ({ ...s, [f]: v }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    setBusy(true)
    try {
      await saveProfile(form)
      setMsg('Profile updated.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h3>Profile details</h3>

      <div className="form-field">
        <label>Email (cannot be changed)</label>
        <input value={user.email} readOnly />
      </div>
      <div className="form-field">
        <label>Full name</label>
        <input value={form.name} onChange={(e) => update('name', e.target.value)} />
      </div>
      <div className="form-field">
        <label>Mobile (10 digits)</label>
        <input value={form.mobile} onChange={(e) => update('mobile', e.target.value)} placeholder="9876543210" />
      </div>
      <div className="form-row">
        <div className="form-field grow">
          <label>Gender</label>
          <select value={form.gender} onChange={(e) => update('gender', e.target.value)}>
            <option value="">Prefer not to say</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="form-field grow">
          <label>Date of birth</label>
          <input type="date" value={form.dob || ''} onChange={(e) => update('dob', e.target.value)} />
        </div>
      </div>

      {error && <p className="error-banner">{error}</p>}
      {msg && <p className="success-msg">{msg}</p>}

      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}

function PasswordForm() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (f, v) => setForm((s) => ({ ...s, [f]: v }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    if (form.newPassword !== form.confirm) {
      setError('New password and confirmation do not match.')
      return
    }
    setBusy(true)
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword })
      setMsg('Password changed. Use it next time you log in.')
      setForm({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h3>Change password</h3>

      <div className="form-field">
        <label>Current password</label>
        <input type="password" value={form.currentPassword} onChange={(e) => update('currentPassword', e.target.value)} />
      </div>
      <div className="form-field">
        <label>New password (min 6 characters)</label>
        <input type="password" value={form.newPassword} onChange={(e) => update('newPassword', e.target.value)} />
      </div>
      <div className="form-field">
        <label>Confirm new password</label>
        <input type="password" value={form.confirm} onChange={(e) => update('confirm', e.target.value)} />
      </div>

      {error && <p className="error-banner">{error}</p>}
      {msg && <p className="success-msg">{msg}</p>}

      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Updating…' : 'Update password'}
      </button>
    </form>
  )
}
