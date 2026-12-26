import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {
  InvalidImage,
  sanitizeImage,
  maxImageBytes,
} from "../lib/security/images";
test("uploads validate content, reject oversized or active files and strip location metadata", async () => {
  const image = sharp({
    create: { width: 800, height: 600, channels: 3, background: "#163D34" },
  });
  const jpeg = await image
    .clone()
    .withExif({
      IFD3: {
        GPSLatitudeRef: "N",
        GPSLatitude: "30/1 0/1 0/1",
        GPSLongitudeRef: "W",
        GPSLongitude: "8/1 0/1 0/1",
      },
    })
    .jpeg()
    .toBuffer();
  assert.ok((await sharp(jpeg).metadata()).exif);
  for (const [type, data] of [
    ["jpeg", jpeg],
    ["webp", await image.clone().webp().toBuffer()],
    ["png", await image.clone().png().toBuffer()],
  ] as const) {
    const result = await sanitizeImage(
      new File([new Uint8Array(data)], "test." + type, {
        type: "image/" + type,
      }),
    );
    for (const bytes of [result.small, result.pixels]) {
      const meta = await sharp(bytes).metadata();
      assert.equal(meta.format, "webp");
      assert.equal(meta.exif, undefined);
      assert.equal(meta.xmp, undefined);
    }
    assert.equal((await sharp(result.small).metadata()).width, 480);
  }
  for (const [data, type] of [
    [new Uint8Array(jpeg), "image/png"],
    [new Uint8Array(jpeg.subarray(0, 90)), "image/jpeg"],
    ["<svg onload='alert(1)'/>", "image/svg+xml"],
    ["<svg/>", "image/png"],
    [new Uint8Array(maxImageBytes + 1), "image/webp"],
  ] as const)
    await assert.rejects(
      sanitizeImage(new File([data], "photo.jpg", { type })),
      InvalidImage,
    );
});
