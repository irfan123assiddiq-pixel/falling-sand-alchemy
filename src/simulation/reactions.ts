import { CORROSION_TICKS, Element, isGas } from './elements'
import type { Grid } from './grid'

const WOOD_IGNITION_CHANCE = 0.002
const SPARK_CHANCE = 0.7
const SMOKE_CHANCE = 0.15

function corrode(grid: Grid, acid: number, solid: number) {
  grid.set(solid, Element.Smoke)
  grid.corrosion[solid] = CORROSION_TICKS

  // Acid spends life on successful reactions only. It cannot also flow this tick.
  if (grid.life[acid] <= 1) {
    grid.set(acid, Element.Empty)
  } else {
    grid.life[acid]--
    grid.updated[acid] = 1
  }
}

function burn(grid: Grid, index: number, wood: number) {
  const { cells, life, width } = grid
  const expired = life[index] <= 1
  if (wood !== -1) {
    // A flame can spread early, but always consumes fuel by the end of its life.
    if (expired || grid.random() < WOOD_IGNITION_CHANCE) {
      grid.set(wood, Element.Fire, 90 + grid.random() * 60)
    }
    if (!expired) {
      grid.updated[index] = 1
      const above = index - width
      if (above >= 0 && cells[above] === Element.Empty && grid.random() < SPARK_CHANCE) {
        grid.set(above, Element.Fire)
      }
    }
  }
  if (expired) {
    const smoke = wood !== -1 || grid.random() < SMOKE_CHANCE
    grid.set(index, smoke ? Element.Smoke : Element.Empty)
  } else {
    life[index]--
  }
}

function reactWithNeighbors(grid: Grid, index: number, x: number) {
  const { cells, width, updated } = grid
  const acid = cells[index] === Element.Acid
  const left = x === 0 ? 0 : -1
  const right = x === width - 1 ? 0 : 1
  const top = index < width ? index : index - width
  const bottom = index + width >= cells.length ? index : index + width
  let wood = -1
  let hasOil = false

  // Check all eight neighbors for water before igniting any fuel.
  for (let row = top; row <= bottom; row += width) {
    for (let other = row + left; other <= row + right; other++) {
      if (other === index || updated[other]) continue
      const id = cells[other]
      if (acid) {
        if (id === Element.Stone || id === Element.Wood || id === Element.Sand) {
          corrode(grid, index, other)
          return
        }
        continue
      }
      if (id === Element.Water) {
        grid.set(other, Element.Steam)
        grid.set(index, Element.Empty)
        return
      }
      if (id === Element.Oil) hasOil = true
      // Prefer the log directly beneath the flame when several are in reach.
      if (id === Element.Wood && (wood === -1 || other === index + width)) wood = other
    }
  }
  if (acid) return

  if (hasOil) {
    for (let row = top; row <= bottom; row += width) {
      for (let other = row + left; other <= row + right; other++) {
        if (cells[other] === Element.Oil && !updated[other]) grid.set(other, Element.Fire)
      }
    }
  }
  burn(grid, index, wood)
}

// Resolve contacts before movement so liquids cannot escape a flame by scan order.
// Grid.set marks products as updated, limiting propagation to one layer per tick.
export function applyReactions(grid: Grid, direction: 1 | -1) {
  const { width, height, cells, life, updated } = grid
  const start = direction === 1 ? 0 : width - 1
  for (let y = height - 1; y >= 0; y--) {
    for (let x = start; x >= 0 && x < width; x += direction) {
      const index = y * width + x
      if (updated[index]) continue
      const id = cells[index]
      if (id === Element.Fire || id === Element.Acid) {
        reactWithNeighbors(grid, index, x)
      } else if (isGas(id)) {
        if (grid.corrosion[index] > 0) grid.corrosion[index]--
        if (life[index] > 1) life[index]--
        else grid.set(index, id === Element.Steam ? Element.Water : Element.Empty)
      }
    }
  }
}
