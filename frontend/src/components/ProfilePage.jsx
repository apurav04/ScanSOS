import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileHeader from './ProfileHeader'
import PhotoCropModal from './PhotoCropModal'
import EditContacts from './EditContacts'
import RecentAlerts from './RecentAlerts'
import DeleteAccount from './DeleteAccount'
import ConfirmDialog from './ConfirmDialog'
import { createSticker, downloadSticker, printStickers } from '../utils/sticker'
import { clearSignedInUser, isSignedOut } from '../utils/session'
import { CarIcon, CheckIcon, HelmetIcon, MotorbikeIcon } from './icons'
import './ProfilePage.css'

const PhoneGlyph = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  </svg>
)

const MailGlyph = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
  </svg>
)

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const ProfilePage = () => {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [copied, setCopied] = useState(false)
  const [contacts, setContacts] = useState([])
  const [rawPhotoFile, setRawPhotoFile] = useState(null)
  const [photoUploading, setPhotoUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', cityArea: '', bloodGroup: '', medicalNotes: '' })
  const [saveError, setSaveError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [editingContacts, setEditingContacts] = useState(false)
  const [stickerBusy, setStickerBusy] = useState(false)
  const [stickerError, setStickerError] = useState('')
  const [newQrOpen, setNewQrOpen] = useState(false)
  const [newQrBusy, setNewQrBusy] = useState(false)
  const [newQrError, setNewQrError] = useState('')
  const profileId = localStorage.getItem('profileId')

  const goToLogin = () => {
    clearSignedInUser()
    navigate('/login', { replace: true })
  }

  const fetchProfile = async () => {
    if (!profileId) return
    try {
      const res = await fetch(`/api/profiles/${profileId}/public`)
      if (res.ok) {
        const data = await res.json()
        setProfile(data)
        setEditForm({
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          cityArea: data.cityArea || '',
          bloodGroup: data.bloodGroup || '',
          medicalNotes: data.medicalNotes || ''
        })
      } else if (isSignedOut(res)) {
        goToLogin()
      } else {
        setError('Profile not found')
      }
    } catch (err) {
      setError('Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!profileId) {
      navigate('/login')
      return
    }
    fetchProfile()
    fetch(`/api/profiles/${profileId}/contacts`)
      .then(res => (res.ok ? res.json() : []))
      .then(setContacts)
      .catch(() => setContacts([]))
  }, [profileId, navigate])

  const handleSelectPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      e.target.value = ''
      return
    }
    setRawPhotoFile(file)
    e.target.value = ''
  }

  const handleConfirmPhoto = async (croppedFile) => {
    setRawPhotoFile(null)
    setPhotoUploading(true)
    try {
      const data = new FormData()
      data.append('photo', croppedFile)
      const res = await fetch(`/api/profiles/${profileId}/photo`, {
        method: 'POST',
        body: data
      })
      if (res.ok) {
        const updated = await res.json()
        setProfile(updated)
      } else if (isSignedOut(res)) {
        goToLogin()
      }
    } finally {
      setPhotoUploading(false)
    }
  }

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' })
      if (!res.ok) throw new Error('Sign out failed')
    } catch {
      alert('Could not sign out. Please check your connection and try again.')
      return
    }
    clearSignedInUser()
    navigate('/')
  }

  const handleEdit = () => {
    setSaveError(null)
    setEditForm({
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      cityArea: profile.cityArea || '',
      bloodGroup: profile.bloodGroup || '',
      medicalNotes: profile.medicalNotes || ''
    })
    setEditMode(true)
  }

  const handleCancelEdit = () => {
    setEditMode(false)
    setSaveError(null)
  }

  const handleEditChange = (e) => {
    const { name, value } = e.target
    setEditForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaveError(null)
    if (!editForm.firstName?.trim() || !editForm.lastName?.trim()) {
      setSaveError('First name and last name are required.')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/profiles/${profileId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: editForm.firstName.trim(),
          lastName: editForm.lastName.trim(),
          cityArea: (editForm.cityArea || '').trim(),
          bloodGroup: editForm.bloodGroup || null,
          medicalNotes: (editForm.medicalNotes || '').trim() || null
        })
      })
      if (res.ok) {
        const data = await res.json()
        setProfile(data)
        setEditMode(false)
        if (data.firstName) localStorage.setItem('firstName', data.firstName)
        if (data.lastName) localStorage.setItem('lastName', data.lastName)
      } else if (isSignedOut(res)) {
        goToLogin()
      } else {
        const err = await res.json().catch(() => ({}))
        setSaveError(err.message || 'Failed to update profile')
      }
    } catch (err) {
      setSaveError('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  // Fallback only: same-origin /p/{id} is proxied to the backend redirect (works on localhost and the phone-demo https link).
  const displayPublicUrl = profile?.publicUrl || (profileId ? `${window.location.origin}/p/${profileId}` : '')

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(displayPublicUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const makeSticker = async (use) => {
    setStickerBusy(true)
    setStickerError('')
    try {
      await use(await createSticker(profileId))
    } catch {
      setStickerError('Could not prepare your sticker. Please try again.')
    } finally {
      setStickerBusy(false)
    }
  }

  const handleNewQr = async () => {
    setNewQrBusy(true)
    setNewQrError('')
    try {
      const res = await fetch(`/api/profiles/${profileId}/new-qr`, { method: 'POST' })
      if (res.ok) {
        setProfile(await res.json())
        setNewQrOpen(false)
      } else if (isSignedOut(res)) {
        goToLogin()
      } else {
        setNewQrError('Could not create a new QR code. Please try again.')
      }
    } catch {
      setNewQrError('Could not reach the server. Please try again.')
    } finally {
      setNewQrBusy(false)
    }
  }

  if (!profileId) return null
  if (loading) return <div className="profile-loading">Loading your profile…</div>
  if (error) {
    return (
      <div className="profile-page">
        <div className="profile-error">
          <p>{error}</p>
          <button type="button" className="action action--outline" onClick={() => navigate('/login')}>Back to sign in</button>
        </div>
      </div>
    )
  }

  const initials = `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase()

  return (
    <div className="profile-page">
      <ProfileHeader hint={`Signed in as ${profile.firstName}`}>
        <button type="button" className="action action--outline action--small" onClick={handleLogout}>Sign out</button>
      </ProfileHeader>

      {rawPhotoFile && (
        <PhotoCropModal
          file={rawPhotoFile}
          onCancel={() => setRawPhotoFile(null)}
          onConfirm={handleConfirmPhoto}
        />
      )}

      {newQrOpen && (
        <ConfirmDialog
          title="Get a new QR code?"
          confirmLabel="Replace QR code"
          busyLabel="Replacing…"
          busy={newQrBusy}
          error={newQrError}
          onConfirm={handleNewQr}
          onCancel={() => setNewQrOpen(false)}
        >
          <p className="confirm-dialog-text">
            Every sticker you’ve already printed will stop working, and your public link will change.
            You’ll need to print new stickers. There’s no extra charge.
          </p>
        </ConfirmDialog>
      )}

      <main className="profile-main">
        <div className="profile-intro">
          <h1 className="profile-title">Your emergency profile</h1>
          <p className="profile-subtitle">
            Anyone with your QR link can see these details, but not your contacts.
          </p>
        </div>

        <div className="profile-grid">
        <div className="profile-col">
        <section className="profile-card">
          <div className="profile-card-header">
            <div className="profile-identity">
              <div className="profile-photo-col">
                <div className="profile-photo-wrap">
                  {profile.photoUrl ? (
                    <img src={profile.photoUrl} alt={`${profile.firstName} ${profile.lastName}`} className="profile-photo" />
                  ) : (
                    <span className="profile-initials">{initials}</span>
                  )}
                </div>
                <button type="button" className="action action--link action--small"
                  onClick={() => document.getElementById('profile-photo').click()} disabled={photoUploading}>
                  {photoUploading ? 'Saving…' : 'Change photo'}
                </button>
                <input id="profile-photo" type="file" accept="image/*" onChange={handleSelectPhoto} hidden />
              </div>
              <h2 className="profile-name">{profile.firstName} {profile.lastName}</h2>
            </div>
            {!editMode && (
              <button type="button" className="action action--outline action--small" onClick={handleEdit}>
                Edit details
              </button>
            )}
          </div>

          <div className="profile-content">
            {editMode ? (
              <form className="profile-edit-form" onSubmit={handleSave}>
                {saveError && <div className="profile-save-error">{saveError}</div>}
                <div className="profile-edit-fields">
                  <div className="profile-edit-row">
                    <div className="profile-edit-group">
                      <label htmlFor="edit-firstName">First name</label>
                      <input
                        id="edit-firstName"
                        name="firstName"
                        value={editForm.firstName}
                        onChange={handleEditChange}
                        required
                        placeholder="First name"
                      />
                    </div>
                    <div className="profile-edit-group">
                      <label htmlFor="edit-lastName">Last name</label>
                      <input
                        id="edit-lastName"
                        name="lastName"
                        value={editForm.lastName}
                        onChange={handleEditChange}
                        required
                        placeholder="Last name"
                      />
                    </div>
                  </div>
                  <div className="profile-edit-group">
                    <label htmlFor="edit-cityArea">City or area</label>
                    <input
                      id="edit-cityArea"
                      name="cityArea"
                      value={editForm.cityArea}
                      onChange={handleEditChange}
                      placeholder="e.g. Mumbai"
                    />
                  </div>
                  <div className="profile-edit-group">
                    <label htmlFor="edit-bloodGroup">Blood group</label>
                    <select
                      id="edit-bloodGroup"
                      name="bloodGroup"
                      value={editForm.bloodGroup}
                      onChange={handleEditChange}
                    >
                      {BLOOD_GROUPS.map(bg => (
                        <option key={bg || 'none'} value={bg}>{bg || 'Select blood group'}</option>
                      ))}
                    </select>
                  </div>
                  <div className="profile-edit-group">
                    <label htmlFor="edit-medicalNotes">Medical notes and allergies</label>
                    <textarea
                      id="edit-medicalNotes"
                      name="medicalNotes"
                      value={editForm.medicalNotes}
                      onChange={handleEditChange}
                      rows={3}
                      placeholder="Any medical conditions or allergies..."
                    />
                  </div>
                </div>
                <div className="profile-edit-actions">
                  <button type="button" className="action action--outline" onClick={handleCancelEdit} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="action" disabled={saving}>
                    {saving ? 'Saving...' : 'Save changes'}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="profile-facts">
                <div className="profile-fact">
                  <dt>Blood group</dt>
                  <dd className="profile-fact-blood">{profile.bloodGroup || 'Not set'}</dd>
                </div>
                <div className="profile-fact">
                  <dt>City or area</dt>
                  <dd>{profile.cityArea || 'Not set'}</dd>
                </div>
                <div className="profile-fact profile-fact--wide">
                  <dt>Medical notes and allergies</dt>
                  <dd className="profile-notes">{profile.medicalNotes || 'None recorded'}</dd>
                </div>
              </dl>
            )}
          </div>
        </section>

        <section className="profile-contacts-card">
          <div className="contacts-card-head">
            <div>
              <h3 className="qr-section-title">Emergency contacts</h3>
              <p className="qr-section-desc">When someone sends an alert, we email these contacts. The email includes a map link if the sender shares their location.</p>
            </div>
            {!editingContacts && (
              <button type="button" className="action action--outline action--small" onClick={() => setEditingContacts(true)}>
                Edit contacts
              </button>
            )}
          </div>

          {editingContacts ? (
            <EditContacts
              profileId={profileId}
              contacts={contacts}
              onSaved={(saved) => {
                setContacts(saved)
                setEditingContacts(false)
              }}
              onCancel={() => setEditingContacts(false)}
              onSignedOut={goToLogin}
            />
          ) : contacts.length === 0 ? (
            <p className="contacts-empty">No emergency contacts found for this profile.</p>
          ) : (
            <ul className="contacts-list">
              {contacts.map((contact, index) => (
                <li key={`${contact.phone}-${contact.email}`} className="contact-row">
                  <div className="contact-main">
                    <span className="contact-label">Contact {index + 1}</span>
                    <div className="contact-channels">
                      {contact.phone && (
                        <a className="contact-channel" href={`tel:${contact.phone}`}>
                          <PhoneGlyph /> {contact.phone}
                        </a>
                      )}
                      {contact.email && (
                        <a className="contact-channel" href={`mailto:${contact.email}`}>
                          <MailGlyph /> {contact.email}
                        </a>
                      )}
                    </div>
                  </div>
                  {contact.verified && (
                    <span className="profile-badge profile-badge--ok">
                      <CheckIcon size={14} /> Verified
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <RecentAlerts profileId={profileId} />

        <DeleteAccount
          profileId={profileId}
          onSignedOut={goToLogin}
          onDeleted={() => {
            clearSignedInUser()
            navigate('/', { replace: true })
          }}
        />
        </div>

        <aside className="profile-qr-card">
          <div className="qr-card-head">
            <h3 className="qr-section-title">Your QR sticker</h3>
            <p className="qr-section-desc">
              {profile?.qrUnlocked
                ? 'Print it and stick it on your car, bike or helmet.'
                : 'Your profile is free. The printable sticker costs ₹99 in test mode.'}
            </p>
          </div>
          {profile?.qrUnlocked ? (
            <>
              <div className="qr-sticker">
                <div className="qr-sticker-band">
                  <span>EMERGENCY · SCAN ME</span>
                </div>
                <img src={`/api/qr/${profileId}?link=${encodeURIComponent(displayPublicUrl)}`} alt="Profile QR code" className="profile-qr-image" />
                <div className="qr-sticker-foot">
                  <CarIcon size={16} />
                  <MotorbikeIcon size={16} />
                  <HelmetIcon size={16} />
                  <span>scansos</span>
                </div>
              </div>

              <div className="qr-actions">
                <button type="button" className="action action--small" disabled={stickerBusy}
                  onClick={() => makeSticker(printStickers)}>Print stickers</button>
                <button type="button" className="action action--outline action--small" disabled={stickerBusy}
                  onClick={() => makeSticker(sticker => downloadSticker(sticker, profile.firstName))}>Download</button>
              </div>
              {stickerError && <p className="profile-save-error" role="alert">{stickerError}</p>}
              <p className="qr-print-hint">Prints four 8 cm stickers on one A4 page.</p>

              <div className="profile-public-link">
                <span className="label">Public link</span>
                <div className="public-link-row">
                  <code className="public-link">{displayPublicUrl}</code>
                  <button type="button" className="copy-btn" onClick={handleCopyLink}>
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <a className="action action--link action--small" href={displayPublicUrl} target="_blank" rel="noopener noreferrer">View public page</a>
              </div>

              <div className="qr-replace">
                <p className="qr-section-desc">Lost a sticker or sold your vehicle?</p>
                <button type="button" className="action action--link action--small" onClick={() => { setNewQrError(''); setNewQrOpen(true) }}>
                  Get a new QR code
                </button>
              </div>
            </>
          ) : (
            <div className="qr-locked-box">
              <p className="qr-locked-hint">
                For a test payment, choose <strong>Netbanking</strong>, pick any bank and select <strong>Success</strong>.
              </p>
              <button
                type="button"
                className="action"
                onClick={() => navigate('/payment')}
              >
                Go to checkout
              </button>
            </div>
          )}
        </aside>
        </div>
      </main>
    </div>
  )
}

export default ProfilePage
