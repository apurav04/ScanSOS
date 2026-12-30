import React, { useEffect, useState } from 'react'

const DATE = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
const TIME = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

const RecentAlerts = ({ profileId }) => {
  const [alerts, setAlerts] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    fetch(`/api/profiles/${profileId}/alerts`)
      .then(res => (res.ok ? res.json() : Promise.reject(new Error('Failed to load alerts'))))
      .then(data => { if (active) setAlerts(data) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [profileId])

  return (
    <section className="profile-contacts-card profile-alerts-card">
      <div className="contacts-card-head">
        <div>
          <h3 className="qr-section-title">Recent alerts</h3>
          <p className="qr-section-desc">The last 10 times someone scanned your QR and tapped “Notify contacts”.</p>
        </div>
      </div>

      {failed ? (
        <p className="contacts-empty">Could not load your alerts. Refresh the page to try again.</p>
      ) : alerts === null ? (
        <p className="contacts-empty">Loading alerts…</p>
      ) : alerts.length === 0 ? (
        <p className="contacts-empty">No alerts yet.</p>
      ) : (
        <ul className="contacts-list">
          {alerts.map(alert => {
            const when = new Date(alert.reportedAt)
            return (
              <li key={alert.id} className="alert-row">
                <time dateTime={alert.reportedAt} className="alert-when">
                  <strong>{DATE.format(when)}</strong>
                  <span>{TIME.format(when)} IST</span>
                </time>
                {alert.mapsLink ? (
                  <span className="alert-place">
                    <a href={alert.mapsLink} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
                    {alert.accuracyMetres != null && <span>Accurate to about {Math.round(alert.accuracyMetres)} m</span>}
                  </span>
                ) : (
                  <span className="alert-place"><span>Location not shared</span></span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default RecentAlerts
