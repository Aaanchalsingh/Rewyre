// Run with: node generate-icons.js
// Requires: npm install canvas
// Generates icon16.png, icon48.png, icon128.png in the icons/ folder

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function drawIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Rounded rect background with gradient (simulate with solid color)
  const r = size * 0.2;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(size - r, 0);
  ctx.quadraticCurveTo(size, 0, size, r);
  ctx.lineTo(size, size - r);
  ctx.quadraticCurveTo(size, size, size - r, size);
  ctx.lineTo(r, size);
  ctx.quadraticCurveTo(0, size, 0, size - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#6c63ff');
  grad.addColorStop(1, '#48cfad');
  ctx.fillStyle = grad;
  ctx.fill();

  // Draw a simple plane shape
  ctx.fillStyle = '#ffffff';
  const s = size * 0.55;
  const ox = size / 2;
  const oy = size / 2;

  // Simple arrow/plane shape
  ctx.beginPath();
  ctx.moveTo(ox, oy - s * 0.45);          // nose
  ctx.lineTo(ox + s * 0.45, oy + s * 0.3); // right wing tip
  ctx.lineTo(ox, oy + s * 0.1);            // center back
  ctx.lineTo(ox - s * 0.45, oy + s * 0.3); // left wing tip
  ctx.closePath();
  ctx.fill();

  // Tail
  ctx.beginPath();
  ctx.moveTo(ox - s * 0.15, oy + s * 0.1);
  ctx.lineTo(ox + s * 0.15, oy + s * 0.1);
  ctx.lineTo(ox + s * 0.08, oy + s * 0.45);
  ctx.lineTo(ox - s * 0.08, oy + s * 0.45);
  ctx.closePath();
  ctx.fill();

  return canvas.toBuffer('image/png');
}

[16, 48, 128].forEach((size) => {
  const buf = drawIcon(size);
  const outPath = path.join(__dirname, 'icons', `icon${size}.png`);
  fs.writeFileSync(outPath, buf);
  console.log(`Generated ${outPath}`);
});
