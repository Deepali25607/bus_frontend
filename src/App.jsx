import { useEffect, useRef, useState } from 'react'
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import { getNotifications } from './api.js'
import SearchPage from './pages/SearchPage.jsx'
import ResultsPage from './pages/ResultsPage.jsx'
import SeatPage from './pages/SeatPage.jsx'
import PassengerPage from './pages/PassengerPage.jsx'
import ConfirmationPage from './pages/ConfirmationPage.jsx'
import OperatorPage from './pages/OperatorPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import OperatorRegisterPage from './pages/OperatorRegisterPage.jsx'
import MyBookingsPage from './pages/MyBookingsPage.jsx'
import ReschedulePage from './pages/ReschedulePage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import DriverPage from './pages/DriverPage.jsx'
import ConductorPage from './pages/ConductorPage.jsx'
import TrackPage from './pages/TrackPage.jsx'
import InvoicePage from './pages/InvoicePage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import OffersPage from './pages/OffersPage.jsx'
import WalletPage from './pages/WalletPage.jsx'
import HelpPage from './pages/HelpPage.jsx'

const HOME_BY_ROLE = {
  admin: '/admin',
  operator: '/operator',
  driver: '/driver',
  conductor: '/conductor',
  customer: '/my-bookings',
}

// Guards a route by login (and optionally by role).
function Protected({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="container"><p>Loading…</p></div>
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (roles && !roles.includes(user.role)) {
    const home = HOME_BY_ROLE[user.role] || '/'
    return (
      <div className="container">
        <div className="empty">
          <p className="error-banner">This page is for {roles.join(' / ')} accounts. You're signed in as <strong>{user.role}</strong>.</p>
          <Link to={home} className="btn btn-primary">Go to my dashboard</Link>
        </div>
      </div>
    )
  }
  return children
}

function NotificationBell() {
  const [unread, setUnread] = useState(0)
  const location = useLocation()

  useEffect(() => {
    let active = true
    const refresh = () =>
      getNotifications()
        .then((d) => active && setUnread(d.unread))
        .catch(() => {})
    refresh()
    const id = setInterval(refresh, 15000) // poll every 15s
    return () => {
      active = false
      clearInterval(id)
    }
  }, [location.pathname]) // also refresh on navigation (e.g. after reading)

  return (
    <Link to="/notifications" className="bell" title="Notifications">
      🔔
      {unread > 0 && <span className="bell-badge">{unread > 9 ? '9+' : unread}</span>}
    </Link>
  )
}

// The links shown inside the profile dropdown, by role.
const ROLE_LINKS = {
  customer: [
    ['/my-bookings', 'My Bookings'],
    ['/wallet', 'Wallet'],
  ],
  operator: [['/operator', 'Operator Portal']],
  driver: [['/driver', 'Driver']],
  conductor: [['/conductor', 'Conductor']],
  admin: [['/admin', 'Admin Portal']],
}

function UserMenu({ user, logout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const location = useLocation()

  // Close the menu on navigation.
  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  // Close when clicking outside.
  useEffect(() => {
    function onDoc(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const initial = (user.name || '?').charAt(0).toUpperCase()
  const roleLinks = ROLE_LINKS[user.role] || []

  return (
    <div className="user-dropdown" ref={ref}>
      <button
        className="user-chip-btn"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <span className="avatar">{initial}</span>
        <span className="user-chip-name">{user.name}</span>
        <span className="caret">▾</span>
      </button>

      {open && (
        <div className="dropdown-menu" role="menu">
          <div className="dropdown-head">
            <span className="avatar lg">{initial}</span>
            <div>
              <strong>{user.name}</strong>
              <div className="muted small">{user.email}</div>
              <span className="role-badge">{user.role}</span>
            </div>
          </div>

          <div className="dropdown-links">
            <Link to="/profile">My Account</Link>
            {roleLinks.map(([to, label]) => (
              <Link key={to} to={to}>{label}</Link>
            ))}
            <Link to="/notifications">Notifications</Link>
            <Link to="/help">Help &amp; Support</Link>
          </div>

          <button className="dropdown-logout" onClick={logout}>Logout</button>
        </div>
      )}
    </div>
  )
}

function Header() {
  const { user, logout } = useAuth()
  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="logo">
          <span className="logo-icon">🐯</span> Bengal Tiger
        </Link>
        <nav className="nav">
          <Link to="/">Search</Link>
          <Link to="/offers">Offers</Link>
          {user ? (
            <span className="user-menu">
              <NotificationBell />
              <UserMenu user={user} logout={logout} />
            </span>
          ) : (
            <Link to="/login" className="btn btn-primary nav-login">Login</Link>
          )}
        </nav>
      </div>
    </header>
  )
}

function App() {
  return (
    <div className="app">
      <Header />

      <main className="main">
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/search" element={<ResultsPage />} />
          <Route path="/bus/:id" element={<SeatPage />} />
          <Route path="/passengers" element={<PassengerPage />} />
          <Route path="/confirmation/:pnr" element={<ConfirmationPage />} />
          <Route path="/invoice/:pnr" element={<InvoicePage />} />
          <Route path="/track/:pnr" element={<TrackPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register-operator" element={<OperatorRegisterPage />} />
          <Route
            path="/my-bookings"
            element={
              <Protected roles={['customer']}>
                <MyBookingsPage />
              </Protected>
            }
          />
          <Route
            path="/reschedule/:pnr"
            element={
              <Protected roles={['customer']}>
                <ReschedulePage />
              </Protected>
            }
          />
          <Route
            path="/notifications"
            element={
              <Protected>
                <NotificationsPage />
              </Protected>
            }
          />
          <Route
            path="/profile"
            element={
              <Protected>
                <ProfilePage />
              </Protected>
            }
          />
          <Route
            path="/wallet"
            element={
              <Protected roles={['customer']}>
                <WalletPage />
              </Protected>
            }
          />
          <Route
            path="/help"
            element={
              <Protected>
                <HelpPage />
              </Protected>
            }
          />
          <Route
            path="/operator"
            element={
              <Protected roles={['operator', 'admin']}>
                <OperatorPage />
              </Protected>
            }
          />
          <Route
            path="/driver"
            element={
              <Protected roles={['driver', 'admin']}>
                <DriverPage />
              </Protected>
            }
          />
          <Route
            path="/conductor"
            element={
              <Protected roles={['conductor', 'admin']}>
                <ConductorPage />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected roles={['admin']}>
                <AdminPage />
              </Protected>
            }
          />
        </Routes>
      </main>

      <footer className="footer">
        <div className="container">
          Bengal Tiger · Online Bus Booking MVP · Demo build (not for real payments)
        </div>
      </footer>
    </div>
  )
}

export default App
