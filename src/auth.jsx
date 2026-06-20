import { createContext, useContext, useEffect, useState } from 'react'
import {
  tokenStore,
  getMe,
  login as apiLogin,
  register as apiRegister,
  registerOperator as apiRegisterOperator,
  updateProfile as apiUpdateProfile,
} from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On load, if we have a saved token, fetch the current user.
  useEffect(() => {
    const token = tokenStore.get()
    if (!token) {
      setLoading(false)
      return
    }
    getMe()
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  async function login(identifier, password) {
    const { token, user } = await apiLogin({ identifier, password })
    tokenStore.set(token)
    setUser(user)
    return user
  }

  async function register(payload) {
    const { token, user } = await apiRegister(payload)
    tokenStore.set(token)
    setUser(user)
    return user
  }

  async function registerOperator(payload) {
    const { token, user } = await apiRegisterOperator(payload)
    tokenStore.set(token)
    setUser(user)
    return user
  }

  async function saveProfile(patch) {
    const { user } = await apiUpdateProfile(patch)
    setUser(user)
    return user
  }

  function logout() {
    tokenStore.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, registerOperator, saveProfile, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
