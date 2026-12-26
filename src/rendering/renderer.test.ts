import { expect, it, vi } from 'vitest'
import { CORROSION_TICKS, Element } from '../simulation/elements'
import { Grid } from '../simulation/grid'
import { step } from '../simulation/physics'
import { createRenderer } from './renderer'

function testRenderer(grid: Grid) {
  const data = new Uint8ClampedArray(grid.cells.length * 4)
  const context = { createImageData: () => ({ data }), putImageData: vi.fn() }
  const canvas = { getContext: () => context } as unknown as HTMLCanvasElement
  return { data, render: createRenderer(canvas, grid) }
}

it('shades smoke by remaining life without advancing reactions or consuming randomness', () => {
  const random = vi.fn(() => 0.5)
  const grid = new Grid(1, 1, random)
  grid.set(0, Element.Smoke)
  random.mockClear()

  const { data, render } = testRenderer(grid)
  render()
  const bright = data[0]
  grid.life[0] = 1
  render()
  expect(data[0]).toBeLessThan(bright)
  expect(data[3]).toBe(255)
  expect(grid.cells[0]).toBe(Element.Smoke)
  expect(grid.life[0]).toBe(1)
  expect(grid.colorVariant[0]).toBe(128)
  expect(random).not.toHaveBeenCalled()
})

it('renders fresh acid in neon green and dims weakened drops', () => {
  const grid = new Grid(1, 2, () => 0.5)
  grid.set(0, Element.Acid)
  const { data, render } = testRenderer(grid)
  render()
  expect(data[1]).toBe(255)
  expect(data[0]).toBeLessThan(data[1] / 2)
  expect(data[2]).toBeLessThan(data[1] / 2)
  expect(data[5]).toBeGreaterThan(0)
  expect(grid.count).toBe(1)
  grid.life[0] = 1
  render()
  expect(data[1]).toBeLessThan(255)
})

it('fades a corrosion flash into ordinary smoke on simulation ticks only', () => {
  const grid = new Grid(1, 2, () => 0.5)
  const { data, render } = testRenderer(grid)
  grid.set(0, Element.Stone)
  grid.set(1, Element.Acid)
  step(grid)
  render()
  const flash = data.slice()
  expect(flash[1]).toBe(255)
  render()
  expect(data).toEqual(flash)
  expect(grid.corrosion[0]).toBe(CORROSION_TICKS)
  for (let tick = 0; tick < CORROSION_TICKS; tick++) step(grid)
  render()
  expect(grid.cells[0]).toBe(Element.Smoke)
  expect(grid.corrosion[0]).toBe(0)
  expect(data[1]).toBeLessThan(flash[1])
  expect(data[2]).toBeGreaterThan(data[1])
})
