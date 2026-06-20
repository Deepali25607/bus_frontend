import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  getConductorTrips,
  getTripManifest,
  boardPassenger,
  noShowPassenger,
  resetBoarding,
} from '../api.js'
import { useAuth } from '../auth.jsx'

export default function ConductorPage() {
  const { user } = useAuth()
  const [trips, setTrips] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getConductorTrips()
      .then((d) => setTrips(d.trips))
      .catch((e) => setError(e.message))
  }, [])

  return (
    <div className="container">
      <div className="op-header">
        <div>
          <h2>Conductor Portal</h2>
          <p className="muted">Open a trip · tick each passenger as you check their ticket</p>
        </div>
        <div className="op-selector">
          <span className="field-label">Logged in as</span>
          <div className="op-identity">
            {user.name} <span className="role-badge">{user.operatorName}</span>
          </div>
        </div>
      </div>

      {error && <p className="error-banner">{error}</p>}

      {!selected ? (
        <>
          <h3 className="section-title">Select a trip ({trips.length})</h3>
          <div className="trip-list">
            {trips.map((t) => (
              <button key={t.id} className="trip-select" onClick={() => setSelected(t)}>
                <div className="trip-route">
                  <strong>{t.source} → {t.destination}</strong>
                  <span className="muted small">
                    {t.registrationNumber} · {t.departureTime} · {t.passengers} passengers
                  </span>
                </div>
                <span className="muted">›</span>
              </button>
            ))}
            {trips.length === 0 && <p className="muted">No trips assigned.</p>}
          </div>
        </>
      ) : (
        <TripBoarding trip={selected} onBack={() => setSelected(null)} />
      )}
    </div>
  )
}

function TripBoarding({ trip, onBack }) {
  const [manifest, setManifest] = useState(null)
  const [filter, setFilter] = useState('')
  const [error, setError] = useState('')
  const [busyKey, setBusyKey] = useState('')

  const load = useCallback(() => {
    getTripManifest(trip.id)
      .then(setManifest)
      .catch((e) => setError(e.message))
  }, [trip.id])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(() => {
    const list = manifest?.passengers || []
    const q = filter.trim().toUpperCase()
    if (!q) return list
    return list.filter(
      (p) =>
        p.name.toUpperCase().includes(q) ||
        p.seatId.toUpperCase().includes(q) ||
        p.pnr.toUpperCase().includes(q),
    )
  }, [manifest, filter])

  const passengers = manifest?.passengers || []

  // Tick toggles boarded on/off; an already-boarded passenger is "unticked" back to pending.
  async function toggleBoarded(p) {
    const key = `${p.pnr}-${p.seatId}`
    setBusyKey(key)
    setError('')
    try {
      if (p.boarded) {
        await resetBoarding(trip.id, p.pnr, p.seatId)
      } else {
        await boardPassenger(trip.id, p.pnr, p.seatId)
      }
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyKey('')
    }
  }

  async function toggleNoShow(p) {
    const key = `${p.pnr}-${p.seatId}`
    setBusyKey(key)
    setError('')
    try {
      if (p.noShow) {
        await resetBoarding(trip.id, p.pnr, p.seatId)
      } else {
        await noShowPassenger(trip.id, p.pnr, p.seatId)
      }
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyKey('')
    }
  }

  const pending = passengers.length - (manifest?.boardedCount || 0) - (manifest?.noShowCount || 0)

  return (
    <div>
      <button className="btn btn-outline" onClick={onBack}>← All trips</button>

      <div className="conductor-head">
        <h3>{trip.source} → {trip.destination}</h3>
        <span className="muted">{trip.registrationNumber} · {trip.departureTime}</span>
      </div>

      {manifest && (
        <div className="boarding-stats">
          <div className="boarding-stat">
            <span className="stat-num text-green">{manifest.boardedCount}</span>
            <span className="muted small">Boarded</span>
          </div>
          <div className="boarding-stat">
            <span className="stat-num">{pending}</span>
            <span className="muted small">Pending</span>
          </div>
          <div className="boarding-stat">
            <span className="stat-num text-red">{manifest.noShowCount}</span>
            <span className="muted small">No-show</span>
          </div>
          <div className="boarding-stat">
            <span className="stat-num">{passengers.length}</span>
            <span className="muted small">Total</span>
          </div>
        </div>
      )}

      {error && <p className="error-banner">{error}</p>}

      <div className="conductor-search">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Find a passenger by name, seat or PNR (optional)"
        />
        {filter && (
          <button className="btn btn-outline small-btn" onClick={() => setFilter('')}>
            Clear
          </button>
        )}
      </div>

      <p className="muted small">
        Tap the box on the left to tick a passenger as boarded. Tap again to untick.
      </p>

      <ul className="board-list">
        {visible.map((p) => {
          const key = `${p.pnr}-${p.seatId}`
          const state = p.boarded ? 'boarded' : p.noShow ? 'noshow' : 'pending'
          return (
            <li key={key} className={`board-row ${state}`}>
              <button
                className={`tick-box ${state}`}
                disabled={busyKey === key}
                onClick={() => toggleBoarded(p)}
                aria-label={p.boarded ? 'Untick passenger' : 'Tick passenger as boarded'}
                title={p.boarded ? 'Untick' : 'Mark boarded'}
              >
                {p.boarded ? '✓' : p.noShow ? '✕' : ''}
              </button>

              <div className="board-info">
                <div className="board-name">
                  <strong>{p.name}</strong>
                  <span className="seat-tag">Seat {p.seatId}</span>
                </div>
                <div className="muted small">
                  {p.pnr} · {p.age}/{p.gender?.[0]?.toUpperCase()} · {p.boardingPoint}
                </div>
              </div>

              <button
                className={`btn small-btn ${p.noShow ? 'btn-outline' : 'btn-danger'}`}
                disabled={busyKey === key}
                onClick={() => toggleNoShow(p)}
              >
                {p.noShow ? 'Undo' : 'No-show'}
              </button>
            </li>
          )
        })}
        {manifest && visible.length === 0 && (
          <li className="muted board-empty">
            {passengers.length === 0 ? 'No bookings on this trip.' : 'No passenger matches that search.'}
          </li>
        )}
      </ul>
    </div>
  )
}
