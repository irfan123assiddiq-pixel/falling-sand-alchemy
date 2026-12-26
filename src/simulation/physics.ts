import { Element, isGas, isLiquid } from './elements'
import type { Grid } from './grid'
import { react } from './reactions'

function move(grid: Grid, from: number, to: number) {
  const target = grid.cells[to]
  if (target !== Element.Empty) {
    if (grid.updated[to]) return false
    const id = grid.cells[from]
    const sinks = (id === Element.Sand && isLiquid(target))
      || (id === Element.Water && target === Element.Oil)
    if (!sinks && !(isGas(target) && !isGas(id))) return false
  }
  grid.swap(from, to)
  return true
}

function update(grid: Grid, index: number, x: number) {
  const id = grid.cells[index]
  if (id === Element.Empty || id === Element.Stone || id === Element.Wood) return
  if (react(grid, index, x)) return

  const rises = isGas(id) || id === Element.Fire
  const next = index + (rises ? -grid.width : grid.width)
  const direction = Math.random() < 0.5 ? -1 : 1
  const first = x + direction >= 0 && x + direction < grid.width
  const second = x - direction >= 0 && x - direction < grid.width

  if (next >= 0 && next < grid.cells.length) {
    if (rises && first && Math.random() < 0.35 && move(grid, index, next + direction)) return
    if (move(grid, index, next)) return
    if (first && move(grid, index, next + direction)) return
    if (second && move(grid, index, next - direction)) return
  }
  if (isLiquid(id) || rises) {
    if (first && move(grid, index, index + direction)) return
    if (second) move(grid, index, index - direction)
  }
}

export function step(grid: Grid) {
  grid.updated.fill(0)
  const direction = grid.tick % 2 === 0 ? 1 : -1
  const start = direction === 1 ? 0 : grid.width - 1
  for (let y = grid.height - 1; y >= 0; y--) {
    for (let x = start; x >= 0 && x < grid.width; x += direction) {
      const index = y * grid.width + x
      if (!grid.updated[index]) update(grid, index, x)
    }
  }
  grid.tick++
}
