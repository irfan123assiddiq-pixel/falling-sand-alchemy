import { seededRandom } from '../random'

// Paint static scenery on a separate layer, never in the simulation loop.
type Context = CanvasRenderingContext2D

function sky(ctx: Context, ...colors: string[]) {
  const { width, height } = ctx.canvas
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}

function stars(ctx: Context, height: number, count: number, seed: number) {
  const random = seededRandom(seed)
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * ctx.canvas.width)
    const y = Math.floor(random() * height)
    ctx.fillStyle = ['#53679b', '#3c4f81', '#8ba6df', '#515786'][i % 4]
    if (i % 22 === 0) {
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
      ctx.fillStyle = i % 3 ? '#fdf0be' : '#e2f7ff'
    }
    ctx.fillRect(x, y, 1, 1)
  }
}

function pine(ctx: Context, x: number, y: number, size: number) {
  ctx.fillRect(x, y - size, 1, size + 1)
  for (let dy = 2; dy < size - 1; dy++) {
    const r = Math.floor(dy / 6 + dy % 4 * 0.52)
    ctx.fillRect(x - r, y - size + dy, r * 2 + 1, 1)
  }
}

export function drawLandscape(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width = Math.ceil(innerWidth / 3)
  const h = canvas.height = Math.ceil(innerHeight / 3)
  const random = seededRandom(377)
  sky(ctx, '#080e20', '#0d1833', '#182b50')
  stars(ctx, h * 0.9, Math.round(w * h / 530), 101)
  const layers = ['#152443', '#101e39', '#0c172e', '#080f22', '#060b19']
  layers.forEach((color, layer) => {
    ctx.fillStyle = color
    for (let x = 0; x < w; x++) {
      const edge = Math.abs(2 * x / w - 1)
      const ridge = Math.sin(x / 39 + layer * 2) * 8 + Math.sin(x / 11 + layer) * 4
      const y = Math.floor(h * (0.88 + layer * 0.04 - edge ** 4 * 0.27) + ridge + random() * 2)
      ctx.fillRect(x, y, 1, h - y)
      if (layer < 2 || random() > 0.21) continue
      pine(ctx, x, y + 2, Math.floor(6 + random() * (layer - 1) * (5 + 12 * edge ** 5)))
    }
  })
}

export function drawScenery(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const random = seededRandom(452)
  sky(ctx, '#080e23', '#142043', '#41458b', '#ac6781', '#efb976')
  stars(ctx, 112, 145, 553)
  const moonX = 218
  const moonY = 37
  const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 43)
  halo.addColorStop(0, '#ffe4b329')
  halo.addColorStop(1, '#ffd7ae00')
  ctx.fillStyle = halo
  ctx.fillRect(moonX - 43, 0, 86, 80)
  for (let y = -11; y <= 11; y++) {
    for (let x = -11; x <= 11; x++) {
      const d = x * x + y * y
      if (d > 120 || (x - 5) ** 2 + (y + 4) ** 2 < 100) continue
      ctx.fillStyle = d > 103 ? '#ffce7c' : '#fff2bd'
      ctx.fillRect(moonX + x, moonY + y, 1, 1)
    }
  }

  // Stepped banks of cloud above the distant ridges.
  for (const [x, y, w] of [[-6, 64, 51], [52, 79, 39], [115, 66, 22], [179, 84, 46], [248, 58, 60], [19, 90, 69], [130, 99, 56]]) {
    ctx.fillStyle = '#9291dc35'
    ctx.fillRect(x, y, w, 2)
    ctx.fillRect(x + 6, y - 2, Math.floor(w * 0.62), 2)
    ctx.fillRect(x + 12, y - 4, Math.floor(w * 0.29), 2)
    ctx.fillStyle = '#fcafce48'
    ctx.fillRect(x + 4, y + 2, w - 12, 1)
    ctx.fillRect(x + w - 4, y + 2, 8, 1)
  }
  for (const [peak, top, slope] of [[29, 87, 0.66], [110, 89, 0.78], [197, 95, 0.8], [150, 72, 0.91], [289, 70, 0.91]]) {
    for (let x = Math.max(0, peak - 91); x < Math.min(300, peak + 92); x++) {
      const dx = x - peak
      const ridge = Math.abs(dx) * slope + 2 * Math.sin(dx / 4) + random() * 2
      const y = top + Math.floor(ridge)
      const light = dx > 0
      ctx.fillStyle = light ? '#404787' : '#343d77'
      ctx.fillRect(x, y, 1, 200 - y)
      const snow = Math.max(0, 14 - ridge * 0.56 + 3 * Math.sin(dx * 0.8) + random() * 3)
      ctx.fillStyle = light ? '#9284c6' : '#6262a1'
      ctx.fillRect(x, y, 1, Math.floor(snow))
      ctx.fillStyle = light ? '#c195c3' : '#7979b7'
      ctx.fillRect(x, y, 1, Math.floor(snow * 0.32))
    }
  }
  for (const [layer, color] of ['#2d3568', '#202852', '#131d40', '#0c1731'].entries()) {
    ctx.fillStyle = color
    for (let x = 0; x < 300; x++) {
      const ridge = 9 * Math.sin(x / 24 + layer * 1.8) - 41 * (x / 150 - 1) ** 2
      const y = Math.floor(119 + layer * 9 + ridge + random() * 3)
      ctx.fillRect(x, y, 1, 200 - y)
      if (layer && random() < 0.23) pine(ctx, x, y + 3, Math.floor(5 + random() * 7 * layer))
    }
  }
}

// The preview strips are drawn once, independent of the active world.
export function drawPreviews() {
  const forest = document.querySelector<HTMLCanvasElement>('#forest-art')!.getContext('2d')!
  const lab = document.querySelector<HTMLCanvasElement>('#lab-art')!.getContext('2d')!
  const sea = document.querySelector<HTMLCanvasElement>('#sea-art')!.getContext('2d')!
  const random = seededRandom(42)
  sky(forest, '#571d3c', '#ff6926', '#ffe365')
  sky(lab, '#0a2930', '#1e6553', '#85cf54')
  sky(sea, '#161357', '#8645c5', '#fd9095')
  for (let x = 0; x < 52; x++) {
    forest.fillStyle = '#8a2932'
    forest.fillRect(x, 9 + Math.floor(random() * 6), 1, 16)
    forest.fillStyle = '#28172d'
    if (random() < 0.25) pine(forest, x, 22, Math.floor(10 + random() * 14))
    forest.fillStyle = '#ff5713'
    forest.fillRect(x, 19 - Math.floor(random() * 6), 1, 10)
    forest.fillStyle = '#ffdc49'
    forest.fillRect(x, 21 - Math.floor(random() * 3), 1, 8)

    sea.fillStyle = '#543298'
    sea.fillRect(x, Math.floor(10 + 2 * Math.sin(x / 4)), 1, 15)
    sea.fillStyle = '#182c82'
    sea.fillRect(x, Math.floor(14 + 2 * Math.sin(x / 3)), 1, 15)
  }
  for (const [x, h] of [[2, 21], [16, 16], [32, 24], [46, 18]]) {
    forest.fillStyle = '#170f20'
    pine(forest, x, 23, h)
  }
  for (const [x, y] of [[2, 7], [15, 2], [28, 6], [41, 4]]) {
    lab.fillStyle = '#122438'
    lab.fillRect(x + 3, 0, 4, 23)
    lab.fillRect(x, y, 10, 21 - y)
    lab.fillStyle = '#88bcb0'
    lab.fillRect(x, y + 1, 10, 1)
    lab.fillStyle = '#28ba3a'
    lab.fillRect(x + 1, y + 5, 8, 14 - y)
    lab.fillStyle = '#adff42'
    lab.fillRect(x + 1, y + 5, 8, 2)
    lab.fillRect(x + 2, y + 8, 1, 10 - y)
    lab.fillStyle = '#edffac'
    lab.fillRect(x + 6, 14, 2, 2)
  }
  for (let x = 0; x < 52; x++) {
    const y = Math.floor(15 + Math.sin(x / 4) * 2.5)
    sea.fillStyle = '#1566cb'
    sea.fillRect(x, y, 1, 10)
    sea.fillStyle = '#57ddff'
    sea.fillRect(x, y, 1, 1 + Math.floor(random() * 2))
    sea.fillStyle = '#143579'
    sea.fillRect(x, 19 + Math.floor(Math.cos(x / 4) * 2), 1, 8)
    if (random() < 0.2) {
      forest.fillStyle = '#ffc741'
      forest.fillRect(x, Math.floor(random() * 16), 1, 1)
      sea.fillStyle = '#edbaff'
      sea.fillRect(x, Math.floor(random() * 8), 1, 1)
    }
  }
}
