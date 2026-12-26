import { expect, it, vi } from 'vitest'
import { Element } from '../simulation/elements'
import { Grid } from '../simulation/grid'
import { createRenderer } from './renderer'

it('shades smoke by remaining life without advancing reactions or consuming randomness', () => {
  const random = vi.fn(() => 0.5)
  const grid = new Grid(1, 1, random)
  grid.set(0, Element.Smoke)
  random.mockClear()

  const data = new Uint8ClampedArray(4)
  const context = { createImageData: () => ({ data }), putImageData: vi.fn() }
  const canvas = { getContext: () => context } as unknown as HTMLCanvasElement
  const render = createRenderer(canvas, grid)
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
