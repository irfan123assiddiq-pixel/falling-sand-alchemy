import { describe, expect, it } from 'vitest'
import { seededRandom } from '../random'
import { Element } from '../simulation/elements'
import { Grid } from '../simulation/grid'
import { step } from '../simulation/physics'
import { loadScene } from '../simulation/scene'
import { restore, serialize, type Settings } from './save'

const settings: Settings = { scene: 'laboratory', tool: Element.Acid, brush: 17, scenery: false, paused: true }

describe('Saved worlds', () => {
  it('round-trips particle attributes, tick and controls without replacing renderer buffers', () => {
    const source = new Grid(300, 200, seededRandom(7))
    loadScene(source, settings.scene)
    step(source)
    const data = serialize(source, settings)
    const grid = new Grid()
    const target = grid.cells
    grid.set(0, Element.Fire)
    expect(restore(grid, data)).toEqual(settings)
    expect(grid.tick).toBe(source.tick)
    expect(grid.count).toBe(source.count)
    expect(grid.cells).toBe(target)
    expect(grid.updated.every(flag => flag === 0)).toBe(true)
    expect(serialize(grid, settings)).toBe(data)
    step(grid)
    expect(grid.tick).toBe(2)
  })

  it('can restore an empty running world with the eraser selected', () => {
    const grid = new Grid(3, 3)
    const tools = { ...settings, tool: Element.Empty, paused: false }
    const save = serialize(grid, tools)
    grid.set(0, Element.Oil)
    expect(restore(grid, save)).toEqual(tools)
    expect(grid.count).toBe(0)
    expect(grid.cells.every(cell => cell === Element.Empty)).toBe(true)
  })

  it.each([
    { version: 2 }, { width: 1 }, { height: 2 }, { tick: -1 }, { life: '' },
    { cells: '/wAA' }, { cells: 'BwAA' }, { colorVariant: '!!!!' }, { corrosion: 'AAAB' },
    { settings: { ...settings, scene: 'invalid' } }, { settings: { ...settings, brush: 28 } },
    { settings: { ...settings, tool: 42 } }, { settings: { ...settings, paused: 'no' } },
  ])('rejects invalid input %o without changing the current world', change => {
    const grid = new Grid(3, 1)
    const save = JSON.parse(serialize(grid, settings))
    grid.set(2, Element.Acid)
    step(grid)
    const before = serialize(grid, settings)
    expect(() => restore(grid, JSON.stringify({ ...save, ...change }))).toThrow()
    expect(serialize(grid, settings)).toBe(before)
    expect(grid.count).toBe(1)
  })
})
