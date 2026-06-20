import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getBooking, searchBuses, getBus, rescheduleMyBooking, getConfig } from '../api.js'

const rupee = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

function todayISO() {
  const d = new Date()
  const tz = d.getTimezoneOffset() * 60000
  return new Date(d - tz).toISOString().slice(0, 10)
}

function nowHHMM() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Has a trip on the given date + time already departed?
function hasDeparted(dateISO, time) {
  if (!dateISO) return false
  const today = todayISO()
  if (dateISO < today) return true
  if (dateISO > today) return false
  return (time || '00:00') <= nowHHMM()
}

export default function ReschedulePage() {
  const { pnr } = useParams()
  const navigate = useNavigate()

  const [booking, setBooking] = useState(null)
  const [error, setError] = useState('')
  const [date, setDate] = useState('')
  const [results, setResults] = useState(null)
  const [searching, setSearching] = useState(false)

  const [chosenBus, setChosenBus] = useState(null) // full bus with seats
  const [selectedSeats, setSelectedSeats] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [rescheduleFee, setRescheduleFee] = useState(0)

  useEffect(() => {
    getBooking(pnr)
      .then((b) => {
        setBooking(b)
        setDate(b.journeyDate || todayISO())
      })
      .catch((e) => setError(e.message))
    getConfig()
      .then((c) => setRescheduleFee(c.rescheduleFee))
      .catch(() => {})
  }, [pnr])

  const need = booking?.passengers.length || 0

  async function runSearch(e) {
    e?.preventDefault()
    setError('')
    setResults(null)
    setChosenBus(null)
    setSelectedSeats([])
    setSearching(true)
    try {
      const data = await searchBuses({
        source: booking.bus.source,
        destination: booking.bus.destination,
        date,
      })
      setResults(data.buses)
    } catch (err) {
      setError(err.message)
    } finally {
      setSearching(false)
    }
  }

  async function pickBus(id) {
    setError('')
    setSelectedSeats([])
    try {
      // Price the new bus's seats for the same segment as the original booking.
      const full = await getBus(id, booking.bus.source, booking.bus.destination)
      setChosenBus(full)
    } catch (e) {
      setError(e.message)
    }
  }

  function toggleSeat(seat) {
    if (seat.status === 'booked') return
    setSelectedSeats((prev) => {
      if (prev.includes(seat.id)) return prev.filter((s) => s !== seat.id)
      if (prev.length >= need) {
        alert(`Please select exactly ${need} seat(s).`)
        return prev
      }
      return [...prev, seat.id]
    })
  }

  const newFare = useMemo(() => {
    if (!chosenBus) return 0
    return chosenBus.seats
      .filter((s) => selectedSeats.includes(s.id))
      .reduce((sum, s) => sum + s.fare, 0)
  }, [chosenBus, selectedSeats])

  const fareDifference = newFare - (booking?.totalFare || 0)
  const extraFare = Math.max(0, fareDifference) // only an increase adds to what you pay
  const payable = extraFare + rescheduleFee

  async function confirm() {
    if (selectedSeats.length !== need) return alert(`Select exactly ${need} seat(s).`)
    setSubmitting(true)
    setError('')
    try {
      await rescheduleMyBooking(pnr, {
        newBusId: chosenBus.id,
        newSeats: selectedSeats,
        newJourneyDate: date,
      })
      navigate(`/confirmation/${pnr}`, { replace: true })
    } catch (e) {
      setError(e.message)
      setSubmitting(false)
    }
  }

  if (error && !booking) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!booking) return <div className="container"><p>Loading…</p></div>

  if (booking.status !== 'CONFIRMED') {
    return (
      <div className="container">
        <p className="error-banner">Only confirmed bookings can be rescheduled.</p>
      </div>
    )
  }

  if (hasDeparted(booking.journeyDate, booking.bus.departureTime)) {
    return (
      <div className="container">
        <div className="empty">
          <p className="error-banner">
            This bus has already departed, so it can no longer be rescheduled.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/my-bookings')}>
            Back to My Bookings
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="container reschedule-page">
      <h2>Reschedule booking</h2>
      <p className="muted">
        PNR {booking.pnr} · {booking.bus.source} → {booking.bus.destination} · currently{' '}
        {booking.journeyDate} · {need} passenger(s) · paid {rupee(booking.totalFare)}
      </p>

      <form className="reschedule-search" onSubmit={runSearch}>
        <div className="form-field">
          <label>New journey date</label>
          <input type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary" disabled={searching}>
          {searching ? 'Searching…' : 'Find buses'}
        </button>
      </form>

      {error && <p className="error-banner">{error}</p>}

      {results && !chosenBus && (
        <div className="bus-list" style={{ marginTop: 16 }}>
          <p className="muted">{results.length} buses on {date}</p>
          {results.map((bus) => {
            const gone = hasDeparted(date, bus.departureTime)
            const full = bus.availableSeats < need
            const disabled = gone || full
            return (
              <div key={bus.id} className={`bus-card ${gone ? 'bus-departed' : ''}`}>
                <div className="bus-main">
                  <div className="bus-info">
                    <h3>{bus.operatorName}</h3>
                    <span className="badge">{bus.busType}</span>
                    {gone && <span className="departed-chip">Departed</span>}
                  </div>
                  <div className="bus-times">
                    <div className="time"><strong>{bus.departureTime}</strong><span className="muted">{bus.source}</span></div>
                    <div className="duration"><span className="muted">{bus.durationHours}h</span><div className="line" /></div>
                    <div className="time"><strong>{bus.arrivalTime}</strong><span className="muted">{bus.destination}</span></div>
                  </div>
                  <div className="bus-fare">
                    <div className="fare">{rupee(bus.fare)}</div>
                    <div className="seats-left">{bus.availableSeats} seats left</div>
                    <button
                      className="btn btn-primary"
                      onClick={() => pickBus(bus.id)}
                      disabled={disabled}
                      title={gone ? 'This bus has already departed' : full ? `Needs ${need} seats` : ''}
                    >
                      {gone ? 'Departed' : 'Choose seats'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {chosenBus && (
        <div className="seat-layout" style={{ marginTop: 16 }}>
          <div className="seat-map-panel">
            <div className="results-head">
              <h3>{chosenBus.operatorName} · pick {need} seat(s)</h3>
              <button className="btn btn-outline" onClick={() => setChosenBus(null)}>← Back to buses</button>
            </div>
            <div className="legend">
              <span className="legend-item"><span className="seat-swatch available" /> Available</span>
              <span className="legend-item"><span className="seat-swatch selected" /> Selected</span>
              <span className="legend-item"><span className="seat-swatch booked male" /> Booked</span>
            </div>
            <div className="decks">
              {['lower', 'upper', 'main'].map((deck) => {
                const seats = chosenBus.seats.filter((s) => s.deck === deck)
                if (seats.length === 0) return null
                const rows = {}
                seats.forEach((s) => { rows[s.row] = rows[s.row] || []; rows[s.row].push(s) })
                return (
                  <div key={deck} className="deck">
                    <div className="deck-title">{deck === 'main' ? 'Seats' : `${deck} deck`}</div>
                    <div className="deck-grid">
                      {Object.keys(rows).map(Number).sort((a, b) => a - b).map((r) => (
                        <div key={r} className="seat-row">
                          {rows[r].sort((a, b) => a.col.localeCompare(b.col)).map((seat) => {
                            const cls = ['seat', seat.type]
                            if (seat.status === 'booked') cls.push('booked', seat.gender || '')
                            if (selectedSeats.includes(seat.id)) cls.push('selected')
                            return (
                              <button key={seat.id} type="button" className={cls.join(' ')}
                                disabled={seat.status === 'booked'} onClick={() => toggleSeat(seat)}
                                title={`Seat ${seat.id} — ${rupee(seat.fare)}`}>
                                {seat.id}
                              </button>
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <aside className="booking-summary">
            <h3>Reschedule summary</h3>
            <div className="summary-line"><span>Selected seats</span><span>{selectedSeats.join(', ') || '—'}</span></div>
            <hr />
            <div className="summary-line"><span>Original fare paid</span><span>{rupee(booking.totalFare)}</span></div>
            <div className="summary-line"><span>New fare</span><span>{rupee(newFare)}</span></div>
            {fareDifference > 0 && (
              <div className="summary-line">
                <span>Extra fare to pay</span>
                <span className="text-red">+ {rupee(extraFare)}</span>
              </div>
            )}
            {fareDifference < 0 && (
              <div className="summary-line">
                <span className="muted small">New fare is {rupee(-fareDifference)} lower — not refunded</span>
                <span className="muted small">{rupee(0)}</span>
              </div>
            )}
            <div className="summary-line"><span>Reschedule fee</span><span>+ {rupee(rescheduleFee)}</span></div>
            <div className="summary-total">
              <span>Payable now</span>
              <strong>{rupee(payable)}</strong>
            </div>
            {fareDifference < 0 && (
              <p className="muted small">Moving to a cheaper bus doesn't refund the difference, per policy.</p>
            )}
            <button className="btn btn-primary full" onClick={confirm}
              disabled={submitting || selectedSeats.length !== need}>
              {submitting ? 'Rescheduling…' : `Confirm & pay ${rupee(payable)}`}
            </button>
          </aside>
        </div>
      )}
    </div>
  )
}
