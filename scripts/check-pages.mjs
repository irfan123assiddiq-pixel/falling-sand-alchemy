import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const base = '/falling-sand-alchemy/'
const html = readFileSync('dist/index.html', 'utf8')
const assets = new Set()

for (const [, url] of html.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) {
  if (url.startsWith('data:')) continue
  assert.ok(url.startsWith(base), `Asset outside the Pages base path: ${url}`)
  assets.add(url.slice(base.length))
}

// The palette loads an SVG sprite from JavaScript after the page opens.
const scripts = [...assets].filter(file => file.endsWith('.js'))
assert.ok(scripts.length > 0, 'Missing game script')
assert.ok([...assets].some(file => file.endsWith('.css')), 'Missing stylesheet')
assert.ok(assets.has('favicon.svg'), 'Missing favicon')
assert.ok(scripts.some(file => readFileSync(join('dist', file), 'utf8').includes(base + 'elements.svg#')),
  'Incorrect element sprite URL')
assets.add('elements.svg')

for (const file of assets) {
  const asset = statSync(join('dist', file))
  assert.ok(asset.isFile() && asset.size > 0, `Invalid asset: ${file}`)
}
console.log(`Verified ${assets.size} assets under ${base}`)
