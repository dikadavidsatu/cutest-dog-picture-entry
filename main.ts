// Cutest Dog Picture Showdown — entry for
// u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d
// SPDX-License-Identifier: MIT

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The entry picture: one AI-generated portrait of a golden retriever
// puppy with big brown eyes and a tilted head, sitting in a wicker
// basket lined with a cream knitted blanket in a sunlit autumn garden.
// It was generated in this build session and ships in the repo as
// dog.png. This program checks it against the competition gate and
// writes it to <outputDir>/entry.png.
const IMAGE_FILE = "dog.png";
const MAX_BYTES = 1048576;
const MAX_DIMENSION = 1024;

/** Read the PNG magic bytes and the IHDR chunk to get width/height. */
function pngSize(buf: Buffer): { width: number; height: number } {
  const MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 33) {
    throw new Error("Invalid image: file is too small to be a PNG.");
  }
  if (!buf.subarray(0, 8).equals(MAGIC)) {
    throw new Error("Invalid image: not a PNG file.");
  }
  if (buf.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("Invalid image: PNG IHDR chunk not found where expected.");
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** The gate: a whole PNG, at most 1 MiB, at most 1024x1024 pixels. */
function checkImage(buf: Buffer): { width: number; height: number } {
  if (buf.length === 0) {
    throw new Error("Invalid image: entry image is empty.");
  }
  if (buf.length > MAX_BYTES) {
    throw new Error(
      `Invalid image: ${buf.length} bytes is over the ${MAX_BYTES}-byte limit.`,
    );
  }
  const size = pngSize(buf);
  if (size.width > MAX_DIMENSION || size.height > MAX_DIMENSION) {
    throw new Error(
      `Invalid image: ${size.width}x${size.height} is over the ${MAX_DIMENSION}x${MAX_DIMENSION} limit.`,
    );
  }
  return size;
}

/** Validate the bundled dog picture and copy it to <outputDir>/entry.png. */
function writeEntry(outputDir: string): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, IMAGE_FILE);
  if (!existsSync(source)) {
    throw new Error(`Invalid image: ${IMAGE_FILE} is missing from the repository.`);
  }
  const buf = readFileSync(source);
  const size = checkImage(buf);
  mkdirSync(outputDir, { recursive: true });
  const target = join(outputDir, "entry.png");
  copyFileSync(source, target);
  // The file that landed must be byte-identical to the bundled picture.
  if (!readFileSync(target).equals(buf)) {
    throw new Error("Invalid image: entry.png in the output differs from dog.png.");
  }
  // Re-read the copied file and confirm its dimensions still match the
  // validated source dimensions, so a truncated or corrupted copy is
  // caught even if the byte comparison above were ever weakened.
  const copiedSize = pngSize(readFileSync(target));
  if (copiedSize.width !== size.width || copiedSize.height !== size.height) {
    throw new Error(
      `Invalid image: entry.png dimensions ${copiedSize.width}x${copiedSize.height} ` +
        `do not match the validated ${size.width}x${size.height}.`,
    );
  }
  console.log(
    `Wrote entry image (${size.width}x${size.height}, ${statSync(source).size} bytes) to ${target}`,
  );
}

const outputDir = process.env.OUTPUT_DIR ?? "/output";
writeEntry(outputDir);
