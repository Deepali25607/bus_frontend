import { useEffect, useState, useCallback } from 'react'
import { listStaff, createStaff, updateStaff, deleteStaff } from '../api.js'

const roleLabel = (r) => (r === 'conductor' ? 'Conductor' : 'Driver')

export default function StaffManagement({ operator, isAdmin, options }) {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // staff object, {} for new, or null
  const [busyId, setBusyId] = useState('')

  const permCatalog = options.staffPermissions || { driver: [], conductor: [] }
  const roles = options.staffRoles || ['driver', 'conductor']

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    listStaff(operator)
      .then((d) => setStaff(d.staff))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [operator])

  useEffect(() => {
    load()
  }, [load])

  // Admin must pick a single operator before they can add staff.
  const canAdd = !isAdmin || !!operator

  async function toggleActive(s) {
    setBusyId(s.id)
    setError('')
    try {
      await updateStaff(s.id, { active: !s.active }, operator)
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId('')
    }
  }

  async function remove(s) {
    if (!window.confirm(`Remove ${s.name}? Their login will stop working immediately.`)) return
    setBusyId(s.id)
    setError('')
    try {
      await deleteStaff(s.id, operator)
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId('')
    }
  }

  if (loading) return <p>Loading staff…</p>

  if (editing) {
    return (
      <StaffForm
        staff={editing.id ? editing : null}
        roles={roles}
        permCatalog={permCatalog}
        operator={operator}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null)
          load()
        }}
      />
    )
  }

  return (
    <div>
      <div className="list-head">
        <p className="muted">
          {staff.length} staff account{staff.length === 1 ? '' : 's'}
          {operator ? ` for ${operator}` : ' across all operators'}. A default Driver and Conductor
          are created automatically when an operator is approved.
        </p>
        {canAdd && (
          <button className="btn btn-primary small-btn" onClick={() => setEditing({})}>
            ＋ Add staff
          </button>
        )}
      </div>

      {error && <p className="error-banner">{error}</p>}
      {isAdmin && !operator && (
        <p className="muted small">Filter to a single operator above to add new staff.</p>
      )}

      {staff.length === 0 ? (
        <div className="empty">
          <p>No staff accounts yet.</p>
        </div>
      ) : (
        <div className="staff-list">
          {staff.map((s) => {
            const labels = (permCatalog[s.role] || []).filter((p) => s.permissions.includes(p.key))
            return (
              <div key={s.id} className={`staff-card ${s.active ? '' : 'inactive'}`}>
                <div className="staff-main">
                  <div className="staff-id">
                    <div className="staff-name-row">
                      <strong>{s.name}</strong>
                      <span className={`role-badge ${s.role}`}>{roleLabel(s.role)}</span>
                      <span className={`status-chip ${s.active ? 'active' : 'rejected'}`}>
                        {s.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="muted small">
                      Login: {s.email}
                      {s.mobile ? ` · ${s.mobile}` : ''}
                      {s.tempPassword && (
                        <> · Temp password: <code className="temp-pass">{s.tempPassword}</code></>
                      )}
                    </div>
                    <div className="staff-perms">
                      {labels.length ? (
                        labels.map((p) => (
                          <span key={p.key} className="perm-chip">{p.label}</span>
                        ))
                      ) : (
                        <span className="muted small">No permissions granted</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="staff-actions">
                  <button className="btn btn-outline small-btn" onClick={() => setEditing(s)} disabled={busyId === s.id}>
                    Edit
                  </button>
                  <button
                    className={`btn small-btn ${s.active ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => toggleActive(s)}
                    disabled={busyId === s.id}
                  >
                    {s.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button className="btn btn-danger small-btn" onClick={() => remove(s)} disabled={busyId === s.id}>
                    Remove
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function StaffForm({ staff, roles, permCatalog, operator, onCancel, onSaved }) {
  const isEdit = !!staff
  const [role, setRole] = useState(staff?.role || roles[0] || 'driver')
  const [name, setName] = useState(staff?.name || '')
  const [email, setEmail] = useState(staff?.email || '')
  const [mobile, setMobile] = useState(staff?.mobile || '')
  const [password, setPassword] = useState('')
  const [perms, setPerms] = useState(
    staff?.permissions || (permCatalog[staff?.role || roles[0] || 'driver'] || []).map((p) => p.key),
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const catalog = permCatalog[role] || []

  function changeRole(next) {
    setRole(next)
    // Default to all permissions of the newly selected role.
    setPerms((permCatalog[next] || []).map((p) => p.key))
  }

  function togglePerm(key) {
    setPerms((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) return setError('Name is required.')
    if (!isEdit && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email.')
    setSaving(true)
    try {
      if (isEdit) {
        await updateStaff(
          staff.id,
          { name, mobile, role, permissions: perms, ...(password ? { password } : {}) },
          operator,
        )
      } else {
        await createStaff({ role, name, email, mobile, permissions: perms, ...(password ? { password } : {}) }, operator)
      }
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="add-bus-form" onSubmit={handleSubmit}>
      <h2 className="form-title">{isEdit ? `Edit ${staff.name}` : 'Add staff member'}</h2>

      <div className="form-section">
        <h3>Account details</h3>
        <div className="form-row">
          <div className="form-field">
            <label>Role</label>
            <select value={role} onChange={(e) => changeRole(e.target.value)}>
              {roles.map((r) => (
                <option key={r} value={r}>{roleLabel(r)}</option>
              ))}
            </select>
          </div>
          <div className="form-field grow">
            <label>Full name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Suresh Kumar" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-field grow">
            <label>Email (login ID)</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              readOnly={isEdit}
              placeholder="driver@operator.com"
            />
            {isEdit && <span className="muted small">Email is the login ID and can't be changed.</span>}
          </div>
          <div className="form-field grow">
            <label>Mobile (optional)</label>
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="10-digit number" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-field grow">
            <label>{isEdit ? 'Reset password (optional)' : 'Password (optional)'}</label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isEdit ? 'Leave blank to keep current' : 'Leave blank to auto-generate'}
            />
            <span className="muted small">
              {isEdit
                ? 'Enter a new password to reset it (min 6 characters).'
                : 'Blank generates a temporary password the staff can change later.'}
            </span>
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Permissions / role-based access</h3>
        <p className="muted small">Tick the actions this {roleLabel(role).toLowerCase()} is allowed to perform.</p>
        <div className="amenity-checks">
          {catalog.map((p) => (
            <label key={p.key} className={`amenity-check ${perms.includes(p.key) ? 'active' : ''}`}>
              <input type="checkbox" checked={perms.includes(p.key)} onChange={() => togglePerm(p.key)} />
              {p.label}
            </label>
          ))}
        </div>
      </div>

      {error && <p className="error-banner">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create staff account'}
        </button>
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  )
}
