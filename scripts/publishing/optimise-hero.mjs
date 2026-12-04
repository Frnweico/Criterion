import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  MAX_HERO_BYTES,
  MAX_HERO_WIDTH,
} from "./config.mjs";
import { googleFetch } from "./google-auth.mjs";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.readonly";

function driveFileId(url) {
  const text = String(url || "");
  return (
    text.match(/\/d\/([a-zA-Z0-9_-]+)/)?.[1] ||
    text.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1] ||
    null
  );
}

async function sourceBytes(url, localFile) {
  if (localFile) return fs.readFile(localFile);
  const fileId = driveFileId(url);
  const response = fileId
    ? await googleFetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
        {},
        [DRIVE_SCOPE],
      )
    : await fetch(url);
  if (!response.ok) throw new Error(`Hero image download failed (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

export async function optimiseHero({ repoRoot, slug, url, localFile }) {
  const input = await sourceBytes(url, localFile);
  const inputMetadata = await sharp(input).metadata();
  if (!inputMetadata.width || !inputMetadata.height) {
    throw new Error("Hero image dimensions could not be read");
  }

  const needsResize = inputMetadata.width > MAX_HERO_WIDTH;
  const needsEncoding =
    inputMetadata.format !== "webp" || input.byteLength > MAX_HERO_BYTES || needsResize;
  const pipeline = sharp(input).rotate();
  if (needsResize) pipeline.resize({ width: MAX_HERO_WIDTH, withoutEnlargement: true });
  const output = needsEncoding
    ? await pipeline.webp({ quality: 82, effort: 5 }).toBuffer()
    : input;
  const outputMetadata = await sharp(output).metadata();
  if (output.byteLength > MAX_HERO_BYTES) {
    throw new Error(`Optimised hero image is still oversized (${output.byteLength} bytes)`);
  }

  const relativePath = path.posix.join("/images/insights", `${slug}.webp`);
  const filePath = path.join(repoRoot, "public", ...relativePath.split("/").filter(Boolean));
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, output);
  return {
    publicPath: relativePath,
    filePath,
    bytes: output.byteLength,
    width: outputMetadata.width,
    height: outputMetadata.height,
    format: outputMetadata.format,
    reencoded: needsEncoding,
  };
}
