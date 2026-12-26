import { Element } from './elements'
import { HEIGHT, WIDTH, type Grid } from './grid'

// The starting landscape is made of ordinary, editable particles.
export function loadScene(grid: Grid) {
  if (grid.width !== WIDTH || grid.height !== HEIGHT) {
    throw new RangeError('The starting scene requires a 300 × 200 grid')
  }
  grid.clear()
  const { width, height } = grid
  for (let x = 0; x < width; x++) {
    const floor = 183 + Math.floor(4 * Math.sin(x / 13) + 2 * Math.sin(x / 3))
    const cliff = x < 18 ? 125 : x < 31 ? 140 : x < 46 ? 161
      : x >= 284 ? 109 : x >= 235 ? 121 : x >= 219 ? 136 : x >= 208 ? 163 : height
    const rock = Math.min(floor, cliff + (x >= 235 && x < 284 ? 0 : Math.floor(2 * Math.cos(x / 3))))
    const sand = Math.min(107 + Math.abs(x - 69), 137 + Math.abs(x - 121))
    for (let y = Math.min(sand, rock, 151); y < height; y++) {
      const id = y >= rock ? Element.Stone : y >= sand ? Element.Sand : Element.Water
      grid.set(y * width + x, id)
    }
  }

  for (let y = 110; y < 121; y++) {
    const radius = y < 115 ? 13 : 19
    for (let x = 258 - radius; x <= 258 + radius; x++) {
      grid.set(y * width + x, Element.Wood)
    }
  }
  for (let x = 249; x <= 267; x++) grid.set(109 * width + x, Element.Fire)

  for (let y = 18; y < 104; y++) {
    for (let x = 66; x <= 72; x++) {
      if (Math.random() < 0.8 - Math.abs(x - 69) * 0.2) grid.set(y * width + x, Element.Sand)
    }
  }
}
