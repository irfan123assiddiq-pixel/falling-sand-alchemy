import { describe, expect, it } from 'vitest'
import { seededRandom } from '../random'
import { Element, type ElementId } from './elements'
import { Grid, WIDTH } from './grid'
import { step } from './physics'
import { loadScene, scenes, type Scene } from './scene'

function create(scene: Scene) {
  const grid = new Grid(300, 200, seededRandom(92))
  loadScene(grid, scene)
  return grid
}

function count(grid: Grid, id: ElementId) {
  return grid.cells.filter(value => value === id).length
}

describe('Scene presets', () => {
  it.each(scenes)('replaces the whole world with editable particles in %s', scene => {
    const grid = new Grid()
    grid.set(0, Element.Smoke)
    grid.corrosion[0] = 3
    step(grid)
    loadScene(grid, scene)
    expect(grid.tick).toBe(0)
    expect(grid.corrosion.every(value => value === 0)).toBe(true)
    expect(count(grid, Element.Smoke)).toBe(0)
    expect(grid.count).toBeGreaterThan(0)
    expect(grid.count).toBe(grid.cells.length - count(grid, Element.Empty))
    grid.set(grid.cells.length - 1, Element.Empty)
    expect(grid.cells.at(-1)).toBe(Element.Empty)
    expect(grid.count).toBe(grid.cells.length - count(grid, Element.Empty))
  })

  it('protects an incompatible grid from partial scene writes', () => {
    const grid = new Grid(4, 4)
    grid.set(0, Element.Water)
    expect(() => loadScene(grid, 'forest')).toThrow(RangeError)
    expect(grid.cells[0]).toBe(Element.Water)
  })

  it('starts a sustained fire that burns through the forest', () => {
    const grid = create('forest')
    const wood = count(grid, Element.Wood)
    expect(count(grid, Element.Fire)).toBeGreaterThan(0)
    for (let i = 0; i < 40; i++) step(grid)
    expect(count(grid, Element.Wood)).toBeLessThan(wood)
    expect(count(grid, Element.Fire)).toBeGreaterThan(0)
    expect(count(grid, Element.Smoke)).toBeGreaterThan(0)
  })

  it('exposes stone, wood and sand samples to corrosion', () => {
    const grid = create('laboratory')
    const samples = [56, 150, 244].map(x => 129 * WIDTH + x)
    expect(samples.map(i => grid.cells[i])).toEqual([Element.Stone, Element.Wood, Element.Sand])
    step(grid)
    for (const i of samples) {
      expect(grid.cells[i]).toBe(Element.Smoke)
      expect(grid.corrosion[i]).toBeGreaterThan(0)
    }
  })

  it('pours water through the oil without losing any liquid', () => {
    const grid = create('liquids')
    const water = count(grid, Element.Water)
    const oil = count(grid, Element.Oil)
    const surface = 115 * WIDTH + 58
    expect(grid.cells[surface]).toBe(Element.Oil)
    step(grid)
    expect(grid.cells[surface]).toBe(Element.Water)
    for (let i = 0; i < 40; i++) step(grid)
    expect(count(grid, Element.Water)).toBe(water)
    expect(count(grid, Element.Oil)).toBe(oil)
  })
})
