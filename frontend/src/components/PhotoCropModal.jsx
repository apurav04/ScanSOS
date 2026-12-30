import React, { useEffect, useRef, useState } from 'react'
import './PhotoCropModal.css'

const VIEW_SIZE = 240
const OUTPUT_SIZE = 512

const PhotoCropModal = ({ file, onCancel, onConfirm }) => {
  const [imgUrl, setImgUrl] = useState(null)
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const dragRef = useRef(null)
  const imgRef = useRef(null)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setImgUrl(url)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    return () => URL.revokeObjectURL(url)
  }, [file])

  const baseScale = imgSize.w && imgSize.h
    ? Math.max(VIEW_SIZE / imgSize.w, VIEW_SIZE / imgSize.h)
    : 1

  const clampOffset = (x, y, z) => {
    const scale = baseScale * z
    const maxX = Math.max(0, (imgSize.w * scale - VIEW_SIZE) / 2)
    const maxY = Math.max(0, (imgSize.h * scale - VIEW_SIZE) / 2)
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y))
    }
  }

  const handlePointerDown = (e) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: offset.x, origY: offset.y }
  }

  const handlePointerMove = (e) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom))
  }

  const handlePointerUp = () => {
    dragRef.current = null
  }

  const handleZoomChange = (e) => {
    const nextZoom = parseFloat(e.target.value)
    setZoom(nextZoom)
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom))
  }

  const handleApply = () => {
    const img = imgRef.current
    if (!img || !imgSize.w) return
    const canvas = document.createElement('canvas')
    canvas.width = OUTPUT_SIZE
    canvas.height = OUTPUT_SIZE
    const ctx = canvas.getContext('2d')

    const scale = baseScale * zoom
    const ratio = OUTPUT_SIZE / VIEW_SIZE
    const drawW = imgSize.w * scale * ratio
    const drawH = imgSize.h * scale * ratio
    const drawX = (OUTPUT_SIZE - drawW) / 2 + offset.x * ratio
    const drawY = (OUTPUT_SIZE - drawH) / 2 + offset.y * ratio

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
    ctx.drawImage(img, drawX, drawY, drawW, drawH)

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const croppedFile = new File([blob], 'profile-photo.jpg', { type: 'image/jpeg' })
        const previewUrl = canvas.toDataURL('image/jpeg', 0.9)
        onConfirm(croppedFile, previewUrl)
      },
      'image/jpeg',
      0.9
    )
  }

  if (!file || !imgUrl) return null

  const displayScale = baseScale * zoom

  return (
    <div className="crop-overlay" role="dialog" aria-modal="true" aria-labelledby="crop-title">
      <div className="crop-modal">
        <h3 id="crop-title" className="crop-title">Crop photo</h3>
        <p className="crop-hint">
          Drag the photo to centre your face in the circle. Use the slider to zoom.
        </p>

        <div
          className="crop-stage"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <img
            ref={imgRef}
            src={imgUrl}
            alt="Crop source"
            draggable={false}
            className="crop-img"
            onLoad={(e) => setImgSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            style={{
              width: imgSize.w ? `${imgSize.w * displayScale}px` : 'auto',
              height: imgSize.h ? `${imgSize.h * displayScale}px` : 'auto',
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`
            }}
          />
          <div className="crop-ring" aria-hidden="true" />
        </div>

        <label className="crop-zoom-row">
          <span>Zoom</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={zoom}
            onChange={handleZoomChange}
          />
        </label>

        <div className="crop-actions">
          <button type="button" className="action action--outline" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="action" onClick={handleApply}>
            Use photo
          </button>
        </div>
      </div>
    </div>
  )
}

export default PhotoCropModal
