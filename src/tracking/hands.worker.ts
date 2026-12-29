import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { mirrorPalm, mirrorJoints, type Palm } from '../gestures/hands'
import { openness } from '../gestures/effects'

type Backend = 'GPU' | 'CPU'
export type Reply =
  | { type: 'ready'; backend: Backend }
  | { type: 'error' }
  | { type: 'frame'; time: number; palms: Palm[]; backend: Backend }
const send = (reply: Reply) => self.postMessage(reply)
let detector: HandLandmarker
let backend: Backend
let model: ArrayBuffer
const files = FilesetResolver.forVisionTasks(
  import.meta.env.BASE_URL + 'wasm',
  true,
)

async function create(delegate: Backend) {
  backend = delegate
  // MediaPipe clears ModuleFactory after initialization. A distinct module URL
  // forces the factory to run again if a GPU attempt has already consumed it.
  const paths = await files
  detector = await HandLandmarker.createFromOptions(
    {
      ...paths,
      // Absolute URL: Vite dev rewrites root-relative dynamic imports and then
      // refuses to serve them from public/.
      wasmLoaderPath:
        new URL(paths.wasmLoaderPath, import.meta.url).href + '?' + delegate,
    },
    {
      baseOptions: {
        modelAssetBuffer: new Uint8Array(model.slice(0)),
        delegate,
      },
      runningMode: 'VIDEO',
      numHands: 2,
    },
  )
}

async function init() {
  const response = await fetch(
    import.meta.env.BASE_URL + 'hand_landmarker.task',
  )
  if (!response.ok) throw Error()
  model = await response.arrayBuffer()
  try {
    if (self.name === 'cpu') throw Error()
    const gl = new OffscreenCanvas(1, 1).getContext('webgl2')
    if (!gl) throw Error()
    const debug = gl.getExtension?.('WEBGL_debug_renderer_info')
    if (
      debug &&
      /swiftshader|llvmpipe|\bwarp\b|basic render/i.test(
        gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      )
    )
      throw Error()
    await create('GPU')
  } catch {
    await create('CPU')
  }
  send({ type: 'ready', backend })
}

self.onmessage = async ({
  data,
}: MessageEvent<{ bitmap: ImageBitmap; time: number }>) => {
  const { bitmap, time } = data
  try {
    let result
    try {
      result = detector.detectForVideo(bitmap, time)
    } catch (error) {
      if (backend === 'CPU') throw error
      try {
        detector.close()
      } catch {
        /* context lost */
      }
      await create('CPU')
      result = detector.detectForVideo(bitmap, time)
    }
    const palms = result.landmarks.map((points, i) => {
      const palm = mirrorPalm(points, result.handedness[i][0].categoryName)
      palm.landmarks = mirrorJoints(points)
      palm.open = openness(
        points,
        { x: 1 - palm.x, y: palm.y },
        bitmap.width / bitmap.height,
      )
      return palm
    })
    send({ type: 'frame', time, palms, backend })
  } catch {
    send({ type: 'error' })
  } finally {
    bitmap.close()
  }
}
void init().catch(() => send({ type: 'error' }))
