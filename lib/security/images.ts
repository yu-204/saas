import sharp from "sharp";
export const maxImageBytes = 5 * 1024 * 1024;
export class InvalidImage extends Error {}
export async function sanitizeImage(file: File) {
  if (!file.size || file.size > maxImageBytes) throw new InvalidImage();
  const bytes = Buffer.from(await file.arrayBuffer());
  const format = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
    ? "jpeg"
    : bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      ? "png"
      : bytes.toString("ascii", 0, 4) === "RIFF" &&
          bytes.toString("ascii", 8, 12) === "WEBP"
        ? "webp"
        : null;
  if (!format || file.type !== "image/" + format) throw new InvalidImage();
  try {
    const image = sharp(bytes, {
      limitInputPixels: 20000000,
      failOn: "warning",
    });
    const metadata = await image.metadata();
    if (metadata.format !== format || (metadata.pages ?? 1) > 1)
      throw new InvalidImage();
    // Auto-rotate before stripping EXIF. Sharp drops all input metadata by default.
    const encode = (size: number) =>
      image
        .clone()
        .rotate()
        .resize(size, size, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 81 })
        .toBuffer();
    return { pixels: await encode(1440), small: await encode(480) };
  } catch {
    throw new InvalidImage();
  }
}
