import React, { useEffect, useState } from 'react'
import './ContactOtp.css'

const postJson = async (url, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  return { ok: response.ok, data }
}

/**
 * Send / enter / verify flow for one emergency-contact phone or email.
 * `value` is the trimmed field value; `canSend` is false while the field is empty or invalid.
 */
const ContactOtp = ({ channel, value, canSend, verified, onVerified, purpose = 'contact' }) => {
  const [stage, setStage] = useState('idle')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setStage('idle')
    setCode('')
    setMessage('')
    setError('')
  }, [value])

  if (verified) {
    return (
      <div className="otp-status otp-status--verified" role="status">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        {channel === 'phone' ? 'Phone verified' : 'Email verified'}
      </div>
    )
  }

  const sendCode = async () => {
    setLoading(true)
    setError('')
    try {
      const { ok, data } = await postJson('/api/otp/send', { channel, target: value, purpose })
      if (!ok) {
        setError(data.message || 'Could not send code')
        return
      }
      setStage('sent')
      setCode('')
      setMessage(data.message || 'Verification code sent')
      setDemoCode(data.demoCode || '')
    } catch {
      setError('Could not reach the server. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = async () => {
    setLoading(true)
    setError('')
    try {
      const { ok, data } = await postJson('/api/otp/verify', { channel, target: value, code })
      if (ok && data.verified) {
        onVerified(value)
        return
      }
      setError(data.message || 'Verification failed')
      if (data.attemptsRemaining === undefined) {
        setStage('idle')
      }
    } catch {
      setError('Could not reach the server. Try again.')
    } finally {
      setLoading(false)
    }
  }

  if (stage === 'idle') {
    return (
      <div className="otp-block">
        <button type="button" className="action action--outline action--small" onClick={sendCode} disabled={!canSend || loading}>
          {loading ? 'Sending…' : 'Send code'}
        </button>
        {error && <span className="otp-error">{error}</span>}
      </div>
    )
  }

  return (
    <div className="otp-block">
      <p className="otp-message">
        {message}
        {demoCode && <> &middot; Demo mode, use <strong>{demoCode}</strong></>}
      </p>
      <div className="otp-row">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="otp-input"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (code.length >= 4) verifyCode()
            }
          }}
          placeholder="Enter code"
          aria-label={`Verification code for ${channel}`}
        />
        <button type="button" className="action action--small" onClick={verifyCode} disabled={code.length < 4 || loading}>
          {loading ? 'Checking…' : 'Verify'}
        </button>
        <button type="button" className="action action--link action--small" onClick={sendCode} disabled={loading}>
          Resend
        </button>
      </div>
      {error && <span className="otp-error">{error}</span>}
    </div>
  )
}

export default ContactOtp
