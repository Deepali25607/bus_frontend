// Small wrapper around the backend REST API.
// Locally the backend runs on http://localhost:3000 (see bus-backend). In a
// deployed build, set VITE_API_URL (e.g. on Vercel) to the backend's public URL.
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')

const TOKEN_KEY = 'bt_token'
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request(path, options = {}) {
  const token = tokenStore.get()
  const headers = { ...(options.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data
}

export function getCities() {
  return request('/api/cities')
}

export function getConfig() {
  return request('/api/config')
}

export function getOffers() {
  return request('/api/offers')
}

export function getPopularRoutes() {
  return request('/api/popular-routes')
}

export function searchBuses({ source, destination, date }) {
  const params = new URLSearchParams({ source, destination, date: date || '' })
  return request(`/api/search?${params.toString()}`)
}

export function getBus(id, from, to) {
  const q = from && to ? `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : ''
  return request(`/api/buses/${id}${q}`)
}

export function createBooking(payload) {
  return request('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function getBooking(pnr) {
  return request(`/api/bookings/${pnr}`)
}

export function getInvoice(pnr) {
  return request(`/api/bookings/${encodeURIComponent(pnr)}/invoice`)
}

// ---- Operator portal ----

export function getOperatorOptions() {
  return request('/api/operator/options')
}

export function listOperatorBuses(operator) {
  const q = operator ? `?operator=${encodeURIComponent(operator)}` : ''
  return request(`/api/operator/buses${q}`)
}

export function addOperatorBus(payload) {
  return request('/api/operator/buses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function updateOperatorBus(id, payload) {
  return request(`/api/operator/buses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function deleteOperatorBus(id) {
  return request(`/api/operator/buses/${id}`, { method: 'DELETE' })
}

export function addCity(name) {
  return request('/api/operator/cities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
}

export function getManifest(id) {
  return request(`/api/operator/buses/${id}/manifest`)
}

// ---- Staff Management ----
// `operator` is only used by admins (to scope to a specific operator); for an
// operator login the backend ignores it and uses their own organization.

export function listStaff(operator) {
  const q = operator ? `?operator=${encodeURIComponent(operator)}` : ''
  return request(`/api/operator/staff${q}`)
}

export function createStaff(payload, operator) {
  const q = operator ? `?operator=${encodeURIComponent(operator)}` : ''
  return request(`/api/operator/staff${q}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function updateStaff(id, patch, operator) {
  const q = operator ? `?operator=${encodeURIComponent(operator)}` : ''
  return request(`/api/operator/staff/${id}${q}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

export function deleteStaff(id, operator) {
  const q = operator ? `?operator=${encodeURIComponent(operator)}` : ''
  return request(`/api/operator/staff/${id}${q}`, { method: 'DELETE' })
}

export function getOperatorDashboard(operator) {
  const q = operator ? `?operator=${encodeURIComponent(operator)}` : ''
  return request(`/api/operator/dashboard${q}`)
}

export function getOperatorReviewList(operator) {
  const q = operator ? `?operator=${encodeURIComponent(operator)}` : ''
  return request(`/api/operator/reviews${q}`)
}

export function replyToReview(id, text) {
  return request(`/api/operator/reviews/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
}

// ---- Coupons (customer checkout) ----

export function validateCoupon(code, amount) {
  return request(`/api/coupons/${encodeURIComponent(code)}/validate?amount=${amount}`)
}

// ---- Admin portal ----

export function getAdminStats() {
  return request('/api/admin/stats')
}

export function getAdminBookings() {
  return request('/api/admin/bookings')
}

export function getAdminOperators() {
  return request('/api/admin/operators')
}

export function getAdminAnalytics() {
  return request('/api/admin/analytics')
}

export function cancelBooking(pnr) {
  return request(`/api/admin/bookings/${pnr}/cancel`, { method: 'POST' })
}

export function getCoupons() {
  return request('/api/admin/coupons')
}

export function addCoupon(payload) {
  return request('/api/admin/coupons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function deleteCoupon(code) {
  return request(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: 'DELETE' })
}

export function getAdminSettings() {
  return request('/api/admin/settings')
}

export function updateAdminSettings(patch) {
  return request('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

// ---- Reviews & ratings (BRD §7.11) ----

export function getOperatorReviews(name) {
  return request(`/api/operators/${encodeURIComponent(name)}/reviews`)
}

export function submitReview(pnr, payload) {
  return request(`/api/my/bookings/${encodeURIComponent(pnr)}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function getAdminReviews() {
  return request('/api/admin/reviews')
}

export function deleteReview(id) {
  return request(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// ---- Authentication ----

export function register(payload) {
  return request('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function registerOperator(payload) {
  return request('/api/auth/register-operator', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function login(payload) {
  return request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

// ---- Operator onboarding (admin) ----

export function getOperatorAccounts(status) {
  const q = status ? `?status=${encodeURIComponent(status)}` : ''
  return request(`/api/admin/operator-accounts${q}`)
}

export function approveOperator(id) {
  return request(`/api/admin/operator-accounts/${encodeURIComponent(id)}/approve`, { method: 'POST' })
}

export function rejectOperator(id, reason) {
  return request(`/api/admin/operator-accounts/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  })
}

export function deactivateOperator(id, reason) {
  return request(`/api/admin/operator-accounts/${encodeURIComponent(id)}/deactivate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  })
}

export function activateOperator(id) {
  return request(`/api/admin/operator-accounts/${encodeURIComponent(id)}/activate`, { method: 'POST' })
}

export function getMe() {
  return request('/api/auth/me')
}

export function updateProfile(patch) {
  return request('/api/auth/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

export function changePassword(payload) {
  return request('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function getMyBookings() {
  return request('/api/my/bookings')
}

export function getMyWallet() {
  return request('/api/my/wallet')
}

// ---- Support tickets ----

export function getMyTickets() {
  return request('/api/my/tickets')
}

export function createTicket(payload) {
  return request('/api/my/tickets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function replyMyTicket(id, text) {
  return request(`/api/my/tickets/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
}

export function getAdminTickets(status) {
  const q = status ? `?status=${encodeURIComponent(status)}` : ''
  return request(`/api/admin/tickets${q}`)
}

export function replyAdminTicket(id, text) {
  return request(`/api/admin/tickets/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
}

export function setTicketStatus(id, status) {
  return request(`/api/admin/tickets/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}

// ---- Saved travellers ----

export function getMyPassengers() {
  return request('/api/my/passengers')
}

export function addMyPassenger(payload) {
  return request('/api/my/passengers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function deleteMyPassenger(id) {
  return request(`/api/my/passengers/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function getCancelQuote(pnr) {
  return request(`/api/my/bookings/${encodeURIComponent(pnr)}/cancel-quote`)
}

export function cancelMyBooking(pnr) {
  return request(`/api/my/bookings/${encodeURIComponent(pnr)}/cancel`, { method: 'POST' })
}

export function rescheduleMyBooking(pnr, payload) {
  return request(`/api/my/bookings/${encodeURIComponent(pnr)}/reschedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

// ---- Driver module ----

export function getDriverTrips() {
  return request('/api/driver/trips')
}

export function startTrip(id) {
  return request(`/api/driver/trips/${id}/start`, { method: 'POST' })
}

export function endTrip(id) {
  return request(`/api/driver/trips/${id}/end`, { method: 'POST' })
}

// ---- Conductor module ----

export function getConductorTrips() {
  return request('/api/conductor/trips')
}

export function getTripManifest(id) {
  return request(`/api/conductor/trips/${id}/manifest`)
}

export function verifyTicket(id, q) {
  return request(`/api/conductor/trips/${id}/verify?q=${encodeURIComponent(q)}`)
}

export function boardPassenger(id, pnr, seatId) {
  return request(`/api/conductor/trips/${id}/board`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pnr, seatId }),
  })
}

export function noShowPassenger(id, pnr, seatId) {
  return request(`/api/conductor/trips/${id}/noshow`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pnr, seatId }),
  })
}

export function resetBoarding(id, pnr, seatId) {
  return request(`/api/conductor/trips/${id}/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pnr, seatId }),
  })
}

export function advanceTrip(id) {
  return request(`/api/driver/trips/${id}/advance`, { method: 'POST' })
}

export function reportDelay(id, minutes) {
  return request(`/api/driver/trips/${id}/delay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ minutes }),
  })
}

// ---- Live tracking (customer) ----

export function trackBooking(pnr) {
  return request(`/api/track/${encodeURIComponent(pnr)}`)
}

// ---- Notifications ----

export function getNotifications() {
  return request('/api/notifications')
}

export function markNotificationsRead() {
  return request('/api/notifications/read', { method: 'POST' })
}
