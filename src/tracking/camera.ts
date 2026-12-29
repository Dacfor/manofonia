export function frameSize(width: number, height: number) {
  const aspect = width && height ? width / height : 4 / 3
  return {
    aspect,
    resizeWidth: Math.max(1, Math.round(640 * Math.min(1, aspect))),
    resizeHeight: Math.max(1, Math.round(640 / Math.max(1, aspect))),
  }
}

export function cameraError(error: unknown) {
  switch ((error as DOMException)?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing'
    default:
      return 'busy'
  }
}
export function openCamera(id: string) {
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      deviceId: id ? { exact: id } : undefined,
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 30, max: 30 },
    },
  })
}
