// Loaded by build.mjs in headless Chromium. Hands rendered audio back to Node as base64 Float32 data.
import { renderRiser, renderStem, stemNames } from './music.js'
import { renderSfx } from './sfx.js'

function encode(channels) {
  return channels.map(data => {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    let text = ''
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(text)
  })
}

window.render = {
  stemNames,
  stem: async name => encode(await renderStem(name)),
  riser: async () => encode(await renderRiser()),
  sfx: async preset => {
    const { sounds, ...rest } = await renderSfx(preset)
    const encoded = Object.fromEntries(Object.entries(sounds).map(([file, { channels, ...info }]) => [file, { ...info, channels: encode(channels) }]))
    return { ...rest, sounds: encoded }
  },
}
