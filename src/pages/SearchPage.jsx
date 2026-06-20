import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { getCities, getPopularRoutes, getOffers } from '../api.js'

function todayISO() {
  const d = new Date()
  const tz = d.getTimezoneOffset() * 60000
  return new Date(d - tz).toISOString().slice(0, 10)
}

export default function SearchPage() {
  const navigate = useNavigate()
  const [cities, setCities] = useState([])
  const [source, setSource] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState(todayISO())
  const [error, setError] = useState('')
  const [routes, setRoutes] = useState([])
  const [offers, setOffers] = useState([])

  useEffect(() => {
    getCities()
      .then(setCities)
      .catch(() =>
        setError('Could not reach the server. Make sure the backend is running on port 3000.'),
      )
    getPopularRoutes().then((d) => setRoutes(d.routes)).catch(() => {})
    getOffers().then((d) => setOffers(d.offers)).catch(() => {})
  }, [])

  function goToRoute(s, d) {
    const params = new URLSearchParams({ source: s, destination: d, date })
    navigate(`/search?${params.toString()}`)
  }

  function handleSearch(e) {
    e.preventDefault()
    setError('')
    if (!source || !destination) return setError('Please pick both cities.')
    if (source === destination) return setError('Source and destination must be different.')
    const params = new URLSearchParams({ source, destination, date })
    navigate(`/search?${params.toString()}`)
  }

  function swap() {
    setSource(destination)
    setDestination(source)
  }

  return (
    <div className="hero-search">
      <div className="container">
        <div className="hero-text">
          <h1>Book bus tickets across India</h1>
          <p>Search, compare and reserve seats from multiple operators — all in one place.</p>
        </div>

        <form className="search-card" onSubmit={handleSearch}>
          <div className="search-field">
            <label>From</label>
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <button type="button" className="swap-btn" onClick={swap} title="Swap cities">
            ⇄
          </button>

          <div className="search-field">
            <label>To</label>
            <select value={destination} onChange={(e) => setDestination(e.target.value)}>
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="search-field">
            <label>Journey date</label>
            <input
              type="date"
              value={date}
              min={todayISO()}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary search-btn">
            Search buses
          </button>
        </form>

        {error && <p className="error-banner">{error}</p>}

        {offers.length > 0 && (
          <div className="offers-strip">
            {offers.slice(0, 3).map((o) => (
              <Link key={o.code} to="/offers" className="offer-pill">
                <span className="offer-pill-head">{o.headline}</span>
                <span className="offer-pill-code">Use {o.code}</span>
              </Link>
            ))}
            <Link to="/offers" className="offer-pill-more">All offers →</Link>
          </div>
        )}

        {routes.length > 0 && (
          <div className="popular-routes">
            <span className="muted">Popular routes:</span>
            {routes.map((r) => (
              <button
                key={`${r.source}-${r.destination}`}
                className="chip"
                onClick={() => goToRoute(r.source, r.destination)}
                title={`Buses from ₹${r.fromFare}`}
              >
                {r.source} → {r.destination}
                <span className="chip-fare">₹{r.fromFare}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
