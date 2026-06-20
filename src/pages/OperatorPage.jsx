import { useEffect, useState, useCallback } from 'react'
import {
  getCities,
  getOperatorOptions,
  listOperatorBuses,
  addOperatorBus,
  updateOperatorBus,
  deleteOperatorBus,
  getManifest,
  getOperatorDashboard,
  getOperatorReviewList,
  replyToReview,
  addCity,
} from '../api.js'
import { useAuth } from '../auth.jsx'
import { downloadCsv } from '../export.js'
import StaffManagement from './StaffManagement.jsx'

const rupee = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

export default function OperatorPage() {
  const { user } = useAuth()
  const isAdmin = user.role === 'admin'
  const [options, setOptions] = useState(null)
  const [cities, setCities] = useState([])
  const [adminScope, setAdminScope] = useState('') // admin can filter by operator
  const [tab, setTab] = useState('dashboard')
  const [editingBus, setEditingBus] = useState(null) // bus being edited, if any
  const [error, setError] = useState('')

  // For operators the scope is fixed to their own account; admins can pick.
  const operatorScope = isAdmin ? adminScope : user.operatorName

  useEffect(() => {
    Promise.all([getOperatorOptions(), getCities()])
      .then(([opts, cs]) => {
        setOptions(opts)
        setCities(cs)
      })
      .catch(() =>
        setError('Could not reach the server. Make sure the backend is running on port 3000.'),
      )
  }, [])

  // Operators awaiting approval (or rejected) can't use the portal yet.
  if (!isAdmin && user.status && user.status !== 'active') {
    return (
      <div className="container operator-page">
        <div className="op-header">
          <div>
            <h2>Operator Portal</h2>
            <p className="muted">{user.operatorName}</p>
          </div>
        </div>
        {user.status === 'pending' ? (
          <div className="status-notice pending">
            <div className="status-notice-icon">⏳</div>
            <div>
              <h3>Application under review</h3>
              <p className="muted">
                Thanks for registering <strong>{user.operatorName}</strong>. Our team is verifying
                your KYC details. You'll be able to add buses and sell tickets as soon as an admin
                approves your account. We'll notify you — check the 🔔 bell.
              </p>
            </div>
          </div>
        ) : user.status === 'suspended' ? (
          <div className="status-notice rejected">
            <div className="status-notice-icon">🚫</div>
            <div>
              <h3>Account deactivated</h3>
              <p className="muted">
                <strong>{user.operatorName}</strong> has been deactivated by the administrator. Your
                buses have been removed from customer search and the portal is locked.
                {user.suspensionReason ? ` Reason: ${user.suspensionReason}` : ''}
              </p>
              <p className="muted small">Please contact the platform administrator to reactivate your account.</p>
            </div>
          </div>
        ) : (
          <div className="status-notice rejected">
            <div className="status-notice-icon">⛔</div>
            <div>
              <h3>Application not approved</h3>
              <p className="muted">
                Unfortunately your application for <strong>{user.operatorName}</strong> was not
                approved.
                {user.rejectionReason ? ` Reason: ${user.rejectionReason}` : ''}
              </p>
              <p className="muted small">Please contact support if you think this is a mistake.</p>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (error) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!options) return <div className="container"><p>Loading operator portal…</p></div>

  return (
    <div className="container operator-page">
      <div className="op-header">
        <div>
          <h2>Operator Portal</h2>
          <p className="muted">Manage your buses, schedules and bookings.</p>
        </div>
        {isAdmin ? (
          <div className="op-selector">
            <label className="field-label">Viewing as admin — filter operator</label>
            <select value={adminScope} onChange={(e) => setAdminScope(e.target.value)}>
              <option value="">All operators</option>
              {options.operators.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="op-selector">
            <span className="field-label">Logged in as</span>
            <div className="op-identity">
              {user.name} <span className="role-badge">{user.operatorName}</span>
            </div>
          </div>
        )}
      </div>

      <div className="tabs">
        {[
          ['dashboard', 'Dashboard'],
          ['buses', 'My Buses'],
          ['add', '+ Add Bus'],
          ['staff', 'Staff'],
          ['reviews', 'Reviews'],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`tab ${tab === key ? 'active' : ''}`}
            onClick={() => {
              if (key === 'add') setEditingBus(null) // fresh add
              setTab(key)
            }}
          >
            {key === 'add' && editingBus ? 'Edit Bus' : label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <Dashboard operator={operatorScope} />}
      {tab === 'buses' && (
        <MyBuses
          operator={operatorScope}
          onAddClick={() => { setEditingBus(null); setTab('add') }}
          onEdit={(bus) => { setEditingBus(bus); setTab('add') }}
        />
      )}
      {tab === 'add' && (
        <BusForm
          key={editingBus ? editingBus.id : 'new'}
          operator={operatorScope}
          lockOperator={!isAdmin}
          options={options}
          cities={cities}
          editing={editingBus}
          onCityAdded={setCities}
          onDone={() => { setEditingBus(null); setTab('buses') }}
        />
      )}
      {tab === 'staff' && (
        <StaffManagement operator={operatorScope} isAdmin={isAdmin} options={options} />
      )}
      {tab === 'reviews' && <OperatorReviews operator={operatorScope} isAdmin={isAdmin} />}
    </div>
  )
}

function Dashboard({ operator }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setData(null)
    getOperatorDashboard(operator)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [operator])

  if (error) return <p className="error-banner">{error}</p>
  if (!data) return <p>Loading dashboard…</p>

  const cards = [
    ['Buses', data.buses, ''],
    ['Confirmed bookings', data.confirmedBookings, ''],
    ['Seats sold', data.seatsSold, ''],
    ['Gross revenue', rupee(data.gross), 'money'],
    ['Platform commission', rupee(data.commission), ''],
    ['Net earnings', rupee(data.net), 'money'],
    ['Refunds paid', rupee(data.refundsPaid), ''],
    ['Avg rating', data.reviewCount ? `★ ${data.avgRating} (${data.reviewCount})` : '—', ''],
  ]

  const maxRev = Math.max(1, ...data.topRoutes.map((r) => r.revenue))

  return (
    <div>
      <div className="stat-grid">
        {cards.map(([label, value, cls]) => (
          <div key={label} className={`stat-card ${cls}`}>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="op-dash-grid">
        <div className="panel">
          <h3>Seat occupancy</h3>
          <div className="occupancy">
            <div className="occupancy-bar">
              <div className="occupancy-fill" style={{ width: `${data.occupancy}%` }} />
            </div>
            <div className="occupancy-text">
              <strong>{data.occupancy}%</strong>
              <span className="muted small">{data.bookedSeats} of {data.totalSeats} seats booked</span>
            </div>
          </div>
          <div className="trip-status-row">
            <span className="trip-pill scheduled">{data.trips.scheduled} scheduled</span>
            <span className="trip-pill started">{data.trips.started} running</span>
            <span className="trip-pill completed">{data.trips.completed} completed</span>
          </div>
        </div>

        <div className="panel">
          <h3>Top routes by revenue</h3>
          {data.topRoutes.length === 0 ? (
            <p className="muted">No bookings yet.</p>
          ) : (
            <div className="bars">
              {data.topRoutes.map((r) => (
                <div key={r.key} className="bar-row">
                  <span className="bar-label" title={r.key}>{r.key}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(r.revenue / maxRev) * 100}%` }} />
                  </div>
                  <span className="bar-value">{rupee(r.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <h3>Recent bookings</h3>
        {data.recentBookings.length === 0 ? (
          <p className="muted">No bookings yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr><th>PNR</th><th>Route</th><th>Date</th><th>Seats</th><th>Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.recentBookings.map((b) => (
                <tr key={b.pnr}>
                  <td>{b.pnr}</td>
                  <td>{b.route}</td>
                  <td>{b.journeyDate || '—'}</td>
                  <td>{b.seats.join(', ')}</td>
                  <td>{rupee(b.totalFare)}</td>
                  <td><span className={`status-chip ${b.status.toLowerCase()}`}>{b.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function OperatorReviews({ operator }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [replyFor, setReplyFor] = useState(null) // review id being answered
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setData(null)
    getOperatorReviewList(operator)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [operator])

  useEffect(() => {
    load()
  }, [load])

  function openReply(r) {
    setReplyFor(r.id)
    setText(r.reply?.text || '')
  }

  async function sendReply(id) {
    if (!text.trim()) return
    setBusy(true)
    try {
      await replyToReview(id, text.trim())
      setReplyFor(null)
      setText('')
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (error) return <p className="error-banner">{error}</p>
  if (!data) return <p>Loading reviews…</p>

  return (
    <div>
      <p className="muted">
        {data.count} review{data.count === 1 ? '' : 's'} for {data.operatorName}
        {data.count > 0 && ` · average ★ ${data.average} · ${data.unanswered} awaiting reply`}
      </p>
      {data.reviews.length === 0 ? (
        <div className="empty"><p>No reviews yet. They appear here after customers rate completed trips.</p></div>
      ) : (
        <div className="op-review-list">
          {data.reviews.map((r) => (
            <div key={r.id} className="op-review-card">
              <div className="op-review-head">
                <span className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                <strong>{r.customerName}</strong>
                <span className="muted small">{r.route} · {r.busType}</span>
              </div>
              {r.comment && <p className="review-comment">{r.comment}</p>}

              {r.reply && replyFor !== r.id && (
                <div className="op-reply">
                  <span className="op-reply-label">Your reply</span>
                  <p>{r.reply.text}</p>
                </div>
              )}

              {replyFor === r.id ? (
                <div className="op-reply-form">
                  <textarea
                    rows={2}
                    maxLength={500}
                    className="review-text"
                    placeholder="Write a public response…"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                  <div className="modal-actions">
                    <button className="btn btn-outline small-btn" onClick={() => setReplyFor(null)} disabled={busy}>
                      Cancel
                    </button>
                    <button className="btn btn-primary small-btn" onClick={() => sendReply(r.id)} disabled={busy}>
                      {busy ? 'Saving…' : 'Post reply'}
                    </button>
                  </div>
                </div>
              ) : (
                <button className="btn btn-outline small-btn" onClick={() => openReply(r)}>
                  {r.reply ? 'Edit reply' : 'Reply'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function MyBuses({ operator, onAddClick, onEdit }) {
  const [buses, setBuses] = useState([])
  const [loading, setLoading] = useState(true)
  const [manifestFor, setManifestFor] = useState(null)
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    listOperatorBuses(operator)
      .then((d) => setBuses(d.buses))
      .finally(() => setLoading(false))
  }, [operator])

  useEffect(() => {
    load()
  }, [load])

  async function handleDelete(id) {
    if (!window.confirm('Delete this bus? This cannot be undone.')) return
    setMsg('')
    try {
      await deleteOperatorBus(id)
      setManifestFor(null)
      load()
    } catch (e) {
      setMsg(e.message)
    }
  }

  if (loading) return <p>Loading buses…</p>

  function exportCsv() {
    downloadCsv(
      'bengaltiger-buses.csv',
      [
        { header: 'Registration', key: 'registrationNumber' },
        { header: 'Operator', key: 'operatorName' },
        { header: 'Bus type', key: 'busType' },
        { header: 'Route', get: (b) => `${b.source} - ${b.destination}` },
        { header: 'Departure', key: 'departureTime' },
        { header: 'Arrival', key: 'arrivalTime' },
        { header: 'Fare', key: 'fare' },
        { header: 'Total seats', key: 'totalSeats' },
        { header: 'Booked', key: 'bookedSeats' },
        { header: 'Available', key: 'availableSeats' },
      ],
      buses,
    )
  }

  return (
    <div>
      {msg && <p className="error-banner">{msg}</p>}
      <div className="list-head">
        <p className="muted">{buses.length} buses operated by {operator || 'all operators'}</p>
        {buses.length > 0 && (
          <button className="btn btn-outline small-btn" onClick={exportCsv}>⬇ Export CSV</button>
        )}
      </div>

      {buses.length === 0 && (
        <div className="empty">
          <p>No buses yet.</p>
          <button className="btn btn-primary" onClick={onAddClick}>Add your first bus</button>
        </div>
      )}

      <div className="op-bus-list">
        {buses.map((b) => (
          <div key={b.id} className="op-bus-card">
            <div className="op-bus-main">
              <div>
                <h3>{b.busType}</h3>
                <div className="muted small">Reg: {b.registrationNumber}</div>
                {b.createdByOperator && <span className="tag-new">Added by you</span>}
              </div>
              <div className="op-route">
                <strong>{b.source} → {b.destination}</strong>
                {b.multiStop && (
                  <span className="muted small">via {b.stops.slice(1, -1).join(', ')}</span>
                )}
                <span className="muted small">
                  {b.departureTime}–{b.arrivalTime} · {b.durationHours}h
                </span>
              </div>
              <div className="op-stats">
                <div><strong>₹{b.fare}</strong><span className="muted small">fare</span></div>
                <div><strong>{b.bookedSeats}</strong><span className="muted small">booked</span></div>
                <div><strong>{b.availableSeats}</strong><span className="muted small">free</span></div>
              </div>
              <div className="op-actions">
                <button className="btn btn-outline" onClick={() => onEdit(b)}>
                  Edit
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() =>
                    setManifestFor(manifestFor === b.id ? null : b.id)
                  }
                >
                  {manifestFor === b.id ? 'Hide manifest' : 'Manifest'}
                </button>
                <button className="btn btn-danger" onClick={() => handleDelete(b.id)}>
                  Delete
                </button>
              </div>
            </div>
            {manifestFor === b.id && <Manifest busId={b.id} />}
          </div>
        ))}
      </div>
    </div>
  )
}

function Manifest({ busId }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getManifest(busId)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [busId])

  if (error) return <p className="error-banner">{error}</p>
  if (!data) return <p className="muted manifest-box">Loading manifest…</p>

  return (
    <div className="manifest-box">
      <h4>Passenger manifest · {data.totalBooked}/{data.totalSeats} seats booked</h4>
      {data.passengers.length === 0 ? (
        <p className="muted">No bookings yet for this bus.</p>
      ) : (
        <table className="passenger-table">
          <thead>
            <tr>
              <th>Seat</th>
              <th>Passenger</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Boarding</th>
              <th>PNR</th>
              <th>Mobile</th>
            </tr>
          </thead>
          <tbody>
            {data.passengers.map((p) => (
              <tr key={p.seatId}>
                <td>{p.seatId}</td>
                <td>{p.name}</td>
                <td>{p.age}</td>
                <td className="cap">{p.gender}</td>
                <td>{p.boardingPoint}</td>
                <td>{p.pnr}</td>
                <td>{p.mobile}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function BusForm({ operator, lockOperator, options, cities, editing, onCityAdded, onDone }) {
  const isEdit = !!editing
  const [form, setForm] = useState({
    operatorName: operator,
    registrationNumber: editing?.registrationNumber === '—' ? '' : editing?.registrationNumber || '',
    busTypeLabel: editing?.busType || options.busTypes[0]?.label || '',
    departureTime: editing?.departureTime || '21:00',
    arrivalTime: editing?.arrivalTime || '06:00',
  })
  // Ordered corridor of stops + a fare for each leg between them.
  const [stops, setStops] = useState(
    editing?.stops?.length >= 2 ? editing.stops : [editing?.source || '', editing?.destination || ''],
  )
  const [legFares, setLegFares] = useState(
    editing?.legFares?.length ? editing.legFares.map(String) : [''],
  )
  const [amenities, setAmenities] = useState(editing?.amenities || [])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [cityMsg, setCityMsg] = useState('')

  const lockStructure = isEdit && editing.hasBookings // can't change stops/type once booked

  async function handleAddCity() {
    const name = window.prompt('Enter the new city name:')
    if (!name || !name.trim()) return
    setCityMsg('')
    try {
      const res = await addCity(name.trim())
      onCityAdded(res.cities)
      setCityMsg(`Added "${res.city}". You can now pick it in the stops below.`)
    } catch (e) {
      setCityMsg(e.message)
    }
  }

  // Keep operator name in sync if the selector changes.
  useEffect(() => {
    setForm((f) => ({ ...f, operatorName: operator }))
  }, [operator])

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function setStop(i, city) {
    setStops((prev) => prev.map((s, idx) => (idx === i ? city : s)))
  }
  function setLeg(i, value) {
    setLegFares((prev) => prev.map((f, idx) => (idx === i ? value : f)))
  }
  function addStop() {
    setStops((prev) => [...prev, ''])
    setLegFares((prev) => [...prev, ''])
  }
  function removeStop(i) {
    if (stops.length <= 2) return
    setStops((prev) => prev.filter((_, idx) => idx !== i))
    // Drop the leg fare that sat before this stop (or the first if removing start).
    setLegFares((prev) => prev.filter((_, idx) => idx !== Math.max(0, i - 1)))
  }

  function toggleAmenity(a) {
    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))
  }

  const totalFare = legFares.reduce((s, f) => s + (Number(f) || 0), 0)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    const cleanStops = stops.map((s) => s.trim()).filter(Boolean)
    if (cleanStops.length < 2) return setError('Add at least a start and end city.')
    if (cleanStops.length !== stops.length) return setError('Please pick a city for every stop.')
    if (legFares.some((f) => !Number(f) || Number(f) <= 0))
      return setError('Enter a positive fare for every leg.')
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        amenities,
        stops: cleanStops,
        legFares: legFares.map(Number),
      }
      const bus = isEdit ? await updateOperatorBus(editing.id, payload) : await addOperatorBus(payload)
      setSuccess(
        isEdit
          ? `Saved! "${bus.busName}" (${bus.source} → ${bus.destination}) has been updated.`
          : `Bus added! "${bus.busName}" (${bus.source} → ${bus.destination}) is now live in customer search.`,
      )
      if (!isEdit) {
        setForm((f) => ({ ...f, registrationNumber: '' }))
        setStops(['', ''])
        setLegFares([''])
        setAmenities([])
      }
      setTimeout(onDone, 1400)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="add-bus-form" onSubmit={handleSubmit}>
      <h2 className="form-title">{isEdit ? 'Edit bus' : 'Add a bus'}</h2>
      {lockStructure && (
        <p className="muted small">
          This bus already has bookings — you can update fares, schedule, amenities and registration,
          but the stops and bus type are locked.
        </p>
      )}
      <div className="form-section">
        <h3>Bus details</h3>
        <div className="form-row">
          <div className="form-field grow">
            <label>Operator name</label>
            <input
              value={form.operatorName}
              onChange={(e) => update('operatorName', e.target.value)}
              readOnly={lockOperator}
              placeholder={lockOperator ? '' : 'Operator name'}
            />
          </div>
          <div className="form-field grow">
            <label>Registration number</label>
            <input
              value={form.registrationNumber}
              onChange={(e) => update('registrationNumber', e.target.value)}
              placeholder="e.g. KA01AB1234"
            />
          </div>
          <div className="form-field grow">
            <label>Bus type</label>
            <select
              value={form.busTypeLabel}
              onChange={(e) => update('busTypeLabel', e.target.value)}
              disabled={lockStructure}
            >
              {options.busTypes.map((t) => (
                <option key={t.label} value={t.label}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="form-section">
        <div className="list-head">
          <h3>Route & stops</h3>
          <button type="button" className="btn btn-outline small-btn" onClick={handleAddCity}>
            ＋ New city
          </button>
        </div>
        <p className="muted small">
          Add the cities this bus travels through, in order, and set a fare for each leg. Customers
          can book any segment (e.g. an in-between city pair) and are charged the sum of the legs.
          Can't find a city? Use <strong>＋ New city</strong>.
        </p>
        {cityMsg && <p className="success-msg">{cityMsg}</p>}

        <div className="route-builder">
          {stops.map((stop, i) => (
            <div key={i}>
              <div className="stop-row">
                <span className="stop-index">{i === 0 ? 'Start' : i === stops.length - 1 ? 'End' : `Stop ${i + 1}`}</span>
                <select value={stop} onChange={(e) => setStop(i, e.target.value)} disabled={lockStructure}>
                  <option value="">Select city</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {stops.length > 2 && !lockStructure && (
                  <button type="button" className="link-btn" onClick={() => removeStop(i)}>Remove</button>
                )}
              </div>
              {i < stops.length - 1 && (
                <div className="leg-fare-row">
                  <span className="leg-arrow">↳ fare {stop || '…'} → {stops[i + 1] || '…'}</span>
                  <input
                    type="number"
                    min="1"
                    className="leg-fare-input"
                    value={legFares[i] ?? ''}
                    onChange={(e) => setLeg(i, e.target.value)}
                    placeholder="₹"
                  />
                </div>
              )}
            </div>
          ))}
          {!lockStructure && (
            <button type="button" className="btn btn-outline small-btn" onClick={addStop}>＋ Add stop</button>
          )}
          {totalFare > 0 && (
            <p className="muted small">Full-route fare ({stops[0] || 'start'} → {stops[stops.length - 1] || 'end'}): <strong>₹{totalFare}</strong></p>
          )}
        </div>
      </div>

      <div className="form-section">
        <h3>Schedule</h3>
        <div className="form-row">
          <div className="form-field">
            <label>Departure time (from start)</label>
            <input type="time" value={form.departureTime} onChange={(e) => update('departureTime', e.target.value)} />
          </div>
          <div className="form-field">
            <label>Arrival time (at end)</label>
            <input type="time" value={form.arrivalTime} onChange={(e) => update('arrivalTime', e.target.value)} />
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Amenities</h3>
        <div className="amenity-checks">
          {options.amenities.map((a) => (
            <label key={a} className={`amenity-check ${amenities.includes(a) ? 'active' : ''}`}>
              <input type="checkbox" checked={amenities.includes(a)} onChange={() => toggleAmenity(a)} />
              {a}
            </label>
          ))}
        </div>
      </div>

      {error && <p className="error-banner">{error}</p>}
      {success && <p className="success-msg">{success}</p>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add bus'}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-outline" onClick={onDone} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
