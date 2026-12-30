import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import mountainDrive from '../assets/mountain-drive.svg'
import { ArrowRightIcon } from './icons'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import './LoginPage.css'

const LoginPage = () => {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format'
    }

    if (!formData.password.trim()) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        const result = await response.json()
        localStorage.setItem('profileId', result.profileId)
        if (result.firstName) localStorage.setItem('firstName', result.firstName)
        if (result.lastName) localStorage.setItem('lastName', result.lastName)
        navigate('/profile')
      } else {
        const error = await response.json()
        setErrors({ submit: error.message || 'Invalid email or password' })
      }
    } catch (error) {
      console.error('Error logging in:', error)
      setErrors({ submit: 'An error occurred. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-scene">
          <img src={mountainDrive} alt="" />
          <Link to="/" aria-label="ScanSOS home">
            <Logo variant="light" />
          </Link>
        </div>
        <section className="login-panel" aria-labelledby="login-title">
          <div className="login-header">
            <Link to="/" className="login-home"><ArrowRightIcon size={17} /> Home</Link>
            <ThemeToggle />
          </div>
          <h1 id="login-title">Welcome back</h1>
          <p className="login-description">Sign in to update your emergency profile or download your QR sticker.</p>

          <form onSubmit={handleSubmit} className="login-form">
            {errors.submit && <div className="error-banner" role="alert">{errors.submit}</div>}
            <div className="form-group">
              <label htmlFor="email">Email address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                autoComplete="email"
              />
              {errors.email && <span id="email-error" className="error-message" role="alert">{errors.email}</span>}
            </div>

            <div className="form-group">
              <div className="login-password-label">
                <label htmlFor="password">Password</label>
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
              <div className="login-password">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
                    fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                    <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                    {showPassword && <path d="M3 3l18 18" />}
                  </svg>
                </button>
              </div>
              {errors.password && <span id="password-error" className="error-message" role="alert">{errors.password}</span>}
            </div>

            <button type="submit" className="action" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : <>Sign in <ArrowRightIcon size={18} /></>}
            </button>
          </form>
          <p className="login-register">New to ScanSOS? <Link to="/register">Create a profile</Link></p>
        </section>
      </div>
    </main>
  )
}

export default LoginPage

