import React, { useEffect, useState } from 'react'
import './ScanAnimation.css'

// Deterministic pseudo-random so the scene is identical on every render.
const rand = (i) => {
  const x = Math.sin(i * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

const CENTER = { x: 720, y: 450 }

// Rows -1..13 so the map also fills the taller portrait viewBox.
const BLOCKS = []
for (let r = -1; r < 14; r++) {
  for (let c = 0; c < 10; c++) {
    const i = (r + 1) * 10 + c
    BLOCKS.push({
      key: i,
      x: 18 + c * 148,
      y: 18 + r * 114,
      w: 118 - Math.round(rand(i) * 22),
      h: 88 - Math.round(rand(i + 99) * 20),
      park: i === 27 || i === 28 || i === 71 || i === 113,
    })
  }
}

const LAYOUTS = {
  landscape: {
    viewBox: '0 0 1440 900',
    phone: 'translate(1010 470)',
    beam: '904,410 636,358 636,550 904,450',
    card: 'translate(720 176)',
    contacts: [
      { n: 1, x: 330, y: 250, path: 'M720 396 Q 520 230 330 250' },
      { n: 2, x: 1130, y: 230, path: 'M720 396 Q 960 220 1130 230' },
      { n: 3, x: 1100, y: 700, path: 'M720 396 Q 1000 520 1100 700' },
    ],
  },
  // Phones: everything stacked inside a 640-unit-wide column centred on x=720.
  portrait: {
    viewBox: '400 -50 640 1400',
    phone: 'translate(720 960)',
    beam: '684,736 652,540 788,540 756,736',
    card: 'translate(720 200)',
    contacts: [
      { n: 1, x: 520, y: 700, path: 'M720 396 Q 560 520 520 700' },
      { n: 2, x: 920, y: 780, path: 'M720 396 Q 900 540 920 780' },
      { n: 3, x: 690, y: 990, path: 'M720 396 Q 640 760 690 990' },
    ],
  },
}

const PORTRAIT_QUERY = '(max-aspect-ratio: 4/5)'

const useLayout = () => {
  const getLayout = () =>
    typeof window !== 'undefined' && window.matchMedia?.(PORTRAIT_QUERY).matches ? 'portrait' : 'landscape'
  const [layout, setLayout] = useState(getLayout)
  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT_QUERY)
    const onChange = () => setLayout(getLayout())
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return layout
}

const QrGrid = ({ x, y, size, n = 21, seed = 1 }) => {
  const m = size / n
  const inFinder = (r, c) => (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8)
  const cells = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!inFinder(r, c) && rand(seed * 1000 + r * n + c) > 0.5) {
        cells.push(<rect key={`${r}-${c}`} x={x + c * m} y={y + r * m} width={m + 0.2} height={m + 0.2} />)
      }
    }
  }
  const finder = (fr, fc) => (
    <g key={`f${fr}-${fc}`}>
      <rect x={x + fc * m} y={y + fr * m} width={7 * m} height={7 * m} />
      <rect x={x + (fc + 1) * m} y={y + (fr + 1) * m} width={5 * m} height={5 * m} className="sa-qr-paper" />
      <rect x={x + (fc + 2) * m} y={y + (fr + 2) * m} width={3 * m} height={3 * m} />
    </g>
  )
  return (
    <g className="sa-qr-ink">
      {cells}
      {finder(0, 0)}
      {finder(0, n - 7)}
      {finder(n - 7, 0)}
    </g>
  )
}

const BellPath = () => (
  <path d="M-6 3V-1a6 6 0 0 1 12 0v4l1.5 2h-15zM-2 6.5a2 2 0 0 0 4 0" />
)

/**
 * Looping background story: a phone scans a vehicle's QR sticker, the location is pinned,
 * the map zooms out and emergency contacts receive notifications.
 */
const ScanAnimation = ({ className = '' }) => {
  const layout = useLayout()
  const L = LAYOUTS[layout]

  return (
  <div className={`scan-bg scan-bg--${layout} ${className}`.trim()} aria-hidden="true">
    <svg viewBox={L.viewBox} preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <g className="sa-scene">
        {/* Map */}
        <g className="sa-map">
          <rect x="-200" y="-200" width="1840" height="1840" className="sa-road" />
          {BLOCKS.map((b) => (
            <rect key={b.key} x={b.x} y={b.y} width={b.w} height={b.h} rx="6" className={b.park ? 'sa-park' : 'sa-block'} />
          ))}
          <path d="M-20 660 C 260 600 420 720 700 640 S 1180 560 1460 610" className="sa-water" />
          <path d="M-20 130 L 1460 820" className="sa-artery" />
          <path d="M-20 1120 L 1460 1260" className="sa-artery" />
          <path d="M150 -20 C 380 300 560 360 720 450 S 1180 700 1300 920" className="sa-artery sa-artery--minor" />
          <path d="M860 -120 C 820 300 900 900 780 1460" className="sa-artery sa-artery--minor" />
          <circle cx={CENTER.x} cy={CENTER.y} r="120" className="sa-radius" />
        </g>

        {/* Close-up backdrop for the scan phase */}
        <rect x="-200" y="-200" width="1840" height="1840" className="sa-closeup-bg" />

        {/* Vehicle rear with sticker */}
        <g className="sa-car">
          <ellipse cx="720" cy="676" rx="400" ry="26" className="sa-shadow" />
          <path d="M470 336 L 530 236 Q 540 222 556 222 L 884 222 Q 900 222 910 236 L 970 336 Z" className="sa-car-glass" />
          <rect x="380" y="330" width="680" height="300" rx="48" className="sa-car-body" />
          <rect x="400" y="378" width="76" height="40" rx="10" className="sa-car-light" />
          <rect x="964" y="378" width="76" height="40" rx="10" className="sa-car-light" />
          <rect x="360" y="600" width="720" height="50" rx="20" className="sa-car-bumper" />
          <rect x="652" y="556" width="136" height="32" rx="5" className="sa-plate" />
          <text x="720" y="578" textAnchor="middle" className="sa-plate-text">SCANSOS</text>
          <circle cx="490" cy="660" r="44" className="sa-tire" />
          <circle cx="950" cy="660" r="44" className="sa-tire" />
          <g>
            <rect x="630" y="356" width="180" height="196" rx="12" className="sa-sticker" />
            <rect x="630" y="356" width="180" height="30" rx="12" className="sa-sticker-band" />
            <rect x="630" y="372" width="180" height="14" className="sa-sticker-band" />
            <text x="720" y="376" textAnchor="middle" className="sa-sticker-label">EMERGENCY ID</text>
            <QrGrid x={652} y={398} size={136} seed={3} />
          </g>
        </g>

        {/* Scan beam */}
        <polygon points={L.beam} className="sa-beam" />

        {/* Phone */}
        <g transform={L.phone}>
          <g className="sa-phone">
            <rect x="-118" y="-232" width="236" height="464" rx="36" className="sa-phone-frame" />
            <rect x="-104" y="-216" width="208" height="432" rx="26" className="sa-phone-screen" />
            <rect x="-28" y="-208" width="56" height="12" rx="6" className="sa-phone-notch" />
            <text x="0" y="-160" textAnchor="middle" className="sa-phone-title">Scan emergency QR</text>
            <g className="sa-viewfinder">
              <path d="M-74 -116 h-14 v14 M74 -116 h14 v14 M-74 52 h-14 v-14 M74 52 h14 v-14" />
            </g>
            <rect x="-70" y="-102" width="140" height="140" rx="6" className="sa-qr-paper" />
            <QrGrid x={-62} y={-94} size={124} seed={3} />
            <rect x="-84" y="-108" width="168" height="4" rx="2" className="sa-scanline" />
            <g className="sa-success">
              <rect x="-104" y="-216" width="208" height="432" rx="26" className="sa-success-bg" />
              <circle cx="0" cy="-40" r="34" className="sa-success-badge" />
              <path d="M-14 -40 l9 9 l19 -20" className="sa-success-check" />
              <text x="0" y="22" textAnchor="middle" className="sa-success-title">Location detected</text>
              <text x="0" y="46" textAnchor="middle" className="sa-success-text">Sharing with consent</text>
              <rect x="-74" y="88" width="148" height="40" rx="10" className="sa-success-btn" />
              <text x="0" y="113" textAnchor="middle" className="sa-success-btn-text">Alerting contacts</text>
            </g>
          </g>
        </g>

        {/* Alerts to contacts */}
        <g className="sa-alerts">
          {L.contacts.map((c) => (
            <path key={`l${c.n}`} d={c.path} pathLength="1" className={`sa-link sa-link--${c.n}`} />
          ))}
          {L.contacts.map((c) => (
            <g key={`c${c.n}`} transform={`translate(${c.x} ${c.y})`}>
              <g className={`sa-contact sa-contact--${c.n}`}>
                <circle r="34" className="sa-contact-halo" />
                <circle r="24" className="sa-contact-avatar" />
                <circle cx="0" cy="-6" r="7" className="sa-contact-person" />
                <path d="M-12 12 a12 10 0 0 1 24 0 z" className="sa-contact-person" />
                <g transform="translate(22 -22)">
                  <circle r="15" className="sa-bell-bg" />
                  <g className="sa-bell"><BellPath /></g>
                </g>
                <g transform="translate(-72 42)">
                  <rect width="144" height="28" rx="14" className="sa-chip" />
                  <text x="72" y="18.5" textAnchor="middle" className="sa-chip-text">Email sent</text>
                </g>
              </g>
            </g>
          ))}
        </g>

        {/* Pin */}
        <g className="sa-pin">
          <circle cx={CENTER.x} cy={CENTER.y} r="18" className="sa-ring" />
          <circle cx={CENTER.x} cy={CENTER.y} r="18" className="sa-ring sa-ring--late" />
          <g transform={`translate(${CENTER.x} ${CENTER.y})`}>
            <ellipse cx="0" cy="2" rx="14" ry="5" className="sa-pin-shadow" />
            <path d="M0 0 C -16 -24 -30 -38 -30 -56 A 30 30 0 1 1 30 -56 C 30 -38 16 -24 0 0 Z" className="sa-pin-body" />
            <circle cx="0" cy="-56" r="11" className="sa-pin-dot" />
          </g>
          <g transform={`translate(${CENTER.x + 46} ${CENTER.y - 74})`} className="sa-coord">
            <rect width="168" height="30" rx="6" className="sa-chip" />
            <text x="84" y="19.5" textAnchor="middle" className="sa-chip-text">Location locked · ±8 m</text>
          </g>
        </g>

        {/* Top notification */}
        <g transform={L.card}>
          <g className="sa-alert-card">
            <rect x="-210" y="-42" width="420" height="84" rx="14" className="sa-card" />
            <circle cx="-164" cy="0" r="22" className="sa-card-icon" />
            <g transform="translate(-164 0) scale(1.4)" className="sa-card-bell"><BellPath /></g>
            <text x="-126" y="-6" className="sa-card-title">Emergency alert sent</text>
            <text x="-126" y="18" className="sa-card-text">Map link emailed to 3 contacts</text>
          </g>
        </g>
      </g>
    </svg>
    <div className="scan-bg-veil" />
  </div>
  )
}

export default ScanAnimation
