import { useEffect, useState, useCallback } from 'react'
import { getDriverTrips, startTrip, endTrip, advanceTrip, reportDelay } from '../api.js'
import { useAuth } from '../auth.jsx'

const statusLabel = {
  SCHEDULED: 'Scheduled',
  STARTED: 'In progress',
  COMPLETED: 'Completed',
}

export default function DriverPage() {
  const { user } = useAuth()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getDriverTrips()
      .then((d) => setTrips(d.trips))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const actions = {
    start: [startTrip, 'Trip started.'],
    end: [endTrip, 'Trip ended.'],
    advance: [advanceTrip, 'Location updated.'],
    delay: [(id) => reportDelay(id, 15), 'Delay of 15 min reported.'],
  }

  async function act(id, action) {
    setMsg('')
    setError('')
    try {
      const [fn, okMsg] = actions[action]
      await fn(id)
      setMsg(okMsg)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  if (loading) return <div className="container"><p>Loading your trips…</p></div>

  const active = trips.filter((t) => t.tripStatus !== 'COMPLETED')
  const done = trips.filter((t) => t.tripStatus === 'COMPLETED')

  return (
    <div className="container">
      <div className="op-header">
        <div>
          <h2>Driver Portal</h2>
          <p className="muted">Your assigned trips · start and end journeys</p>
        </div>
        <div className="op-selector">
          <span className="field-label">Logged in as</span>
          <div className="op-identity">
            {user.name} <span className="role-badge">{user.operatorName}</span>
          </div>
        </div>
      </div>

      {error && <p className="error-banner">{error}</p>}
      {msg && <p className="success-msg">{msg}</p>}

      <h3 className="section-title">Today's trips ({active.length})</h3>
      <div className="trip-list">
        {active.map((t) => (
          <TripCard key={t.id} t={t} onAct={act} />
        ))}
        {active.length === 0 && <p className="muted">No active trips.</p>}
      </div>

      {done.length > 0 && (
        <>
          <h3 className="section-title">Completed ({done.length})</h3>
          <div className="trip-list">
            {done.map((t) => (
              <TripCard key={t.id} t={t} onAct={act} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function TripCard({ t, onAct }) {
  const started = t.tripStatus === 'STARTED'
  return (
    <div className="trip-card-wrap">
      <div className="trip-card">
        <div className="trip-route">
          <strong>{t.source} → {t.destination}</strong>
          <span className="muted small">
            {t.busType} · {t.registrationNumber} · {t.departureTime}–{t.arrivalTime}
          </span>
          {started && (
            <span className="small">
              📍 At <strong>{t.currentLocation}</strong>
              {t.nextStop && <span className="muted"> · next: {t.nextStop}</span>}
              {t.delayMinutes > 0 && <span className="text-red"> · delayed {t.delayMinutes}m</span>}
            </span>
          )}
        </div>
        <div className="trip-meta">
          <div className="trip-count">
            <strong>{t.passengers}</strong>
            <span className="muted small">passengers</span>
          </div>
          <div className="trip-count">
            <strong>{t.boarded}</strong>
            <span className="muted small">boarded</span>
          </div>
        </div>
        <div className="trip-actions">
          <span className={`status-chip trip-${t.tripStatus.toLowerCase()}`}>
            {statusLabel[t.tripStatus]}
          </span>
          {t.tripStatus === 'SCHEDULED' && (
            <button className="btn btn-primary small-btn" onClick={() => onAct(t.id, 'start')}>
              Start trip
            </button>
          )}
          {started && (
            <button className="btn btn-danger small-btn" onClick={() => onAct(t.id, 'end')}>
              End trip
            </button>
          )}
        </div>
      </div>
      {started && (
        <div className="trip-controls">
          <div className="mini-progress">
            <div className="mini-progress-fill" style={{ width: `${t.progressPercent}%` }} />
          </div>
          <div className="trip-control-btns">
            <button
              className="btn btn-outline small-btn"
              onClick={() => onAct(t.id, 'advance')}
              disabled={!t.nextStop}
            >
              📍 Update location {t.nextStop ? `→ ${t.nextStop}` : '(final stop)'}
            </button>
            <button className="btn btn-outline small-btn" onClick={() => onAct(t.id, 'delay')}>
              ⏱️ Report delay +15m
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
