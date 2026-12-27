// Draws the app icons from the logo. Run again when the logo changes.
//
// Usage: node scripts/build-icons.ts

import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const PIN =
  '<path d="M16 6.5c-4.14 0-7.5 3.2-7.5 7.15 0 5.1 6.2 11.2 6.9 11.86a.85.85 0 0 0 1.2 0c.7-.66 6.9-6.76 6.9-11.86 0-3.95-3.36-7.15-7.5-7.15Z" fill="#fff"/><circle cx="16" cy="13.6" r="2.9" fill="#2563eb"/>';
const logo = (radius: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${radius}" fill="#2563eb"/>${PIN}</svg>`;

async function png(path: string, size: number, radius: number) {
  await sharp(Buffer.from(logo(radius)), { density: 72 * (size / 32) }).resize(size, size).png().toFile(path);
}

await mkdir("public/icons", { recursive: true });
await png("public/icons/icon-192.png", 192, 9);
await png("public/icons/icon-512.png", 512, 9);
// Phones cut these into their own shape, so the background fills the whole square
await png("public/icons/icon-maskable-512.png", 512, 0);
await png("src/app/apple-icon.png", 180, 0);
await writeFile("src/app/icon.svg", logo(9) + "\n");
console.log("Icons written");
