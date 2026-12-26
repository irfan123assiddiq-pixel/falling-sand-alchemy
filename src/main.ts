import './style.css'
import { drawLandscape } from './rendering/landscape'
import { createRenderer } from './rendering/renderer'
import { Grid } from './simulation/grid'
import { step } from './simulation/physics'
import { loadScene } from './simulation/scene'
import { setupControls } from './ui/controls'

const backdrop = document.querySelector<HTMLCanvasElement>('#landscape')!
const canvas = document.querySelector<HTMLCanvasElement>('#simulation')!
const fps = document.querySelector('#fps')!
const count = document.querySelector('#count')!
const grid = new Grid()
const render = createRenderer(canvas, grid)
const controls = setupControls(canvas, grid)

drawLandscape(backdrop)
window.addEventListener('resize', () => drawLandscape(backdrop))
loadScene(grid)

const tickDuration = 1000 / 60
let previous = performance.now()
let sampleStart = previous
let frames = 0
let pending = 0
let lastCount = -1

function frame(now: number) {
  // Limit catch-up after an inactive tab or a long frame.
  pending += Math.min(now - previous, tickDuration * 4)
  previous = now
  while (pending >= tickDuration) {
    controls.draw()
    if (!controls.paused) step(grid)
    pending -= tickDuration
  }
  render()

  frames++
  const elapsed = now - sampleStart
  if (elapsed >= 500) {
    fps.textContent = String(Math.round(frames * 1000 / elapsed))
    sampleStart = now
    frames = 0
  }
  if (grid.count !== lastCount) {
    count.textContent = grid.count.toLocaleString('en-US')
    lastCount = grid.count
  }
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
