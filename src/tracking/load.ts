export type Load = 'normal' | 'camera' | 'tracking'

// One sample per second. Inference time, not the camera cadence, drives lite mode.
// Require two consecutive samples and separate entry/exit thresholds.
export class TrackingLoad {
  private current: Load = 'normal'
  private pending: Load = 'normal'

  read(fps: number, latencyMs: number): Load {
    const heavy = latencyMs >= (this.current === 'tracking' ? 35 : 50)
    const sparse = fps < (this.current === 'camera' ? 23 : 20)
    const next = heavy
      ? 'tracking'
      : sparse && latencyMs < 35
        ? 'camera'
        : 'normal'
    if (next === this.pending) this.current = next
    this.pending = next
    return this.current
  }
}
