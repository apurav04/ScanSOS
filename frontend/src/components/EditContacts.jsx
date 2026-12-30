import React, { useState } from 'react'
import ContactOtp from './ContactOtp'

const MIN_CONTACTS = 2
const MAX_CONTACTS = 3

// The same comparison the server uses, so "98765 43210" and "9876543210" count as one number
const normalize = (channel, value) => {
  const text = value.trim()
  if (channel === 'email') return text.toLowerCase()
  return (text.startsWith('+') ? '+' : '') + text.replace(/\D/g, '')
}
const keyOf = (channel, value) => `${channel}:${normalize(channel, value)}`

const isValid = (channel, value) => channel === 'email'
  ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  : /^\+?\d{6,15}$/.test(normalize('phone', value))

const FIELDS = [
  { channel: 'phone', label: 'Phone number', type: 'tel' },
  { channel: 'email', label: 'Email address', type: 'email' },
]

const EditContacts = ({ profileId, contacts, onSaved, onCancel, onSignedOut }) => {
  const [rows, setRows] = useState(() => {
    const saved = contacts.map((c, i) => ({ id: i, phone: c.phone || '', email: c.email || '' }))
    while (saved.length < MIN_CONTACTS) saved.push({ id: saved.length, phone: '', email: '' })
    return saved
  })
  // Details already on the profile were verified before, so only new ones need a code
  const [verified, setVerified] = useState(() => new Set(
    contacts.flatMap(c => FIELDS.filter(f => c[f.channel]).map(f => keyOf(f.channel, c[f.channel])))
  ))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isVerified = (channel, value) => isValid(channel, value) && verified.has(keyOf(channel, value))
  const isDuplicate = (channel, value) => isValid(channel, value) &&
    rows.filter(r => keyOf(channel, r[channel]) === keyOf(channel, value)).length > 1
  const ready = rows.every(row => FIELDS.every(({ channel }) =>
    isVerified(channel, row[channel]) && !isDuplicate(channel, row[channel])))

  const change = (id, channel, value) => {
    setError('')
    setRows(prev => prev.map(r => (r.id === id ? { ...r, [channel]: value } : r)))
  }

  const save = async (e) => {
    e.preventDefault()
    if (!ready) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/profiles/${profileId}/contacts`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contacts: rows.map(r => ({ phone: r.phone.trim(), email: r.email.trim() })) })
      })
      if (res.ok) {
        onSaved(await res.json())
      } else if (res.status === 401 || res.status === 403) {
        onSignedOut()
      } else {
        const data = await res.json().catch(() => ({}))
        setError(data.message || 'Your contacts could not be saved. Please try again.')
      }
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="profile-edit-form" onSubmit={save}>
      {rows.map((row, index) => (
        <fieldset key={row.id} className="contact-edit" disabled={saving}>
          <legend className="contact-label">Contact {index + 1}</legend>
          {rows.length > MIN_CONTACTS && (
            <button type="button" className="action action--link action--small contact-remove"
              aria-label={`Remove contact ${index + 1}`}
              onClick={() => setRows(prev => prev.filter(r => r.id !== row.id))}>
              Remove
            </button>
          )}
          <div className="profile-edit-row">
            {FIELDS.map(({ channel, label, type }) => {
              const value = row[channel]
              const id = `edit-contact-${row.id}-${channel}`
              const duplicate = isDuplicate(channel, value)
              return (
                <div key={channel} className="profile-edit-group form-group">
                  <label htmlFor={id}>{label}</label>
                  <input id={id} type={type} value={value} required maxLength={254}
                    onChange={(e) => change(row.id, channel, e.target.value)} />
                  {duplicate && <span className="otp-error">Already used for another contact</span>}
                  <ContactOtp
                    channel={channel}
                    value={value.trim()}
                    canSend={isValid(channel, value) && !duplicate}
                    verified={isVerified(channel, value)}
                    onVerified={(v) => setVerified(prev => new Set(prev).add(keyOf(channel, v)))}
                  />
                </div>
              )
            })}
          </div>
        </fieldset>
      ))}

      {rows.length < MAX_CONTACTS && (
        <button type="button" className="action action--link action--small contact-add"
          onClick={() => setRows(prev => [...prev, { id: Math.max(...prev.map(r => r.id)) + 1, phone: '', email: '' }])}>
          Add another contact
        </button>
      )}

      {error && <p className="profile-save-error" role="alert">{error}</p>}
      {!ready && <p className="qr-section-desc">Fill in and verify every phone number and email to save.</p>}
      <div className="profile-edit-actions">
        <button type="button" className="action action--outline" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="action" disabled={!ready || saving}>{saving ? 'Saving…' : 'Save contacts'}</button>
      </div>
    </form>
  )
}

export default EditContacts
