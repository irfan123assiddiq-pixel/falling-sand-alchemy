import { Element, isGas } from './elements'
import type { Grid } from './grid'

function reactWith(grid: Grid, index: number, other: number) {
  const id = grid.cells[other]
  if (grid.cells[index] === Element.Acid) {
    if (id === Element.Stone || id === Element.Wood || id === Element.Sand) {
      grid.set(other, Element.Empty)
      grid.set(index, Element.Empty)
      return true
    }
    return false
  }

  if (id === Element.Water) {
    grid.set(other, Element.Steam)
    grid.set(index, Element.Empty)
    return true
  }
  if (id === Element.Oil || (id === Element.Wood && Math.random() < 0.002)) {
    grid.set(other, Element.Fire)
  }
  return false
}

export function react(grid: Grid, index: number, x: number) {
  const { cells, width, lifetime } = grid
  const id = cells[index]
  if (id === Element.Fire || id === Element.Acid) {
    if ((index >= width && reactWith(grid, index, index - width))
      || (index + width < cells.length && reactWith(grid, index, index + width))
      || (x > 0 && reactWith(grid, index, index - 1))
      || (x + 1 < width && reactWith(grid, index, index + 1))) return true
  }

  if (id === Element.Fire && cells[index + width] === Element.Wood) {
    // Flames stay at the fuel surface and release short-lived sparks.
    const above = index - width
    if (cells[above] === Element.Empty && Math.random() < 0.7) grid.set(above, Element.Fire)
    return true
  }

  if ((id === Element.Fire || isGas(id)) && --lifetime[index] === 0) {
    const smoke = id === Element.Fire && Math.random() < 0.15
    grid.set(index, smoke ? Element.Smoke : Element.Empty)
    return true
  }
  return false
}
