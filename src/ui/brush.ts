import { Element, type ElementId } from '../simulation/elements'
import { paint } from '../simulation/brush'
import type { Grid } from '../simulation/grid'
import { maxBrush } from './save'

const tools = [
  ['Sand', Element.Sand, '#ffce59', 'Piles up and sinks through liquids.'],
  ['Water', Element.Water, '#55cfff', 'Flows quickly and puts out fire.'],
  ['Stone', Element.Stone, '#b5bddc', 'Build solid walls and channels.'],
  ['Wood', Element.Wood, '#ffa765', 'Burns slowly when lit.'],
  ['Fire', Element.Fire, '#ff8258', 'Ignites wood and spreads through oil.'],
  ['Oil', Element.Oil, '#cb99ff', 'Floats on water and catches fire.'],
  ['Acid', Element.Acid, '#86fb54', 'Dissolves up to four grains of stone, wood or sand.'],
  ['Eraser', Element.Empty, '#ffaec8', 'Removes particles under the brush.'],
  ['Smoke', Element.Smoke, '#bcb7d3', 'Rises and slowly fades away.'],
  ['Steam', Element.Steam, '#a6ecff', 'Rises, cools and turns back into water.'],
] as const
const shortcuts = '1234567890'

export function setupBrush(canvas: HTMLCanvasElement, grid: Grid) {
  const palette = document.querySelector('#palette')!
  const size = document.querySelector<HTMLInputElement>('#size')!
  const diameter = document.querySelector<HTMLOutputElement>('#diameter')!
  const cursor = document.querySelector<HTMLElement>('#cursor')!
  size.max = String(maxBrush)
  let selected: ElementId = Element.Sand
  let x = 0
  let y = 0
  let pointer: number | null = null
  let erase = false

  let timer = 0
  const hideTips = () => {
    clearTimeout(timer)
    palette.querySelector('.visible')?.classList.remove('visible')
  }
  const buttons = tools.map(([label, id, color, hint], index) => {
    const button = document.createElement('button')
    button.setAttribute('aria-keyshortcuts', shortcuts[index])
    button.setAttribute('aria-describedby', 'tip-' + id)
    button.setAttribute('aria-label', label)
    button.style.setProperty('--tool', color)
    button.innerHTML = `
      <svg viewBox="0 0 18 16" aria-hidden="true">
        <use href="${import.meta.env.BASE_URL}elements.svg#${label.toLowerCase()}" />
      </svg>
      ${label}
      <small aria-hidden="true">${shortcuts[index]}</small>
      <span id="tip-${id}" role="tooltip">${hint}</span>`
    const tip = button.querySelector('span')!
    function showTip() {
      hideTips()
      tip.classList.add('visible')
      const bounds = button.getBoundingClientRect()
      const left = Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, bounds.left + (bounds.width - tip.offsetWidth) / 2))
      tip.style.left = left + 'px'
      tip.style.top = (bounds.top > tip.offsetHeight + 10 ? bounds.top - tip.offsetHeight - 8 : bounds.bottom + 8) + 'px'
    }
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') timer = window.setTimeout(showTip, 350)
    })
    button.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') hideTips()
    })
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) showTip()
    })
    button.addEventListener('blur', hideTips)
    button.addEventListener('click', event => {
      selectTool(id)
      hideTips()
      if (event.pointerType === 'touch') {
        showTip()
        timer = window.setTimeout(hideTips, 2200)
      }
    })
    palette.append(button)
    return button
  })
  window.addEventListener('scroll', hideTips, { passive: true })
  window.addEventListener('resize', hideTips)

  function selectTool(id: ElementId) {
    selected = id
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(tools[i][1] === id)))
  }

  function resize(value: number) {
    size.valueAsNumber = value
    const pixels = size.valueAsNumber
    diameter.value = pixels + ' px'
    cursor.style.width = pixels / grid.width * 100 + '%'
    size.style.setProperty('--fill', (pixels - 1) / (maxBrush - 1) * 100 + '%')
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
    // Even brush diameters are centered on the boundary between cells.
    const offset = size.valueAsNumber % 2 / 2
    cursor.style.left = (x + offset) / grid.width * 100 + '%'
    cursor.style.top = (y + offset) / grid.height * 100 + '%'
  }

  // Keep a fast paint stroke from being interpreted as a fling that consumes the next tap.
  canvas.addEventListener('touchstart', event => event.preventDefault(), { passive: false })
  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || (event.button !== 0 && event.button !== 2)) return
    hideTips()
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

  function shortcut(key: string) {
    hideTips()
    if (key === '-' || key === '_') resize(size.valueAsNumber - 1)
    if (key === '+' || key === '=') resize(size.valueAsNumber + 1)
    const index = shortcuts.indexOf(key)
    if (index !== -1) selectTool(tools[index][1])
  }

  selectTool(selected)
  resize(size.valueAsNumber)
  return {
    draw, shortcut, resize, selectTool,
    get tool() { return selected },
    get size() { return size.valueAsNumber },
  }
}
