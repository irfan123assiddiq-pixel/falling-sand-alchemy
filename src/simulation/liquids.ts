import { Element, isGas, type LiquidId } from './elements'
import type { Grid } from './grid'

// Relative ranks indexed by the grid's byte-sized element IDs. Zero disables sorting.
const density = new Uint8Array(256)
density[Element.Oil] = 1
density[Element.Water] = 2
density[Element.Sand] = 3

export function canSink(id: number, target: number) {
  // Acid keeps its existing interaction with sand and does not mix with other liquids.
  if (target === Element.Acid) return id === Element.Sand
  return density[target] > 0 && density[id] > density[target]
}

function tryFlow(grid: Grid, index: number, x: number, direction: number, rate: number) {
  const { cells, width } = grid
  const limit = Math.min(rate, direction < 0 ? x : width - 1 - x)
  const hasRowBelow = index + width < cells.length
  let destination = index
  for (let distance = 1; distance <= limit; distance++) {
    const next = destination + direction
    const target = cells[next]
    if (target !== Element.Empty) {
      // Only adjacent gas can be displaced. Never pull it through a long channel.
      if (distance === 1 && isGas(target) && !grid.updated[next]) destination = next
      break
    }
    destination = next
    // Stop above the first drop so a fast liquid cannot skip a narrow drain.
    if (hasRowBelow) {
      const below = cells[next + width]
      if (below === Element.Empty || canSink(cells[index], below)) break
    }
  }
  if (destination === index) return false
  // Probe first, then commit just one move, regardless of travel distance.
  grid.swap(index, destination)
  return true
}

export function spread(grid: Grid, index: number, x: number, id: LiquidId) {
  const rate = grid.dispersionRate[id]
  if (rate <= 0) return
  const direction = grid.random() < 0.5 ? -1 : 1
  if (!tryFlow(grid, index, x, direction, rate)) tryFlow(grid, index, x, -direction, rate)
}
