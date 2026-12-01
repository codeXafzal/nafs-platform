import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function pointInRotatedSquare(dx, dy, halfSide, angleRad) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  return Math.abs(rx) <= halfSide && Math.abs(ry) <= halfSide;
}

function renderNafsPng(size, scaleFactor) {
  const rowStride = 1 + size * 4;
  const raw = Buffer.alloc(rowStride * size);
  const cx = size / 2;
  const cy = size / 2;

  // Colors: Deep Forest #0A1914, Forest Emerald #102A22, Muted Gold #D6B77A, Ivory #F4F0E6
  const bgDeep = [10, 25, 20, 255];
  const forestMid = [16, 42, 34, 255];
  const emeraldCore = [28, 64, 50, 255];
  const gold = [214, 183, 122, 255];
  const ivory = [244, 240, 230, 255];

  const outerRingR = size * 0.42 * scaleFactor;
  const ringThickness = Math.max(2, size * 0.016 * scaleFactor);
  const starHalfSide = size * 0.23 * scaleFactor;
  const innerStarHalf = size * 0.19 * scaleFactor;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * rowStride;
    raw[rowOffset] = 0; // No PNG row filter
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let color = bgDeep;

      if (dist <= outerRingR + ringThickness) {
        color = forestMid;
      }

      // Outer Muted Gold Medallion Border
      if (Math.abs(dist - outerRingR) <= ringThickness * 0.65) {
        color = gold;
      }

      // 8-Point Islamic Geometric Star (Rub el Hizb)
      const inSq1 = pointInRotatedSquare(dx, dy, starHalfSide, 0);
      const inSq2 = pointInRotatedSquare(dx, dy, starHalfSide, Math.PI / 4);
      const inInner1 = pointInRotatedSquare(dx, dy, innerStarHalf, 0);
      const inInner2 = pointInRotatedSquare(dx, dy, innerStarHalf, Math.PI / 4);

      if ((inSq1 || inSq2) && !(inInner1 && inInner2)) {
        color = gold;
      } else if (inInner1 && inInner2) {
        color = emeraldCore;
      }

      // Center Crescent Emblem
      const moonOuterDist = Math.sqrt((dx + size * 0.012 * scaleFactor) ** 2 + dy ** 2);
      const moonCutDist = Math.sqrt((dx - size * 0.026 * scaleFactor) ** 2 + (dy + size * 0.01 * scaleFactor) ** 2);
      if (moonOuterDist <= size * 0.085 * scaleFactor && moonCutDist > size * 0.072 * scaleFactor) {
        color = ivory;
      }

      const px = rowOffset + 1 + x * 4;
      raw[px] = color[0];
      raw[px + 1] = color[1];
      raw[px + 2] = color[2];
      raw[px + 3] = color[3];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = path.join(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(path.join(outDir, 'icon-192.png'), renderNafsPng(192, 0.94));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderNafsPng(512, 0.94));
fs.writeFileSync(path.join(outDir, 'maskable-512.png'), renderNafsPng(512, 0.74));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderNafsPng(180, 0.92));

console.log('Generated WebAPK PNG icons in public/icons/');