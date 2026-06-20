import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { trackBooking } from '../api.js'

const statusText = {
  SCHEDULED: 'Not started yet',
  STARTED: 'On the way',
  COMPLETED: 'Arrived',
}

export default function TrackPage() {
  const { pnr } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    trackBooking(pnr)
      .then((d) => {
        setData(d)
        setError('')
      })
      .catch((e) => setError(e.message))
  }, [pnr])

  // Auto-refresh every 4 seconds for a live feel.
  useEffect(() => {
    load()
    const id = setInterval(load, 4000)
    return () => clearInterval(id)
  }, [load])

  if (error) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!data) return <div className="container"><p>Loading live tracking…</p></div>

  const { checkpoints, currentStopIndex, progressPercent, status, delayMinutes } = data

  return (
    <div className="container track-page">
      <div className="results-head">
        <div>
          <h2>Live tracking</h2>
          <p className="muted">
            {data.source} → {data.destination} · {data.operatorName} · {data.registrationNumber}
          </p>
        </div>
        <Link to="/my-bookings" className="btn btn-outline">My Bookings</Link>
      </div>

      <div className={`track-status track-${status.toLowerCase()}`}>
        <span className="track-pulse" />
        <div>
          <strong>{statusText[status]}</strong>
          <div className="small">{data.etaText}</div>
        </div>
        {delayMinutes > 0 && status === 'STARTED' && (
          <span className="delay-alert">⚠️ Delayed ~{delayMinutes} min</span>
        )}
      </div>

      <div className="track-card">
        <div className="track-line">
          <div className="track-progress" style={{ width: `${progressPercent}%` }} />
          <div className="track-bus" style={{ left: `calc(${progressPercent}% - 14px)` }}>🚌</div>
          <div className="track-stops">
            {checkpoints.map((c, i) => (
              <div key={c + i} className={`track-stop ${i <= currentStopIndex && status !== 'SCHEDULED' ? 'reached' : ''}`}>
                <span className="dot" />
                <span className="stop-label">{c}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="track-info">
          <div>
            <label>Current location</label>
            <strong>{status === 'SCHEDULED' ? 'At origin (not departed)' : data.currentLocation}</strong>
          </div>
          <div>
            <label>Next stop</label>
            <strong>{data.nextStop || '—'}</strong>
          </div>
          <div>
            <label>Your seats</label>
            <strong>{data.seats.join(', ')}</strong>
          </div>
        </div>
      </div>

      <p className="muted small track-foot">
        🔄 Updates automatically every few seconds · PNR {data.pnr}
      </p>
    </div>
  )
}
