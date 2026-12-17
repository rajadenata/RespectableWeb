import { promises as fs } from 'fs';
import path from 'path';
import sharp from 'sharp';

const SRC = 'D:/RespectWebNov2026/respectable-generation/bahan/EKSTRAKSI_ELEMEN_FILOSOFI_LAMBANG_ALUMNI_58';
const DEST = 'D:/RespectWebNov2026/respectable-generation/apps/web/public/brand/philosophy';

async function convert() {
  const files = await fs.readdir(SRC, { recursive: true });
  const pngFiles = files.filter(f => f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.jpeg'));

  console.log(`Found ${pngFiles.length} image files`);

  for (const file of pngFiles) {
    const srcPath = path.join(SRC, file);
    const relPath = path.relative(SRC, srcPath);
    const destPath = path.join(DEST, relPath.replace(/\.(png|jpg|jpeg)$/i, '.webp'));
    const destDir = path.dirname(destPath);

    await fs.mkdir(destDir, { recursive: true });

    try {
      await sharp(srcPath)
        .webp({ quality: 85, lossless: false, alphaQuality: 100 })
        .toFile(destPath);
      const stats = await fs.stat(destPath);
      console.log(`✓ ${relPath} -> ${(stats.size / 1024).toFixed(1)} KB`);
    } catch (e) {
      console.error(`✗ ${relPath}: ${e.message}`);
    }
  }
  console.log('Done.');
}

convert();