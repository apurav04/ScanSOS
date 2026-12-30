import React, { useEffect, useRef } from 'react'

/** A pop-up asking the user to confirm something that can't be undone. The browser keeps focus inside it. */
const ConfirmDialog = ({ title, confirmLabel, busyLabel, busy, error, onConfirm, onCancel, children }) => {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onCancel()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onConfirm()
        }}
      >
        <h2 id="confirm-dialog-title" className="confirm-dialog-title">{title}</h2>
        {children}
        {error && <p className="profile-save-error" role="alert">{error}</p>}
        <div className="profile-edit-actions">
          <button type="button" className="action action--outline" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="submit" className="action action--alert" disabled={busy}>{busy ? busyLabel : confirmLabel}</button>
        </div>
      </form>
    </dialog>
  )
}

export default ConfirmDialog
