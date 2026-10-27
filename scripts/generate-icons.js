const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <!-- Background Gradient -->
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366f1" />
      <stop offset="50%" stop-color="#4f46e5" />
      <stop offset="100%" stop-color="#1e1b4b" />
    </linearGradient>

    <!-- Top Glow / Lighting -->
    <radialGradient id="topGlow" cx="50%" cy="15%" r="65%">
      <stop offset="0%" stop-color="#c7d2fe" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#4f46e5" stop-opacity="0" />
    </radialGradient>

    <!-- Border Rim Highlight -->
    <linearGradient id="rimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08" />
    </linearGradient>

    <!-- Book Gradient -->
    <linearGradient id="bookGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="65%" stop-color="#f8fafc" />
      <stop offset="100%" stop-color="#e0e7ff" />
    </linearGradient>

    <!-- Accent Bookmark / Fold Gradient -->
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a5b4fc" />
      <stop offset="100%" stop-color="#818cf8" />
    </linearGradient>

    <!-- Drop Shadow -->
    <filter id="bookShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#0f172a" flood-opacity="0.45" />
    </filter>
  </defs>

  <!-- Background Squircle Badge -->
  <rect x="48" y="48" width="928" height="928" rx="216" ry="216" fill="url(#bgGrad)" stroke="url(#rimGrad)" stroke-width="12" />
  <rect x="48" y="48" width="928" height="928" rx="216" ry="216" fill="url(#topGlow)" />

  <!-- The Open Book Icon (Centered) -->
  <g transform="translate(512, 512) scale(0.72) translate(-480, 480)" filter="url(#bookShadow)">
    <path fill="url(#bookGrad)" d="M480-160q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740v484q51-32 107-48t113-16q36 0 70.5 6t69.5 18v-480q15 5 29.5 10.5T898-752q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59Zm80-200v-380l200-200v400L560-360Zm-160 65v-396q-33-14-68.5-21.5T260-720q-37 0-72 7t-68 21v397q35-13 69.5-19t70.5-6q36 0 70.5 6t69.5 19Zm0 0v-396 396Z"/>
  </g>
</svg>`;

// Helper function to build a valid Windows ICO buffer containing multiple PNG sizes
function buildIco(images) {
  const count = images.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // 1 = ICO
  header.writeUInt16LE(count, 4);

  let offset = 6 + count * 16;
  const directoryEntries = [];

  for (const img of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(img.size === 256 ? 0 : img.size, 0); // width (0 = 256)
    entry.writeUInt8(img.size === 256 ? 0 : img.size, 1); // height (0 = 256)
    entry.writeUInt8(0, 2); // color palette count
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(img.buffer.length, 8); // image size in bytes
    entry.writeUInt32LE(offset, 12); // offset in file
    directoryEntries.push(entry);
    offset += img.buffer.length;
  }

  return Buffer.concat([header, ...directoryEntries, ...images.map((i) => i.buffer)]);
}

async function main() {
  const publicDir = path.join(__dirname, '../public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  // 1. Write the clean master SVG
  const svgPath = path.join(publicDir, 'icon.svg');
  fs.writeFileSync(svgPath, svgContent, 'utf-8');
  console.log('Saved:', svgPath);

  // 2. Generate PNGs of various sizes for Electron and Web
  const sizes = [16, 32, 48, 64, 128, 256, 512];
  const pngImages = [];

  for (const size of sizes) {
    const buf = await sharp(Buffer.from(svgContent))
      .resize(size, size)
      .png()
      .toBuffer();

    pngImages.push({ size, buffer: buf });

    if (size === 512) {
      fs.writeFileSync(path.join(publicDir, 'icon.png'), buf);
      console.log('Saved: icon.png (512x512)');
    }
    if (size === 256) {
      fs.writeFileSync(path.join(publicDir, 'icon-256.png'), buf);
      console.log('Saved: icon-256.png (256x256)');
    }
  }

  // 3. Build multi-resolution ICO for Windows taskbar, .exe, and web favicon
  // Recommended ICO resolutions: 16, 32, 48, 64, 128, 256
  const icoSizes = [16, 32, 48, 64, 128, 256];
  const icoImages = pngImages.filter((p) => icoSizes.includes(p.size));
  const icoBuffer = buildIco(icoImages);

  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
  console.log('Saved: favicon.ico (multi-res)');
  fs.writeFileSync(path.join(publicDir, 'icon.ico'), icoBuffer);
  console.log('Saved: icon.ico (multi-res)');

  console.log('All icons generated successfully!');
}

main().catch(console.error);
