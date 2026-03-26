/**
 * Pure layout calculation functions for the photo grid.
 * Extracted so they can be unit-tested without a DOM.
 */

export interface StackLayout {
  cols: number;
  size: number;
  overlap: number;
}

/**
 * Calculate optimal column count and tile size so that tiles
 * always fill the full container width.
 *
 * Strategy: tile width = containerW / cols. We pick the column count
 * that gives the largest tiles while still fitting all rows vertically.
 * If no column count fits vertically, we fall back to the one that
 * wastes the least vertical space (most cols).
 */
export function computeStackLayout(
  count: number,
  containerW: number,
  containerH: number
): StackLayout {
  if (count === 0 || containerW <= 0 || containerH <= 0) {
    return { cols: 1, size: 100, overlap: 50 };
  }

  // Try from fewest columns (largest tiles) to most.
  // Pick the first one that fits vertically.
  for (let c = 1; c <= count; c++) {
    const size = containerW / c;
    const rows = Math.ceil(count / c);
    // Column height: size + (rows-1) * overlap = size + (rows-1) * size*0.5
    const neededH = size * (0.5 + rows * 0.5);
    if (neededH <= containerH) {
      const overlap = size * 0.5;
      return { cols: c, size, overlap };
    }
  }

  // Nothing fits — use max columns (smallest tiles, full width)
  const cols = count;
  const size = containerW / cols;
  const overlap = size * 0.5;
  return { cols, size, overlap };
}

export interface FitResult {
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}

/**
 * Fit an image of given dimensions into a container while preserving aspect ratio.
 * The image is scaled as large as possible without exceeding the container, then centered.
 *
 * @param imgW - natural width of the image
 * @param imgH - natural height of the image
 * @param containerW - width of the container
 * @param containerH - height of the container
 * @returns the rendered width, height, and centering offsets
 */
export function fitImageInContainer(
  imgW: number,
  imgH: number,
  containerW: number,
  containerH: number
): FitResult {
  if (imgW <= 0 || imgH <= 0 || containerW <= 0 || containerH <= 0) {
    return { width: 0, height: 0, offsetX: 0, offsetY: 0 };
  }

  const scaleX = containerW / imgW;
  const scaleY = containerH / imgH;
  const scale = Math.min(scaleX, scaleY);

  const width = Math.round(imgW * scale);
  const height = Math.round(imgH * scale);
  const offsetX = Math.round((containerW - width) / 2);
  const offsetY = Math.round((containerH - height) / 2);

  return { width, height, offsetX, offsetY };
}

export interface HoverRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Compute position and size for the expanded hover image.
 *
 * - Height: always fills the full container height (square: width = height = containerH)
 * - X position: stays at the tile's horizontal center, clamped so it doesn't overflow the container
 * - Y position: always 0 (top of container)
 *
 * @param tileCenterX - horizontal center of the hovered tile (px from container left edge)
 * @param containerW  - container width
 * @param containerH  - container height (= the expanded image size, since it's square)
 */
export function computeHoverRect(
  tileCenterX: number,
  containerW: number,
  containerH: number
): HoverRect {
  if (containerW <= 0 || containerH <= 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }

  const size = containerH;  // square, fills full height
  const halfSize = size / 2;

  // Ideal: center the expanded image on the tile's X position
  let left = tileCenterX - halfSize;

  // Clamp so it stays within the container
  if (left < 0) left = 0;
  if (left + size > containerW) left = containerW - size;

  // If the expanded image is wider than the container, just pin to 0
  if (size > containerW) left = 0;

  return {
    left: Math.round(left),
    top: 0,
    width: Math.round(Math.min(size, containerW)),
    height: Math.round(containerH),
  };
}
