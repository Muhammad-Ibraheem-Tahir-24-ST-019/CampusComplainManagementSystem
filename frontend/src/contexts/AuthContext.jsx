import React, { createContext, useContext, useState } from 'react'
const AuthContext = createContext(null)
const demoUser = { id: 'demo-manager', name: 'Khairee Manager', email: 'manager@demo.com', role: 'Project manager' }
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('meetingtojira.user')) || demoUser } catch { return demoUser } })
  const login = async (email, password) => {
    if (!email || !password) throw new Error('Enter an email and password to continue.')
    const next = { ...demoUser, email, name: email === demoUser.email ? 'Khairee Manager' : email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) }
    localStorage.setItem('meetingtojira.user', JSON.stringify(next)); setUser(next); return { user: next }
  }
  const register = async (name, email) => { const next = { ...demoUser, name, email }; localStorage.setItem('meetingtojira.user', JSON.stringify(next)); setUser(next); return { user: next } }
  const logout = () => { localStorage.removeItem('meetingtojira.user'); setUser(demoUser) }
  return <AuthContext.Provider value={{ user, token: 'demo', loading: false, isAuthenticated: true, login, register, logout }}>{children}</AuthContext.Provider>
}
export function useAuth() { const ctx = useContext(AuthContext); if (!ctx) throw new Error('useAuth must be used within AuthProvider'); return ctx }
