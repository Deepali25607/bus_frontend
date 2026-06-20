import { useEffect, useState } from 'react'
import { getNotifications, markNotificationsRead } from '../api.js'

const icon = {
  BOOKING_SUCCESS: '🎫',
  REFUND: '💸',
  TRIP_START: '🚌',
  BUS_DELAY: '⚠️',
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function NotificationsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getNotifications()
      .then((d) => setItems(d.notifications))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
    // Mark everything read once the user opens the page.
    markNotificationsRead().catch(() => {})
  }, [])

  return (
    <div className="container notif-page">
      <h2>Notifications</h2>
      <p className="muted">Updates about your bookings and trips.</p>

      {loading && <p>Loading…</p>}
      {error && <p className="error-banner">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <div className="empty">
          <p>No notifications yet. They'll appear here when you book or travel.</p>
        </div>
      )}

      <div className="notif-list">
        {items.map((n) => (
          <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`}>
            <div className="notif-icon">{icon[n.type] || '🔔'}</div>
            <div className="notif-body">
              <div className="notif-top">
                <strong>{n.title}</strong>
                <span className="muted small">{timeAgo(n.createdAt)}</span>
              </div>
              <p>{n.body}</p>
              <div className="notif-channels">
                {n.channels.map((c) => (
                  <span key={c} className="channel-chip">{c}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
