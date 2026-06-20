import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getMyBookings, getCancelQuote, cancelMyBooking, submitReview } from '../api.js'
import { useAuth } from '../auth.jsx'

const rupee = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

export default function MyBookingsPage() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  // Cancellation flow state
  const [quote, setQuote] = useState(null) // { pnr, ...refund }
  const [quoteError, setQuoteError] = useState('')
  const [busy, setBusy] = useState(false)

  // Review flow state
  const [reviewFor, setReviewFor] = useState(null) // booking being rated
  const [stars, setStars] = useState(0)
  const [hoverStars, setHoverStars] = useState(0)
  const [comment, setComment] = useState('')
  const [reviewError, setReviewError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    getMyBookings()
      .then((d) => setBookings(d.bookings))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function openCancel(pnr) {
    setQuote(null)
    setQuoteError('')
    setMsg('')
    try {
      const q = await getCancelQuote(pnr)
      setQuote(q)
    } catch (e) {
      setQuoteError(e.message)
      setQuote({ pnr }) // still open the modal to show the error
    }
  }

  async function confirmCancel() {
    setBusy(true)
    try {
      const b = await cancelMyBooking(quote.pnr)
      setMsg(`Booking ${quote.pnr} cancelled. ${rupee(b.refundAmount)} will be refunded in 5–7 days.`)
      setQuote(null)
      load()
    } catch (e) {
      setQuoteError(e.message)
    } finally {
      setBusy(false)
    }
  }

  function openReview(b) {
    setReviewFor(b)
    setStars(0)
    setHoverStars(0)
    setComment('')
    setReviewError('')
    setMsg('')
  }

  async function confirmReview() {
    if (!stars) {
      setReviewError('Please pick a star rating.')
      return
    }
    setBusy(true)
    setReviewError('')
    try {
      await submitReview(reviewFor.pnr, { rating: stars, comment })
      setMsg(`Thanks! Your ${stars}★ review for ${reviewFor.operatorName} has been posted.`)
      setReviewFor(null)
      load()
    } catch (e) {
      setReviewError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container my-bookings">
      <h2>My Bookings</h2>
      <p className="muted">Hi {user?.name} — here are your trips.</p>

      {loading && <p>Loading…</p>}
      {error && <p className="error-banner">{error}</p>}
      {msg && <p className="success-msg">{msg}</p>}

      {!loading && !error && bookings.length === 0 && (
        <div className="empty">
          <p>You haven't booked any trips yet.</p>
          <Link to="/" className="btn btn-primary">Search buses</Link>
        </div>
      )}

      <div className="booking-cards">
        {bookings.map((b) => (
          <div key={b.pnr} className="booking-card">
            <div className="booking-card-main">
              <div>
                <h3>{b.route}</h3>
                <span className="muted small">{b.operatorName} · {b.departureTime} · {b.journeyDate || '—'}</span>
              </div>
              <span className={`status-chip ${b.status.toLowerCase()}`}>{b.status}</span>
            </div>
            <div className="booking-card-foot">
              <span className="muted small">PNR {b.pnr} · Seats {b.seats.join(', ')}</span>
              <div className="booking-card-right">
                <strong>{rupee(b.totalFare)}</strong>
                {b.status === 'CANCELLED' && b.refundAmount > 0 && (
                  <span className="small muted">refund {rupee(b.refundAmount)}</span>
                )}
                {b.status === 'CONFIRMED' && (
                  <>
                    <Link to={`/track/${b.pnr}`} className="btn btn-primary small-btn">Track bus</Link>
                    {b.canReschedule ? (
                      <Link to={`/reschedule/${b.pnr}`} className="btn btn-outline small-btn">Reschedule</Link>
                    ) : (
                      !b.travelled && (
                        <button
                          className="btn btn-outline small-btn"
                          disabled
                          title="Rescheduling closes once the bus has departed (or within 2 hours of departure)"
                        >
                          Reschedule
                        </button>
                      )
                    )}
                    {b.departed && <span className="departed-chip">Departed</span>}
                    <Link to={`/confirmation/${b.pnr}`} className="btn btn-outline small-btn">View ticket</Link>
                    {!b.travelled && (
                      <button className="btn btn-danger small-btn" onClick={() => openCancel(b.pnr)}>
                        Cancel
                      </button>
                    )}
                    {b.canReview && (
                      <button className="btn btn-primary small-btn" onClick={() => openReview(b)}>
                        ★ Rate trip
                      </button>
                    )}
                    {b.reviewed && <span className="rated-chip">★ Rated</span>}
                  </>
                )}
                {b.status === 'CANCELLED' && (
                  <Link to={`/confirmation/${b.pnr}`} className="btn btn-outline small-btn">View ticket</Link>
                )}
                <Link to={`/invoice/${b.pnr}`} className="btn btn-outline small-btn">Invoice</Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {quote && (
        <div className="modal-backdrop" onClick={() => !busy && setQuote(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Cancel booking {quote.pnr}?</h3>
            {quoteError ? (
              <p className="error-banner">{quoteError}</p>
            ) : (
              <>
                <p className="muted small">Refund as per cancellation policy:</p>
                <div className="refund-rows">
                  <div className="refund-row"><span>Amount paid</span><span>{rupee(quote.totalFare)}</span></div>
                  <div className="refund-row"><span>Cancellation fee ({quote.feePercent}%)</span><span>− {rupee(quote.feeAmount)}</span></div>
                  <div className="refund-row total"><span>You'll get back</span><strong>{rupee(quote.refundAmount)}</strong></div>
                </div>
                <p className="policy-note">📋 {quote.policy} → {quote.refundPercent}% refund</p>
              </>
            )}
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setQuote(null)} disabled={busy}>
                Keep booking
              </button>
              {!quoteError && (
                <button className="btn btn-danger" onClick={confirmCancel} disabled={busy}>
                  {busy ? 'Cancelling…' : `Cancel & refund ${rupee(quote.refundAmount)}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {reviewFor && (
        <div className="modal-backdrop" onClick={() => !busy && setReviewFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Rate your trip</h3>
            <p className="muted small">
              {reviewFor.route} · {reviewFor.operatorName}
            </p>
            <div className="star-picker">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`star-btn ${(hoverStars || stars) >= n ? 'on' : ''}`}
                  onMouseEnter={() => setHoverStars(n)}
                  onMouseLeave={() => setHoverStars(0)}
                  onClick={() => setStars(n)}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                >
                  ★
                </button>
              ))}
              <span className="muted small">{stars ? `${stars}/5` : 'Tap to rate'}</span>
            </div>
            <textarea
              className="review-text"
              rows={3}
              maxLength={500}
              placeholder="Share details of your experience (optional)…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            {reviewError && <p className="error-banner">{reviewError}</p>}
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setReviewFor(null)} disabled={busy}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={confirmReview} disabled={busy}>
                {busy ? 'Posting…' : 'Post review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
