import React, { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'

const DeleteAccount = ({ profileId, onDeleted, onSignedOut }) => {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const close = () => {
    setOpen(false)
    setPassword('')
    setError('')
  }

  const deleteAccount = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/profiles/${profileId}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      })
      if (res.ok) {
        onDeleted()
      } else if (res.status === 401 || res.status === 403) {
        onSignedOut()
      } else {
        const data = await res.json().catch(() => ({}))
        setError(data.message || 'Your account could not be deleted. Please try again.')
      }
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="profile-contacts-card profile-delete-card">
      <h3 className="qr-section-title">Delete account</h3>
      <p className="qr-section-desc">
        This permanently clears all your data from ScanSOS. Any amount you’ve paid is not refundable.
      </p>
      <button type="button" className="action action--small profile-delete-btn" onClick={() => setOpen(true)}>
        Delete my account
      </button>

      {open && (
        <ConfirmDialog
          title="Delete your account?"
          confirmLabel="Delete account"
          busyLabel="Deleting…"
          busy={busy}
          error={error}
          onConfirm={deleteAccount}
          onCancel={close}
        >
          <ul className="confirm-dialog-list">
            <li>Your profile, photo, medical details, emergency contacts and alert history will be deleted from our system.</li>
            <li>Your QR stickers will stop working straight away.</li>
            <li><strong>Any amount you’ve paid is not refundable.</strong></li>
            <li>This can’t be undone.</li>
          </ul>
          <div className="profile-edit-group">
            <label htmlFor="delete-password">Enter your password to confirm</label>
            <input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </ConfirmDialog>
      )}
    </section>
  )
}

export default DeleteAccount
