// Shrinks an uploaded photo to a JPEG data URL so it fits in local storage.
export async function compressImage(file: File, maxSide = 1000, quality = 0.72): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image`)
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', quality)
}
