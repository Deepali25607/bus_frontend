import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { getBus } from '../api.js'

const MAX_SEATS = 6

function Seat({ seat, selected, onToggle }) {
  const booked = seat.status === 'booked'
  const classes = ['seat', seat.type]
  if (booked) classes.push('booked', seat.gender || '')
  if (selected) classes.push('selected')
  return (
    <button
      type="button"
      className={classes.join(' ')}
      disabled={booked}
      onClick={() => onToggle(seat)}
      title={
        booked
          ? `Seat ${seat.id} — booked${seat.gender ? ` (${seat.gender})` : ''}`
          : `Seat ${seat.id} — ₹${seat.fare}`
      }
    >
      {seat.id}
    </button>
  )
}

function Deck({ title, seats, selectedIds, onToggle }) {
  // Group by row so we render an aisle gap.
  const rows = useMemo(() => {
    const map = {}
    seats.forEach((s) => {
      map[s.row] = map[s.row] || []
      map[s.row].push(s)
    })
    return Object.keys(map)
      .map(Number)
      .sort((a, b) => a - b)
      .map((r) => map[r].sort((a, b) => a.col.localeCompare(b.col)))
  }, [seats])

  return (
    <div className="deck">
      <div className="deck-title">{title}</div>
      <div className="deck-grid">
        {rows.map((row, i) => (
          <div key={i} className="seat-row">
            {row.map((seat, idx) => (
              <span key={seat.id} className="seat-wrap">
                {/* aisle gap after the 2nd seat */}
                {idx === Math.ceil(row.length / 2) && <span className="aisle" />}
                <Seat
                  seat={seat}
                  selected={selectedIds.includes(seat.id)}
                  onToggle={onToggle}
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SeatPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const date = params.get('date')
  const from = params.get('from')
  const to = params.get('to')
  const navigate = useNavigate()

  const [bus, setBus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState([])
  const [boardingPoint, setBoardingPoint] = useState('')
  const [droppingPoint, setDroppingPoint] = useState('')

  useEffect(() => {
    getBus(id, from, to)
      .then((b) => {
        setBus(b)
        setBoardingPoint(b.boardingPoints[0])
        setDroppingPoint(b.droppingPoints[0])
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, from, to])

  function toggleSeat(seat) {
    setSelected((prev) => {
      if (prev.includes(seat.id)) return prev.filter((s) => s !== seat.id)
      if (prev.length >= MAX_SEATS) {
        alert(`You can book up to ${MAX_SEATS} seats at a time.`)
        return prev
      }
      return [...prev, seat.id]
    })
  }

  const selectedSeats = useMemo(
    () => (bus ? bus.seats.filter((s) => selected.includes(s.id)) : []),
    [bus, selected],
  )
  const total = selectedSeats.reduce((sum, s) => sum + s.fare, 0)

  function proceed() {
    if (selected.length === 0) return alert('Please select at least one seat.')
    navigate('/passengers', {
      state: {
        busId: bus.id,
        bus,
        date,
        from: bus.from || bus.source,
        to: bus.to || bus.destination,
        seats: selectedSeats.map((s) => ({ seatId: s.id, fare: s.fare })),
        boardingPoint,
        droppingPoint,
      },
    })
  }

  if (loading) return <div className="container"><p>Loading seat map…</p></div>
  if (error) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!bus) return null

  const lower = bus.seats.filter((s) => s.deck === 'lower')
  const upper = bus.seats.filter((s) => s.deck === 'upper')
  const main = bus.seats.filter((s) => s.deck === 'main')

  return (
    <div className="container seat-page">
      <div className="results-head">
        <div>
          <h2>{bus.operatorName}</h2>
          <p className="muted">
            {bus.busType} · {bus.source} → {bus.destination} · {bus.departureTime}–{bus.arrivalTime}
          </p>
        </div>
        <button onClick={() => navigate(-1)} className="btn btn-outline">Back</button>
      </div>

      <div className="seat-layout">
        <div className="seat-map-panel">
          <div className="legend">
            <span className="legend-item"><span className="seat-swatch available" /> Available</span>
            <span className="legend-item"><span className="seat-swatch selected" /> Selected</span>
            <span className="legend-item"><span className="seat-swatch booked male" /> Booked (M)</span>
            <span className="legend-item"><span className="seat-swatch booked female" /> Booked (F)</span>
          </div>

          <div className="decks">
            {bus.layout === 'sleeper' ? (
              <>
                <Deck title="Lower deck" seats={lower} selectedIds={selected} onToggle={toggleSeat} />
                <Deck title="Upper deck" seats={upper} selectedIds={selected} onToggle={toggleSeat} />
              </>
            ) : (
              <Deck title="Seats" seats={main} selectedIds={selected} onToggle={toggleSeat} />
            )}
          </div>
        </div>

        <aside className="booking-summary">
          <h3>Boarding & Dropping</h3>
          <label className="field-label">Boarding point</label>
          <select value={boardingPoint} onChange={(e) => setBoardingPoint(e.target.value)}>
            {bus.boardingPoints.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <label className="field-label">Dropping point</label>
          <select value={droppingPoint} onChange={(e) => setDroppingPoint(e.target.value)}>
            {bus.droppingPoints.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <hr />

          <h3>Selected seats</h3>
          {selected.length === 0 ? (
            <p className="muted">No seats selected yet.</p>
          ) : (
            <ul className="selected-list">
              {selectedSeats.map((s) => (
                <li key={s.id}>
                  <span>Seat {s.id}</span>
                  <span>₹{s.fare}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="summary-total">
            <span>Total</span>
            <strong>₹{total}</strong>
          </div>

          <button className="btn btn-primary full" onClick={proceed}>
            Continue to passenger details
          </button>
        </aside>
      </div>
    </div>
  )
}
