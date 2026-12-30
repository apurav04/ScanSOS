import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ThemeToggle from './ThemeToggle'
import Logo from './Logo'
import { BellIcon, CheckIcon } from './icons'
import TagInvite from './TagInvite'
import './PublicProfilePage.css'

const Glyph = ({ children }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

const DropGlyph = () => <Glyph><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /></Glyph>
const PinGlyph = () => <Glyph><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></Glyph>
const NoteGlyph = () => <Glyph><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></Glyph>
const PhoneGlyph = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 4h3.5l1.5 4-2.2 1.4a11 11 0 0 0 6.8 6.8L16 14l4 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4z" />
  </svg>
)

// Browsers only expose geolocation on HTTPS (or localhost), so over plain HTTP (e.g. a LAN IP)
// this resolves with an 'insecure' reason instead of silently sending no location.
const getReporterLocation = () => new Promise((resolve) => {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    resolve({ error: 'unavailable' })
    return
  }
  if (!window.isSecureContext) {
    resolve({ error: 'insecure' })
    return
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => resolve({
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: pos.coords.accuracy
    }),
    (err) => resolve({
      error: err && err.code === 1 ? 'denied' : err && err.code === 3 ? 'timeout' : 'unavailable'
    }),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
  )
})

const locationMissText = (reason) => {
  switch (reason) {
    case 'insecure':
      return ' Location was not shared because this page is not on HTTPS — open it through the phone-demo https link.'
    case 'denied':
      return ' Location was not shared — permission was declined. Allow location in the browser site settings and try again.'
    case 'timeout':
      return ' Location timed out, so no map link was included.'
    default:
      return ' Location was unavailable, so no map link was included.'
  }
}

const PublicProfilePage = () => {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showEmergencyPopup, setShowEmergencyPopup] = useState(false)
  const [showLocationPopup, setShowLocationPopup] = useState(false)
  const [notifyLoading, setNotifyLoading] = useState(false)
  const [notifyMessage, setNotifyMessage] = useState(null)
  const [notifySuccess, setNotifySuccess] = useState(false)
  const [notifyStage, setNotifyStage] = useState(null)
  const [sharedMapsLink, setSharedMapsLink] = useState(null)

  useEffect(() => {
    if (!slug) {
      setError('Invalid link')
      setLoading(false)
      return
    }
    const fetchProfile = async () => {
      try {
        const res = await fetch(`/api/profiles/public/slug/${encodeURIComponent(slug)}`)
        if (res.ok) {
          const data = await res.json()
          setProfile(data)
          setShowEmergencyPopup(true)
        } else {
          setError('Profile not found')
        }
      } catch (err) {
        setError('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [slug])

  const triggerEmergency = async (includeLocation = true) => {
    if (!profile) return
    setNotifyLoading(true)
    setNotifySuccess(false)
    setNotifyMessage(null)
    setSharedMapsLink(null)
    try {
      let position = null
      if (includeLocation) {
        setNotifyStage('locating')
        position = await getReporterLocation()
      }
      const hasLocation = typeof position?.latitude === 'number' && typeof position?.longitude === 'number'
      setNotifyStage('sending')
      const res = await fetch(`/api/emergency/${encodeURIComponent(slug)}/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentGiven: true,
          latitude: hasLocation ? position.latitude : null,
          longitude: hasLocation ? position.longitude : null,
          geoAccuracy: hasLocation ? (position.accuracy ?? null) : null,
          deviceInfo: typeof navigator !== 'undefined' ? (navigator.userAgent || 'unknown') : 'unknown'
        })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        setNotifySuccess(true)
        if (data.locationShared) {
          setNotifyMessage('Alert submitted with your location.')
          setSharedMapsLink(data.mapsLink || null)
        } else if (!includeLocation) {
          setNotifyMessage('Alert submitted without an exact location. If you call 112, tell them where you are.')
        } else {
          setNotifyMessage('Alert submitted without your location.' + locationMissText(position?.error) + ' If you call 112, tell them where you are.')
        }
        setShowEmergencyPopup(false)
        setShowLocationPopup(false)
      } else {
        setNotifyMessage(data.error || 'Failed to send alert. Please try again.')
      }
    } catch (err) {
      setNotifyMessage('Failed to send alert. Please try again.')
    } finally {
      setNotifyLoading(false)
      setNotifyStage(null)
    }
  }

  const handlePopupYes = () => {
    setShowEmergencyPopup(false)
    setShowLocationPopup(true)
  }

  const handlePopupNo = () => {
    setShowEmergencyPopup(false)
  }

  const handleLocationShare = () => {
    setShowLocationPopup(false)
    triggerEmergency(true)
  }

  const handleLocationSkip = () => {
    setShowLocationPopup(false)
    triggerEmergency(false)
  }

  if (loading) {
    return (
      <div className="public-profile-page">
        <div className="public-profile-loading">
          <div className="public-profile-loading-spinner" aria-hidden="true" />
          <p className="public-profile-loading-text">Loading emergency profile…</p>
        </div>
      </div>
    )
  }
  if (error || !profile) {
    return (
      <div className="public-profile-page">
        <div className="public-profile-error-state">
          <div className="public-profile-error-icon" aria-hidden="true">!</div>
          <h2 className="public-profile-error-title">Profile not found</h2>
          <p className="public-profile-error-text">{error || 'This link may be invalid or the profile is no longer available.'}</p>
          <button type="button" className="action action--outline" onClick={() => navigate('/')}>
            Back to home
          </button>
        </div>
      </div>
    )
  }

  const displayName = [profile.firstName, profile.lastName].filter(Boolean).join(' ') || 'This person'
  const initials = ((profile.firstName?.[0] || '') + (profile.lastName?.[0] || '')) || '?'

  return (
    <div className="public-profile-page">
      {showEmergencyPopup && (
        <div className="emergency-popup-overlay" role="dialog" aria-modal="true" aria-labelledby="emergency-popup-title">
          <div className="emergency-popup">
            <h2 id="emergency-popup-title" className="emergency-popup-title">Does {displayName} need help?</h2>
            <p className="emergency-popup-text">
              You can email their emergency contacts. If you allow location access, the email will include a map link.
              For an ambulance, call <a href="tel:112">112</a>.
            </p>
            <div className="emergency-popup-actions">
              <button type="button" className="action action--alert" onClick={handlePopupYes} disabled={notifyLoading}>
                Notify contacts
              </button>
              <button type="button" className="action action--outline" onClick={handlePopupNo} disabled={notifyLoading}>
                View details only
              </button>
            </div>
          </div>
        </div>
      )}

      {showLocationPopup && (
        <div className="emergency-popup-overlay" role="dialog" aria-modal="true" aria-labelledby="location-popup-title">
          <div className="emergency-popup">
            <h2 id="location-popup-title" className="emergency-popup-title">Share your location?</h2>
            <p className="emergency-popup-text">
              To send {displayName}’s contacts a map link to where you are, we need your device location.
              If you skip, the alert will still be sent with the exact location marked as unknown.
            </p>
            <div className="emergency-popup-actions">
              <button type="button" className="action action--alert" onClick={handleLocationShare} disabled={notifyLoading}>
                Share location &amp; notify
              </button>
              <button type="button" className="action action--outline" onClick={handleLocationSkip} disabled={notifyLoading}>
                Skip location &amp; notify
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="public-profile-header">
        <div className="public-profile-header-inner">
          <button type="button" className="auth-brand" onClick={() => navigate('/')} aria-label="ScanSOS home">
            <Logo size="medium" />
          </button>
          <ThemeToggle />
        </div>
      </header>
      <main className="public-profile-main">
        <article className="public-profile-card">
          <div className="pp-band">
            <span className="pp-band-label">Emergency ID</span>
          </div>

          <div className="public-profile-hero">
            <div className="pp-photo-ring">
              {profile.photoUrl ? (
                <div className="public-profile-photo-wrap">
                  <img src={profile.photoUrl} alt="" className="public-profile-photo" />
                </div>
              ) : (
                <div className="public-profile-photo-placeholder" aria-hidden="true">
                  <span className="public-profile-photo-initials">{initials}</span>
                </div>
              )}
            </div>
            <h1 className="public-profile-name">{displayName}</h1>
            <p className="public-profile-subtitle">Details provided by the profile owner</p>
          </div>

          {notifyMessage && (
            <div className={`public-profile-notify-msg ${notifySuccess ? 'success' : 'error'}`} role="alert">
              {notifySuccess && <CheckIcon size={18} />}
              <span>
                {notifyMessage}
                {sharedMapsLink && (
                  <>
                    {' '}
                    <a href={sharedMapsLink} target="_blank" rel="noopener noreferrer" className="pp-notify-link">
                      View shared location
                    </a>
                  </>
                )}
              </span>
            </div>
          )}

          <div className="pp-vitals">
            <div className="pp-vital pp-vital--blood">
              <span className="pp-vital-label">
                <DropGlyph />
                Blood group
              </span>
              <span className="pp-vital-value">{profile.bloodGroup || 'Not given'}</span>
            </div>
            <div className="pp-vital">
              <span className="pp-vital-label">
                <PinGlyph />
                Home city
              </span>
              <span className="pp-vital-value pp-vital-value--text">{profile.cityArea || 'Not given'}</span>
            </div>
          </div>

          <div className={`pp-notes ${profile.medicalNotes ? '' : 'pp-notes--empty'}`}>
            <span className="pp-vital-label">
              <NoteGlyph />
              Medical notes and allergies
            </span>
            <p className="pp-notes-text">
              {profile.medicalNotes || 'No notes provided.'}
            </p>
          </div>

          <p className="pp-guide">
            <strong>In an emergency, call <a href="tel:112">112</a> first.</strong> Notifying contacts does not call an ambulance.
          </p>

          <div className="public-profile-actions">
            <div className="pp-action-row">
              <button
                type="button"
                className="action action--alert public-profile-notify-btn"
                onClick={() => setShowLocationPopup(true)}
                disabled={notifyLoading}
              >
                {notifyLoading ? (
                  <>
                    <span className="public-profile-notify-btn-spinner" aria-hidden="true" />
                    {notifyStage === 'locating' ? 'Getting your location…' : 'Sending alert…'}
                  </>
                ) : (
                  <>
                    <BellIcon size={20} />
                    {notifySuccess ? 'Send again' : 'Notify contacts'}
                  </>
                )}
              </button>
              <a className="action action--outline pp-call-btn" href="tel:112" aria-label="Call 112 emergency services">
                <PhoneGlyph />
                <span>112</span>
              </a>
            </div>
            <p className="public-profile-actions-hint">
              Allow location access to include a map link in the alert. (Location needs HTTPS — use the phone-demo link on a phone.)
            </p>
          </div>
        </article>

        <TagInvite />
      </main>
    </div>
  )
}

export default PublicProfilePage
