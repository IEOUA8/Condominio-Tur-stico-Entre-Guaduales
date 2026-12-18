/** Prepare local image variants before compilation; Vercel serves them as files. */
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const widths = [128, 320, 640, 960, 1440, 1920];
const directory = "public/prepared-images";
const manifest = {};
const roots = ["public/images","public/brand"];
const recipe = "webp-v1-quality82-logo-lossless";
const sourceFiles = [];

async function collect(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) await collect(file);
    else if (/\.(jpe?g|png|webp|avif)$/i.test(entry.name) &&
      (!file.startsWith("public/videos/") || file.endsWith(".webp"))) sourceFiles.push(file);
  }
}

for (const folder of roots) await collect(folder);
await mkdir(directory, { recursive: true });

async function prepare(file) {
  const source = "/" + path.relative("public", file).split(path.sep).join("/");
  const input = await readFile(file);
  const metadata = await sharp(input).metadata();
  const originalWidth = metadata.autoOrient?.width ?? metadata.width;
  if (!originalWidth) throw new Error(`Missing image dimensions: ${source}`);
  const hash = createHash("sha256").update(input).update(recipe).digest("hex").slice(0, 20);
  const variants = {};
  for (const width of widths) {
    const actualWidth = Math.min(width, originalWidth);
    // Existing WebP files already provide a compressed full-resolution source.
    if (metadata.format === "webp" && actualWidth === originalWidth) {
      variants[width] = source;
      continue;
    }
    const filename = `${hash}-${actualWidth}.webp`;
    const output = path.join(directory, filename);
    const exists = await stat(output).then((info) => info.size > 0, () => false);
    if (!exists) {
      const logo = source.startsWith("/brand/") || source.includes("/brand/");
      const temporary = path.join(directory, `${randomUUID()}.webp`);
      await sharp(input).rotate().resize({ width: actualWidth, withoutEnlargement: true })
        .webp(logo ? { lossless: true } : { quality: 82 }).toFile(temporary);
      await rename(temporary, output);
    }
    variants[width] = `/prepared-images/${filename}`;
  }
  manifest[source] = variants;
}

sourceFiles.sort();
for (let offset = 0; offset < sourceFiles.length; offset += 3) {
  await Promise.all(sourceFiles.slice(offset, offset + 3).map(prepare));
}
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await writeFile("prepared-images.json", JSON.stringify(sorted, null, 2) + "\n");
console.log(`Prepared ${sourceFiles.length} local images.`);
