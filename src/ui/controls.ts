import { Element, type ElementId } from '../simulation/elements'
import type { Grid } from '../simulation/grid'
import { paint } from '../simulation/brush'
import { loadScene } from '../simulation/scene'

const tools = [
  ['Sand', Element.Sand], ['Water', Element.Water],
  ['Stone', Element.Stone], ['Wood', Element.Wood],
  ['Fire', Element.Fire], ['Oil', Element.Oil],
  ['Acid', Element.Acid], ['Eraser', Element.Empty],
] as const

export function setupControls(canvas: HTMLCanvasElement, grid: Grid) {
  const palette = document.querySelector('#palette')!
  const size = document.querySelector<HTMLInputElement>('#size')!
  const diameter = document.querySelector<HTMLOutputElement>('#diameter')!
  const cursor = document.querySelector<HTMLElement>('#cursor')!
  const dialog = document.querySelector('dialog')!
  const status = document.querySelector('#status')!
  const pause = document.querySelector('#pause')!
  let selected: ElementId = Element.Sand
  let paused = false
  let x = 0
  let y = 0
  let pointer: number | null = null
  let erase = false

  const buttons = tools.map(([label], index) => {
    const button = document.createElement('button')
    button.innerHTML = `
      <span aria-hidden="true">${index + 1}</span>
      <svg viewBox="0 0 18 16" aria-hidden="true">
        <use href="${import.meta.env.BASE_URL}elements.svg#${label.toLowerCase()}" />
      </svg>
      ${label}`
    button.addEventListener('click', () => selectTool(index))
    palette.append(button)
    return button
  })

  function selectTool(index: number) {
    selected = tools[index][1]
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
  }

  function resize(value: number) {
    size.valueAsNumber = value
    const pixels = size.valueAsNumber
    diameter.value = pixels + ' px'
    cursor.style.width = pixels / grid.width * 100 + '%'
    size.style.setProperty('--fill', (pixels - 1) / (Number(size.max) - 1) * 100 + '%')
  }

  function togglePause() {
    paused = !paused
    document.body.classList.toggle('paused', paused)
    status.textContent = paused ? 'Paused' : 'Running'
    pause.querySelector('span')!.textContent = paused ? 'Resume' : 'Pause'
  }

  function draw(fromX = x, fromY = y) {
    if (pointer !== null) {
      paint(grid, erase ? Element.Empty : selected, size.valueAsNumber, fromX, fromY, x, y)
    }
  }

  function position(event: PointerEvent) {
    const bounds = canvas.getBoundingClientRect()
    x = Math.floor((event.clientX - bounds.left) / bounds.width * grid.width)
    y = Math.floor((event.clientY - bounds.top) / bounds.height * grid.height)
    x = Math.max(0, Math.min(x, grid.width - 1))
    y = Math.max(0, Math.min(y, grid.height - 1))
    cursor.hidden = false
    cursor.style.left = (x + 0.5) / grid.width * 100 + '%'
    cursor.style.top = (y + 0.5) / grid.height * 100 + '%'
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || (event.button !== 0 && event.button !== 2)) return
    pointer = event.pointerId
    erase = event.button === 2
    canvas.setPointerCapture(pointer)
    position(event)
    draw()
  })
  canvas.addEventListener('pointermove', event => {
    if (pointer !== null && pointer !== event.pointerId) return
    const fromX = x
    const fromY = y
    position(event)
    draw(fromX, fromY)
  })
  canvas.addEventListener('lostpointercapture', event => {
    if (pointer === event.pointerId) pointer = null
    cursor.hidden = true
  })
  canvas.addEventListener('pointerleave', () => { cursor.hidden = true })
  canvas.addEventListener('contextmenu', event => event.preventDefault())
  canvas.addEventListener('wheel', event => {
    if (event.ctrlKey) return
    event.preventDefault()
    resize(size.valueAsNumber - Math.sign(event.deltaY))
  }, { passive: false })

  size.addEventListener('input', () => resize(size.valueAsNumber))
  document.querySelector('#smaller')!.addEventListener('click', () => resize(size.valueAsNumber - 1))
  document.querySelector('#larger')!.addEventListener('click', () => resize(size.valueAsNumber + 1))
  document.querySelector('#clear')!.addEventListener('click', () => grid.clear())
  document.querySelector('#reset')!.addEventListener('click', () => loadScene(grid))
  pause.addEventListener('click', togglePause)
  document.querySelector('#help')!.addEventListener('click', () => dialog.showModal())

  document.addEventListener('keydown', event => {
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.code === 'Space') {
      if (event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible')) return
      event.preventDefault()
      if (!event.repeat) togglePause()
    }
    if (event.key === '-' || event.key === '_') resize(size.valueAsNumber - 1)
    if (event.key === '+' || event.key === '=') resize(size.valueAsNumber + 1)
    if (/^[1-8]$/.test(event.key)) selectTool(Number(event.key) - 1)
  })

  const fullscreen = document.querySelector<HTMLButtonElement>('#fullscreen')!
  fullscreen.hidden = !document.fullscreenEnabled
  fullscreen.addEventListener('click', () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen()
  })
  document.addEventListener('fullscreenchange', () => {
    fullscreen.title = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'
    fullscreen.setAttribute('aria-label', fullscreen.title)
  })

  selectTool(0)
  resize(size.valueAsNumber)
  return {
    get paused() { return paused || dialog.open },
    draw,
  }
}
