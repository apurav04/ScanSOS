import React from 'react'
import './Logo.css'

const SIZES = { small: '28px', medium: '36px', large: '56px' }

const Logo = ({ size = 'medium', variant = 'default', className = '' }) => {
  const isLight = variant === 'light'
  return (
    <div
      className={`logo-container ${isLight ? 'logo--light' : ''} ${className}`}
      style={{ '--logo-size': SIZES[size] || SIZES.medium }}
    >
      <svg className="logo-icon" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="40" height="40" rx="7" className="logo-mark-bg" />
        <rect x="7" y="7" width="10" height="10" rx="1.5" className="logo-mark-fg" fill="none" strokeWidth="2.4" />
        <rect x="10.5" y="10.5" width="3" height="3" className="logo-mark-dot" />
        <rect x="23" y="7" width="10" height="10" rx="1.5" className="logo-mark-fg" fill="none" strokeWidth="2.4" />
        <rect x="26.5" y="10.5" width="3" height="3" className="logo-mark-dot" />
        <rect x="7" y="23" width="10" height="10" rx="1.5" className="logo-mark-fg" fill="none" strokeWidth="2.4" />
        <rect x="10.5" y="26.5" width="3" height="3" className="logo-mark-dot" />
        <path d="M24 28h9M28.5 23.5v9" className="logo-mark-signal" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="logo-text">Scan<span className="logo-text-accent">SOS</span></span>
    </div>
  )
}

export default Logo
