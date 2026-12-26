import { ACID_STRENGTH, CORROSION_TICKS, Element, isGas, type ElementId } from '../simulation/elements'
import type { Grid } from '../simulation/grid'
import { scenes, type Scene } from '../simulation/scene'

export const saveKey = 'falling-sand-alchemy:world'
export const maxBrush = 25

export interface Settings {
  scene: Scene
  tool: ElementId
  brush: number
  scenery: boolean
  paused: boolean
}

function encode(buffer: Uint8Array) {
  let bytes = ''
  for (let i = 0; i < buffer.length; i += 8192) {
    bytes += String.fromCharCode(...buffer.subarray(i, i + 8192))
  }
  return btoa(bytes)
}

function decode(value: unknown, length: number) {
  if (typeof value !== 'string' || value.length !== 4 * Math.ceil(length / 3)) {
    throw new Error('Invalid buffer size')
  }
  const bytes = atob(value)
  if (bytes.length !== length) throw new Error('Incomplete buffer')
  return Uint8Array.from(bytes, byte => byte.charCodeAt(0))
}

export function serialize(grid: Grid, settings: Settings) {
  return JSON.stringify({
    version: 1, width: grid.width, height: grid.height, tick: grid.tick, settings,
    cells: encode(grid.cells), life: encode(grid.life),
    colorVariant: encode(grid.colorVariant), corrosion: encode(grid.corrosion),
  })
}

// Decode and validate the entire save before touching the running world.
export function restore(grid: Grid, data: string): Settings {
  const save = JSON.parse(data)
  const settings: Settings = save?.settings
  if (save?.version !== 1 || save.width !== grid.width || save.height !== grid.height ||
      !Number.isSafeInteger(save.tick) || save.tick < 0 || !settings ||
      !scenes.includes(settings.scene) || !Object.values(Element).includes(settings.tool) ||
      !Number.isInteger(settings.brush) || settings.brush < 1 || settings.brush > maxBrush ||
      typeof settings.paused !== 'boolean' || typeof settings.scenery !== 'boolean') {
    throw new Error('Incompatible save')
  }
  const length = grid.cells.length
  const cells = decode(save.cells, length)
  const life = decode(save.life, length)
  const color = decode(save.colorVariant, length)
  const corrosion = decode(save.corrosion, length)
  let count = 0
  for (let i = 0; i < length; i++) {
    const id = cells[i]
    const hasLife = isGas(id) || id === Element.Fire || id === Element.Acid
    if (id > Element.Steam || hasLife !== (life[i] > 0) ||
        (id === Element.Acid && life[i] > ACID_STRENGTH) ||
        (corrosion[i] > 0 && (id !== Element.Smoke || corrosion[i] > CORROSION_TICKS))) {
      throw new Error('Invalid particle')
    }
    if (id !== Element.Empty) count++
  }
  grid.cells.set(cells)
  grid.life.set(life)
  grid.colorVariant.set(color)
  grid.corrosion.set(corrosion)
  grid.updated.fill(0)
  grid.tick = save.tick
  grid.count = count
  return settings
}
