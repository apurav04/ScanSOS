import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import ScanAnimation from './ScanAnimation'
import { QrIcon } from './icons'
import { clearSignedInUser, isSignedOut } from '../utils/session'
import './PaymentPage.css'

const loadRazorpayScript = () => new Promise((resolve) => {
  if (typeof window !== 'undefined' && window.Razorpay) {
    resolve(true)
    return
  }
  const script = document.createElement('script')
  script.src = 'https://checkout.razorpay.com/v1/checkout.js'
  script.onload = () => resolve(true)
  script.onerror = () => resolve(false)
  document.body.appendChild(script)
})

const PaymentPage = () => {
  const navigate = useNavigate()
  const profileId = localStorage.getItem('profileId')
  const firstName = localStorage.getItem('firstName') || ''
  const lastName = localStorage.getItem('lastName') || ''

  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!profileId) {
      navigate('/register')
      return
    }
    const loadStatus = async () => {
      try {
        const res = await fetch(`/api/payments/${profileId}/status`)
        if (res.ok) {
          const data = await res.json()
          if (data.qrUnlocked) {
            navigate('/profile', { replace: true })
            return
          }
          setStatus(data)
        } else if (isSignedOut(res)) {
          clearSignedInUser()
          navigate('/login', { replace: true })
        } else if (res.status === 404) {
          setError('Profile not found. Please register again.')
        } else {
          setError('Could not load payment details.')
        }
      } catch {
        setError('Could not reach the server. Please try again.')
      } finally {
        setLoading(false)
      }
    }
    loadStatus()
  }, [profileId, navigate])

  const verifyWithBackend = async (payload) => {
    const verifyRes = await fetch(`/api/payments/${profileId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    const verifyData = await verifyRes.json().catch(() => ({}))
    if (verifyRes.ok && verifyData.qrUnlocked) {
      navigate('/profile', { replace: true })
    } else {
      setError(verifyData.error || verifyData.message || 'Payment verification failed. Please try again.')
      setPaying(false)
    }
  }

  const handlePayNow = async () => {
    if (!profileId || paying) return
    setPaying(true)
    setError(null)
    try {
      const orderRes = await fetch(`/api/payments/${profileId}/create-order`, {
        method: 'POST'
      })
      const orderData = await orderRes.json().catch(() => ({}))
      if (!orderRes.ok) {
        throw new Error(orderData.error || orderData.message || 'Could not start payment order')
      }
      if (orderData.alreadyUnlocked) {
        navigate('/profile', { replace: true })
        return
      }

      if (orderData.mode === 'razorpay' && orderData.keyId) {
        const loaded = await loadRazorpayScript()
        if (!loaded || !window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout. Check your internet connection.')
        }

        const rzp = new window.Razorpay({
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency || 'INR',
          name: 'ScanSOS',
          description: status?.planName || 'ScanSOS Emergency QR Tag',
          order_id: orderData.orderId,
          prefill: {
            name: [firstName, lastName].filter(Boolean).join(' ')
          },
          theme: {
            color: '#0f2747'
          },
          handler: (response) => {
            verifyWithBackend({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature
            }).catch(() => {
              setError('Could not verify payment. Please try again.')
              setPaying(false)
            })
          },
          modal: {
            ondismiss: () => {
              setPaying(false)
            }
          }
        })

        rzp.on('payment.failed', (resp) => {
          setError(resp?.error?.description || 'Payment failed. Your QR remains locked.')
          setPaying(false)
        })

        rzp.open()
        return
      }

      // Fallback demo mode when Razorpay env vars are not set
      await verifyWithBackend({ orderId: orderData.orderId })
    } catch (err) {
      setError(err.message || 'Payment failed. Please try again.')
      setPaying(false)
    }
  }

  if (!profileId) return null

  const amountInr = status?.amountInr ?? 99
  const isRazorpay = status?.mode === 'razorpay'
  const isTestPayment = isRazorpay && status.keyId?.startsWith('rzp_test_')
  const checkoutLabel = isRazorpay
    ? `Pay ₹${amountInr}${isTestPayment ? ' in test mode' : ''}`
    : 'Unlock sticker'

  return (
    <div className="payment-page">
      <ScanAnimation />

      <header className="auth-topbar">
        <div className="auth-topbar-inner">
          <button type="button" className="auth-brand" onClick={() => navigate('/')} aria-label="ScanSOS home">
            <Logo size="medium" />
          </button>
          <div className="auth-topbar-actions">
            <ThemeToggle />
            <button type="button" className="action action--outline action--small" onClick={() => navigate('/profile')}>
              My profile
            </button>
          </div>
        </div>
      </header>

      <main className="payment-main">
        <div className="payment-card">
          <div className="payment-banner">
            <h1 className="payment-title">Your profile is saved</h1>
            <p className="payment-subtitle">
              Download your sticker after checkout, or come back to it from your profile.
            </p>
          </div>

          {loading ? (
            <div className="payment-loading">Loading checkout…</div>
          ) : (
            <div className="payment-body">
              {error && <div className="payment-error" role="alert">{error}</div>}

              {status && <>
                <div className="payment-plan-head">
                  <div className="payment-plan-icon" aria-hidden="true">
                    <QrIcon size={28} />
                  </div>
                  <div>
                    <h2 className="payment-plan-name">Printable QR sticker</h2>
                    <span className="payment-plan-type">PNG download</span>
                  </div>
                  <div className="payment-price">
                    <span className="payment-price-amount">{isRazorpay ? `₹${amountInr}` : 'Free'}</span>
                    <span className="payment-price-note">{isRazorpay ? 'One-time' : 'Demo'}</span>
                  </div>
                </div>

                {isTestPayment && (
                  <p className="payment-test-note">
                    Choose <strong>Netbanking</strong>, pick any bank and select <strong>Success</strong>. No money will be charged.
                  </p>
                )}
              </>}

              <div className="payment-actions">
                {status && <button
                  type="button"
                  className="action"
                  onClick={handlePayNow}
                  disabled={paying}
                >
                  {paying ? 'Processing…' : checkoutLabel}
                </button>}
                <button
                  type="button"
                  className="action action--link"
                  onClick={() => navigate('/profile')}
                  disabled={paying}
                >
                  {status ? 'Do this later' : 'Back to profile'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default PaymentPage
