import sharp from "sharp";

const jobs = [
  {
    source: "apps/web/public/left-curtain.png",
    target: "apps/web/public/left-curtain-trimmed.png",
    keep: (x, y) => x <= 293 || y > 19,
  },
  {
    source: "apps/web/public/right-curtain.png",
    target: "apps/web/public/right-curtain-trimmed.png",
    keep: (x, y) => x >= 47 || y > 19,
  },
];

for (const job of jobs) {
  const { data, info } = await sharp(job.source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const buffer = Buffer.from(data);
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (!job.keep(x, y)) buffer[(y * info.width + x) * 4 + 3] = 0;
    }
  }
  await sharp(buffer, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(job.target);
  console.log(`${job.target} (${info.width}x${info.height})`);
}
