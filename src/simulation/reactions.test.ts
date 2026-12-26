import { describe, expect, it } from 'vitest'
import { seededRandom } from '../random'
import { Element } from './elements'
import { Grid } from './grid'
import { step } from './physics'

const { Empty, Fire, Oil, Wood, Water, Smoke, Steam, Stone, Acid } = Element

it('replays the same mixed reactions and movement from the same seed', () => {
  function run(seed: number) {
    const grid = new Grid(16, 12, seededRandom(seed))
    for (let x = 0; x < grid.width; x++) {
      grid.set(10 * grid.width + x, x < 8 ? Wood : Oil)
      grid.set(x, x % 2 === 0 ? Water : Element.Sand)
    }
    grid.set(9 * grid.width + 7, Fire)
    grid.set(3 * grid.width, Steam)
    grid.set(5 * grid.width, Smoke)
    for (let i = 0; i < 40; i++) step(grid)
    return grid
  }

  const first = run(42)
  const second = run(42)
  expect(second.cells).toEqual(first.cells)
  expect(second.life).toEqual(first.life)
  expect(second.colorVariant).toEqual(first.colorVariant)
  expect(run(43).colorVariant).not.toEqual(first.colorVariant)
})

describe('Eight-neighbor reactions', () => {
  const neighbors = [0, 1, 2, 3, 5, 6, 7, 8]

  it.each(neighbors)('extinguishes fire when water touches it at index %i', index => {
    const grid = new Grid(3, 3, () => 0.5)
    grid.set(4, Fire)
    grid.set(index, Water)
    step(grid)
    expect(grid.cells[4]).toBe(Empty)
    expect(grid.cells[index]).toBe(Steam)
    expect(grid.life[index]).toBe(90)
    expect(grid.count).toBe(1)
  })

  it.each(neighbors)('ignites wood at index %i when the ignition roll succeeds', index => {
    const grid = new Grid(3, 3, () => 0)
    grid.set(4, Fire)
    grid.set(index, Wood)
    step(grid)
    expect(grid.cells[index]).toBe(Fire)
    expect(grid.life[index]).toBe(90)
  })

  it('checks water before lighting wood or oil even when water is the last neighbor', () => {
    const grid = new Grid(3, 3, () => 0)
    grid.set(0, Oil)
    grid.set(1, Wood)
    grid.set(4, Fire)
    grid.set(8, Water)
    step(grid)
    expect(grid.cells[8]).toBe(Steam)
    expect(grid.cells[1]).toBe(Wood)
    expect(grid.cells).toContain(Oil)
    expect(grid.cells).not.toContain(Fire)
    expect(grid.count).toBe(3)
  })

  it('ignites all surrounding oil without aging the new flames', () => {
    const grid = new Grid(3, 3, () => 0.5)
    for (const index of neighbors) grid.set(index, Oil)
    grid.set(4, Fire)
    step(grid)
    expect(grid.cells.every(id => id === Fire)).toBe(true)
    expect(grid.life[4]).toBe(20)
    for (const index of neighbors) expect(grid.life[index]).toBe(21)
  })

  it.each([0, 1])('propagates one link per tick starting at scan parity %i', tick => {
    const grid = new Grid(6, 1, () => 0.75)
    grid.tick = tick
    grid.set(0, Fire)
    for (let i = 1; i < grid.width; i++) grid.set(i, Oil)
    for (let i = 1; i < grid.width; i++) {
      step(grid)
      expect(grid.cells[i]).toBe(Fire)
      expect(grid.cells.filter(id => id === Oil)).toHaveLength(grid.width - i - 1)
      expect(grid.count).toBe(grid.width)
    }
  })

  it('does not wrap a reaction around a row boundary', () => {
    const grid = new Grid(4, 2, () => 0)
    for (let i = 0; i < grid.cells.length; i++) grid.set(i, Stone)
    grid.set(3, Fire)
    grid.set(4, Water)
    step(grid)
    expect(grid.cells[3]).toBe(Fire)
    expect(grid.cells[4]).toBe(Water)
  })

  it('also detects diagonal solids for acid corrosion', () => {
    const grid = new Grid(2, 2, () => 0.5)
    grid.set(0, Acid)
    grid.set(3, Stone)
    step(grid)
    expect([...grid.cells]).toEqual([Acid, Empty, Empty, Smoke])
    expect(grid.count).toBe(2)
  })
})

describe('Particle lifecycles', () => {
  it('ages a flame on wood and transfers combustion when its life runs out', () => {
    const grid = new Grid(1, 2, () => 0.95)
    grid.set(0, Fire, 2)
    grid.set(1, Wood)
    step(grid)
    expect([...grid.cells]).toEqual([Fire, Wood])
    expect(grid.life[0]).toBe(1)
    step(grid)
    expect([...grid.cells]).toEqual([Smoke, Fire])
    expect(grid.life[1]).toBeGreaterThan(0)
  })

  it('uses the injected random source for smoke production after a flame expires', () => {
    for (const [roll, result] of [[0, Smoke], [0.99, Empty]]) {
      const grid = new Grid(1, 1, () => roll)
      grid.set(0, Fire)
      const duration = grid.life[0]
      for (let tick = 1; tick < duration; tick++) step(grid)
      expect(grid.cells[0]).toBe(Fire)
      expect(grid.life[0]).toBe(1)
      step(grid)
      expect(grid.cells[0]).toBe(result)
    }
  })

  it('raises smoke one row per tick and removes it at the end of its life', () => {
    const grid = new Grid(1, 4, () => 0.75)
    grid.set(3, Smoke, 3)
    for (const row of [2, 1]) {
      step(grid)
      expect(grid.cells[row]).toBe(Smoke)
      expect(grid.life[row]).toBe(row)
      expect(grid.colorVariant[row]).toBe(192)
    }
    step(grid)
    expect(grid.count).toBe(0)
    expect(grid.life.every(value => value === 0)).toBe(true)
    expect(grid.colorVariant.every(value => value === 0)).toBe(true)
  })

  it('condenses steam into water before gravity resumes on the next tick', () => {
    const grid = new Grid(1, 3, () => 0.5)
    grid.set(2, Steam, 2)
    step(grid)
    expect(grid.cells[1]).toBe(Steam)
    step(grid)
    expect(grid.cells[1]).toBe(Water)
    expect(grid.life[1]).toBe(0)
    step(grid)
    expect(grid.cells[2]).toBe(Water)
    expect(grid.count).toBe(1)
  })
})
