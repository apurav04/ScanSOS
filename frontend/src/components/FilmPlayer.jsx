import React, { useCallback, useLayoutEffect, useRef, useState } from 'react'
import './FilmPlayer.css'

const films = [
  {
    id: 'car-scan',
    title: 'A scan at the car window',
    duration: '0:19',
    description: 'After a car skids in the rain, a passerby scans the window sticker and alerts the driver’s family.',
  },
  {
    id: 'helmet-scan',
    title: 'A scan on a rider’s helmet',
    duration: '0:25',
    description: 'A passerby calls 112 for an ambulance, then scans the rider’s helmet and alerts their family.',
  },
]

function FilmPlayer({ film, onDismiss }) {
  const dialogRef = useRef(null)
  const videoRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const video = videoRef.current
    dialog.showModal()
    window.addEventListener('hashchange', onDismiss)

    video.play().catch(() => {
      // Native controls remain available when the browser requires another tap.
    })
    return () => {
      window.removeEventListener('hashchange', onDismiss)
      video.pause()
      dialog.close()
    }
  }, [onDismiss])

  return (
    <dialog ref={dialogRef} className="film-player"
      aria-label={film.title} onCancel={onDismiss}>
      <div className="film-toolbar">
        <span>{film.title}</span>
        <button type="button" className="action action--outline action--small" onClick={onDismiss}>
          Close
        </button>
      </div>
      <video ref={videoRef} controls playsInline aria-label={film.description}
        src={`/films/${film.id}.mp4`} poster={`/films/${film.id}.webp`}
        onError={() => setFailed(true)} />
      {failed && <p role="alert">This video couldn’t load. {film.description}</p>}
    </dialog>
  )
}

export function FilmGallery() {
  const [selected, setSelected] = useState(null)
  const close = useCallback(() => setSelected(null), [])

  return (
    <div className="film-gallery">
      {films.map(film => (
        <button key={film.id} type="button" className="film-preview"
          aria-label={`Play: ${film.title}, ${film.duration}`} aria-haspopup="dialog"
          onClick={() => setSelected(film)}>
          <img src={`/films/${film.id}.webp`} alt="" width="990" height="450" loading="lazy" />
          <span className="film-label">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="currentColor" d="M5 3v18l16-9z" />
            </svg>
            {film.title}
            <span className="film-duration">{film.duration}</span>
          </span>
        </button>
      ))}
      {selected && <FilmPlayer film={selected} onDismiss={close} />}
    </div>
  )
}
