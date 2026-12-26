import { describe, expect, it } from 'vitest'
import { Element } from './elements'
import { Grid } from './grid'
import { paint } from './brush'
import { step } from './physics'
import { loadScene } from './scene'

describe('Grid', () => {
  it('initializes a 300 × 200 empty world with aligned byte buffers', () => {
    const grid = new Grid()
    expect([grid.width, grid.height]).toEqual([300, 200])
    for (const buffer of [grid.cells, grid.lifetime, grid.updated]) {
      expect(buffer).toBeInstanceOf(Uint8Array)
      expect(buffer).toHaveLength(60_000)
      expect(buffer.every(value => value === 0)).toBe(true)
    }
    expect(grid.count).toBe(0)
    expect(grid.tick).toBe(0)
  })

  it('keeps custom grids independent and resets all particle state', () => {
    const grid = new Grid(2, 4)
    const other = new Grid(2, 4)
    grid.set(7, Element.Smoke)
    step(grid)
    expect(grid.count).toBe(1)
    expect(other.cells).toHaveLength(8)
    expect(other.count).toBe(0)
    grid.clear()
    expect(grid).toEqual(other)
  })

  it.each([[0, 2], [3, -1], [1.5, 2], [NaN, 1]])('rejects dimensions %s × %s', (w, h) => {
    expect(() => new Grid(w, h)).toThrow(RangeError)
  })

  it('counts occupied cells once, even when replacing a particle', () => {
    const grid = new Grid(2, 1)
    grid.set(1, Element.Sand)
    grid.set(1, Element.Sand)
    grid.set(1, Element.Stone)
    expect(grid.count).toBe(1)
    grid.set(1, Element.Empty)
    grid.set(1, Element.Empty)
    expect(grid.count).toBe(0)
  })

  it('ignores out-of-bounds writes', () => {
    const grid = new Grid(2, 2)
    grid.set(-1, Element.Empty)
    grid.set(4, Element.Sand)
    expect(grid.count).toBe(0)
    expect(grid.cells.every(value => value === Element.Empty)).toBe(true)
  })

  it('loads and clears the starter scene independently from initialization', () => {
    const grid = new Grid()
    loadScene(grid)
    expect(grid.count).toBeGreaterThan(0)
    step(grid)
    expect(grid.count).toBe(grid.cells.filter(value => value !== Element.Empty).length)
    grid.clear()
    expect(grid.count).toBe(0)
    expect(grid.cells.every(value => value === Element.Empty)).toBe(true)
  })
})

describe('Brush and physics', () => {
  it('clips strokes at the edge and fills gaps between samples', () => {
    const grid = new Grid(5, 3)
    paint(grid, Element.Wood, 1, 0, 1, 4, 1)
    expect(grid.count).toBe(5)
    paint(grid, Element.Empty, 3, 4, 1, 4, 1)
    expect(grid.count).toBe(3)
    expect(grid.cells[6]).toBe(Element.Wood)
  })

  it('moves rising particles and their lifetimes only once per tick', () => {
    const grid = new Grid(1, 5)
    grid.set(4, Element.Steam)
    const life = grid.lifetime[4]
    step(grid)
    expect(grid.cells[3]).toBe(Element.Steam)
    expect(grid.lifetime[3]).toBe(life - 1)
    expect(grid.lifetime[4]).toBe(0)
    step(grid)
    expect(grid.cells[2]).toBe(Element.Steam)
  })

  it('keeps sand inside walls without wrapping across rows', () => {
    const grid = new Grid(3, 2)
    grid.set(0, Element.Sand)
    grid.set(3, Element.Stone)
    grid.set(4, Element.Stone)
    step(grid)
    step(grid)
    expect(grid.cells[0]).toBe(Element.Sand)
  })

  it('lets sand sink below water without losing particles', () => {
    const grid = new Grid(1, 2)
    grid.set(0, Element.Sand)
    grid.set(1, Element.Water)
    step(grid)
    expect([...grid.cells]).toEqual([Element.Water, Element.Sand])
    expect(grid.count).toBe(2)
  })

  it('turns water into steam on contact with fire', () => {
    const grid = new Grid(1, 2)
    grid.set(0, Element.Water)
    grid.set(1, Element.Fire)
    step(grid)
    expect([...grid.cells]).toEqual([Element.Steam, Element.Empty])
    expect(grid.count).toBe(1)
  })

  it('consumes acid and the solid it dissolves', () => {
    const grid = new Grid(1, 2)
    grid.set(0, Element.Acid)
    grid.set(1, Element.Stone)
    step(grid)
    expect(grid.count).toBe(0)
  })

  it('lets water settle below oil', () => {
    const grid = new Grid(1, 2)
    grid.set(0, Element.Water)
    grid.set(1, Element.Oil)
    step(grid)
    expect([...grid.cells]).toEqual([Element.Oil, Element.Water])
  })
})
