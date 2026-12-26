import { describe, expect, it, vi } from 'vitest'
import { Element } from './elements'
import { Simulation } from './engine'
import { Grid } from './grid'

describe('Fixed simulation timestep', () => {
  it.each([30, 60, 90, 120, 144])('simulates one second at %i rendered FPS', fps => {
    const grid = new Grid(1, 100)
    const simulation = new Simulation(grid)
    const draw = vi.fn()
    grid.set(0, Element.Sand)
    for (let frame = 0; frame <= fps; frame++) {
      simulation.advance(100 + frame * 1000 / fps, draw)
    }
    expect(grid.tick).toBe(60)
    expect(grid.cells[60]).toBe(Element.Sand)
    expect(draw).toHaveBeenCalledTimes(60)
  })

  it('advances exactly once per manual step and stays paused', () => {
    const simulation = new Simulation(new Grid(1, 4))
    const { grid } = simulation
    grid.set(0, Element.Sand)
    simulation.advance(0)
    simulation.advance(15)
    simulation.stepOnce()
    simulation.advance(500)
    expect(simulation.paused).toBe(true)
    expect(grid.tick).toBe(1)
    expect(grid.cells[1]).toBe(Element.Sand)
    simulation.stepOnce()
    simulation.advance(1000)
    expect(grid.tick).toBe(2)
    expect(grid.cells[2]).toBe(Element.Sand)
  })

  it('discards paused time and partial ticks when resuming', () => {
    const simulation = new Simulation(new Grid(1, 2))
    simulation.advance(0)
    simulation.advance(12)
    simulation.paused = true
    simulation.advance(5000)
    simulation.paused = false
    simulation.advance(9000)
    simulation.advance(9010)
    expect(simulation.grid.tick).toBe(0)
    simulation.advance(9017)
    expect(simulation.grid.tick).toBe(1)
  })

  it('limits catch-up after a long frame without carrying a backlog', () => {
    const simulation = new Simulation(new Grid(1, 2))
    simulation.advance(0)
    simulation.advance(2000)
    expect(simulation.grid.tick).toBe(4)
    simulation.advance(2017)
    expect(simulation.grid.tick).toBe(5)
  })
})
