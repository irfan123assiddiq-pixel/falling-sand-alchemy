# Falling Sand Alchemy

## Project Overview

Build an interactive, high-performance falling sand
simulation game using cellular automata.

The project is intended for a professional GitHub portfolio.

## Technology Stack

- TypeScript with strict mode
- HTML5 Canvas
- CSS
- Vite
- Vitest
- GitHub Actions
- GitHub Pages

## Development Rules

- Keep the code modular and maintainable.
- Use English for code, comments, and documentation.
- Communicate with the user in Indonesian.
- Avoid unnecessary dependencies.
- Preserve existing functionality.
- Never remove working features without instruction.
- Keep the project compatible with GitHub Pages.
- Support desktop and mobile browsers.

## Simulation Architecture

- Use a one-dimensional Uint8Array grid.
- Use typed arrays for particle attributes.
- Use ImageData and Uint32Array for rendering.
- Avoid per-particle object allocation.
- Use bottom-to-top simulation scanning.
- Alternate horizontal scanning direction.
- Prevent particles from updating twice per tick.
- Separate physics, rendering, reactions, and UI.
- Target 60 FPS on desktop browsers.
- Measure performance before claiming improvements.

## Core Elements

- Stone
- Wood
- Sand
- Water
- Oil
- Fire
- Smoke and Steam
- Acid

## Testing Rules

For every implementation task:

1. Inspect the current project.
2. Check git status before editing.
3. Implement the requested feature.
4. Add or update relevant tests.
5. Run npm test.
6. Run npm run build.
7. Fix errors and repeat validation.
8. Review the final changes.

Never claim a test passed without running it.

## Git Automation

For implementation requests, automatically commit
and push completed changes when validation succeeds.

- Verify the current branch and remote URL.
- Only push to the intended repository.
- Use the current main branch for this solo project
  unless the user requests a feature branch.
- Stage only files related to the current task.
- Preserve unrelated user changes.
- Use Conventional Commits.
- Push to origin after successful validation.
- Never force push.
- Never delete branches without permission.
- Never commit secrets or credentials.
- Never commit node_modules, dist, or .env files.
- Stop and report merge conflicts.
- Do not push if tests or build fail.
- Do not commit or push for explanation-only requests.

## Commit Message Examples

- feat: implement sand particle physics
- feat: add water and oil density interactions
- fix: prevent duplicate particle updates
- perf: optimize canvas pixel rendering
- docs: update simulation architecture
- test: add particle interaction tests
- ci: configure GitHub Pages deployment

## Completion Report

After implementation, report:

- Features implemented
- Files changed
- Test results
- Build results
- Commit hash
- Push status
- Deployment status when available

Be honest about incomplete work.