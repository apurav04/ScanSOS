import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { roadScenes } from '../assets/roadScenes'
import { useTheme } from '../context/ThemeContext'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import './ProfileHeader.css'

const ProfileHeader = ({ hint, children }) => {
  const { theme } = useTheme()
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  const label = paused ? 'Resume background slideshow' : 'Pause background slideshow'

  useEffect(() => {
    if (paused) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    const updatePlayback = () => {
      clearInterval(timer)
      if (motion.matches || document.hidden) return
      timer = setInterval(() => setCurrent(i => (i + 1) % roadScenes.length), 12000)
    }
    updatePlayback()
    motion.addEventListener('change', updatePlayback)
    document.addEventListener('visibilitychange', updatePlayback)
    return () => {
      clearInterval(timer)
      motion.removeEventListener('change', updatePlayback)
      document.removeEventListener('visibilitychange', updatePlayback)
    }
  }, [paused])

  return (
    <>
      <div className="road-slideshow" aria-hidden="true">
        {roadScenes.map((scene, i) => (
          <img
            key={scene.light}
            src={scene[theme]}
            alt=""
            className={i === current ? 'is-current' : ''}
            style={{ objectPosition: `${scene.focus} center` }}
            fetchpriority={i === current ? 'auto' : 'low'}
          />
        ))}
      </div>
      <header className="auth-topbar profile-header">
        <div className="auth-topbar-inner">
          <Link className="auth-brand" to="/" aria-label="ScanSOS home">
            <Logo size="medium" />
          </Link>
          <div className="auth-topbar-actions">
            <button type="button" className="slideshow-toggle" title={label} aria-label={label}
              onClick={() => setPaused(value => !value)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={paused ? 'M6 3l14 9-14 9z' : 'M5 4h5v16H5zm9 0h5v16h-5z'} />
              </svg>
            </button>
            <ThemeToggle />
            <span className="auth-topbar-hint">{hint}</span>
            {children}
          </div>
        </div>
      </header>
    </>
  )
}

export default ProfileHeader
