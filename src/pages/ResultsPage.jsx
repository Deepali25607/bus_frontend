import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { searchBuses, getOperatorReviews } from '../api.js'

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const TIME_SLOTS = [
  ['morning', 'Before 11 AM', '🌅'],
  ['midday', '11 AM – 5 PM', '☀️'],
  ['evening', '5 PM – 11 PM', '🌆'],
  ['night', 'After 11 PM', '🌙'],
]
function inSlot(time, slot) {
  const h = parseInt((time || '00:00').slice(0, 2), 10)
  if (slot === 'morning') return h >= 5 && h < 11
  if (slot === 'midday') return h >= 11 && h < 17
  if (slot === 'evening') return h >= 17 && h < 21
  if (slot === 'night') return h >= 21 || h < 5
  return true
}

// Popup showing one operator's rating breakdown + recent reviews.
function ReviewsModal({ operator, onClose }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getOperatorReviews(operator)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [operator])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal reviews-modal" onClick={(e) => e.stopPropagation()}>
        <div className="reviews-modal-head">
          <h3>{operator}</h3>
          <button className="btn btn-outline small-btn" onClick={onClose}>Close</button>
        </div>
        {error && <p className="error-banner">{error}</p>}
        {!data && !error && <p>Loading reviews…</p>}
        {data && (
          <>
            <div className="reviews-summary">
              <div className="reviews-avg">
                <div className="reviews-avg-num">{data.average}</div>
                <div className="rating">★ out of 5</div>
                <div className="muted small">
                  {data.count > 0
                    ? `${data.count} review${data.count > 1 ? 's' : ''}`
                    : 'No reviews yet'}
                </div>
              </div>
              <div className="reviews-dist">
                {data.distribution.map((d) => {
                  const pct = data.count ? (d.count / data.count) * 100 : 0
                  return (
                    <div key={d.star} className="dist-row">
                      <span className="dist-label">{d.star}★</span>
                      <div className="dist-track"><div className="dist-fill" style={{ width: `${pct}%` }} /></div>
                      <span className="dist-count">{d.count}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            {data.seeded && data.count === 0 && (
              <p className="muted small">Showing the operator's starting rating until travellers leave reviews.</p>
            )}
            <div className="review-list">
              {data.reviews.map((r) => (
                <div key={r.id} className="review-item">
                  <div className="review-item-head">
                    <span className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                    <strong>{r.customerName}</strong>
                    <span className="muted small">{fmtDate(r.createdAt)}</span>
                  </div>
                  <div className="muted small">{r.route} · {r.busType}</div>
                  {r.comment && <p className="review-comment">{r.comment}</p>}
                  {r.reply && (
                    <div className="op-reply">
                      <span className="op-reply-label">Reply from operator</span>
                      <p>{r.reply.text}</p>
                    </div>
                  )}
                </div>
              ))}
              {data.reviews.length === 0 && (
                <p className="muted">Be the first to review this operator after your trip.</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function ResultsPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const source = params.get('source')
  const destination = params.get('destination')
  const date = params.get('date')

  const [buses, setBuses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filters
  const [ac, setAc] = useState('all') // all | ac | nonac
  const [layout, setLayout] = useState('all') // all | sleeper | seater
  const [sortBy, setSortBy] = useState('departure') // departure | fare | rating
  const [slots, setSlots] = useState([]) // departure time-of-day buckets
  const [maxPrice, setMaxPrice] = useState(null) // upper fare limit
  const [amenities, setAmenities] = useState([]) // required amenities
  const [reviewsFor, setReviewsFor] = useState(null) // operator name for reviews modal

  // Price bounds + amenity options derived from the current result set.
  const priceBounds = useMemo(() => {
    if (buses.length === 0) return { min: 0, max: 0 }
    const fares = buses.map((b) => b.fare)
    return { min: Math.min(...fares), max: Math.max(...fares) }
  }, [buses])

  const amenityOptions = useMemo(() => {
    const set = new Set()
    buses.forEach((b) => b.amenities.forEach((a) => set.add(a)))
    return [...set].sort()
  }, [buses])

  // Reset the price ceiling whenever a new search loads.
  useEffect(() => {
    setMaxPrice(null)
    setSlots([])
    setAmenities([])
  }, [buses])

  const toggle = (setter, list, value) =>
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value])

  function resetFilters() {
    setAc('all')
    setLayout('all')
    setSortBy('departure')
    setSlots([])
    setAmenities([])
    setMaxPrice(null)
  }

  useEffect(() => {
    setLoading(true)
    setError('')
    searchBuses({ source, destination, date })
      .then((data) => setBuses(data.buses))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [source, destination, date])

  const filtered = useMemo(() => {
    let list = [...buses]
    if (ac !== 'all') list = list.filter((b) => (ac === 'ac' ? b.ac : !b.ac))
    if (layout !== 'all') list = list.filter((b) => b.layout === layout)
    if (slots.length > 0) list = list.filter((b) => slots.some((s) => inSlot(b.departureTime, s)))
    if (maxPrice != null) list = list.filter((b) => b.fare <= maxPrice)
    if (amenities.length > 0)
      list = list.filter((b) => amenities.every((a) => b.amenities.includes(a)))
    if (sortBy === 'fare') list.sort((a, b) => a.fare - b.fare)
    else if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating)
    else list.sort((a, b) => a.departureTime.localeCompare(b.departureTime))
    return list
  }, [buses, ac, layout, sortBy, slots, maxPrice, amenities])

  return (
    <div className="container results-page">
      <div className="results-head">
        <div>
          <h2>
            {source} → {destination}
          </h2>
          <p className="muted">{date} · {filtered.length} buses found</p>
        </div>
        <Link to="/" className="btn btn-outline">Modify search</Link>
      </div>

      <div className="results-layout">
        <aside className="filters">
          <div className="filters-head">
            <h3>Filters</h3>
            <button type="button" className="link-btn" onClick={resetFilters}>Reset</button>
          </div>

          <div className="filter-group">
            <label className="filter-label">Departure time</label>
            <div className="chip-wrap">
              {TIME_SLOTS.map(([key, lbl, icon]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-chip ${slots.includes(key) ? 'active' : ''}`}
                  onClick={() => toggle(setSlots, slots, key)}
                >
                  <span>{icon}</span> {lbl}
                </button>
              ))}
            </div>
          </div>

          {priceBounds.max > priceBounds.min && (
            <div className="filter-group">
              <label className="filter-label">
                Max price: ₹{(maxPrice ?? priceBounds.max).toLocaleString('en-IN')}
              </label>
              <input
                type="range"
                min={priceBounds.min}
                max={priceBounds.max}
                step={50}
                value={maxPrice ?? priceBounds.max}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="price-range"
              />
              <div className="range-ends muted small">
                <span>₹{priceBounds.min.toLocaleString('en-IN')}</span>
                <span>₹{priceBounds.max.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          <div className="filter-group">
            <label className="filter-label">AC / Non-AC</label>
            {[
              ['all', 'All'],
              ['ac', 'AC'],
              ['nonac', 'Non-AC'],
            ].map(([val, lbl]) => (
              <label key={val} className="radio">
                <input type="radio" name="ac" checked={ac === val} onChange={() => setAc(val)} />
                {lbl}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <label className="filter-label">Bus type</label>
            {[
              ['all', 'All'],
              ['sleeper', 'Sleeper'],
              ['seater', 'Seater'],
            ].map(([val, lbl]) => (
              <label key={val} className="radio">
                <input
                  type="radio"
                  name="layout"
                  checked={layout === val}
                  onChange={() => setLayout(val)}
                />
                {lbl}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <label className="filter-label">Sort by</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="departure">Departure time</option>
              <option value="fare">Price (low to high)</option>
              <option value="rating">Rating (high to low)</option>
            </select>
          </div>

          {amenityOptions.length > 0 && (
            <div className="filter-group">
              <label className="filter-label">Amenities</label>
              {amenityOptions.map((a) => (
                <label key={a} className="radio">
                  <input
                    type="checkbox"
                    checked={amenities.includes(a)}
                    onChange={() => toggle(setAmenities, amenities, a)}
                  />
                  {a}
                </label>
              ))}
            </div>
          )}
        </aside>

        <section className="bus-list">
          {loading && <p>Loading buses…</p>}
          {error && <p className="error-banner">{error}</p>}
          {!loading && !error && filtered.length === 0 && (
            <div className="empty">
              <p>No buses found for this route/filters.</p>
              <Link to="/" className="btn btn-primary">Try another route</Link>
            </div>
          )}

          {filtered.map((bus) => (
            <div key={bus.id} className="bus-card">
              <div className="bus-main">
                <div className="bus-info">
                  <h3>{bus.operatorName}</h3>
                  <span className="badge">{bus.busType}</span>
                  <button
                    type="button"
                    className="rating rating-link"
                    onClick={() => setReviewsFor(bus.operatorName)}
                    title="See reviews"
                  >
                    ★ {bus.rating}
                    <span className="muted small">
                      {' '}({bus.reviewCount > 0 ? `${bus.reviewCount} review${bus.reviewCount > 1 ? 's' : ''}` : 'no reviews'})
                    </span>
                  </button>
                </div>
                <div className="bus-times">
                  <div className="time">
                    <strong>{bus.departureTime}</strong>
                    <span className="muted">{bus.source}</span>
                  </div>
                  <div className="duration">
                    <span className="muted">{bus.durationHours}h</span>
                    <div className="line" />
                    {bus.via && bus.via.length > 0 && (
                      <span className="via-note">via {bus.via.join(', ')}</span>
                    )}
                  </div>
                  <div className="time">
                    <strong>{bus.arrivalTime}</strong>
                    <span className="muted">{bus.destination}</span>
                  </div>
                </div>
                <div className="bus-fare">
                  <div className="fare">₹{bus.fare}</div>
                  <div className="seats-left">{bus.availableSeats} seats left</div>
                  <button
                    className="btn btn-primary"
                    onClick={() =>
                      navigate(
                        `/bus/${bus.id}?date=${encodeURIComponent(date || '')}` +
                          `&from=${encodeURIComponent(source)}&to=${encodeURIComponent(destination)}`,
                      )
                    }
                  >
                    Select seats
                  </button>
                </div>
              </div>
              {bus.amenities.length > 0 && (
                <div className="amenities">
                  {bus.amenities.map((a) => (
                    <span key={a} className="amenity">{a}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      </div>

      {reviewsFor && (
        <ReviewsModal operator={reviewsFor} onClose={() => setReviewsFor(null)} />
      )}
    </div>
  )
}
