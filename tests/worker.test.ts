import { expect, it, vi } from 'vitest'

const create = vi.hoisted(() => vi.fn())
it.each([
  'Google SwiftShader',
  'llvmpipe',
  'Microsoft Basic Render Driver',
  'WARP',
  'cpu',
])('skips GPU for %s', async (renderer) => {
  vi.resetModules()
  create.mockReset().mockResolvedValue({})
  const send = vi.fn()
  vi.stubGlobal('self', {
    name: renderer === 'cpu' ? 'cpu' : 'auto',
    postMessage: send,
  })
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext() {
        return {
          getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }),
          getParameter: () => renderer,
        }
      }
    },
  )
  vi.stubGlobal('fetch', async () => new Response(new Uint8Array([1])))
  await import('../src/tracking/hands.worker')
  await vi.waitFor(() =>
    expect(send).toHaveBeenCalledWith({ type: 'ready', backend: 'CPU' }),
  )
  expect(create.mock.calls[0][1].baseOptions.delegate).toBe('CPU')
})
vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: {
    forVisionTasks: async () => ({ wasmLoaderPath: '/wasm/test.js' }),
  },
  HandLandmarker: { createFromOptions: create },
}))

it('falls back to CPU on GPU inference failure and releases the bitmap', async () => {
  vi.resetModules()
  create.mockReset()
  const send = vi.fn(),
    close = vi.fn()
  vi.stubGlobal('self', { postMessage: send })
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext() {
        return {}
      }
    },
  )
  vi.stubGlobal('fetch', async () => new Response(new Uint8Array([1])))
  create
    .mockResolvedValueOnce({
      detectForVideo() {
        throw Error()
      },
      close,
    })
    .mockResolvedValueOnce({ detectForVideo: () => ({ landmarks: [] }) })
  await import('../src/tracking/hands.worker')
  await vi.waitFor(() =>
    expect(send).toHaveBeenCalledWith({ type: 'ready', backend: 'GPU' }),
  )
  const bitmap = { close: vi.fn() }
  await self.onmessage!({ data: { bitmap, time: 123 } } as MessageEvent)
  expect(close).toHaveBeenCalledOnce()
  expect(create.mock.calls[1][1].baseOptions.delegate).toBe('CPU')
  expect(create.mock.calls[1][0].wasmLoaderPath).not.toEqual(
    create.mock.calls[0][0].wasmLoaderPath,
  )
  expect(send).toHaveBeenCalledWith({
    type: 'frame',
    time: 123,
    palms: [],
    backend: 'CPU',
  })
  expect(bitmap.close).toHaveBeenCalledOnce()
})
