import { Element, type ElementId } from './elements'
import type { Grid } from './grid'

function stamp(grid: Grid, x: number, y: number, size: number, element: ElementId) {
  const radius = size / 2
  const start = -Math.floor(radius)
  const offset = size % 2 === 0 ? 0.5 : 0

  for (let dy = start; dy < start + size; dy++) {
    if (y + dy < 0 || y + dy >= grid.height) continue
    for (let dx = start; dx < start + size; dx++) {
      if (x + dx < 0 || x + dx >= grid.width) continue
      if ((dx + offset) ** 2 + (dy + offset) ** 2 > radius ** 2) continue
      const index = (y + dy) * grid.width + x + dx
      if (element === Element.Empty || grid.cells[index] === Element.Empty) {
        grid.set(index, element)
      }
    }
  }
}

// Interpolate pointer samples so a fast stroke still makes a continuous wall.
export function paint(grid: Grid, element: ElementId, size: number,
  x0: number, y0: number, x1: number, y1: number) {
  stamp(grid, x0, y0, size, element)
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 1; i <= steps; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / steps)
    const y = Math.round(y0 + (y1 - y0) * i / steps)
    stamp(grid, x, y, size, element)
  }
}
