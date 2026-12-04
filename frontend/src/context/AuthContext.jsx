import { useCallback, useEffect, useMemo, useState } from 'react'
import { bankApi } from '../api'
import AuthContext from './authStore'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await bankApi.auth.currentUser()
      setUser(currentUser)
      return currentUser
    } catch (error) {
      setUser(null)
      setAuthError(error.status === 401 ? '' : error.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    bankApi.auth.currentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (!active) return
        setUser(null)
        setAuthError(error.status === 401 ? '' : error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    authError,
    refreshUser,
    async loginCustomer(credentials) {
      const currentUser = await bankApi.auth.loginCustomer(credentials)
      setUser(currentUser)
      setAuthError('')
      return currentUser
    },
    async loginStaff(credentials) {
      const currentUser = await bankApi.auth.loginStaff(credentials)
      setUser(currentUser)
      setAuthError('')
      return currentUser
    },
    async register(customer) {
      await bankApi.auth.register(customer)
    },
    async logout() {
      await bankApi.auth.logout()
      setUser(null)
    },
  }), [user, loading, authError, refreshUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
