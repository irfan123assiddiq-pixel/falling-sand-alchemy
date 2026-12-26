import { ACID_STRENGTH, defaultDispersionRate, Element, isGas, type ElementId } from './elements'

export const WIDTH = 300
export const HEIGHT = 200

export class Grid {
  readonly width: number
  readonly height: number
  readonly random: () => number
  readonly cells: Uint8Array
  readonly life: Uint8Array
  readonly colorVariant: Uint8Array
  readonly corrosion: Uint8Array
  readonly updated: Uint8Array
  readonly dispersionRate = { ...defaultDispersionRate }
  count = 0
  tick = 0

  constructor(width = WIDTH, height = HEIGHT, random: () => number = Math.random) {
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
      throw new RangeError('Grid dimensions must be positive integers')
    }
    this.width = width
    this.height = height
    this.random = random
    this.cells = new Uint8Array(width * height)
    this.life = new Uint8Array(width * height)
    this.colorVariant = new Uint8Array(width * height)
    this.corrosion = new Uint8Array(width * height)
    this.updated = new Uint8Array(width * height)
  }

  // Keep the original buffer available to existing simulation clients.
  get lifetime() {
    return this.life
  }

  clear() {
    this.cells.fill(0)
    this.life.fill(0)
    this.colorVariant.fill(0)
    this.corrosion.fill(0)
    this.updated.fill(0)
    this.count = 0
    this.tick = 0
  }

  set(index: number, id: ElementId, initialLife?: number) {
    const previous = this.cells[index]
    if (previous === undefined || previous === id) return
    if (previous === Element.Empty) this.count++
    if (id === Element.Empty) this.count--
    this.cells[index] = id
    if (id === Element.Fire) this.life[index] = initialLife ?? 12 + this.random() * 18
    else if (isGas(id)) this.life[index] = initialLife ?? 60 + this.random() * 60
    else if (id === Element.Acid) this.life[index] = ACID_STRENGTH
    else this.life[index] = 0
    this.colorVariant[index] = id === Element.Empty ? 0 : this.random() * 256
    this.corrosion[index] = 0
    this.updated[index] = 1
  }

  swap(a: number, b: number) {
    const id = this.cells[a]
    const life = this.life[a]
    const color = this.colorVariant[a]
    const corrosion = this.corrosion[a]
    this.cells[a] = this.cells[b]
    this.life[a] = this.life[b]
    this.colorVariant[a] = this.colorVariant[b]
    this.corrosion[a] = this.corrosion[b]
    this.cells[b] = id
    this.life[b] = life
    this.colorVariant[b] = color
    this.corrosion[b] = corrosion
    this.updated[a] = this.updated[b] = 1
  }
}
