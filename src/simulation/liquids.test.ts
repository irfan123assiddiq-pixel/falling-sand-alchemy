import { describe, expect, it, vi } from 'vitest'
import { Element } from './elements'
import { Grid } from './grid'
import { step } from './physics'

const { Empty, Sand, Water, Oil, Stone } = Element

describe('Liquid dispersion', () => {
  it.each([Water, Oil])('lets element %i fall before spreading sideways', id => {
    const grid = new Grid(5, 3)
    grid.set(2, id)
    step(grid)
    expect(grid.cells[7]).toBe(id)
    expect(grid.count).toBe(1)
    grid.set(12, Stone)
    grid.set(11, Stone)
    step(grid)
    expect(grid.cells[13]).toBe(id)
  })

  it.each([0, 1])('spreads water farther than oil with one move in scan direction %i', tick => {
    const start = tick === 0 ? 0 : 11
    const distances = []
    for (const id of [Water, Oil] as const) {
      const grid = new Grid(12, 1)
      grid.tick = tick
      grid.set(start, id)
      const swaps = vi.spyOn(grid, 'swap')
      step(grid)
      const end = grid.cells.indexOf(id)
      const distance = Math.abs(end - start)
      expect(distance).toBe(grid.dispersionRate[id])
      expect(swaps).toHaveBeenCalledTimes(1)
      expect(grid.updated[end]).toBe(1)
      expect(grid.count).toBe(1)
      distances.push(distance)
    }
    expect(distances[0]).toBeGreaterThan(distances[1])
  })

  it('allows per-liquid overrides without changing another grid or losing settings on clear', () => {
    const grid = new Grid(8, 1)
    const other = new Grid(8, 1)
    grid.dispersionRate[Water] = 0
    grid.dispersionRate[Oil] = 3
    grid.set(0, Water)
    step(grid)
    expect(grid.cells[0]).toBe(Water)
    grid.clear()
    grid.set(0, Oil)
    step(grid)
    expect(grid.cells[3]).toBe(Oil)
    expect(other.dispersionRate[Water]).toBe(4)
    expect(other.dispersionRate[Oil]).toBe(1)
  })

  it('stops before a wall even if empty cells are in range beyond it', () => {
    const grid = new Grid(7, 1)
    grid.set(0, Water)
    grid.set(3, Stone)
    step(grid)
    expect(grid.cells[2]).toBe(Water)
    expect(grid.cells[3]).toBe(Stone)
    expect(grid.count).toBe(2)
  })

  it('does not wrap a long horizontal move into another row', () => {
    const grid = new Grid(3, 2)
    grid.dispersionRate[Water] = 100
    grid.set(5, Water)
    step(grid)
    expect(grid.cells[3]).toBe(Water)
    expect(grid.count).toBe(1)
  })

  it('stops above a narrow drain and falls through it on the following tick', () => {
    const grid = new Grid(6, 2)
    for (let x = 0; x < grid.width; x++) {
      if (x !== 2) grid.set(grid.width + x, Stone)
    }
    grid.set(0, Water)
    step(grid)
    expect(grid.cells[2]).toBe(Water)
    expect(grid.cells[8]).toBe(Empty)
    step(grid)
    expect(grid.cells[8]).toBe(Water)
  })
})

describe('Density swapping', () => {
  it.each([[Water, Oil], [Sand, Water], [Sand, Oil]] as const)(
    'sinks element %i through element %i and keeps the sorted pair stable',
    (heavy, light) => {
      const grid = new Grid(1, 2)
      grid.set(0, heavy)
      grid.set(1, light)
      step(grid)
      expect([...grid.cells]).toEqual([light, heavy])
      expect([...grid.updated]).toEqual([1, 1])
      step(grid)
      expect([...grid.cells]).toEqual([light, heavy])
      expect(grid.count).toBe(2)
    },
  )

  it('keeps side-by-side water and oil from swapping horizontally', () => {
    const grid = new Grid(2, 1)
    grid.set(0, Water)
    grid.set(1, Oil)
    step(grid)
    expect([...grid.cells]).toEqual([Water, Oil])
    step(grid)
    expect([...grid.cells]).toEqual([Water, Oil])
  })

  it('does not displace the same particle twice in a column in one tick', () => {
    const grid = new Grid(1, 3)
    grid.set(0, Sand)
    grid.set(1, Water)
    grid.set(2, Oil)
    for (const column of [[Sand, Oil, Water], [Oil, Sand, Water], [Oil, Water, Sand]]) {
      step(grid)
      expect([...grid.cells]).toEqual(column)
      expect(grid.count).toBe(3)
    }
  })

  it('sorts inverted layers without moving a particle twice or losing its attributes', () => {
    const grid = new Grid(16, 8)
    const layer = grid.width * 2
    for (let i = 0; i < grid.cells.length; i++) {
      grid.set(i, i < layer ? Sand : i < layer * 3 ? Water : Oil)
      // These three elements do not age. Tag each particle to track swaps individually.
      grid.lifetime[i] = i
    }
    const original = grid.cells.slice()
    const swap = grid.swap.bind(grid)
    const moved = new Set<number>()
    vi.spyOn(grid, 'swap').mockImplementation((a, b) => {
      for (const tag of [grid.lifetime[a], grid.lifetime[b]]) {
        expect(moved.has(tag)).toBe(false)
        moved.add(tag)
      }
      swap(a, b)
    })
    for (let tick = 0; tick < 16; tick++) {
      moved.clear()
      step(grid)
      expect(grid.count).toBe(grid.cells.length)
    }
    expect(new Set(grid.lifetime).size).toBe(grid.cells.length)
    for (let i = 0; i < grid.cells.length; i++) {
      expect(grid.cells[i]).toBe(original[grid.lifetime[i]])
      expect(grid.cells[i]).toBe(i < layer ? Oil : i < layer * 3 ? Water : Sand)
    }
  })

  it('conserves each material and the live counter throughout a mixed pour', () => {
    const grid = new Grid(20, 12)
    for (let x = 5; x < 15; x++) {
      grid.set(x, Sand)
      grid.set(40 + x, Water)
      grid.set(60 + x, Water)
      grid.set(100 + x, Oil)
    }
    for (let tick = 0; tick < 120; tick++) {
      step(grid)
      expect(grid.count).toBe(40)
      expect(grid.cells.filter(id => id === Sand)).toHaveLength(10)
      expect(grid.cells.filter(id => id === Water)).toHaveLength(20)
      expect(grid.cells.filter(id => id === Oil)).toHaveLength(10)
    }
  })
})
