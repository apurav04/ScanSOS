import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightIcon } from './icons'
import './TagInvite.css'

// A decorative print sample, not a working QR code or a link to a profile.
const StickerSample = () => (
  <svg className="tag-sample" viewBox="0 0 140 170" aria-hidden="true">
    <rect x="2" y="2" width="136" height="166" rx="10" fill="#ffb820" stroke="white" strokeWidth="4" />
    <rect x="8" y="30" width="124" height="130" rx="4" fill="white" />
    <g fill="#0d2546" fontWeight="700" textAnchor="middle">
      <text x="70" y="21" fontSize="13" letterSpacing="1.2">EMERGENCY</text>
      <text x="70" y="153" fontSize="11" letterSpacing="1.6">SCAN ME</text>
    </g>
    <g transform="translate(22 40)" stroke="#0d2546" strokeWidth="5" fill="none">
      <path d="M3 3h25v25H3zM68 3h25v25H68zM3 68h25v25H3z" />
      <path strokeWidth="10" d="M10.5 15.5h10m55 0h10m-75 65h10" />
      <path d="M38 0v13h10V3h10m0 8v14h-9v10H38V22m-38 16h12v10h10V38h8m-27 8v12h10m6 0h19V46h11v9h10V34m8 4h13v9h13V36M46 65h12v11H46v17h10M38 63v16m0 8v9m29-47v9h15v8h11m-2-12h5M68 66h7v10h-7v17h12V84h13v12m-8-21h11" />
    </g>
  </svg>
)

const TagInvite = ({ artwork }) => (
  <aside className="tag-invite">
    <div className={`tag-invite-inner${artwork ? ' tag-invite-scenic' : ''}`}>
      <div className="tag-invite-copy">
        <h2>Print a QR sticker for your car or bike</h2>
        <p>The profile is free. The ₹99 checkout runs in test mode.</p>
        <Link to="/register" className="action">Create profile <ArrowRightIcon size={18} /></Link>
      </div>
      {artwork
        ? <img className="tag-invite-art" src={artwork} alt="" width="1024" height="496" loading="lazy" />
        : <StickerSample />}
    </div>
  </aside>
)

export default TagInvite
