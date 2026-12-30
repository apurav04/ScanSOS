import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision'

let detectorPromise = null

async function getDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      )
      return FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'
        },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.5
      })
    })().catch((err) => {
      detectorPromise = null
      throw err
    })
  }
  return detectorPromise
}

/**
 * Checks whether an uploaded image File contains at least one human face.
 * Runs 100% client-side in the browser.
 */
export async function detectFaceInFile(file) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = objectUrl
    })

    const detector = await getDetector()
    const result = detector.detect(img)
    const count = result?.detections?.length || 0
    return { hasFace: count > 0, count }
  } catch {
    // If offline or model couldn't load, don't block registration permanently
    return { hasFace: true, count: 0, unavailable: true }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
