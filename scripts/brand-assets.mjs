// Rebuilds public/brand from the logo file: node scripts/brand-assets.mjs <logo.png>
import sharp from "sharp";

const source = process.argv[2];
const { data, info } = await sharp(source).extract({ left: 0, top: 10, width: 1052, height: 1060 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
// White becomes transparent; the gold keeps its colour.
const out = Buffer.alloc(info.width * info.height * 4);
for (let i = 0, o = 0; i < data.length; i += 3, o += 4) {
  const min = Math.min(data[i], data[i + 1], data[i + 2]);
  out.set([data[i], data[i + 1], data[i + 2], min > 244 ? 0 : min > 200 ? Math.round(((244 - min) / 44) * 255) : 255], o);
}
const mark = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
const trimmed = await sharp(mark).trim().png().toBuffer();
await sharp(trimmed).resize({ height: 512 }).png().toFile("public/brand/logo.png");
const square = (side, pad) =>
  sharp(trimmed).resize(side - pad * 2, side - pad * 2, { fit: "contain", background: "#ffffff00" })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: "#ffffff00" }).png().toBuffer();
await sharp(await square(128, 6)).flatten({ background: "#ffffff" }).toFile("public/brand/icon.png");
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
  .composite([{ input: await square(520, 20) }]).jpeg({ quality: 88 }).toFile("public/brand/og.jpg");
