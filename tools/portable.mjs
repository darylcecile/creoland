// Run after vite build. This page expects a single Vite entry without split chunks.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, posix } from 'node:path'

const dist = new URL('../dist/', import.meta.url)
const read = path => readFileSync(new URL(path.replace(/^\//, ''), dist), 'utf8')
const types = {
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.json': 'application/json',
}

function dataUrl(path) {
  const type = types[extname(path)]
  if (!type) throw new Error(`Unsupported portable asset: ${path}`)
  return `data:${type};base64,${readFileSync(new URL(path.slice(1), dist), 'base64')}`
}

const assets = {}
for (const file of readdirSync(dist, { recursive: true })) {
  if (/^(hud|assets|heritage)\//.test(file) && types[extname(file)]?.match(/^(image|application)\//)) {
    assets['/' + file] = dataUrl('/' + file)
  }
}
const speech = JSON.parse(readFileSync(new URL('../src/speech-index.json', import.meta.url), 'utf8'))
for (const clip of new Set(Object.values(speech))) assets['/' + clip] = dataUrl('/' + clip)

// Only the portable page needs these adapters. The game constructs paths at runtime,
// including sheet variants from the manifest and speech clips selected by phrase.
function installAssets(files) {
  function resolve(path) {
    if (typeof path !== 'string' || path.includes(':')) return path
    return files['/' + path.replace(/^\.?\//, '')] ?? path
  }
  const fetch = window.fetch.bind(window)
  window.fetch = (input, options) => fetch(resolve(input), options)
  window.Audio = new Proxy(window.Audio, {
    construct(Audio, args) {
      return new Audio(...args.map(resolve))
    },
  })

  // Canvas loaders use .src; React can also set the HTML attribute directly.
  const image = HTMLImageElement.prototype
  const src = Object.getOwnPropertyDescriptor(image, 'src')
  Object.defineProperty(image, 'src', {
    ...src,
    set(path) { src.set.call(this, resolve(path)) },
  })
  const setAttribute = image.setAttribute
  image.setAttribute = function (name, value) {
    if (name === 'src') value = resolve(value)
    setAttribute.call(this, name, value)
  }
}

function inlineLink(tag) {
  const href = tag.match(/href="([^"]+)"/)?.[1]
  if (tag.includes('rel="icon"')) return tag.replace(href, dataUrl(href))
  if (!tag.includes('rel="stylesheet"')) throw new Error(`Unsupported portable link: ${tag}`)
  const css = read(href).replace(/url\(\s*(['"]?)([^'"()]+)\1\s*\)/g, (url, _, path) => {
    if (path.startsWith('data:') || path.startsWith('#')) return url
    return `url("${dataUrl(posix.resolve('/', posix.dirname(href), path))}")`
  })
  return `<style>${css}</style>`
}

const html = read('index.html')
const entry = html.match(/<script type="module"[^>]*\bsrc="([^"]+)"[^>]*><\/script>/)
if (!entry) throw new Error('Missing Vite module in dist/index.html')
const bundle = read(entry[1]).replace(/<\/script/gi, '<\\/script')
const page = html.replace(/<link\b[^>]*>/g, inlineLink).replace(entry[0], () =>
  `<script>(${installAssets})(${JSON.stringify(assets)})</script>\n<script type="module">${bundle}</script>`
)
const credits = [
  '../public/speech/NOTICE.txt',
  '../node_modules/@fontsource/jersey-10/LICENSE',
  '../node_modules/@fontsource-variable/atkinson-hyperlegible-next/LICENSE',
].map(path => readFileSync(new URL(path, import.meta.url), 'utf8')).join('\n\n')
writeFileSync(new URL('Play.html', dist), `${page}\n<!-- Source credits and licenses\n${credits}\n-->\n`)
