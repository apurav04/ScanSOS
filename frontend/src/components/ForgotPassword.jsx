import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import './ForgotPassword.css'

const REDIRECT_SECONDS = 10

const ForgotPassword = () => {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const [step, setStep] = useState(1) // 1: email, 2: email OTP, 3: new password, 4: success
  const [redirectCountdown, setRedirectCountdown] = useState(REDIRECT_SECONDS)
  const timerRef = useRef(null)
  const [formData, setFormData] = useState({
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [otpInfo, setOtpInfo] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (step !== 4) return
    setRedirectCountdown(REDIRECT_SECONDS)
    timerRef.current = setInterval(() => {
      setRedirectCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current)
          navigate('/')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [step, navigate])

  const handleGoHome = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    navigate('/')
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'otp' ? value.replace(/\D/g, '') : value
    }))
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const sendResetOtp = async () => {
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: formData.email.trim() })
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data.message || 'Could not send verification code')
    }
    return data
  }

  const handleEmailSubmit = async (e) => {
    e.preventDefault()

    if (!formData.email.trim()) {
      setErrors({ email: 'Email is required' })
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setErrors({ email: 'Invalid email format' })
      return
    }

    setIsSubmitting(true)
    setErrors({})

    try {
      const data = await sendResetOtp()
      if (data.otpSent) {
        setOtpInfo(data.message || 'Verification code sent to your email')
        setDemoCode(data.demoCode || '')
        setStep(2)
      } else {
        setErrors({ submit: data.message || 'If an account exists with this email, a verification code has been sent.' })
      }
    } catch (error) {
      setErrors({ submit: error.message || 'An error occurred. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendOtp = async () => {
    setIsSubmitting(true)
    setErrors({})
    try {
      const data = await sendResetOtp()
      setOtpInfo('A new verification code was sent to your email')
      setDemoCode(data.demoCode || '')
      setFormData(prev => ({ ...prev, otp: '' }))
    } catch (error) {
      setErrors({ submit: error.message || 'Could not resend code' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOtpSubmit = async (e) => {
    e.preventDefault()

    if (!formData.otp.trim() || formData.otp.trim().length < 4) {
      setErrors({ otp: 'Please enter the verification code from your email' })
      return
    }

    setIsSubmitting(true)
    setErrors({})

    try {
      const response = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'email',
          target: formData.email.trim(),
          code: formData.otp.trim()
        })
      })
      const data = await response.json().catch(() => ({}))

      if (response.ok && data.verified) {
        setStep(3)
      } else {
        setErrors({ otp: data.message || 'Invalid or expired code' })
      }
    } catch {
      setErrors({ submit: 'An error occurred. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePasswordReset = async (e) => {
    e.preventDefault()

    const newErrors = {}

    if (!formData.newPassword.trim()) {
      newErrors.newPassword = 'New password is required'
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters'
    }

    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsSubmitting(true)
    setErrors({})

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email.trim(),
          newPassword: formData.newPassword
        })
      })

      if (response.ok) {
        setStep(4)
      } else {
        const error = await response.json().catch(() => ({}))
        setErrors({ submit: error.message || 'Failed to reset password' })
      }
    } catch {
      setErrors({ submit: 'An error occurred. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-container">
        <div className="forgot-password-card">
          <div className="forgot-password-header">
            <button
              className="action action--link action--small"
              onClick={() => navigate('/login')}
            >
              ← Sign in
            </button>
            <Logo size="small" variant={theme === 'dark' ? 'light' : 'default'} />
            <ThemeToggle />
          </div>

          <div className="forgot-password-content">
            <h1 className="forgot-password-title">{['', 'Reset your password', 'Check your email', 'Choose a new password', 'Password changed'][step]}</h1>

            {step === 1 && (
              <>
                <p className="forgot-password-subtitle">We’ll send a code to the email you use to sign in.</p>
                <form onSubmit={handleEmailSubmit} className="forgot-password-form">
                  {errors.submit && (
                    <div className="error-banner">
                      {errors.submit}
                    </div>
                  )}

                  <div className="form-group">
                    <label htmlFor="email">Email address</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={errors.email ? 'error' : ''}
                      autoComplete="email"
                    />
                    {errors.email && <span className="error-message">{errors.email}</span>}
                  </div>

                  <button
                    type="submit"
                    className="action"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Sending…' : 'Send code'}
                  </button>
                </form>
              </>
            )}

            {step === 2 && (
              <>
                <p className="forgot-password-subtitle">
                  {otpInfo}
                  {demoCode && <> &middot; Demo mode, use <strong>{demoCode}</strong></>}
                </p>
                <form onSubmit={handleOtpSubmit} className="forgot-password-form">
                  {errors.submit && (
                    <div className="error-banner">
                      {errors.submit}
                    </div>
                  )}

                  <div className="form-group">
                    <label htmlFor="otp">Verification code</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      id="otp"
                      name="otp"
                      value={formData.otp}
                      onChange={handleInputChange}
                      className={errors.otp ? 'error' : ''}
                      placeholder="Enter 4-digit code"
                    />
                    {errors.otp && <span className="error-message">{errors.otp}</span>}
                  </div>

                  <button
                    type="submit"
                    className="action"
                    disabled={isSubmitting || formData.otp.trim().length < 4}
                  >
                    {isSubmitting ? 'Verifying…' : 'Verify code'}
                  </button>

                  <button
                    type="button"
                    className="action action--link action--small"
                    onClick={handleResendOtp}
                    disabled={isSubmitting}
                  >
                    Resend code
                  </button>
                </form>
              </>
            )}

            {step === 3 && (
              <>
                <form onSubmit={handlePasswordReset} className="forgot-password-form">
                  {errors.submit && (
                    <div className="error-banner">
                      {errors.submit}
                    </div>
                  )}

                  <div className="form-group">
                    <label htmlFor="newPassword">New password</label>
                    <input
                      type="password"
                      id="newPassword"
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      className={errors.newPassword ? 'error' : ''}
                      autoComplete="new-password"
                      placeholder="At least 6 characters"
                    />
                    {errors.newPassword && <span className="error-message">{errors.newPassword}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="confirmPassword">Confirm new password</label>
                    <input
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      className={errors.confirmPassword ? 'error' : ''}
                      autoComplete="new-password"
                    />
                    {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
                  </div>

                  <button
                    type="submit"
                    className="action"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Saving…' : 'Save password'}
                  </button>
                </form>
              </>
            )}

            {step === 4 && (
              <div className="forgot-password-success">
                <p className="success-message">
                  You can now sign in with your new password.
                </p>
                <p className="success-redirect">
                  Redirecting to home in <strong>{redirectCountdown}</strong> second{redirectCountdown !== 1 ? 's' : ''}...
                </p>
                <button
                  type="button"
                  className="action success-home-button"
                  onClick={handleGoHome}
                >
                  Go home
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
