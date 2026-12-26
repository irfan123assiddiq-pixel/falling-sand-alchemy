import { defaultDispersionRate, Element, isGas, type ElementId } from './elements'

export const WIDTH = 300
export const HEIGHT = 200

export class Grid {
  readonly width: number
  readonly height: number
  readonly cells: Uint8Array
  readonly lifetime: Uint8Array
  readonly updated: Uint8Array
  readonly dispersionRate = { ...defaultDispersionRate }
  count = 0
  tick = 0

  constructor(width = WIDTH, height = HEIGHT) {
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
      throw new RangeError('Grid dimensions must be positive integers')
    }
    this.width = width
    this.height = height
    this.cells = new Uint8Array(width * height)
    this.lifetime = new Uint8Array(width * height)
    this.updated = new Uint8Array(width * height)
  }

  clear() {
    this.cells.fill(0)
    this.lifetime.fill(0)
    this.updated.fill(0)
    this.count = 0
    this.tick = 0
  }

  set(index: number, id: ElementId) {
    const previous = this.cells[index]
    if (previous === undefined || previous === id) return
    if (previous === Element.Empty) this.count++
    if (id === Element.Empty) this.count--
    this.cells[index] = id
    this.lifetime[index] = id === Element.Fire ? 12 + Math.random() * 18
      : isGas(id) ? 35 + Math.random() * 50 : 0
    this.updated[index] = 1
  }

  swap(a: number, b: number) {
    const id = this.cells[a]
    const life = this.lifetime[a]
    this.cells[a] = this.cells[b]
    this.lifetime[a] = this.lifetime[b]
    this.cells[b] = id
    this.lifetime[b] = life
    this.updated[a] = this.updated[b] = 1
  }
}
