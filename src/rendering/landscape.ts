// A low-resolution backdrop, drawn only on load and resize.
export function drawLandscape(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width = Math.ceil(innerWidth / 3)
  const h = canvas.height = Math.ceil(innerHeight / 3)
  let seed = 377
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#0c0b1b')
  sky.addColorStop(0.5, '#14112d')
  sky.addColorStop(0.82, '#302055')
  sky.addColorStop(1, '#604184')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < w * h / 330; i++) {
    const x = Math.floor(random() * w)
    const y = Math.floor(random() * h * 0.85)
    ctx.fillStyle = ['#342b57', '#514171', '#7866a4', '#322950'][i % 4]
    if (i % 17 === 0) {
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
      ctx.fillStyle = i % 2 ? '#ffc764' : '#ded0ff'
    }
    ctx.fillRect(x, y, 1, 1)
  }

  const layers = ['#35275b', '#291e4a', '#1a1637', '#100e26', '#090917']
  layers.forEach((color, layer) => {
    ctx.fillStyle = color
    for (let x = 0; x < w; x++) {
      const edge = Math.abs(2 * x / w - 1)
      const ridge = Math.sin(x / 39 + layer * 2) * 8 + Math.sin(x / 11 + layer) * 4
      const y = Math.floor(h * (0.81 + layer * 0.05 - edge ** 3 * 0.18) + ridge + random() * 2)
      ctx.fillRect(x, y, 1, h - y)
      if (layer < 2 || random() > 0.21) continue
      const size = Math.floor(4 + random() * (layer - 1) * (5 + 12 * edge ** 5))
      ctx.fillRect(x, y - size, 1, size + 4)
      for (let branch = 3; branch < size - 1; branch++) {
        const half = Math.floor(branch * 0.17 + branch % 4 * 0.5)
        ctx.fillRect(x - half, y - size + branch, half * 2 + 1, 1)
      }
    }
  })
}
