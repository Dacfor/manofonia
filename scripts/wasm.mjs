import { copyFileSync, mkdirSync } from 'node:fs'
mkdirSync('public/wasm', { recursive: true })
for (const ext of ['js', 'wasm']) {
  const file = 'vision_wasm_module_internal.' + ext
  copyFileSync(
    'node_modules/@mediapipe/tasks-vision/wasm/' + file,
    'public/wasm/' + file,
  )
}
