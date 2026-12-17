/** The longest side of a stored photo: sharp enough to read handwriting, small enough for mobile data. */
const LONG_SIDE = 1600

/**
 * A phone photo shrunk to about 1600px on its long side and compressed as JPEG, before it is sent
 * anywhere. The camera's rotation is applied, so the photo is stored upright.
 */
export const shrinkPhoto = async (file: Blob): Promise<Blob> => {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext("2d")
  if (context === null) throw new Error("This browser can't draw images")
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob === null ? reject(new Error("The photo couldn't be compressed")) : resolve(blob)), "image/jpeg", 0.82)
  })
}
