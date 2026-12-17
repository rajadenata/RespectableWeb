import { promises as fs } from 'fs';
import path from 'path';
import sharp from 'sharp';

const SRC = 'D:/RespectWebNov2026/respectable-generation/bahan';
const DEST = 'D:/RespectWebNov2026/respectable-generation/apps/web/public/brand';

const files = [
  ['Filosofi Lambang Angkatan.png', 'filosofi-poster.webp'],
  ['Lambang Marhalah.jpg', 'lambang-marhalah.webp'],
  ['logo-transparan.png', 'logo-transparan.webp'],
  ['WhatsApp Image 2026-11-22 at 22.31.31.jpeg', 'banner-filosofi.webp'],
];

async function main() {
  await fs.mkdir(DEST, { recursive: true });
  for (const [from, to] of files) {
    const src = path.join(SRC, from);
    const dest = path.join(DEST, to);
    await sharp(src).webp({ quality: 90, alphaQuality: 100 }).toFile(dest);
    const s = await fs.stat(dest);
    console.log(`${to} ${(s.size / 1024).toFixed(0)} KB`);
  }
}
main();