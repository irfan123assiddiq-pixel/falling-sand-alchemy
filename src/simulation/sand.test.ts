import { describe, expect, it } from 'vitest'
import { Element } from './elements'
import { Grid } from './grid'
import { step } from './physics'

const { Empty, Sand, Stone } = Element

describe('Sand gravity and boundaries', () => {
  it('falls straight down one cell per tick and clears previous update flags', () => {
    const grid = new Grid(3, 4)
    grid.set(1, Sand)
    step(grid)
    expect(grid.cells[1]).toBe(Empty)
    expect(grid.cells[4]).toBe(Sand)
    expect(grid.updated[4]).toBe(1)

    step(grid)
    expect(grid.cells[7]).toBe(Sand)
    expect(grid.updated[1]).toBe(0)
    expect(grid.tick).toBe(2)
    expect(grid.count).toBe(1)
  })

  it('moves the lower grain first so a vertical stream stays continuous', () => {
    const grid = new Grid(1, 4)
    grid.set(0, Sand)
    grid.set(1, Sand)
    step(grid)
    expect([...grid.cells]).toEqual([Empty, Sand, Sand, Empty])
    step(grid)
    step(grid)
    expect([...grid.cells]).toEqual([Empty, Empty, Sand, Sand])
  })

  it('keeps particles on the floor even with empty cells to either side', () => {
    const grid = new Grid(3, 1)
    grid.set(1, Sand)
    step(grid)
    expect([...grid.cells]).toEqual([Empty, Sand, Empty])
  })

  it.each([0, 2])('does not wrap a blocked grain at column %i into another row', x => {
    const grid = new Grid(3, 3)
    grid.set(x, Sand)
    grid.set(3 + x, Stone)
    grid.set(4, Stone)
    step(grid)
    expect(grid.cells[x]).toBe(Sand)
    expect(grid.count).toBe(3)
  })
})

describe('Sand collisions', () => {
  it.each([0, 2])('slides into the only open diagonal at column %i', x => {
    const grid = new Grid(3, 3)
    grid.set(1, Sand)
    grid.set(4, Stone)
    grid.set(3 + (2 - x), Stone)
    step(grid)
    expect(grid.cells[3 + x]).toBe(Sand)
    expect(grid.cells[4]).toBe(Stone)
    expect(grid.cells[1]).toBe(Empty)
    expect(grid.count).toBe(3)
  })

  it('rests on a stone platform without tunneling or sliding horizontally', () => {
    const grid = new Grid(3, 3)
    grid.set(1, Sand)
    for (let i = 3; i < 6; i++) grid.set(i, Stone)
    const initial = grid.cells.slice()
    for (let i = 0; i < 5; i++) step(grid)
    expect(grid.cells).toEqual(initial)
  })

  it('alternates which grain wins a contested opening each tick', () => {
    const grid = new Grid(3, 2)
    grid.set(3, Stone)
    grid.set(5, Stone)
    for (const winner of [0, 2, 0]) {
      grid.set(4, Empty)
      grid.set(0, Sand)
      grid.set(2, Sand)
      step(grid)
      expect(grid.cells[winner]).toBe(Empty)
      expect(grid.cells[2 - winner]).toBe(Sand)
      expect(grid.cells[4]).toBe(Sand)
      expect(grid.count).toBe(4)
    }
  })

  it('builds a stable pile from a single stream without losing grains', () => {
    const grid = new Grid(7, 6)
    for (let grain = 0; grain < 16; grain++) {
      grid.set(3, Sand)
      for (let tick = 0; tick < grid.height; tick++) step(grid)
    }
    const rows = []
    for (let i = 0; i < grid.cells.length; i += grid.width) {
      rows.push(grid.cells.subarray(i, i + grid.width).filter(id => id === Sand).length)
    }
    expect(rows).toEqual([0, 0, 1, 3, 5, 7])
    expect(grid.count).toBe(16)
    const settled = grid.cells.slice()
    step(grid)
    expect(grid.cells).toEqual(settled)
  })
})
