import { ACID_STRENGTH, CORROSION_TICKS, Element } from '../simulation/elements'
import type { Grid } from '../simulation/grid'

// Pack the palette in the native byte order of ImageData's RGBA buffer.
function palette(...rgb: number[]) {
  const bytes = new Uint8Array(rgb.length * 4)
  rgb.forEach((color, i) => {
    bytes.set([color >> 16, (color >> 8) & 255, color & 255, 255], i * 4)
  })
  return new Uint32Array(bytes.buffer)
}

const sand = palette(0xfff4ab, 0xffda68, 0xffc04b, 0xfca338, 0xea812f, 0xc75d2a)
const stone = palette(0xaaa8cd, 0x77779c, 0x605e84, 0x4a486d, 0x383657, 0x292843)
const water = palette(0x93f6ff, 0x44c9ff, 0x2396f3, 0x1662dc, 0x2345ae, 0x232e79)
const wood = palette(0xffb05f, 0xc0703f, 0xa14a2c, 0x76351f)
const fire = palette(0xff411a, 0xff6e14, 0xffaa17, 0xffe34c, 0xfffcc0)
const glow = palette(0x481521, 0xa62610, 0xf84410, 0xff8a10)
const oil = palette(0xdeacff, 0x9957dc, 0x692eaa)
const acid = palette(0x23783d, 0x27a439, 0x21d72b, 0x39ff14, 0x72ff39, 0xbaff82)
const acidGlow = palette(0x10361c, 0x317626)
const fumes = palette(0x647068, 0x61a95a, 0x5ae537, 0x80ff29, 0xc3ff63, 0xf3ffae)
const smoke = palette(0x181825, 0x242333, 0x333144, 0x454256, 0x575369, 0x6b6577)
const steam = palette(0x799fc6, 0x93b9db, 0xb4d3eb, 0xddeeff)

export function createRenderer(canvas: HTMLCanvasElement, grid: Grid) {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is unavailable')

  const { width, height, cells, life, colorVariant, corrosion } = grid
  canvas.width = width
  canvas.height = height
  const frame = context.createImageData(width, height)
  const pixels = new Uint32Array(frame.data.buffer)
  const depth = new Uint16Array(width)

  return function render() {
    depth.fill(0)
    for (let i = 0; i < cells.length; i++) {
      const id = cells[i]
      if (id === Element.Empty) {
        pixels[i] = 0
        // Light empty cells without adding particles or changing the simulation.
        if (cells[i + width] === Element.Fire) pixels[i] = glow[Math.min(3, life[i + width] >> 3)]
        else if (cells[i - width] === Element.Fire) pixels[i] = glow[Math.min(3, life[i - width] >> 3)]
        else if (corrosion[i + width] > CORROSION_TICKS / 2) pixels[i] = acidGlow[1]
        else if (cells[i + width] === Element.Acid || cells[i - width] === Element.Acid) pixels[i] = acidGlow[0]
        continue
      }
      const x = i % width
      const y = Math.floor(i / width)
      const d = depth[x] = cells[i - width] === id ? depth[x] + 1 : 0
      const noise = colorVariant[i]
      switch (id) {
        case Element.Sand: {
          const band = Math.min(4, 1 + Math.floor((d + (noise % 7)) / 16))
          pixels[i] = sand[d === 0 ? 0 : noise < 32 ? band - 1 : noise > 197 ? band + 1 : band]
          break
        }
        case Element.Stone: {
          const row = Math.floor((y + Math.floor(x / 8) % 2) / 6)
          const block = Math.floor((x + row * 5) / 10)
          const shade = ((row * 31) ^ (block * 13)) % 3
          pixels[i] = stone[d === 0 ? 0 : d < 3 ? 1 : 2 + shade + (noise < 18 ? 1 : 0)]
          break
        }
        case Element.Water: {
          const ripple = (x + d * 13 + Math.floor(grid.tick / 6)) % 27 < 6
          const band = d < 2 ? 0 : d < 6 ? 1 : d < 15 ? 2 : d < 27 ? 3 : 4
          pixels[i] = water[band + (ripple && (d === 0 || d % 7 === 3) ? 0 : 1)]
          break
        }
        case Element.Wood:
          pixels[i] = wood[d === 0 ? 0 : y % 5 === 4 ? 3 : 1 + (colorVariant[i - x % 4] % 2)]
          break
        case Element.Fire:
          pixels[i] = fire[Math.min(4, (life[i] + (noise & 3)) >> 2)]
          break
        case Element.Steam:
          pixels[i] = steam[Math.min(3, (life[i] + (noise & 15)) >> 5)]
          break
        case Element.Smoke:
          pixels[i] = corrosion[i] > 0
            ? fumes[Math.floor((corrosion[i] - 1) * fumes.length / CORROSION_TICKS)]
            : smoke[Math.min(5, (life[i] + (noise & 7)) >> 4)]
          break
        case Element.Acid: {
          // The two brightest shades are reserved for the surface and bubbling.
          const shade = Math.floor((life[i] - 1) * (acid.length - 2) / ACID_STRENGTH)
          const bubble = (grid.tick + noise) % 48 < 4
          pixels[i] = acid[shade + (d === 0 ? 1 : 0) + (bubble ? 1 : 0)]
          break
        }
        case Element.Oil:
          pixels[i] = oil[d === 0 ? 0 : noise < 40 ? 1 : 2]
          break
      }
    }
    context.putImageData(frame, 0, 0)
  }
}
