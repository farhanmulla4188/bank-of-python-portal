
import { useEffect, useState } from 'react'

import api from '../api/axios'
import AuthContext from './AuthContextValue'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Check existing authentication when the app starts
  useEffect(() => {
    const checkAuthentication = async () => {
      const token = sessionStorage.getItem('access_token')

      if (!token) {
        setIsLoading(false)
        return
      }

      try {
        const response = await api.get('/auth/me')
        setUser(response.data)
      } catch {
        sessionStorage.removeItem('access_token')
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuthentication()
  }, [])

  // Login
  const login = async (credentials) => {
    setIsLoading(true)

    try {
      const response = await api.post(
        '/auth/login',
        credentials
      )

      const token = response.data.access_token

      if (!token) {
        throw new Error('Access token not received')
      }

      sessionStorage.setItem('access_token', token)

      const profileResponse = await api.get('/auth/me')

      setUser(profileResponse.data)

      return profileResponse.data
    } catch (error) {
      sessionStorage.removeItem('access_token')
      setUser(null)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // Logout
  const logout = () => {
    sessionStorage.removeItem('access_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
