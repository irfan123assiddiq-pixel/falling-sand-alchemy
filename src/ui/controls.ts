import type { Simulation } from '../simulation/engine'
import { loadScene, type Scene } from '../simulation/scene'
import { setupBrush } from './brush'
import { restore, saveKey, serialize } from './save'

export function setupControls(canvas: HTMLCanvasElement, simulation: Simulation) {
  const { grid } = simulation
  const brush = setupBrush(canvas, grid)
  const dialog = document.querySelector('dialog')!
  const pause = document.querySelector('#pause')!
  const notice = document.querySelector('#notice')!
  const backdrop = document.querySelector('#backdrop')!
  const scenery = document.querySelector<HTMLCanvasElement>('#scenery')!
  const presets = document.querySelectorAll<HTMLButtonElement>('[data-scene]')
  let scene: Scene = 'starter'
  let timer = 0

  function notify(message: string) {
    clearTimeout(timer)
    notice.textContent = message
    timer = window.setTimeout(() => { notice.textContent = '' }, 2300)
  }

  function syncPlayback() {
    document.body.classList.toggle('paused', simulation.paused)
    pause.querySelector('span')!.textContent = simulation.paused ? 'Play' : 'Pause'
  }

  function togglePause() {
    simulation.paused = !simulation.paused
    syncPlayback()
  }

  function stepOnce() {
    simulation.stepOnce()
    syncPlayback()
  }

  function showScenery(visible: boolean) {
    scenery.hidden = !visible
    backdrop.setAttribute('aria-pressed', String(visible))
  }

  function selectScene(next: Scene) {
    scene = next
    presets.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scene === scene)))
  }

  function start(next: Scene) {
    loadScene(grid, next)
    selectScene(next)
    showScenery(next !== 'laboratory')
    notice.textContent = ''
  }

  function save() {
    try {
      localStorage.setItem(saveKey, serialize(grid, {
        scene, tool: brush.tool, brush: brush.size, paused: simulation.paused, scenery: !scenery.hidden,
      }))
      notify('World saved in this browser')
    } catch {
      notify('Cannot save. Check browser storage.')
    }
  }

  function load() {
    try {
      const data = localStorage.getItem(saveKey)
      if (data === null) return notify('No saved world in this browser')
      const settings = restore(grid, data)
      simulation.paused = settings.paused
      syncPlayback()
      selectScene(settings.scene)
      showScenery(settings.scenery)
      brush.selectTool(settings.tool)
      brush.resize(settings.brush)
      notify('World loaded')
    } catch {
      notify('Cannot load this save')
    }
  }

  presets.forEach(button => button.addEventListener('click', () => start(button.dataset.scene as Scene)))
  backdrop.addEventListener('click', () => showScenery(Boolean(scenery.hidden)))
  document.querySelector('#save')!.addEventListener('click', save)
  document.querySelector('#load')!.addEventListener('click', load)
  document.querySelector('#clear')!.addEventListener('click', () => {
    grid.clear()
    showScenery(false)
    notice.textContent = ''
  })
  document.querySelector('#reset')!.addEventListener('click', () => start(scene))
  pause.addEventListener('click', togglePause)
  document.querySelector('#step')!.addEventListener('click', stepOnce)
  function help() {
    if (!simulation.paused) {
      togglePause()
      dialog.addEventListener('close', togglePause, { once: true })
    }
    dialog.showModal()
  }
  document.querySelector('#help')!.addEventListener('click', help)

  const fullscreen = document.querySelector<HTMLButtonElement>('#fullscreen')!
  fullscreen.hidden = !document.fullscreenEnabled
  async function toggleFullscreen() {
    if (fullscreen.hidden) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify('Fullscreen is unavailable')
    }
  }
  fullscreen.addEventListener('click', toggleFullscreen)
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'
    fullscreen.title = label + ' (F)'
    fullscreen.setAttribute('aria-label', label)
  })

  const actions: Record<string, () => void> = {
    ' ': togglePause, '.': stepOnce, s: save, l: load, r: () => start(scene),
    h: () => start('starter'), b: () => showScenery(Boolean(scenery.hidden)), f: toggleFullscreen, '?': help,
  }
  // Preserve native Space activation after keyboard navigation to a button.
  let keyboardFocus = false
  document.addEventListener('pointerdown', () => { keyboardFocus = false })
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab') keyboardFocus = true
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === ' ' && keyboardFocus && event.target instanceof HTMLButtonElement) return
    const action = actions[event.key.toLowerCase()]
    if (action) {
      event.preventDefault()
      if (!event.repeat) action()
    } else {
      brush.shortcut(event.key)
    }
  })

  start('starter')
  return { draw: brush.draw }
}
