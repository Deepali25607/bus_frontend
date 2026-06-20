import { useEffect, useState, useCallback } from 'react'
import { getMyTickets, createTicket, replyMyTicket } from '../api.js'

const CATEGORIES = ['Booking', 'Refund', 'Payment', 'Bus / Operator', 'Other']

function fmt(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function HelpPage() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ subject: '', category: 'Booking', pnr: '', message: '' })
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getMyTickets()
      .then((d) => setTickets(d.tickets))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const update = (f, v) => setForm((s) => ({ ...s, [f]: v }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      await createTicket(form)
      setForm({ subject: '', category: 'Booking', pnr: '', message: '' })
      setMsg('Your request has been raised. Our team will respond shortly.')
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="container help-page">
      <h2>Help & Support</h2>
      <p className="muted">Raise a query and track our responses here.</p>

      <div className="help-layout">
        <form className="panel help-form" onSubmit={submit}>
          <h3>Raise a request</h3>
          <div className="form-field">
            <label>Subject</label>
            <input value={form.subject} onChange={(e) => update('subject', e.target.value)} placeholder="Brief summary" />
          </div>
          <div className="form-row">
            <div className="form-field grow">
              <label>Category</label>
              <select value={form.category} onChange={(e) => update('category', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-field grow">
              <label>PNR (optional)</label>
              <input value={form.pnr} onChange={(e) => update('pnr', e.target.value.toUpperCase())} placeholder="PNRXXXXXXXX" />
            </div>
          </div>
          <div className="form-field">
            <label>How can we help?</label>
            <textarea rows={4} className="review-text" value={form.message} onChange={(e) => update('message', e.target.value)} />
          </div>
          {error && <p className="error-banner">{error}</p>}
          {msg && <p className="success-msg">{msg}</p>}
          <button type="submit" className="btn btn-primary">Submit request</button>
        </form>

        <div className="help-tickets">
          <h3>Your requests</h3>
          {loading ? (
            <p>Loading…</p>
          ) : tickets.length === 0 ? (
            <p className="muted">You haven't raised any requests yet.</p>
          ) : (
            tickets.map((t) => <TicketThread key={t.id} ticket={t} onReplied={load} />)
          )}
        </div>
      </div>
    </div>
  )
}

function TicketThread({ ticket, onReplied }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function send() {
    if (!text.trim()) return
    setBusy(true)
    setErr('')
    try {
      await replyMyTicket(ticket.id, text)
      setText('')
      onReplied()
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ticket-card">
      <div className="ticket-card-head" onClick={() => setOpen((o) => !o)}>
        <div>
          <strong>{ticket.subject}</strong>
          <div className="muted small">
            {ticket.id} · {ticket.category}{ticket.pnr ? ` · ${ticket.pnr}` : ''} · {fmt(ticket.updatedAt)}
          </div>
        </div>
        <span className={`status-chip ${ticket.status === 'resolved' ? 'active' : 'pending'}`}>
          {ticket.status === 'resolved' ? 'Resolved' : 'Open'}
        </span>
      </div>

      {open && (
        <div className="ticket-thread">
          {ticket.messages.map((m, i) => (
            <div key={i} className={`bubble ${m.from === 'support' ? 'support' : 'me'}`}>
              <div className="bubble-meta">{m.from === 'support' ? 'Support' : 'You'} · {fmt(m.at)}</div>
              <div>{m.text}</div>
            </div>
          ))}
          <div className="ticket-reply">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a reply…"
              onKeyDown={(e) => e.key === 'Enter' && send()}
            />
            <button className="btn btn-primary small-btn" onClick={send} disabled={busy}>
              {busy ? '…' : 'Send'}
            </button>
          </div>
          {err && <p className="error-banner">{err}</p>}
        </div>
      )}
    </div>
  )
}
