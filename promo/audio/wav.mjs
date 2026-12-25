// Minimal WAV reading and writing: 24-bit PCM for deliverables, 32-bit float for scratch files.

export function encodeWav(channels, rate, format = 'pcm24') {
  const float = format === 'float32'
  const width = float ? 4 : 3
  const frames = channels[0].length
  const size = frames * channels.length * width
  const buffer = Buffer.alloc(44 + size)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + size, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(float ? 3 : 1, 20)
  buffer.writeUInt16LE(channels.length, 22)
  buffer.writeUInt32LE(rate, 24)
  buffer.writeUInt32LE(rate * channels.length * width, 28)
  buffer.writeUInt16LE(channels.length * width, 32)
  buffer.writeUInt16LE(width * 8, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(size, 40)
  let offset = 44
  for (let i = 0; i < frames; i++)
    for (const data of channels) {
      if (float) buffer.writeFloatLE(data[i], offset)
      else buffer.writeIntLE(Math.round(Math.max(-1, Math.min(1, data[i])) * 8388607), offset, 3)
      offset += width
    }
  return buffer
}

export function decodeWav(buffer) {
  let offset = 12
  let format
  while (offset < buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4)
    const size = buffer.readUInt32LE(offset + 4)
    const body = offset + 8
    if (id === 'fmt ') {
      const tag = buffer.readUInt16LE(body)
      format = {
        float: tag === 3 || (tag === 0xfffe && buffer.readUInt16LE(body + 24) === 3),
        count: buffer.readUInt16LE(body + 2),
        rate: buffer.readUInt32LE(body + 4),
        bits: buffer.readUInt16LE(body + 14),
      }
    }
    if (id === 'data') return { rate: format.rate, channels: samples(buffer.subarray(body, body + size), format) }
    offset = body + size + (size % 2)
  }
  throw new Error('No data chunk in WAV')
}

function samples(data, { float, count, bits }) {
  const width = bits / 8
  const frames = Math.floor(data.length / (width * count))
  const channels = Array.from({ length: count }, () => new Float32Array(frames))
  for (let i = 0; i < frames; i++)
    for (let c = 0; c < count; c++) {
      const at = (i * count + c) * width
      channels[c][i] = float ? data.readFloatLE(at) : bits === 24 ? data.readIntLE(at, 3) / 8388608 : data.readInt16LE(at) / 32768
    }
  return channels
}
