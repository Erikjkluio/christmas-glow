import { HandLandmarker } from '@mediapipe/tasks-vision'
import loader from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import binary from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'

export async function loadDetector() {
  // Emscripten writes native diagnostics, including XNNPACK startup info, to stderr.
  const host = window as Window & { Module?: { printErr: (line: string) => void } }
  const config = {
    printErr(line: string) {
      if (line.startsWith('INFO:')) console.info(line)
      else console.error(line)
    },
  }
  host.Module ??= config
  try {
    return await HandLandmarker.createFromOptions(
      {
        wasmLoaderPath: new URL(loader, location.href).href,
        wasmBinaryPath: new URL(binary, location.href).href,
      },
      {
        baseOptions: {
          modelAssetPath: new URL(import.meta.env.BASE_URL + 'hand_landmarker.task', document.baseURI)
            .href,
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5,
      },
    )
  } finally {
    if (host.Module === config) delete host.Module
  }
}
