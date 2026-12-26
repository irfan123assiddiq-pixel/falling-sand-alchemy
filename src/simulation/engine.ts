import { Grid } from './grid'
import { step } from './physics'

const TICKS_PER_SECOND = 60
const MAX_CATCH_UP = 4

export class Simulation {
  readonly grid: Grid
  private startTime: number | undefined
  private elapsedTicks = 0
  private stopped = false

  constructor(grid = new Grid()) {
    this.grid = grid
  }

  get paused() {
    return this.stopped
  }

  set paused(value: boolean) {
    this.stopped = value
    // Start a new time interval on resume. Paused time never becomes physics work.
    this.startTime = undefined
    this.elapsedTicks = 0
  }

  stepOnce() {
    this.paused = true
    step(this.grid)
  }

  advance(now: number, beforeTick?: () => void) {
    if (this.paused) return
    this.startTime ??= now
    // Count whole ticks from a fixed origin to avoid accumulating rounding errors.
    const elapsed = Math.floor((now - this.startTime) * TICKS_PER_SECOND / 1000)
    const due = Math.min(elapsed - this.elapsedTicks, MAX_CATCH_UP)
    this.elapsedTicks = elapsed
    for (let i = 0; i < due; i++) {
      beforeTick?.()
      step(this.grid)
    }
  }
}
