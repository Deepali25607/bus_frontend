import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOffers } from '../api.js'

export default function OffersPage() {
  const [offers, setOffers] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')

  useEffect(() => {
    getOffers()
      .then((d) => setOffers(d.offers))
      .catch((e) => setError(e.message))
  }, [])

  function copy(code) {
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopied(code)
    setTimeout(() => setCopied(''), 1500)
  }

  if (error) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!offers) return <div className="container"><p>Loading offers…</p></div>

  return (
    <div className="container offers-page">
      <h2>Offers & deals</h2>
      <p className="muted">Apply these coupon codes at checkout to save on your booking.</p>

      {offers.length === 0 ? (
        <div className="empty"><p>No active offers right now. Check back soon!</p></div>
      ) : (
        <div className="offers-grid">
          {offers.map((o) => (
            <div key={o.code} className="offer-card">
              <div className="offer-ribbon">{o.headline}</div>
              <div className="offer-body">
                <div className="offer-code-row">
                  <span className="offer-code">{o.code}</span>
                  <button className="btn btn-outline small-btn" onClick={() => copy(o.code)}>
                    {copied === o.code ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="muted small">{o.terms}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="offers-cta">
        <Link to="/" className="btn btn-primary">Search buses</Link>
      </div>
    </div>
  )
}
