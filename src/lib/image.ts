const MAX_INPUT_BYTES = 8 * 1024 * 1024

/** Reads an image file and returns a downscaled JPEG data URL, small enough for the localStorage mock. */
export async function imageToDataUrl(file: File, maxSide = 480): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG or WebP).')
  if (file.size > MAX_INPUT_BYTES) throw new Error('Image is too large. Choose one under 8 MB.')
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This image could not be read.') })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot process images.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}
