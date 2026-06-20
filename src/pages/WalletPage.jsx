import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyWallet } from '../api.js'

const rupee = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

function fmt(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function WalletPage() {
  const [wallet, setWallet] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyWallet()
      .then(setWallet)
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="container"><p className="error-banner">{error}</p></div>
  if (!wallet) return <div className="container"><p>Loading wallet…</p></div>

  return (
    <div className="container wallet-page">
      <h2>My Wallet</h2>

      <div className="wallet-balance-card">
        <span className="muted small">Available balance</span>
        <div className="wallet-balance">{rupee(wallet.balance)}</div>
        <p className="muted small">Cancellation refunds land here instantly and can be used on your next booking.</p>
      </div>

      <h3>Transaction history</h3>
      {wallet.transactions.length === 0 ? (
        <div className="empty">
          <p>No wallet transactions yet. Refunds from cancellations will appear here.</p>
          <Link to="/" className="btn btn-primary">Search buses</Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Date</th><th>Description</th><th>Type</th><th className="num">Amount</th><th className="num">Balance</th></tr>
            </thead>
            <tbody>
              {wallet.transactions.map((t) => (
                <tr key={t.id}>
                  <td>{fmt(t.at)}</td>
                  <td>{t.reason}</td>
                  <td>
                    <span className={`status-chip ${t.type === 'credit' ? 'active' : 'rejected'}`}>
                      {t.type === 'credit' ? 'Credit' : 'Debit'}
                    </span>
                  </td>
                  <td className={`num ${t.type === 'credit' ? 'text-green' : 'text-red'}`}>
                    {t.type === 'credit' ? '+' : '−'} {rupee(t.amount)}
                  </td>
                  <td className="num">{rupee(t.balanceAfter)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
