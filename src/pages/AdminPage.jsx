import { useEffect, useState, useCallback } from 'react'
import {
  getAdminStats,
  getAdminBookings,
  getAdminOperators,
  getAdminAnalytics,
  cancelBooking,
  getCoupons,
  addCoupon,
  deleteCoupon,
  getAdminSettings,
  updateAdminSettings,
  getAdminReviews,
  deleteReview,
  getOperatorAccounts,
  approveOperator,
  rejectOperator,
  deactivateOperator,
  activateOperator,
  getAdminTickets,
  replyAdminTicket,
  setTicketStatus,
} from '../api.js'
import { downloadCsv } from '../export.js'

const TABS = [
  ['dashboard', 'Dashboard'],
  ['bookings', 'All Bookings'],
  ['operators', 'Operator Settlements'],
  ['onboarding', 'Onboarding'],
  ['promotions', 'Promotions'],
  ['reviews', 'Reviews'],
  ['support', 'Support'],
  ['policies', 'Policies'],
]

export default function AdminPage() {
  const [tab, setTab] = useState('dashboard')

  return (
    <div className="container admin-page">
      <div className="op-header">
        <div>
          <h2>Admin Portal</h2>
          <p className="muted">Platform oversight · revenue · promotions</p>
        </div>
      </div>

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`tab ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <Dashboard />}
      {tab === 'bookings' && <Bookings />}
      {tab === 'operators' && <Operators />}
      {tab === 'onboarding' && <Onboarding />}
      {tab === 'promotions' && <Promotions />}
      {tab === 'reviews' && <Reviews />}
      {tab === 'support' && <Support />}
      {tab === 'policies' && <Policies />}
    </div>
  )
}

const rupee = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getAdminStats(), getAdminAnalytics()])
      .then(([s, a]) => {
        setStats(s)
        setAnalytics(a)
      })
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <p className="error-banner">{error}</p>
  if (!stats) return <p>Loading dashboard…</p>

  const cards = [
    ['Confirmed bookings', stats.totalBookings, ''],
    ['Gross revenue', rupee(stats.grossRevenue), 'money'],
    ['Platform commission (10%)', rupee(stats.commission), 'money'],
    ['Seats sold', stats.seatsSold, ''],
    ['Discounts given', rupee(stats.totalDiscounts), ''],
    ['Refunds paid', rupee(stats.totalRefunds), ''],
    ['Operators', stats.operatorCount, ''],
    ['Total buses', stats.totalBuses, ''],
  ]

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

      {analytics && (
        <div className="analytics-grid">
          <BarPanel title="Top routes by revenue" rows={analytics.byRoute} valueKey="revenue" money />
          <BarPanel title="Operators by revenue" rows={analytics.byOperator} valueKey="revenue" money />
          <BarPanel title="Bookings by origin city" rows={analytics.byCity} valueKey="bookings" />
        </div>
      )}
    </div>
  )
}

function BarPanel({ title, rows, valueKey, money }) {
  const top = rows.slice(0, 6)
  const max = Math.max(1, ...top.map((r) => r[valueKey]))
  return (
    <div className="panel">
      <h3>{title}</h3>
      {top.length === 0 ? (
        <p className="muted">No data yet.</p>
      ) : (
        <div className="bars">
          {top.map((r) => (
            <div key={r.key} className="bar-row">
              <span className="bar-label" title={r.key}>{r.key}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(r[valueKey] / max) * 100}%` }} />
              </div>
              <span className="bar-value">{money ? rupee(r[valueKey]) : r[valueKey]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Bookings() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getAdminBookings()
      .then((d) => setRows(d.bookings))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleCancel(pnr) {
    if (!window.confirm(`Cancel booking ${pnr} and issue a refund?`)) return
    setMsg('')
    try {
      const b = await cancelBooking(pnr)
      setMsg(`Booking ${pnr} cancelled. Refund of ${rupee(b.refundAmount)} issued.`)
      load()
    } catch (e) {
      setMsg(e.message)
    }
  }

  if (loading) return <p>Loading bookings…</p>

  function exportCsv() {
    downloadCsv(
      'bengaltiger-bookings.csv',
      [
        { header: 'PNR', key: 'pnr' },
        { header: 'Operator', key: 'operatorName' },
        { header: 'Route', key: 'route' },
        { header: 'Journey date', get: (r) => r.journeyDate || '' },
        { header: 'Seats', get: (r) => r.seats.join(' ') },
        { header: 'Passengers', key: 'passengers' },
        { header: 'Coupon', get: (r) => r.couponCode || '' },
        { header: 'Discount', key: 'discount' },
        { header: 'Total fare', key: 'totalFare' },
        { header: 'Status', key: 'status' },
        { header: 'Refund', key: 'refundAmount' },
        { header: 'Mobile', key: 'mobile' },
      ],
      rows,
    )
  }

  return (
    <div>
      {msg && <p className="success-msg">{msg}</p>}
      <div className="list-head">
        <p className="muted">{rows.length} bookings across all operators</p>
        {rows.length > 0 && (
          <button className="btn btn-outline small-btn" onClick={exportCsv}>⬇ Export CSV</button>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="empty"><p>No bookings yet.</p></div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>PNR</th>
                <th>Operator</th>
                <th>Route</th>
                <th>Date</th>
                <th>Seats</th>
                <th>Coupon</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.pnr}>
                  <td>{b.pnr}</td>
                  <td>{b.operatorName}</td>
                  <td>{b.route}</td>
                  <td>{b.journeyDate || '—'}</td>
                  <td>{b.seats.join(', ')}</td>
                  <td>{b.couponCode || '—'}</td>
                  <td>{rupee(b.totalFare)}</td>
                  <td>
                    <span className={`status-chip ${b.status.toLowerCase()}`}>{b.status}</span>
                    {b.status === 'CANCELLED' && b.refundAmount > 0 && (
                      <div className="small muted">refund {rupee(b.refundAmount)}</div>
                    )}
                  </td>
                  <td>
                    {b.status === 'CONFIRMED' && (
                      <button className="btn btn-danger small-btn" onClick={() => handleCancel(b.pnr)}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Operators() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAdminOperators()
      .then((d) => setRows(d.operators))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p>Loading settlements…</p>

  function exportCsv() {
    downloadCsv(
      'bengaltiger-settlements.csv',
      [
        { header: 'Operator', key: 'operatorName' },
        { header: 'Buses', key: 'buses' },
        { header: 'Bookings', key: 'bookings' },
        { header: 'Gross revenue', key: 'gross' },
        { header: 'Commission', key: 'commission' },
        { header: 'Net payable', key: 'net' },
      ],
      rows,
    )
  }

  return (
    <div>
      <div className="list-head">
        <p className="muted">Platform commission is taken on collected fare. "Net payable" is what the platform owes each operator.</p>
        {rows.length > 0 && (
          <button className="btn btn-outline small-btn" onClick={exportCsv}>⬇ Export CSV</button>
        )}
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Operator</th>
              <th>Buses</th>
              <th>Bookings</th>
              <th>Gross revenue</th>
              <th>Commission (10%)</th>
              <th>Net payable</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.operatorName}>
                <td>{o.operatorName}</td>
                <td>{o.buses}</td>
                <td>{o.bookings}</td>
                <td>{rupee(o.gross)}</td>
                <td>{rupee(o.commission)}</td>
                <td><strong>{rupee(o.net)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Promotions() {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ code: '', type: 'flat', value: '', minAmount: '', maxDiscount: '' })
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getCoupons()
      .then((d) => setCoupons(d.coupons))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleAdd(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      const c = await addCoupon({
        code: form.code,
        type: form.type,
        value: Number(form.value),
        minAmount: Number(form.minAmount) || 0,
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
      })
      setMsg(`Coupon ${c.code} created.`)
      setForm({ code: '', type: 'flat', value: '', minAmount: '', maxDiscount: '' })
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(code) {
    if (!window.confirm(`Delete coupon ${code}?`)) return
    await deleteCoupon(code)
    load()
  }

  return (
    <div className="promo-layout">
      <div>
        <h3>Active coupons</h3>
        {loading ? (
          <p>Loading…</p>
        ) : (
          <div className="coupon-list">
            {coupons.map((c) => (
              <div key={c.code} className="coupon-card">
                <div>
                  <div className="coupon-code">{c.code}</div>
                  <div className="muted small">
                    {c.type === 'percent' ? `${c.value}% off` : `₹${c.value} off`}
                    {c.minAmount ? ` · min ₹${c.minAmount}` : ''}
                    {c.maxDiscount ? ` · up to ₹${c.maxDiscount}` : ''}
                  </div>
                  <div className="muted small">Used {c.usageCount} times</div>
                </div>
                <button className="btn btn-danger small-btn" onClick={() => handleDelete(c.code)}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form className="panel promo-form" onSubmit={handleAdd}>
        <h3>Create coupon</h3>
        <div className="form-field">
          <label>Code</label>
          <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. WELCOME50" />
        </div>
        <div className="form-field">
          <label>Type</label>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="flat">Flat (₹)</option>
            <option value="percent">Percentage (%)</option>
          </select>
        </div>
        <div className="form-field">
          <label>{form.type === 'percent' ? 'Percent off' : 'Amount off (₹)'}</label>
          <input type="number" min="1" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
        </div>
        <div className="form-field">
          <label>Minimum order (₹, optional)</label>
          <input type="number" min="0" value={form.minAmount} onChange={(e) => setForm({ ...form, minAmount: e.target.value })} />
        </div>
        {form.type === 'percent' && (
          <div className="form-field">
            <label>Max discount (₹, optional)</label>
            <input type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} />
          </div>
        )}
        {error && <p className="error-banner">{error}</p>}
        {msg && <p className="success-msg">{msg}</p>}
        <button type="submit" className="btn btn-primary full">Create coupon</button>
      </form>
    </div>
  )
}

function Onboarding() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getOperatorAccounts(filter === 'all' ? '' : filter)
      .then((d) => setRows(d.operators))
      .finally(() => setLoading(false))
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  async function approve(o) {
    setBusy(o.id)
    setMsg('')
    try {
      await approveOperator(o.id)
      setMsg(`${o.operatorName} approved — they can now add buses.`)
      load()
    } catch (e) {
      setMsg(e.message)
    } finally {
      setBusy('')
    }
  }

  async function reject(o) {
    const reason = window.prompt(`Reject ${o.operatorName}? Optionally give a reason:`, '')
    if (reason === null) return
    setBusy(o.id)
    setMsg('')
    try {
      await rejectOperator(o.id, reason)
      setMsg(`${o.operatorName}'s application was rejected.`)
      load()
    } catch (e) {
      setMsg(e.message)
    } finally {
      setBusy('')
    }
  }

  async function deactivate(o) {
    const reason = window.prompt(
      `Deactivate ${o.operatorName}? Their portal will be locked and their buses removed from search. Optionally give a reason:`,
      '',
    )
    if (reason === null) return
    setBusy(o.id)
    setMsg('')
    try {
      await deactivateOperator(o.id, reason)
      setMsg(`${o.operatorName} has been deactivated.`)
      load()
    } catch (e) {
      setMsg(e.message)
    } finally {
      setBusy('')
    }
  }

  async function activate(o) {
    setBusy(o.id)
    setMsg('')
    try {
      await activateOperator(o.id)
      setMsg(`${o.operatorName} is active again.`)
      load()
    } catch (e) {
      setMsg(e.message)
    } finally {
      setBusy('')
    }
  }

  const statusChip = (s) => <span className={`status-chip ${s}`}>{s}</span>

  return (
    <div>
      {msg && <p className="success-msg">{msg}</p>}
      <div className="list-head">
        <p className="muted">Operator applications & KYC verification</p>
        <div className="filter-pills">
          {['pending', 'active', 'suspended', 'rejected', 'all'].map((s) => (
            <button
              key={s}
              className={`pill ${filter === s ? 'active' : ''}`}
              onClick={() => setFilter(s)}
            >
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p>Loading applications…</p>
      ) : rows.length === 0 ? (
        <div className="empty"><p>No {filter === 'all' ? '' : filter} operator accounts.</p></div>
      ) : (
        <div className="onboard-list">
          {rows.map((o) => (
            <div key={o.id} className="onboard-card">
              <div className="onboard-head">
                <div>
                  <h3>{o.operatorName}</h3>
                  <span className="muted small">
                    {o.name} · {o.email} · {o.mobile || 'no mobile'}
                  </span>
                </div>
                {statusChip(o.status)}
              </div>
              {o.kyc && (
                <div className="kyc-grid">
                  <div><label>License</label><strong>{o.kyc.licenseNumber}</strong></div>
                  <div><label>PAN</label><strong>{o.kyc.pan}</strong></div>
                  <div><label>GSTIN</label><strong>{o.kyc.gstin || '—'}</strong></div>
                  <div><label>Address</label><strong>{o.kyc.address}</strong></div>
                </div>
              )}
              {o.status === 'rejected' && o.rejectionReason && (
                <p className="muted small">Reason: {o.rejectionReason}</p>
              )}
              {o.status === 'suspended' && o.suspensionReason && (
                <p className="muted small">Deactivated: {o.suspensionReason}</p>
              )}
              <div className="onboard-actions">
                {o.status === 'active' && (
                  <button className="btn btn-danger small-btn" disabled={busy === o.id} onClick={() => deactivate(o)}>
                    {busy === o.id ? '…' : 'Deactivate'}
                  </button>
                )}
                {o.status === 'suspended' && (
                  <button className="btn btn-primary small-btn" disabled={busy === o.id} onClick={() => activate(o)}>
                    {busy === o.id ? '…' : 'Activate'}
                  </button>
                )}
                {(o.status === 'pending' || o.status === 'rejected') && (
                  <button className="btn btn-primary small-btn" disabled={busy === o.id} onClick={() => approve(o)}>
                    {busy === o.id ? '…' : 'Approve'}
                  </button>
                )}
                {o.status === 'pending' && (
                  <button className="btn btn-danger small-btn" disabled={busy === o.id} onClick={() => reject(o)}>
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Reviews() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getAdminReviews()
      .then((d) => setRows(d.reviews))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleDelete(id) {
    if (!window.confirm('Remove this review? This cannot be undone.')) return
    setMsg('')
    try {
      await deleteReview(id)
      setMsg('Review removed.')
      load()
    } catch (e) {
      setMsg(e.message)
    }
  }

  if (loading) return <p>Loading reviews…</p>

  const avg = rows.length
    ? Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 10) / 10
    : 0

  return (
    <div>
      {msg && <p className="success-msg">{msg}</p>}
      <p className="muted">
        {rows.length} review{rows.length === 1 ? '' : 's'} across all operators
        {rows.length > 0 && ` · platform average ★ ${avg}`}
      </p>
      {rows.length === 0 ? (
        <div className="empty"><p>No reviews yet. They appear here once customers rate completed trips.</p></div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rating</th>
                <th>Operator</th>
                <th>Route</th>
                <th>Comment</th>
                <th>Customer</th>
                <th>PNR</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</td>
                  <td>{r.operatorName}</td>
                  <td>{r.route}</td>
                  <td>{r.comment || <span className="muted">—</span>}</td>
                  <td>{r.customerName}</td>
                  <td>{r.pnr}</td>
                  <td>
                    <button className="btn btn-danger small-btn" onClick={() => handleDelete(r.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Support() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('open')
  const [active, setActive] = useState(null) // ticket id expanded
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    getAdminTickets(filter === 'all' ? '' : filter)
      .then((d) => setRows(d.tickets))
      .finally(() => setLoading(false))
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  const fmt = (iso) => {
    const d = new Date(iso)
    return isNaN(d.getTime()) ? '' : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  async function reply(id) {
    if (!text.trim()) return
    setBusy(true)
    try {
      await replyAdminTicket(id, text)
      setText('')
      load()
    } finally {
      setBusy(false)
    }
  }

  async function toggleStatus(t) {
    await setTicketStatus(t.id, t.status === 'resolved' ? 'open' : 'resolved')
    load()
  }

  return (
    <div>
      <div className="list-head">
        <p className="muted">Customer support requests</p>
        <div className="filter-pills">
          {['open', 'resolved', 'all'].map((s) => (
            <button key={s} className={`pill ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p>Loading tickets…</p>
      ) : rows.length === 0 ? (
        <div className="empty"><p>No {filter === 'all' ? '' : filter} tickets.</p></div>
      ) : (
        <div className="onboard-list">
          {rows.map((t) => (
            <div key={t.id} className="ticket-card">
              <div className="ticket-card-head" onClick={() => setActive(active === t.id ? null : t.id)}>
                <div>
                  <strong>{t.subject}</strong>
                  <div className="muted small">
                    {t.id} · {t.category}{t.pnr ? ` · ${t.pnr}` : ''} · {t.name || t.email} · {fmt(t.updatedAt)}
                  </div>
                </div>
                <span className={`status-chip ${t.status === 'resolved' ? 'active' : 'pending'}`}>
                  {t.status === 'resolved' ? 'Resolved' : 'Open'}
                </span>
              </div>

              {active === t.id && (
                <div className="ticket-thread">
                  {t.messages.map((m, i) => (
                    <div key={i} className={`bubble ${m.from === 'support' ? 'support' : 'me'}`}>
                      <div className="bubble-meta">{m.from === 'support' ? 'Support' : t.name || 'Customer'} · {fmt(m.at)}</div>
                      <div>{m.text}</div>
                    </div>
                  ))}
                  <div className="ticket-reply">
                    <input
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Type a response…"
                      onKeyDown={(e) => e.key === 'Enter' && reply(t.id)}
                    />
                    <button className="btn btn-primary small-btn" onClick={() => reply(t.id)} disabled={busy}>
                      {busy ? '…' : 'Reply'}
                    </button>
                    <button className="btn btn-outline small-btn" onClick={() => toggleStatus(t)}>
                      {t.status === 'resolved' ? 'Reopen' : 'Mark resolved'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Policies() {
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getAdminSettings()
      .then(setSettings)
      .catch((e) => setError(e.message))
  }, [])

  function setField(field, value) {
    setSettings((s) => ({ ...s, [field]: value }))
  }
  function setTier(i, field, value) {
    setSettings((s) => ({
      ...s,
      refundTiers: s.refundTiers.map((t, idx) => (idx === i ? { ...t, [field]: value } : t)),
    }))
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    setSaving(true)
    try {
      const saved = await updateAdminSettings({
        rescheduleFee: Number(settings.rescheduleFee),
        commissionPercent: Number(settings.commissionPercent),
        refundTiers: settings.refundTiers.map((t) => ({
          minHours: Number(t.minHours),
          refundPercent: Number(t.refundPercent),
        })),
      })
      setSettings(saved)
      setMsg('Policies saved. New bookings, cancellations and reschedules use these values immediately.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (error && !settings) return <p className="error-banner">{error}</p>
  if (!settings) return <p>Loading policies…</p>

  return (
    <form className="policies-form" onSubmit={save}>
      <div className="panel">
        <h3>Charges</h3>
        <div className="form-row">
          <div className="form-field grow">
            <label>Reschedule fee (₹)</label>
            <input
              type="number"
              min="0"
              value={settings.rescheduleFee}
              onChange={(e) => setField('rescheduleFee', e.target.value)}
            />
          </div>
          <div className="form-field grow">
            <label>Platform commission (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={settings.commissionPercent}
              onChange={(e) => setField('commissionPercent', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Cancellation refund tiers</h3>
        <p className="muted small">
          Refund % based on how many hours before departure the customer cancels. Highest hours first;
          the last row is the floor.
        </p>
        <table className="data-table">
          <thead>
            <tr>
              <th>If cancelled at least … hours before</th>
              <th>Refund %</th>
            </tr>
          </thead>
          <tbody>
            {settings.refundTiers.map((t, i) => (
              <tr key={i}>
                <td>
                  <input
                    type="number"
                    min="0"
                    className="tier-input"
                    value={t.minHours}
                    onChange={(e) => setTier(i, 'minHours', e.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="tier-input"
                    value={t.refundPercent}
                    onChange={(e) => setTier(i, 'refundPercent', e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <p className="error-banner">{error}</p>}
      {msg && <p className="success-msg">{msg}</p>}
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving…' : 'Save policies'}
      </button>
    </form>
  )
}
