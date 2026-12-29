// No media, device identifiers or file metadata are written to storage.
export function readLocal(key: string): unknown {
  try {
    const raw = window.localStorage.getItem('manofonia.v1.' + key)
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}
export function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem('manofonia.v1.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
