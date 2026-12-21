// Shrinks a photo the organizer picked before it's uploaded or stored, so pages stay fast.

/** Longest side of an event image, in pixels. */
export const IMAGE_MAX_SIDE = 1600;
/** Largest file we accept from the device, before shrinking. */
export const IMAGE_MAX_BYTES = 20 * 1024 * 1024;

/** The longest side scaled down to `max`, keeping the shape. Never scales up. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Plain-language problem with a picked file, or '' when it's fine. */
export function imageProblem(file: { type: string; size: number }): string {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return 'Choose a JPG, PNG or WebP image.';
  if (file.size > IMAGE_MAX_BYTES) return 'That image is over 20 MB. Choose a smaller one.';
  return '';
}

/** Draws the image at most `max` pixels on its longest side and returns it as a JPEG. */
export async function shrinkImage(file: Blob, max = IMAGE_MAX_SIDE, quality = 0.85): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("That image couldn't be opened. Try a JPG or PNG.");
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // transparent PNGs get a white background in JPEG
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("That image couldn't be prepared. Try another one."))), 'image/jpeg', quality),
  );
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}
