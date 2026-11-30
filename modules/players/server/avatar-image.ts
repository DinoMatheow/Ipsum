import 'server-only'

import sharp from 'sharp'
import { avatarMaxBytes } from '../avatar-settings'

export class AvatarInputError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

const maxMultipartBytes = avatarMaxBytes + 64 * 1024

export async function readAvatarFile(request: Request) {
  const contentType = request.headers.get('content-type')
  if (
    !contentType?.toLowerCase().startsWith('multipart/form-data;') ||
    !request.body
  ) {
    throw new AvatarInputError(
      'Envía una fotografía mediante multipart/form-data.',
      415,
    )
  }

  const tooLarge = () =>
    new AvatarInputError('La fotografía debe pesar como máximo 2 MB.', 413)
  if (Number(request.headers.get('content-length')) > maxMultipartBytes)
    throw tooLarge()

  const reader = request.body.getReader()
  const buffer = new Uint8Array(maxMultipartBytes)
  let length = 0
  let form: FormData
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      if (length + value.byteLength > maxMultipartBytes) {
        await reader.cancel().catch(() => {})
        throw tooLarge()
      }
      buffer.set(value, length)
      length += value.byteLength
    }
    form = await new Response(buffer.subarray(0, length), {
      headers: { 'Content-Type': contentType },
    }).formData()
  } catch (error) {
    if (error instanceof AvatarInputError) throw error
    throw new AvatarInputError('La solicitud de fotografía no es válida.', 400)
  } finally {
    reader.releaseLock()
  }

  const files = form.getAll('avatar')
  const file = files[0]
  if (files.length !== 1 || !(file instanceof File) || file.size === 0) {
    throw new AvatarInputError('Selecciona una sola fotografía.', 400)
  }
  if (file.size > avatarMaxBytes) throw tooLarge()
  return file
}

export async function optimizeAvatar(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer())
  const knownFormat =
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
    (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
    (bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP')
  if (!knownFormat)
    throw new AvatarInputError('Selecciona una imagen PNG, JPEG o WebP.', 415)

  try {
    const image = sharp(bytes, {
      failOn: 'warning',
      limitInputPixels: 25_000_000,
    })
    const { format } = await image.metadata()
    if (format !== 'png' && format !== 'jpeg' && format !== 'webp') {
      throw new AvatarInputError('Selecciona una imagen PNG, JPEG o WebP.', 415)
    }

    // Sharp strips metadata by default. Apply EXIF orientation before resizing.
    return await image
      .autoOrient()
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
  } catch (error) {
    if (error instanceof AvatarInputError) throw error
    throw new AvatarInputError(
      'La fotografía está dañada, no es compatible o tiene demasiados píxeles.',
      415,
    )
  }
}
