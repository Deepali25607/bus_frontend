import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getInvoice } from '../api.js'

const rupee = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function InvoicePage() {
  const { pnr } = useParams()
  const [inv, setInv] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getInvoice(pnr)
      .then(setInv)
      .catch((e) => setError(e.message))
  }, [pnr])

  if (error) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!inv) return <div className="container"><p>Loading invoice…</p></div>

  const a = inv.amounts
  const hasGst = a.gstRate > 0

  return (
    <div className="container invoice-page">
      <div className="invoice-actions no-print">
        <Link to={`/confirmation/${inv.pnr}`} className="btn btn-outline">← Back to ticket</Link>
        <button className="btn btn-primary" onClick={() => window.print()}>Download / Print invoice</button>
      </div>

      <div className="invoice-sheet">
        <div className="invoice-top">
          <div>
            <div className="invoice-brand"><span className="logo-icon">🐯</span> Bengal Tiger</div>
            <p className="muted small">Online Bus Booking Marketplace</p>
          </div>
          <div className="invoice-title">
            <h2>Tax Invoice</h2>
            <p className="muted small">{hasGst ? 'GST @ 5% (AC service)' : 'GST exempt (non-AC stage carriage)'}</p>
          </div>
        </div>

        <div className="invoice-meta">
          <div>
            <label>Invoice No.</label>
            <strong>{inv.invoiceNumber}</strong>
          </div>
          <div>
            <label>Invoice date</label>
            <strong>{fmtDate(inv.invoiceDate)}</strong>
          </div>
          <div>
            <label>PNR</label>
            <strong>{inv.pnr}</strong>
          </div>
          <div>
            <label>Status</label>
            <strong>{inv.status}</strong>
          </div>
        </div>

        <div className="invoice-parties">
          <div className="invoice-party">
            <label>Supplier</label>
            <strong>{inv.seller.name}</strong>
            <div className="muted small">GSTIN: {inv.seller.gstin}</div>
            <div className="muted small">{inv.seller.address}</div>
            <div className="muted small">Place of supply: {inv.placeOfSupply}</div>
          </div>
          <div className="invoice-party">
            <label>Billed to</label>
            <strong>{inv.buyer.name}</strong>
            <div className="muted small">{inv.buyer.mobile}</div>
            <div className="muted small">{inv.buyer.email}</div>
          </div>
        </div>

        <div className="invoice-journey">
          <span><strong>{inv.journey.route}</strong></span>
          <span className="muted">{fmtDate(inv.journey.date)} · {inv.journey.departureTime} · {inv.journey.busType}</span>
          <span className="muted">Seats: {inv.journey.seats.join(', ')}</span>
        </div>

        <table className="invoice-table">
          <thead>
            <tr><th>#</th><th>Passenger</th><th>Seat</th><th className="num">Fare</th></tr>
          </thead>
          <tbody>
            {inv.passengers.map((p, i) => (
              <tr key={p.seatId}>
                <td>{i + 1}</td>
                <td>{p.name}</td>
                <td>{p.seatId}</td>
                <td className="num">{rupee(p.fare)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="invoice-totals">
          <div className="inv-row"><span>Gross fare</span><span>{rupee(a.baseFare)}</span></div>
          {a.discount > 0 && (
            <div className="inv-row"><span>Discount{a.couponCode ? ` (${a.couponCode})` : ''}</span><span>− {rupee(a.discount)}</span></div>
          )}
          <div className="inv-row"><span>Taxable value</span><span>{rupee(a.taxableValue)}</span></div>
          {hasGst ? (
            <>
              <div className="inv-row"><span>CGST @ {a.gstRate / 2}%</span><span>{rupee(a.cgst)}</span></div>
              <div className="inv-row"><span>SGST @ {a.gstRate / 2}%</span><span>{rupee(a.sgst)}</span></div>
            </>
          ) : (
            <div className="inv-row"><span>GST</span><span>Exempt</span></div>
          )}
          <div className="inv-row total"><span>Total {inv.status === 'CANCELLED' ? 'invoiced' : 'paid'}</span><strong>{rupee(a.amountPaid)}</strong></div>
        </div>

        <p className="muted small invoice-foot">
          This is a computer-generated invoice for a demo booking. Amounts are GST-inclusive.
          {inv.status === 'CANCELLED' && ' This booking was cancelled; refund (if any) is processed separately.'}
        </p>
      </div>
    </div>
  )
}
