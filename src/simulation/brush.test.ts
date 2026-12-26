import { describe, expect, it } from 'vitest'
import { paint } from './brush'
import { Element } from './elements'
import { Grid } from './grid'

describe('Circular brush', () => {
  it.each([[1, 1], [4, 12], [5, 21], [7, 37]])('paints a disk of diameter %i', (size, count) => {
    const grid = new Grid(9, 9)
    paint(grid, Element.Stone, size, 4, 4, 4, 4)
    expect(grid.cells[40]).toBe(Element.Stone)
    expect(grid.count).toBe(count)
    paint(grid, Element.Empty, size, 4, 4, 4, 4)
    expect(grid.count).toBe(0)
  })

  it('clips strokes at the edge and fills gaps between samples', () => {
    const grid = new Grid(5, 3)
    paint(grid, Element.Wood, 1, 0, 1, 4, 1)
    expect(grid.count).toBe(5)
    paint(grid, Element.Empty, 3, 4, 1, 4, 1)
    expect(grid.count).toBe(3)
    expect(grid.cells[6]).toBe(Element.Wood)
  })

  it('interpolates in reverse and erases the same diagonal without holes', () => {
    const grid = new Grid(9, 5)
    paint(grid, Element.Sand, 1, 8, 4, 0, 0)
    for (let x = 0; x < grid.width; x++) {
      expect(grid.cells[Math.round(x / 2) * grid.width + x]).toBe(Element.Sand)
    }
    expect(grid.count).toBe(9)
    paint(grid, Element.Empty, 1, 0, 0, 8, 4)
    expect(grid.count).toBe(0)
  })

  it('preserves existing stone when painting sand over a wall', () => {
    const grid = new Grid(5, 5)
    paint(grid, Element.Stone, 1, 2, 0, 2, 4)
    paint(grid, Element.Sand, 1, 0, 2, 4, 2)
    expect(grid.cells[12]).toBe(Element.Stone)
    expect(grid.count).toBe(9)
  })
})
