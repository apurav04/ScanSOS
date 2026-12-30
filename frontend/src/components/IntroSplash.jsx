import React, { useEffect, useState } from 'react'
import Logo from './Logo'
import './IntroSplash.css'

const STORAGE_KEY = 'scansos-logo-seen'
const DURATION_MS = 1500

const shouldShowLogo = () => {
  if (typeof window === 'undefined') return false
  // Never delay someone who opened a public emergency profile from a scan.
  if (/^#\/p(?:\/|$)/i.test(window.location.hash)) return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  try {
    return !sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return false
  }
}

const IntroSplash = () => {
  const [visible, setVisible] = useState(shouldShowLogo)

  useEffect(() => {
    if (!visible) return
    try {
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // The animation can still finish if storage is read-only.
    }
    const dismiss = () => setVisible(false)
    const timer = window.setTimeout(dismiss, DURATION_MS)
    window.addEventListener('hashchange', dismiss)
    window.addEventListener('keydown', dismiss)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('hashchange', dismiss)
      window.removeEventListener('keydown', dismiss)
    }
  }, [visible])

  if (!visible) return null
  return (
    <div className="logo-intro" aria-hidden="true" onClick={() => setVisible(false)}
      style={{ animationDuration: `${DURATION_MS}ms` }}>
      <Logo size="large" variant="light" />
    </div>
  )
}

export default IntroSplash
