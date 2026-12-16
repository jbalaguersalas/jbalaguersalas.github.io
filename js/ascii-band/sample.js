// Reads the photo as one brightness value (0 to 1) per cell of the grid.
// `grid` is { width, height, cols, rows, cellW, cellH }, in CSS pixels and cells.

// The average brightness of the pixels inside each cell. Averaging the whole cell
// (instead of shrinking the photo in one jump) keeps thin fingers from breaking into noise.
export function averageByCell(pixels, { width, height, cols, rows, cellW, cellH }) {
  const values = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW, x1 = Math.min(x0 + cellW, width);
      const y0 = r * cellH, y1 = Math.min(y0 + cellH, height);
      let sum = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) sum += pixels[(y * width + x) * 4]; // black and white photo: the red channel is enough
      }
      values[r * cols + c] = sum / ((x1 - x0) * (y1 - y0) * 255);
    }
  }
  return values;
}

// Make the edges stronger ("unsharp mask"): push each cell away from the blur of its neighbours,
// so the gaps between fingers get darker and the finger edges get brighter
export function sharpen(values, { cols, rows }) {
  const SHARPNESS = 1.1;
  const at = (c, r) => values[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))];
  const result = new Float32Array(values.length);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const blur = (at(c - 1, r - 1) + 2 * at(c, r - 1) + at(c + 1, r - 1)
        + 2 * at(c - 1, r) + 4 * at(c, r) + 2 * at(c + 1, r)
        + at(c - 1, r + 1) + 2 * at(c, r + 1) + at(c + 1, r + 1)) / 16;
      const value = values[r * cols + c];
      result[r * cols + c] = Math.min(1, Math.max(0, value + SHARPNESS * (value - blur)));
    }
  }
  return result;
}

// Fit the photo to the band (centred on the fingertips) and read one brightness value per cell.
// Returns the brightness of every cell and the fingertips in pixels ({ a, b, gap }, or null if
// the photo has not loaded yet). The brightness stays all zeros if the pixels cannot be read.
export function samplePhoto(photo, grid, leftTip, rightTip) {
  const { width, height, cols, rows } = grid;
  const luminance = new Float32Array(cols * rows);
  if (!photo.complete || !photo.naturalWidth) return { luminance, tips: null };
  const photoW = photo.naturalWidth, photoH = photo.naturalHeight;
  const scale = Math.max(width / photoW, (height * 0.62) / photoH);
  const offsetX = width / 2 - ((leftTip.x + rightTip.x) / 2) * photoW * scale;
  const offsetY = (height - photoH * scale) / 2;
  const toPixels = (point) => ({ x: offsetX + point.x * photoW * scale, y: offsetY + point.y * photoH * scale });
  const a = toPixels(leftTip), b = toPixels(rightTip);
  const tips = { a, b, gap: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };

  // Draw the photo at its final size and read the pixels back
  const full = document.createElement("canvas");
  full.width = width; full.height = height;
  const fullCtx = full.getContext("2d", { willReadFrequently: true });
  fullCtx.imageSmoothingQuality = "high";
  fullCtx.fillStyle = "#000"; fullCtx.fillRect(0, 0, width, height);
  fullCtx.drawImage(photo, offsetX, offsetY, photoW * scale, photoH * scale);
  let pixels;
  try { pixels = fullCtx.getImageData(0, 0, width, height).data; } catch { return { luminance, tips }; } // file:// blocks reading the pixels

  const sharp = sharpen(averageByCell(pixels, grid), grid);
  for (let i = 0; i < sharp.length; i++) {
    const gray = sharp[i];
    luminance[i] = gray < 0.08 ? 0 : Math.min(1, Math.pow((gray - 0.08) / 0.92, 0.75)); // black background stays empty
  }
  return { luminance, tips };
}
