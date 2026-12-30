/** Draws the branded sticker around the profile's QR code and returns it as a PNG. */
export const createSticker = async (profileId) => {
  const res = await fetch(`/api/qr/${profileId}`, { cache: 'no-store' })
  if (!res.ok) throw new Error('QR code not available')
  const qrObjUrl = URL.createObjectURL(await res.blob())

  try {
    const qrImg = await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = qrObjUrl
    })

    const W = 900
    const H = 1160
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    const roundRect = (x, y, w, h, r) => {
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.arcTo(x + w, y, x + w, y + h, r)
      ctx.arcTo(x + w, y + h, x, y + h, r)
      ctx.arcTo(x, y + h, x, y, r)
      ctx.arcTo(x, y, x + w, y, r)
      ctx.closePath()
    }

    // White sticker base with bold yellow border
    ctx.fillStyle = '#ffffff'
    roundRect(0, 0, W, H, 48)
    ctx.fill()

    ctx.save()
    roundRect(14, 14, W - 28, H - 28, 38)
    ctx.clip()

    // Top dark navy header band
    ctx.fillStyle = '#0f2747'
    ctx.fillRect(0, 0, W, 152)

    // Hazard yellow accent stripe under header
    ctx.fillStyle = '#f2a900'
    ctx.fillRect(0, 152, W, 16)

    // Header text: EMERGENCY · SCAN ME
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 44px "IBM Plex Sans", system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('EMERGENCY  ·  SCAN ME', W / 2, 86)

    // ScanSOS brand mark
    ctx.font = '800 54px "IBM Plex Sans", system-ui, -apple-system, sans-serif'
    const scanW = ctx.measureText('Scan').width
    const sosW = ctx.measureText('SOS').width
    const brandStartX = (W - (scanW + sosW)) / 2
    ctx.textAlign = 'left'
    ctx.fillStyle = '#0f2747'
    ctx.fillText('Scan', brandStartX, 232)
    ctx.fillStyle = '#d99600'
    ctx.fillText('SOS', brandStartX + scanW, 232)

    // Subtle frame around QR
    const qrSize = 560
    const qrX = (W - qrSize) / 2
    const qrY = 285
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#dbe4f0'
    ctx.lineWidth = 4
    roundRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48, 24)
    ctx.fill()
    ctx.stroke()

    // Crisp QR code
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize)
    ctx.imageSmoothingEnabled = true

    // Helper caption
    ctx.textAlign = 'center'
    ctx.fillStyle = '#334155'
    ctx.font = '600 28px "IBM Plex Sans", system-ui, -apple-system, sans-serif'
    ctx.fillText('Scan with phone camera to alert', W / 2, 932)
    ctx.fillText('emergency contacts & view medical info', W / 2, 970)

    // Bottom CTA strip: Get yours now
    ctx.fillStyle = '#0f2747'
    ctx.fillRect(0, 1020, W, 140)
    ctx.fillStyle = '#f2a900'
    ctx.font = '800 34px "IBM Plex Sans", system-ui, -apple-system, sans-serif'
    ctx.fillText('GET YOURS NOW  ·  ScanSOS', W / 2, 1084)

    ctx.restore()

    // Outer bold yellow border
    ctx.strokeStyle = '#f2a900'
    ctx.lineWidth = 24
    roundRect(12, 12, W - 24, H - 24, 40)
    ctx.stroke()

    const sticker = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!sticker) throw new Error('Could not create the sticker')
    return sticker
  } finally {
    URL.revokeObjectURL(qrObjUrl)
  }
}

export const downloadSticker = (sticker, name) => {
  const url = URL.createObjectURL(sticker)
  const a = document.createElement('a')
  a.href = url
  a.download = `scansos-sticker-${name || 'profile'}.png`.toLowerCase()
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

/** Opens the print window with four 8 cm wide stickers on one A4 page. */
export const printStickers = async (sticker) => {
  const url = URL.createObjectURL(sticker)
  const frame = document.createElement('iframe')
  frame.title = 'Printable ScanSOS stickers'
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'
  document.body.appendChild(frame)

  const page = frame.contentDocument
  page.open()
  page.write(`<!doctype html><html lang="en"><head><title>ScanSOS stickers</title><style>
    @page { size: A4 portrait; margin: 12mm; }
    body { margin: 0; }
    main { display: grid; grid-template-columns: 80mm 80mm; gap: 10mm; justify-content: center; }
    img { display: block; width: 80mm; }
  </style></head><body><main></main></body></html>`)
  page.close()

  const images = Array.from({ length: 4 }, () => {
    const img = page.createElement('img')
    img.alt = 'ScanSOS sticker'
    img.src = url
    page.querySelector('main').appendChild(img)
    return img
  })

  const cleanUp = () => {
    frame.remove()
    URL.revokeObjectURL(url)
  }
  try {
    await Promise.all(images.map(img => img.decode()))
    frame.contentWindow.addEventListener('afterprint', () => setTimeout(cleanUp, 1000), { once: true })
    frame.contentWindow.focus()
    frame.contentWindow.print()
  } catch (err) {
    cleanUp()
    throw err
  }
}
