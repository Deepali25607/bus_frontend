import { useEffect, useState } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import { createBooking, validateCoupon, getMyPassengers, addMyPassenger, getMyWallet } from '../api.js'
import { useAuth } from '../auth.jsx'

export default function PassengerPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const booking = location.state

  // If the user landed here directly (no seat selection), send them home.
  const [passengers, setPassengers] = useState(
    () =>
      (booking?.seats || []).map((s) => ({
        seatId: s.seatId,
        fare: s.fare,
        name: '',
        age: '',
        gender: 'male',
      })),
  )
  const [contact, setContact] = useState({
    mobile: user?.mobile || '',
    email: user?.email || '',
  })
  const [payMethod, setPayMethod] = useState('upi')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Coupon state
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState(null) // { code, discount }
  const [couponMsg, setCouponMsg] = useState('')

  // Saved travellers (logged-in users)
  const [saved, setSaved] = useState([])
  const [savedMsg, setSavedMsg] = useState('')

  // Wallet
  const [walletBalance, setWalletBalance] = useState(0)
  const [useWallet, setUseWallet] = useState(false)

  useEffect(() => {
    if (!user) return
    getMyPassengers()
      .then((d) => setSaved(d.passengers))
      .catch(() => {})
    getMyWallet()
      .then((w) => setWalletBalance(w.balance))
      .catch(() => {})
  }, [user])

  if (!booking) return <Navigate to="/" replace />

  const baseTotal = passengers.reduce((sum, p) => sum + p.fare, 0)
  const discount = coupon?.discount || 0
  const total = baseTotal - discount
  const walletApplied = useWallet ? Math.min(walletBalance, total) : 0
  const payable = total - walletApplied

  async function applyCoupon() {
    setCouponMsg('')
    if (!couponInput.trim()) return
    try {
      const res = await validateCoupon(couponInput.trim(), baseTotal)
      setCoupon({ code: res.code, discount: res.discount })
      setCouponMsg(`Coupon ${res.code} applied — you save ₹${res.discount}!`)
    } catch (err) {
      setCoupon(null)
      setCouponMsg(err.message)
    }
  }

  function removeCoupon() {
    setCoupon(null)
    setCouponInput('')
    setCouponMsg('')
  }

  function updatePassenger(i, field, value) {
    setPassengers((prev) => prev.map((p, idx) => (idx === i ? { ...p, [field]: value } : p)))
  }

  // Quick-fill a passenger card from a saved traveller.
  function fillFromSaved(i, passengerId) {
    const t = saved.find((p) => p.id === passengerId)
    if (!t) return
    setPassengers((prev) =>
      prev.map((p, idx) => (idx === i ? { ...p, name: t.name, age: String(t.age), gender: t.gender } : p)),
    )
  }

  // Save a passenger's current details to the account for next time.
  async function saveTraveller(i) {
    const p = passengers[i]
    setSavedMsg('')
    if (!p.name.trim() || !p.age) {
      setSavedMsg('Enter name and age first.')
      return
    }
    try {
      const added = await addMyPassenger({ name: p.name, age: p.age, gender: p.gender })
      setSaved((prev) => [...prev, added])
      setSavedMsg(`${added.name} saved to your travellers.`)
    } catch (e) {
      setSavedMsg(e.message)
    }
  }

  function validate() {
    for (const p of passengers) {
      if (!p.name.trim()) return 'Please enter every passenger name.'
      if (!p.age || Number(p.age) < 1 || Number(p.age) > 120) return 'Please enter a valid age for each passenger.'
    }
    if (!/^\d{10}$/.test(contact.mobile)) return 'Enter a valid 10-digit mobile number.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) return 'Enter a valid email address.'
    return ''
  }

  async function handlePay(e) {
    e.preventDefault()
    const msg = validate()
    if (msg) return setError(msg)
    setError('')
    setSubmitting(true)
    try {
      // NOTE: This is a mock payment. No real money moves — we simulate a
      // gateway delay and then create the booking on the backend.
      await new Promise((r) => setTimeout(r, 1200))
      const result = await createBooking({
        busId: booking.busId,
        journeyDate: booking.date,
        boardingPoint: booking.boardingPoint,
        droppingPoint: booking.droppingPoint,
        contact,
        couponCode: coupon?.code || null,
        useWallet,
        from: booking.from,
        to: booking.to,
        seats: passengers.map((p) => ({
          seatId: p.seatId,
          name: p.name,
          age: p.age,
          gender: p.gender,
        })),
      })
      navigate(`/confirmation/${result.pnr}`, { replace: true })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div className="container passenger-page">
      <h2>Passenger details</h2>
      <p className="muted">
        {booking.bus.operatorName} · {booking.bus.source} → {booking.bus.destination} ·{' '}
        {booking.date}
      </p>

      <form onSubmit={handlePay} className="passenger-layout">
        <div className="passenger-forms">
          {passengers.map((p, i) => (
            <div key={p.seatId} className="passenger-card">
              <div className="passenger-head">
                <h3>Passenger {i + 1}</h3>
                <span className="badge">Seat {p.seatId}</span>
              </div>
              {user && saved.length > 0 && (
                <div className="saved-pick">
                  <label className="muted small">Quick fill</label>
                  <select
                    value=""
                    onChange={(e) => {
                      fillFromSaved(i, e.target.value)
                      e.target.value = ''
                    }}
                  >
                    <option value="">Choose a saved traveller…</option>
                    {saved.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} · {t.age} · {t.gender}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-field grow">
                  <label>Full name</label>
                  <input
                    value={p.name}
                    onChange={(e) => updatePassenger(i, 'name', e.target.value)}
                    placeholder="As per ID"
                  />
                </div>
                <div className="form-field">
                  <label>Age</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={p.age}
                    onChange={(e) => updatePassenger(i, 'age', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>Gender</label>
                  <select
                    value={p.gender}
                    onChange={(e) => updatePassenger(i, 'gender', e.target.value)}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              {user && (
                <div className="save-traveller-row">
                  <button type="button" className="link-btn" onClick={() => saveTraveller(i)}>
                    ＋ Save to my travellers
                  </button>
                </div>
              )}
            </div>
          ))}

          {savedMsg && <p className="muted small saved-msg">{savedMsg}</p>}

          <div className="passenger-card">
            <h3>Contact details</h3>
            <p className="muted">Your ticket will be sent here.</p>
            <div className="form-row">
              <div className="form-field grow">
                <label>Mobile number</label>
                <input
                  value={contact.mobile}
                  onChange={(e) => setContact({ ...contact, mobile: e.target.value })}
                  placeholder="10-digit mobile"
                />
              </div>
              <div className="form-field grow">
                <label>Email</label>
                <input
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
            </div>
          </div>

          <div className="passenger-card">
            <h3>Payment method</h3>
            <p className="muted demo-note">
              ⚠️ Demo only — this is a simulated payment. No real money is charged.
            </p>
            <div className="pay-methods">
              {[
                ['upi', 'UPI'],
                ['card', 'Credit / Debit Card'],
                ['netbanking', 'Net Banking'],
                ['wallet', 'Wallet'],
              ].map(([val, lbl]) => (
                <label key={val} className={`pay-option ${payMethod === val ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="pay"
                    checked={payMethod === val}
                    onChange={() => setPayMethod(val)}
                  />
                  {lbl}
                </label>
              ))}
            </div>
          </div>
        </div>

        <aside className="booking-summary">
          <h3>Fare summary</h3>
          <ul className="selected-list">
            {passengers.map((p) => (
              <li key={p.seatId}>
                <span>Seat {p.seatId}</span>
                <span>₹{p.fare}</span>
              </li>
            ))}
          </ul>
          <div className="summary-line">
            <span>Boarding</span>
            <span className="muted small">{booking.boardingPoint}</span>
          </div>
          <div className="summary-line">
            <span>Dropping</span>
            <span className="muted small">{booking.droppingPoint}</span>
          </div>

          <div className="coupon-box">
            {coupon ? (
              <div className="coupon-applied">
                <span>🏷️ {coupon.code} applied</span>
                <button type="button" className="link-btn" onClick={removeCoupon}>
                  Remove
                </button>
              </div>
            ) : (
              <div className="coupon-input">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                />
                <button type="button" className="btn btn-outline" onClick={applyCoupon}>
                  Apply
                </button>
              </div>
            )}
            {couponMsg && (
              <p className={`coupon-msg ${coupon ? 'ok' : 'bad'}`}>{couponMsg}</p>
            )}
            <p className="muted small">Try: FIRST100, SAVE10, TIGER20</p>
          </div>

          <div className="summary-line">
            <span>Subtotal</span>
            <span>₹{baseTotal}</span>
          </div>
          {discount > 0 && (
            <div className="summary-line discount-line">
              <span>Discount ({coupon.code})</span>
              <span>− ₹{discount}</span>
            </div>
          )}

          {user && walletBalance > 0 && (
            <label className="wallet-toggle">
              <input type="checkbox" checked={useWallet} onChange={(e) => setUseWallet(e.target.checked)} />
              <span>
                Use wallet balance <span className="muted small">(₹{walletBalance.toLocaleString('en-IN')} available)</span>
              </span>
            </label>
          )}
          {walletApplied > 0 && (
            <div className="summary-line discount-line">
              <span>Paid from wallet</span>
              <span>− ₹{walletApplied}</span>
            </div>
          )}

          <div className="summary-total">
            <span>Total payable</span>
            <strong>₹{payable}</strong>
          </div>
          {error && <p className="error-banner">{error}</p>}
          <button type="submit" className="btn btn-primary full" disabled={submitting}>
            {submitting ? 'Processing payment…' : payable > 0 ? `Pay ₹${payable}` : 'Confirm booking'}
          </button>
        </aside>
      </form>
    </div>
  )
}
