import { describe, expect, it } from 'vitest'
import { seededRandom } from '../random'
import { ACID_STRENGTH, CORROSION_TICKS, Element } from './elements'
import { Grid } from './grid'
import { step } from './physics'

const { Acid, Empty, Oil, Sand, Smoke, Stone, Water, Wood } = Element

describe('Acid flow and strength', () => {
  it('falls and spreads along the floor without losing strength', () => {
    const grid = new Grid(5, 3, () => 0.5)
    grid.set(0, Acid)
    for (const destination of [5, 10, 11, 12]) {
      step(grid)
      expect(grid.cells[destination]).toBe(Acid)
      expect(grid.life[destination]).toBe(ACID_STRENGTH)
      expect(grid.count).toBe(1)
    }
  })

  it('spends one charge per solid, carries the rest through smoke and stops after four', () => {
    const grid = new Grid(1, 6, seededRandom(42))
    grid.set(0, Acid)
    for (let i = 1; i < grid.height; i++) grid.set(i, Stone)
    for (let i = 0; i < 4; i++) {
      step(grid)
      expect(grid.cells[i + 1]).toBe(Smoke)
      expect(grid.life[i]).toBe(3 - i)
      if (i < 3) {
        expect(grid.cells[i]).toBe(Acid)
        step(grid)
        expect(grid.cells[i + 1]).toBe(Acid)
        expect(grid.life[i + 1]).toBe(3 - i)
      }
    }
    expect(grid.cells).not.toContain(Acid)
    expect(grid.count).toBe(5)
    for (let tick = 0; tick < 120; tick++) step(grid)
    expect(grid.cells[5]).toBe(Stone)
    expect(grid.count).toBe(1)
  })

  it('leaves water and oil intact and does not weaken while idle', () => {
    const grid = new Grid(3, 1, seededRandom(7))
    grid.set(0, Water)
    grid.set(1, Acid)
    grid.set(2, Oil)
    for (let tick = 0; tick < 100; tick++) step(grid)
    expect([...grid.cells]).toEqual([Water, Acid, Oil])
    expect(grid.life[1]).toBe(ACID_STRENGTH)
  })
})

describe('Corrosion', () => {
  it.each([Stone, Wood, Sand] as const)('replaces element %i with fresh smoke', solid => {
    const grid = new Grid(3, 3, () => 0.5)
    grid.set(4, Acid)
    grid.set(7, solid)
    step(grid)
    expect(grid.cells[7]).toBe(Smoke)
    expect(grid.life[7]).toBe(90)
    expect(grid.corrosion[7]).toBe(CORROSION_TICKS)
    expect(grid.cells[4]).toBe(Acid)
    expect(grid.life[4]).toBe(ACID_STRENGTH - 1)
    expect(grid.count).toBe(2)
  })

  it('dissolves at most one neighbor per tick even when surrounded', () => {
    const grid = new Grid(3, 3, seededRandom(6))
    for (let i = 0; i < grid.cells.length; i++) grid.set(i, i === 4 ? Acid : Stone)
    step(grid)
    expect(grid.cells.filter(id => id === Stone)).toHaveLength(7)
    expect(grid.cells.filter(id => id === Smoke)).toHaveLength(1)
    expect(grid.life[4]).toBe(ACID_STRENGTH - 1)
  })

  it.each([0, 1])('only the drop that dissolves a shared target loses strength on tick %i', tick => {
    const grid = new Grid(3, 1, seededRandom(2))
    grid.tick = tick
    grid.set(0, Acid)
    grid.set(1, Wood)
    grid.set(2, Acid)
    step(grid)
    expect([...grid.cells]).toEqual([Acid, Smoke, Acid])
    expect(grid.life[tick * 2]).toBe(ACID_STRENGTH - 1)
    expect(grid.life[2 - tick * 2]).toBe(ACID_STRENGTH)
  })

  it('moves the corrosion effect with smoke and resets it on erasure and clear', () => {
    const grid = new Grid(1, 2, () => 0.5)
    grid.set(0, Acid)
    grid.set(1, Wood)
    step(grid)
    step(grid)
    expect([...grid.cells]).toEqual([Smoke, Acid])
    expect([...grid.corrosion]).toEqual([CORROSION_TICKS - 1, 0])
    grid.set(0, Empty)
    expect(grid.corrosion[0]).toBe(0)
    grid.set(0, Stone)
    step(grid)
    expect(grid.corrosion[0]).toBe(CORROSION_TICKS)
    grid.clear()
    expect(grid.corrosion.every(value => value === 0)).toBe(true)
  })
})
