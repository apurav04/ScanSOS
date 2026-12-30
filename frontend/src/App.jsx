import React, { useLayoutEffect } from 'react'
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import LandingPage from './components/LandingPage'
import RegistrationForm from './components/RegistrationForm'
import LoginPage from './components/LoginPage'
import ForgotPassword from './components/ForgotPassword'
import ProfilePage from './components/ProfilePage'
import PaymentPage from './components/PaymentPage'
import PublicProfilePage from './components/PublicProfilePage'
import IntroSplash from './components/IntroSplash'
import './App.css'

function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function App() {
  return (
    <ThemeProvider>
      <IntroSplash />
      <Router>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegistrationForm />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/p/:slug" element={<PublicProfilePage />} />
        </Routes>
      </Router>
    </ThemeProvider>
  )
}

export default App

