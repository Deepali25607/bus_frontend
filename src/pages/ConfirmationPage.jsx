import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getBooking } from '../api.js'

export default function ConfirmationPage() {
  const { pnr } = useParams()
  const [booking, setBooking] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getBooking(pnr)
      .then(setBooking)
      .catch((e) => setError(e.message))
  }, [pnr])

  if (error) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!booking) return <div className="container"><p>Loading your ticket…</p></div>

  const isCancelled = booking.status === 'CANCELLED'

  return (
    <div className="container confirmation-page">
      {isCancelled ? (
        <div className="success-banner cancelled-banner">
          <div className="success-icon cancelled-icon">✕</div>
          <div>
            <h2>Booking cancelled</h2>
            <p className="muted">
              This booking was cancelled{booking.cancelledAt ? ` on ${new Date(booking.cancelledAt).toLocaleDateString()}` : ''}.
              The refund details are shown below.
            </p>
          </div>
        </div>
      ) : (
        <div className="success-banner">
          <div className="success-icon">✓</div>
          <div>
            <h2>Booking confirmed!</h2>
            <p className="muted">
              Your e-ticket has been generated. (In a live app it would also be sent via SMS,
              email & WhatsApp.)
            </p>
          </div>
        </div>
      )}

      <div className="ticket">
        <div className="ticket-head">
          <div>
            <h3>{booking.bus.operatorName}</h3>
            <span className="muted">{booking.bus.busType}</span>
          </div>
          <span className={`status-pill ${isCancelled ? 'cancelled' : ''}`}>{booking.status}</span>
        </div>

        <div className="ticket-grid">
          <div>
            <label>PNR</label>
            <strong>{booking.pnr}</strong>
          </div>
          <div>
            <label>Ticket No.</label>
            <strong>{booking.ticketNumber}</strong>
          </div>
          <div>
            <label>Journey date</label>
            <strong>{booking.journeyDate || '—'}</strong>
          </div>
        </div>

        <div className="ticket-route">
          <div className="time">
            <strong>{booking.bus.departureTime}</strong>
            <span className="muted">{booking.bus.source}</span>
            <span className="small muted">{booking.boardingPoint}</span>
          </div>
          <div className="route-arrow">→</div>
          <div className="time">
            <strong>{booking.bus.arrivalTime}</strong>
            <span className="muted">{booking.bus.destination}</span>
            <span className="small muted">{booking.droppingPoint}</span>
          </div>
        </div>

        <table className="passenger-table">
          <thead>
            <tr>
              <th>Passenger</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Seat</th>
              <th>Fare</th>
            </tr>
          </thead>
          <tbody>
            {booking.passengers.map((p) => (
              <tr key={p.seatId}>
                <td>{p.name}</td>
                <td>{p.age}</td>
                <td className="cap">{p.gender}</td>
                <td>{p.seatId}</td>
                <td>₹{p.fare}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ticket-footer">
          <div className="qr-placeholder" title="QR code (demo)">
            <div className="qr-box">QR</div>
            <span className="small muted">Scan at boarding</span>
          </div>
          <div className="ticket-total">
            {booking.discount > 0 && (
              <>
                <span className="muted small">Subtotal ₹{booking.baseFare}</span>
                <br />
                <span className="discount-tag">
                  {booking.couponCode} saved ₹{booking.discount}
                </span>
              </>
            )}
            {isCancelled ? (
              <div className="refund-summary">
                <div className="refund-row">
                  <span className="muted">Original amount paid</span>
                  <span className="strike">₹{booking.totalFare}</span>
                </div>
                <div className="refund-row">
                  <span className="muted">Cancellation fee</span>
                  <span>− ₹{booking.totalFare - (booking.refundAmount || 0)}</span>
                </div>
                <div className="refund-row total">
                  <span>Amount refunded</span>
                  <strong className="text-green">₹{booking.refundAmount || 0}</strong>
                </div>
              </div>
            ) : (
              <>
                <span className="muted">Total paid</span>
                <strong>₹{booking.totalFare}</strong>
                {booking.walletUsed > 0 && (
                  <div className="small muted">
                    ₹{booking.walletUsed} from wallet · ₹{booking.amountPaid} via payment
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <p className="contact-line muted small">
          Sent to {booking.contact?.mobile} · {booking.contact?.email}
        </p>
      </div>

      <div className="confirm-actions">
        <button className="btn btn-outline" onClick={() => window.print()}>
          Download / Print ticket
        </button>
        <Link to={`/invoice/${booking.pnr}`} className="btn btn-outline">Tax invoice</Link>
        {!isCancelled && (
          <Link to={`/track/${booking.pnr}`} className="btn btn-primary">Track bus</Link>
        )}
        <Link to="/" className="btn btn-outline">Book another trip</Link>
      </div>
    </div>
  )
}
