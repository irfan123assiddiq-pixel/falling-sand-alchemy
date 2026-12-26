import './style.css'
import { drawLandscape, drawPreviews, drawScenery } from './rendering/landscape'
import { createRenderer } from './rendering/renderer'
import { Simulation } from './simulation/engine'
import { setupControls } from './ui/controls'

const backdrop = document.querySelector<HTMLCanvasElement>('#landscape')!
const canvas = document.querySelector<HTMLCanvasElement>('#simulation')!
const fps = document.querySelector('#fps')!
const count = document.querySelector('#count')!
const simulation = new Simulation()
const { grid } = simulation
const render = createRenderer(canvas, grid)
const controls = setupControls(canvas, simulation)

drawLandscape(backdrop)
drawScenery(document.querySelector<HTMLCanvasElement>('#scenery')!)
drawPreviews()
window.addEventListener('resize', () => drawLandscape(backdrop))

let sampleStart: number | undefined
let frames = 0
let lastCount = -1

function frame(now: number) {
  simulation.advance(now, controls.draw)
  render()

  sampleStart ??= now
  const elapsed = now - sampleStart
  if (elapsed >= 500) {
    fps.textContent = String(Math.round(frames * 1000 / elapsed))
    sampleStart = now
    frames = 0
  }
  frames++
  if (grid.count !== lastCount) {
    count.textContent = grid.count.toLocaleString('en-US')
    lastCount = grid.count
  }
  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
