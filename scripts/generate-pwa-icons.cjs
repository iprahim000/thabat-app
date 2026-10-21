const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c;
  }
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ (-1)) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'binary');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(crcInput);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createPng(width, height, pixelFn) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const ihdrChunk = makeChunk('IHDR', ihdr);

  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      const pxOffset = rowOffset + 1 + x * 4;
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

function renderThabatPixel(x, y, w, h, isMaskable = false) {
  // Normalize coordinates to -1..1 centered
  const nx = (x / w) * 2 - 1;
  const ny = (y / h) * 2 - 1;
  const dist = Math.sqrt(nx * nx + ny * ny);

  // Background deep emerald base: #0d2822 to #164e41
  let r = Math.round(13 + (ny + 1) * 4);
  let g = Math.round(42 + (ny + 1) * 18);
  let b = Math.round(34 + (ny + 1) * 15);
  let a = 255;

  // Squircle or rounded rect for non-maskable
  if (!isMaskable) {
    const cornerRadius = 0.22;
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    if (ax > (1 - cornerRadius) && ay > (1 - cornerRadius)) {
      const cdx = ax - (1 - cornerRadius);
      const cdy = ay - (1 - cornerRadius);
      if (cdx * cdx + cdy * cdy > cornerRadius * cornerRadius) {
        return [0, 0, 0, 0]; // transparent outside squircle
      }
    }
  }

  // Radial center glow
  if (dist < 0.85) {
    const glow = Math.pow(1 - dist / 0.85, 1.6) * 0.45;
    r = Math.min(255, Math.round(r + 26 * glow));
    g = Math.min(255, Math.round(g + 82 * glow));
    b = Math.min(255, Math.round(b + 70 * glow));
  }

  // Scale for maskable safe zone (central 80%)
  const scale = isMaskable ? 0.72 : 0.88;
  const sx = nx / scale;
  const sy = ny / scale;
  const sdist = Math.sqrt(sx * sx + sy * sy);

  // Outer gold ring
  if (Math.abs(sdist - 0.78) < 0.02) {
    // Gold metallic: #D8BD7B
    return [216, 189, 123, 230];
  }

  // 8-pointed star / Islamic geometric motif (two rotated squares)
  const rotAngle = Math.PI / 4;
  const rx = sx * Math.cos(rotAngle) - sy * Math.sin(rotAngle);
  const ry = sx * Math.sin(rotAngle) + sy * Math.cos(rotAngle);
  const sq1 = Math.max(Math.abs(sx), Math.abs(sy));
  const sq2 = Math.max(Math.abs(rx), Math.abs(ry));
  if (Math.abs(sq1 - 0.72) < 0.015 || Math.abs(sq2 - 0.72) < 0.015) {
    return [216, 189, 123, 160];
  }

  // Open Quran / Mushaf Book Pedestal at bottom
  if (sy > 0.25 && sy < 0.65) {
    const bookBaseline = 0.45 + 0.12 * Math.sin(Math.abs(sx) * Math.PI);
    if (Math.abs(sy - bookBaseline) < 0.04 && Math.abs(sx) < 0.65) {
      // Golden page curve
      return [216, 189, 123, 240];
    }
  }

  // Center vertical Steadfast Alif (ا) with crown: sx in [-0.04, 0.04], sy in [-0.55, 0.28]
  if (Math.abs(sx) < 0.045 && sy > -0.52 && sy < 0.26) {
    // Ivory / Gold
    return [248, 244, 232, 255];
  }
  // Alif top crown angle
  if (sx >= -0.045 && sx <= 0.12 && sy >= -0.58 && sy <= -0.50) {
    if (sx + sy * 0.8 < -0.32) {
      return [216, 189, 123, 240];
    }
  }

  // Three golden dots of Tha (ث) above right: sy in [-0.42, -0.24], sx in [0.22, 0.38]
  const dot1Dist = Math.sqrt(Math.pow(sx - 0.30, 2) + Math.pow(sy - (-0.38), 2));
  const dot2Dist = Math.sqrt(Math.pow(sx - 0.24, 2) + Math.pow(sy - (-0.28), 2));
  const dot3Dist = Math.sqrt(Math.pow(sx - 0.36, 2) + Math.pow(sy - (-0.28), 2));
  if (dot1Dist < 0.042 || dot2Dist < 0.042 || dot3Dist < 0.042) {
    return [230, 200, 130, 255]; // Gold dots
  }

  // Two dots of Taa (ت) on left: sy in [-0.15, -0.05], sx in [-0.34, -0.18]
  const dotLeft1 = Math.sqrt(Math.pow(sx - (-0.22), 2) + Math.pow(sy - (-0.08), 2));
  const dotLeft2 = Math.sqrt(Math.pow(sx - (-0.32), 2) + Math.pow(sy - (-0.08), 2));
  if (dotLeft1 < 0.038 || dotLeft2 < 0.038) {
    return [230, 200, 130, 255];
  }

  // One dot of Ba (ب) below: sx around 0.12, sy around 0.36
  const dotBa = Math.sqrt(Math.pow(sx - 0.12, 2) + Math.pow(sy - 0.36, 2));
  if (dotBa < 0.038) {
    return [230, 200, 130, 255];
  }

  // Calligraphic sweeping curves of Tha-Ba-Taa
  // Right loop (Tha & Ba)
  if (sx > 0.02 && sx < 0.44 && sy > 0.06 && sy < 0.26) {
    const curveDist = Math.abs(sy - (0.24 - Math.pow(sx - 0.24, 2) * 1.5));
    if (curveDist < 0.04) {
      return [248, 244, 232, 255];
    }
  }

  // Left basin (Taa)
  if (sx > -0.46 && sx < -0.06 && sy > 0.04 && sy < 0.26) {
    const basinDist = Math.abs(sy - (0.22 - Math.pow(sx + 0.26, 2) * 1.8));
    if (basinDist < 0.04) {
      return [248, 244, 232, 255];
    }
  }

  return [r, g, b, a];
}

const outDir = path.resolve(__dirname, '../public');
const brandDir = path.resolve(outDir, 'brand');

console.log('Generating PWA icons...');

// 1. 192x192
const icon192 = createPng(192, 192, (x, y, w, h) => renderThabatPixel(x, y, w, h, false));
fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), icon192);

// 2. 512x512
const icon512 = createPng(512, 512, (x, y, w, h) => renderThabatPixel(x, y, w, h, false));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), icon512);
fs.writeFileSync(path.join(brandDir, 'app-icon.png'), icon512);

// 3. Maskable 512x512 (full bleed with 15% safe margin)
const iconMaskable512 = createPng(512, 512, (x, y, w, h) => renderThabatPixel(x, y, w, h, true));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), iconMaskable512);

// 4. Apple Touch Icon (180x180)
const iconApple = createPng(180, 180, (x, y, w, h) => renderThabatPixel(x, y, w, h, false));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), iconApple);

console.log('All icons generated successfully!');
