import React from 'react'
import './VehicleIllustration.css'

// Simplified QR mark: three finder patterns plus a few data modules.
const QrSticker = ({ x, y, size }) => {
  const m = size / 7
  const finder = (fx, fy) => (
    <g>
      <rect x={fx} y={fy} width={m * 2.4} height={m * 2.4} className="ill-qr-ink" />
      <rect x={fx + m * 0.5} y={fy + m * 0.5} width={m * 1.4} height={m * 1.4} className="ill-qr-paper" />
      <rect x={fx + m * 0.85} y={fy + m * 0.85} width={m * 0.7} height={m * 0.7} className="ill-qr-ink" />
    </g>
  )
  return (
    <g>
      <rect x={x - m * 0.6} y={y - m * 0.6} width={size + m * 1.2} height={size + m * 1.2} rx={m * 0.5} className="ill-qr-paper ill-qr-frame" />
      {finder(x, y)}
      {finder(x + size - m * 2.4, y)}
      {finder(x, y + size - m * 2.4)}
      <rect x={x + m * 3.2} y={y + m * 3.2} width={m * 0.9} height={m * 0.9} className="ill-qr-ink" />
      <rect x={x + m * 4.6} y={y + m * 4.2} width={m * 0.9} height={m * 0.9} className="ill-qr-ink" />
      <rect x={x + m * 5.8} y={y + m * 5.8} width={m * 1.2} height={m * 1.2} className="ill-qr-ink" />
      <rect x={x + m * 3.4} y={y + m * 5.6} width={m * 0.9} height={m * 0.9} className="ill-qr-ink" />
      <rect x={x + m * 5.6} y={y + m * 3} width={m * 0.9} height={m * 0.9} className="ill-qr-ink" />
    </g>
  )
}

const VehicleIllustration = () => (
  <svg
    className="vehicle-illustration"
    viewBox="0 0 560 420"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="A car and a motorbike, each with an emergency QR sticker. A scan sends an alert to emergency contacts."
  >
    <rect width="560" height="420" rx="12" className="ill-bg" />

    {/* Skyline */}
    <g className="ill-skyline">
      <rect x="24" y="190" width="46" height="140" />
      <rect x="76" y="160" width="34" height="170" />
      <rect x="116" y="210" width="52" height="120" />
      <rect x="236" y="176" width="40" height="154" />
      <rect x="282" y="214" width="58" height="116" />
      <rect x="400" y="200" width="44" height="130" />
      <rect x="450" y="170" width="36" height="160" />
      <rect x="492" y="222" width="44" height="108" />
    </g>

    {/* Road */}
    <rect x="0" y="342" width="560" height="78" className="ill-road" />
    <path d="M0 342h560" className="ill-curb" />
    <path d="M20 384h50M110 384h50M200 384h50M290 384h50M380 384h50M470 384h50" className="ill-lane" />

    {/* Car */}
    <g className="ill-car">
      <path
        d="M58 330v-34c0-12 7-19 20-21l52-7 38-36c7-6 14-9 24-9h86c11 0 19 4 26 12l30 33 22 4c14 3 21 11 21 24v34z"
        className="ill-body"
      />
      <path d="M150 266l34-31c4-4 8-5 13-5h42v36z" className="ill-glass" />
      <path d="M249 230h42c6 0 10 2 14 6l26 30h-82z" className="ill-glass" />
      <path d="M244 230v62M150 296h190" className="ill-trim" />
      <rect x="352" y="282" width="18" height="9" rx="2" className="ill-headlight" />
      <rect x="58" y="284" width="10" height="12" rx="2" className="ill-taillight" />
      <circle cx="120" cy="332" r="27" className="ill-tire" />
      <circle cx="120" cy="332" r="11" className="ill-hub" />
      <circle cx="312" cy="332" r="27" className="ill-tire" />
      <circle cx="312" cy="332" r="11" className="ill-hub" />
      <QrSticker x={84} y={290} size={22} />
    </g>
    <circle cx="95" cy="301" r="24" className="ill-pulse" />

    {/* Motorbike */}
    <g className="ill-bike" transform="translate(-24 0)">
      <path d="M436 334l34-46h46l26 46M470 288l20 46" className="ill-frame" />
      <path d="M470 288l-9-14h20" className="ill-frame" />
      <path d="M480 272c8-12 28-12 38-2l6 16h-40z" className="ill-body" />
      <path d="M446 278h34l-2 10h-34z" className="ill-seat" />
      <path d="M542 334l-16-60M520 268l14-5" className="ill-frame" />
      <circle cx="530" cy="284" r="5" className="ill-headlight" />
      <path d="M452 312h34" className="ill-exhaust" />
      <circle cx="436" cy="334" r="24" className="ill-tire" />
      <circle cx="436" cy="334" r="9" className="ill-hub" />
      <circle cx="542" cy="334" r="24" className="ill-tire" />
      <circle cx="542" cy="334" r="9" className="ill-hub" />
      <QrSticker x={494} y={276} size={12} />
    </g>

    {/* Connection from car sticker to alert */}
    <path d="M95 277C110 170 210 120 318 116" className="ill-link" />
    <circle cx="318" cy="116" r="4" className="ill-link-dot" />

    {/* Alert card */}
    <g className="ill-card-shadow">
      <rect x="322" y="54" width="214" height="118" rx="10" className="ill-card" />
    </g>
    <rect x="322" y="54" width="214" height="4" rx="2" className="ill-card-accent" />
    <circle cx="344" cy="84" r="6" className="ill-status" />
    <text x="358" y="89" className="ill-card-title">Emergency alert sent</text>
    <text x="340" y="114" className="ill-card-text">Email sent to 2 contacts</text>
    <text x="340" y="134" className="ill-card-text">Map link included</text>
    <rect x="340" y="148" width="64" height="14" rx="3" className="ill-chip" />
    <text x="347" y="158.5" className="ill-chip-text">SCAN · 14:32</text>
  </svg>
)

export default VehicleIllustration
