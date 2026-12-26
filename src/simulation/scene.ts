import { Element, type ElementId } from './elements'
import { HEIGHT, WIDTH, type Grid } from './grid'

export const scenes = ['starter', 'forest', 'laboratory', 'liquids'] as const
export type Scene = typeof scenes[number]

// Every scene consists entirely of editable particles.
export function loadScene(grid: Grid, scene: Scene = 'starter') {
  if (grid.width !== WIDTH || grid.height !== HEIGHT) {
    throw new RangeError('Scenes require a 300 × 200 grid')
  }
  grid.clear()
  switch (scene) {
    case 'starter': return starter(grid)
    case 'forest': return burningForest(grid)
    case 'laboratory': return acidLaboratory(grid)
    case 'liquids': return oilAndWater(grid)
  }
}

function starter(grid: Grid) {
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
      if (grid.random() < 0.8 - Math.abs(x - 69) * 0.2) grid.set(y * width + x, Element.Sand)
    }
  }
}

function fill(grid: Grid, id: ElementId, left: number, top: number, width: number, height: number) {
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) grid.set(y * WIDTH + x, id)
  }
}

function burningForest(grid: Grid) {
  for (const [x, top] of [[22, 79], [64, 41], [109, 83], [151, 58], [195, 90], [237, 34], [279, 71]]) {
    fill(grid, Element.Wood, x - 3, top + 12, 7, 166 - top)
    for (let tier = 0; tier < 4; tier++) {
      const start = top + Math.floor((144 - top) * tier / 5)
      const height = Math.ceil((144 - top) * (tier + 10) / 32)
      for (let y = 0; y < height; y++) {
        const r = Math.floor(y * (12 + tier * 3) / height)
        fill(grid, Element.Wood, x - r, start + y, 2 * r + 1, 1)
      }
    }
    if (x === 64 || x === 195 || x === 279) fill(grid, Element.Fire, x - 5, top + 8, 11, 2)
  }
  for (let x = 0; x < WIDTH; x++) {
    const ground = 169 + Math.floor(6 * Math.sin(x / 40) + 2 * Math.cos(x / 7))
    fill(grid, Element.Stone, x, ground, 1, HEIGHT - ground)
    fill(grid, Element.Wood, x, ground - 4, 1, 4)
    if (x > 85 && x < 105) fill(grid, Element.Fire, x, ground - 6, 1, 2)
  }
}

function acidLaboratory(grid: Grid) {
  fill(grid, Element.Stone, 0, 184, WIDTH, 16)
  // Three open vessels expose different samples to falling acid.
  for (const [i, material] of [Element.Stone, Element.Wood, Element.Sand].entries()) {
    const x = 56 + i * 94
    for (const side of [-1, 1]) {
      fill(grid, Element.Stone, x + side * 34 - 2, 97, 5, 87)
      fill(grid, Element.Stone, x + side * 34 - 6, 94, 13, 5)
      fill(grid, Element.Stone, x + side * 13 - 8, 34, 17, 8)
    }
    fill(grid, Element.Stone, x - 21, 8, 43, 26)
    fill(grid, Element.Acid, x - 15, 11, 31, 19)
    fill(grid, material, x - 31, 129, 63, 55)
    for (let y = 42; y < 129; y++) {
      const r = 2 + Math.floor(grid.random() * 3)
      fill(grid, Element.Acid, x - r, y, r * 2 + 1, 1)
    }
  }
}

function oilAndWater(grid: Grid) {
  fill(grid, Element.Stone, 0, 183, WIDTH, 17)
  fill(grid, Element.Water, 0, 148, WIDTH, 35)
  fill(grid, Element.Oil, 0, 115, WIDTH, 33)
  // Water poured from above breaks through the floating oil layer.
  for (const x of [58, 242]) {
    fill(grid, Element.Stone, x - 37, 25, 5, 47)
    fill(grid, Element.Stone, x + 33, 25, 5, 47)
    fill(grid, Element.Stone, x - 32, 67, 26, 5)
    fill(grid, Element.Stone, x + 7, 67, 26, 5)
    fill(grid, Element.Water, x - 32, 33, 65, 34)
    fill(grid, Element.Water, x - 6, 67, 13, 48)
  }
  fill(grid, Element.Sand, 141, 43, 18, 52)
}
