# Falling Sand Alchemy

A browser-based particle sandbox built with **TypeScript**, **Vite**, and **HTML5 Canvas**. Paint a landscape, carve a channel through rock, or drop sand into a pool and watch it settle beneath the water.

![Neon green acid dissolving a sand dune beside water and a campfire in Falling Sand Alchemy](docs/preview.png)

## Play

Choose sand, water, stone, wood, fire, oil, acid, smoke, or steam. The starting landscape is fully editable. Clear the canvas for a blank grid, or use the circular arrow to restore the scene.

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Select a tool | Click a tool or press `1`–`9` or `0` | Tap a tool |
| Draw | Click and hold or drag | Touch and hold or drag |
| Erase | Right-click and drag or select the eraser | Select the eraser and drag |
| Resize the brush | Scroll over the canvas, press `−` / `+`, or use the slider | Drag the slider or tap `−` / `+` |
| Pause or resume | Press `Space` or click the playback button | Tap the playback button |
| Advance one tick and pause | Press `.` or click Step | Tap the triangle with a vertical bar |
| Clear all particles | Click the trash can | Tap the trash can |

To inspect gravity one tick at a time, pause the scene, clear the canvas, and draw a flat stone ledge. Place sand above it and press `.` repeatedly. Each grain falls one cell per tick, tries an open diagonal if blocked, and settles when all three cells below it are occupied.

Try drawing a trail of oil on a stone ledge while paused. Light one end and press `.` to watch the fire travel. Add water to make steam, or paint smoke (`9`) and steam (`0`) side by side to compare their lifecycles.

Select acid (`7`) and drip it onto stone, wood, or sand. Fresh acid glows neon green and dims as it corrodes solids. Green fumes mark each reaction before fading into ordinary smoke.

## Run locally

Use Node.js 24 and npm. Install the locked dependencies, then start Vite.

```sh
git clone https://github.com/irfan123assiddiq-pixel/falling-sand-alchemy.git
cd falling-sand-alchemy
npm ci
npm run dev
```

Open the local URL printed by Vite. On Windows, use `npm.cmd` if PowerShell blocks the npm script.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest suite once |
| `npm run build` | Type-check in strict mode and build the static site in `dist/` |
| `npm run preview` | Serve the production build locally |

## Engine

The simulation uses a **300 × 200** cellular automaton. Each cell corresponds to one logical canvas pixel. Resizing the page changes the displayed size while preserving all 60,000 cells.

- [Grid](src/simulation/grid.ts) stores element IDs, `life`, `colorVariant`, `corrosion`, and update flags in parallel one-dimensional `Uint8Array` buffers. Particle attributes travel with the particle when cells swap. The particle counter tracks occupied cells.
- [Physics](src/simulation/physics.ts) scans from bottom to top, alternating horizontal direction each tick. Update flags prevent a moved particle from moving again during the same tick.
- [Liquids](src/simulation/liquids.ts) handles horizontal flow and density swaps. Sand sinks through water and oil. Water sinks through oil, leaving oil on top.
- [Reactions](src/simulation/reactions.ts) handles combustion, evaporation, corrosion, and short-lived particles separately from movement.
- [Rendering](src/rendering/renderer.ts) writes packed colors through a `Uint32Array` view of a reusable `ImageData` buffer.
- [Controls](src/ui/controls.ts) maps pointer coordinates to grid cells and connects the palette, brush, and playback controls.

The [main loop](src/main.ts) renders on `requestAnimationFrame`. The [simulation engine](src/simulation/engine.ts) schedules 60 fixed ticks per second and limits catch-up to four ticks per frame after a stall. Step uses the same physics as continuous playback. Resuming skips the time spent paused.

The FPS display measures rendered frames over half-second intervals, including while physics is paused. The particle count includes every occupied cell, including stationary stone.

### Alchemy

Reactions happen before motion. Fire and acid check the eight cells around them, including diagonals. Newly created particles wait until the next tick before moving or reacting.

| Contact or event | Result |
| --- | --- |
| Fire touches water | Water becomes steam and the flame goes out. This takes priority over ignition. |
| Fire touches oil | Adjacent oil ignites. The chain advances one layer per tick. |
| Fire touches wood | The flame stays near the fuel and emits sparks. It ignites a neighboring log by the end of its life. |
| Fire expires | A flame on wood leaves smoke. A free flame has a 15% chance of leaving smoke. |
| Smoke and steam rise | Smoke fades away. Steam condenses into water. Both start with 60–119 ticks of life. |
| Acid touches stone, wood, or sand | One adjacent solid turns into smoke. The drop spends one charge and disappears after its fourth reaction. |

Free flames start with 12–29 ticks of life. Burning wood produces longer-lived flames lasting 90–149 ticks. Water can extinguish either kind early.

For acid, `life` counts remaining reactions. Flow and idle time cost no charges. A drop can corrode one neighbor per tick and stays in place during that tick. Corrosion smoke carries a green glow for 24 ticks (0.4 seconds at 60 ticks per second). Both settings are defined in [elements.ts](src/simulation/elements.ts).

### Reproducible simulations

Pass a function returning numbers in `[0, 1)` as the third argument to `Grid`. A fresh generator with the same seed reproduces the same scene given identical inputs and ticks. Rendering reads the particle buffers without consuming simulation randomness.

```ts
import { seededRandom } from './src/random'
import { Grid } from './src/simulation/grid'
import { loadScene } from './src/simulation/scene'
import { step } from './src/simulation/physics'

const grid = new Grid(300, 200, seededRandom(42))
loadScene(grid)
step(grid)
```

### Liquid flow

Liquids try to fall straight down, then diagonally. When blocked, they look for a clear horizontal path and stop at the first obstruction or drop. The engine swaps the source and destination once per move. A density swap moves both particles and marks both as updated for the rest of the tick.

The [default dispersion rates](src/simulation/elements.ts) limit horizontal travel to **4 cells per tick for water**, **1 for oil**, and **1 for acid**. Each grid has its own settings. Set a rate to zero to disable sideways flow while keeping gravity and density swaps active.

```ts
import { Element } from './src/simulation/elements'
import { Grid } from './src/simulation/grid'

const grid = new Grid()
grid.dispersionRate[Element.Water] = 6
grid.dispersionRate[Element.Oil] = 2
```

## Static hosting

The production build uses relative asset paths so it can be served from a GitHub Pages project subdirectory such as `/falling-sand-alchemy/`. Publish the contents of `dist/` to a static host after a successful build.
