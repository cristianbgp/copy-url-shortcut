import { mkdir, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';

// Draw an original two-link mark with antialiasing. No image tools required.
const output = new URL('../extension/icons/', import.meta.url);
await mkdir(output, { recursive: true });

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function capsuleDistance(x, y, ax, ay, bx, by) {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}

for (const size of [16, 32, 48, 128]) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = [0, 0, 0, 0];
      for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
        // The store's 128 px square icon has 16 px of transparent padding.
        // Keep smaller toolbar icons visually larger for legibility.
        const scale = size === 128 ? 96 / 116 : 1;
        const px = ((x + (sx + 0.5) / 4) * 128 / size - 64) / scale + 64;
        const py = ((y + (sy + 0.5) / 4) * 128 / size - 64) / scale + 64;
        const cornerX = Math.max(0, Math.abs(px - 64) - 30);
        const cornerY = Math.max(0, Math.abs(py - 64) - 30);
        if (Math.hypot(cornerX, cornerY) > 28) continue;
        const first = capsuleDistance(px, py, 42, 77, 61, 58);
        const second = capsuleDistance(px, py, 67, 70, 86, 51);
        const connector = capsuleDistance(px, py, 55, 73, 73, 55);
        const ink = (first >= 9 && first <= 15) || (second >= 9 && second <= 15) || connector <= 3;
        // Equal RGB channels keep the entire mark and gradient monochromatic.
        const shade = ink ? 248 : 62 - py * 0.22 - px * 0.035;
        const rgb = [shade, shade, shade];
        for (let channel = 0; channel < 3; channel++) color[channel] += rgb[channel] / 16;
        color[3] += 255 / 16;
      }
      const alpha = color[3];
      const offset = y * (1 + size * 4) + 1 + x * 4;
      // PNG uses straight alpha, including on the antialiased corners.
      for (let channel = 0; channel < 3; channel++) raw[offset + channel] = alpha ? Math.round(color[channel] * 255 / alpha) : 0;
      raw[offset + 3] = Math.round(alpha);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
  await writeFile(new URL(`icon-${size}.png`, output), png);
}
console.log('Generated 16, 32, 48, and 128 px icons.');
