import 'server-only'

import sharp from 'sharp'
import { gifMaxBytes } from '../gif-settings'

const maxDimension = 1024
const maxFrames = 120
const maxPixels = 16_000_000

export class GifInputError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export async function readGif(request: Request) {
  if (!request.body) throw new GifInputError('Selecciona un GIF.', 400)
  const tooLarge = () =>
    new GifInputError('El GIF debe pesar como máximo 3 MiB.', 413)
  if (Number(request.headers.get('content-length')) > gifMaxBytes)
    throw tooLarge()

  const reader = request.body.getReader()
  const bytes = Buffer.allocUnsafe(gifMaxBytes)
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (length + value.byteLength > gifMaxBytes) {
        await reader.cancel().catch(() => {})
        throw tooLarge()
      }
      bytes.set(value, length)
      length += value.byteLength
    }
  } catch (error) {
    if (error instanceof GifInputError) throw error
    throw new GifInputError('No se pudo leer el archivo GIF.', 400)
  } finally {
    reader.releaseLock()
  }

  const gif = bytes.subarray(0, length)
  await validateGif(gif)
  return gif
}

export async function validateGif(gif: Buffer) {
  const invalid = () =>
    new GifInputError('Selecciona un archivo GIF válido.', 415)
  const signature = gif.toString('latin1', 0, 6)
  if (gif.length < 14 || (signature !== 'GIF87a' && signature !== 'GIF89a')) {
    throw invalid()
  }

  const width = gif.readUInt16LE(6)
  const height = gif.readUInt16LE(8)
  if (!width || !height) throw invalid()

  const tooManyPixels = () =>
    new GifInputError(
      'El GIF admite hasta 1024 × 1024 píxeles, 120 fotogramas y 16 millones de píxeles acumulados.',
      413,
    )
  if (width > maxDimension || height > maxDimension) throw tooManyPixels()

  // Walk GIF blocks before decoding, so even malformed frame descriptors
  // cannot bypass the canvas, frame budget or final trailer checks.
  const colorTableBytes = (flags: number) =>
    flags & 0x80 ? 3 * (2 << (flags & 7)) : 0
  let offset = 13 + colorTableBytes(gif[10])
  let frames = 0
  while (offset < gif.length) {
    const block = gif[offset++]
    if (block === 0x3b) break
    if (block === 0x2c) {
      if (offset + 10 > gif.length) throw invalid()
      const left = gif.readUInt16LE(offset)
      const top = gif.readUInt16LE(offset + 2)
      const frameWidth = gif.readUInt16LE(offset + 4)
      const frameHeight = gif.readUInt16LE(offset + 6)
      if (
        !frameWidth ||
        !frameHeight ||
        left + frameWidth > width ||
        top + frameHeight > height
      ) {
        throw invalid()
      }
      frames += 1
      if (frames > maxFrames || width * height * frames > maxPixels)
        throw tooManyPixels()
      offset += 9 + colorTableBytes(gif[offset + 8])
      const codeSize = gif[offset++]
      if (!(codeSize >= 2 && codeSize <= 8) || !gif[offset]) throw invalid()
    } else if (block === 0x21 && offset < gif.length) {
      const label = gif[offset++]
      if (label === 0xf9 && (gif[offset] !== 4 || gif[offset + 5] !== 0))
        throw invalid()
      if (label === 0xff && gif[offset] !== 11) throw invalid()
      if (label === 0x01 && gif[offset] !== 12) throw invalid()
    } else {
      throw invalid()
    }

    // Image and extension payloads are both sequences of length-prefixed blocks.
    while (true) {
      const size = gif[offset++]
      if (size === undefined || offset + size > gif.length) throw invalid()
      if (!size) break
      offset += size
    }
  }
  if (!frames || offset !== gif.length || gif[offset - 1] !== 0x3b)
    throw invalid()

  try {
    const image = sharp(gif, {
      animated: true,
      failOn: 'warning',
      limitInputPixels: maxPixels,
    })
    const metadata = await image.metadata()
    if (
      metadata.format !== 'gif' ||
      metadata.pages !== frames ||
      metadata.width !== width ||
      metadata.height !== height * frames
    )
      throw invalid()
    await image.raw().toBuffer()
  } catch {
    throw invalid()
  }
}
