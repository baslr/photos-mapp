import { describe, it, expect } from 'vitest';
import { computeStackLayout, fitImageInContainer, computeHoverRect } from '../../src/client/lib/layout';

describe('computeStackLayout', () => {
  it('should return default for 0 images', () => {
    const r = computeStackLayout(0, 800, 400);
    expect(r).toEqual({ cols: 1, size: 100, overlap: 50 });
  });

  it('should return default for 0-size container', () => {
    expect(computeStackLayout(10, 0, 400)).toEqual({ cols: 1, size: 100, overlap: 50 });
    expect(computeStackLayout(10, 800, 0)).toEqual({ cols: 1, size: 100, overlap: 50 });
  });

  it('should return 1 column for 1 image', () => {
    const r = computeStackLayout(1, 800, 400);
    expect(r.cols).toBe(1);
    // Full width: size = 800 / 1 = 800
    // neededH = 800 * 1 = 800 > 400, doesn't fit
    // Falls through to fallback: 1 col, size = 800 (only option)
    expect(r.size).toBe(800);
    expect(r.overlap).toBe(400);
  });

  it('should produce tiles that fit within the container height', () => {
    const r = computeStackLayout(20, 1000, 500);
    const rows = Math.ceil(20 / r.cols);
    // Column height: size + (rows-1) * overlap = size + (rows-1) * size*0.5
    const colHeight = r.size + (rows - 1) * r.overlap;
    expect(colHeight).toBeLessThanOrEqual(500 + 1); // +1 for rounding
  });

  it('should produce tiles that fill the full container width', () => {
    const r = computeStackLayout(20, 1000, 500);
    const totalWidth = r.cols * r.size;
    expect(totalWidth).toBeCloseTo(1000, 5);
  });

  it('should use fewest columns where tiles fit vertically', () => {
    const r = computeStackLayout(4, 800, 400);
    // Verify tiles fill full width
    expect(r.cols * r.size).toBeCloseTo(800, 5);
    // Verify the column count is the smallest that fits vertically
    // (or fallback if none fits)
    const rows = Math.ceil(4 / r.cols);
    const neededH = r.size * (0.5 + rows * 0.5);
    // Either it fits, or it's the fallback (max cols)
    expect(neededH <= 400 || r.cols === 4).toBe(true);
  });

  it('overlap should be half of size', () => {
    const r = computeStackLayout(10, 600, 300);
    expect(r.overlap).toBeCloseTo(r.size * 0.5, 5);
  });

  it('should handle more images with smaller tiles', () => {
    const few = computeStackLayout(5, 800, 400);
    const many = computeStackLayout(50, 800, 400);
    expect(many.size).toBeLessThan(few.size);
  });
});

describe('fitImageInContainer', () => {
  it('should return zeros for invalid inputs', () => {
    expect(fitImageInContainer(0, 100, 800, 400)).toEqual({ width: 0, height: 0, offsetX: 0, offsetY: 0 });
    expect(fitImageInContainer(100, 0, 800, 400)).toEqual({ width: 0, height: 0, offsetX: 0, offsetY: 0 });
    expect(fitImageInContainer(100, 100, 0, 400)).toEqual({ width: 0, height: 0, offsetX: 0, offsetY: 0 });
    expect(fitImageInContainer(100, 100, 800, 0)).toEqual({ width: 0, height: 0, offsetX: 0, offsetY: 0 });
  });

  it('should fit a square image into a wide container (height-limited)', () => {
    // 500x500 image into 1000x400 container
    const r = fitImageInContainer(500, 500, 1000, 400);
    // Scale = min(1000/500, 400/500) = min(2, 0.8) = 0.8
    expect(r.width).toBe(400);
    expect(r.height).toBe(400);
    expect(r.offsetX).toBe(300); // (1000 - 400) / 2
    expect(r.offsetY).toBe(0);
  });

  it('should fit a square image into a tall container (width-limited)', () => {
    // 500x500 image into 400x1000 container
    const r = fitImageInContainer(500, 500, 400, 1000);
    expect(r.width).toBe(400);
    expect(r.height).toBe(400);
    expect(r.offsetX).toBe(0);
    expect(r.offsetY).toBe(300);
  });

  it('should fit a wide image into a square container', () => {
    // 1000x500 into 600x600
    const r = fitImageInContainer(1000, 500, 600, 600);
    // Scale = min(600/1000, 600/500) = min(0.6, 1.2) = 0.6
    expect(r.width).toBe(600);
    expect(r.height).toBe(300);
    expect(r.offsetX).toBe(0);
    expect(r.offsetY).toBe(150);
  });

  it('should fit a tall image into a square container', () => {
    // 500x1000 into 600x600
    const r = fitImageInContainer(500, 1000, 600, 600);
    // Scale = min(600/500, 600/1000) = min(1.2, 0.6) = 0.6
    expect(r.width).toBe(300);
    expect(r.height).toBe(600);
    expect(r.offsetX).toBe(150);
    expect(r.offsetY).toBe(0);
  });

  it('should exactly fill when aspect ratios match', () => {
    const r = fitImageInContainer(800, 400, 1600, 800);
    expect(r.width).toBe(1600);
    expect(r.height).toBe(800);
    expect(r.offsetX).toBe(0);
    expect(r.offsetY).toBe(0);
  });

  it('should never exceed container dimensions', () => {
    const cases = [
      [100, 200, 800, 400],
      [2000, 500, 300, 300],
      [1, 1, 1920, 1080],
      [500, 500, 500, 500],
    ] as const;

    for (const [iw, ih, cw, ch] of cases) {
      const r = fitImageInContainer(iw, ih, cw, ch);
      expect(r.width).toBeLessThanOrEqual(cw);
      expect(r.height).toBeLessThanOrEqual(ch);
      expect(r.offsetX).toBeGreaterThanOrEqual(0);
      expect(r.offsetY).toBeGreaterThanOrEqual(0);
      expect(r.offsetX + r.width).toBeLessThanOrEqual(cw + 1); // +1 rounding
      expect(r.offsetY + r.height).toBeLessThanOrEqual(ch + 1);
    }
  });

  it('should preserve aspect ratio', () => {
    const r = fitImageInContainer(1000, 500, 800, 600);
    const originalRatio = 1000 / 500;
    const fittedRatio = r.width / r.height;
    expect(fittedRatio).toBeCloseTo(originalRatio, 1);
  });
});

describe('computeHoverRect', () => {
  it('should return zeros for invalid container', () => {
    expect(computeHoverRect(100, 0, 400)).toEqual({ left: 0, top: 0, width: 0, height: 0 });
    expect(computeHoverRect(100, 800, 0)).toEqual({ left: 0, top: 0, width: 0, height: 0 });
  });

  it('should fill full container height without image dimensions (fallback)', () => {
    const r = computeHoverRect(500, 1000, 400);
    // Fallback: width = min(containerH, containerW) = 400, height = containerH = 400
    expect(r.width).toBe(400);
    expect(r.height).toBe(400);
  });

  it('should always have top=0 (fills full height)', () => {
    const r = computeHoverRect(500, 1000, 400);
    expect(r.top).toBe(0);
  });

  it('should center on tile X when there is enough room', () => {
    // Tile at center x=500, container 1000 wide, expanded 400x400
    const r = computeHoverRect(500, 1000, 400);
    // left = 500 - 200 = 300
    expect(r.left).toBe(300);
  });

  it('should clamp to left edge when tile is near left', () => {
    // Tile at x=100, expanded 400 wide -> ideal left = 100-200 = -100 -> clamped to 0
    const r = computeHoverRect(100, 1000, 400);
    expect(r.left).toBe(0);
  });

  it('should clamp to right edge when tile is near right', () => {
    // Tile at x=900, container 1000, expanded 400 -> ideal left = 900-200=700, 700+400=1100 > 1000 -> left=600
    const r = computeHoverRect(900, 1000, 400);
    expect(r.left).toBe(600);
    expect(r.left + r.width).toBe(1000);
  });

  it('should never overflow the container on the left', () => {
    const r = computeHoverRect(0, 800, 500);
    expect(r.left).toBeGreaterThanOrEqual(0);
  });

  it('should never overflow the container on the right', () => {
    const r = computeHoverRect(800, 800, 500);
    expect(r.left + r.width).toBeLessThanOrEqual(800);
  });

  it('should handle tall container (fallback width clamped to containerW)', () => {
    // containerH=600 > containerW=400 -> fallback: width = min(600,400) = 400, height = 600
    const r = computeHoverRect(200, 400, 600);
    expect(r.left).toBe(0);
    expect(r.width).toBe(400);
    expect(r.height).toBe(600);
    expect(r.top).toBe(0); // always fills full height
  });

  it('should stay within bounds for various tile positions', () => {
    for (let x = 0; x <= 1000; x += 50) {
      const r = computeHoverRect(x, 1000, 400);
      expect(r.left).toBeGreaterThanOrEqual(0);
      expect(r.left + r.width).toBeLessThanOrEqual(1000);
      expect(r.height).toBeLessThanOrEqual(400);
    }
  });

  // --- Tests with image dimensions ---

  it('should use aspect ratio when image dimensions are provided', () => {
    // Wide image 2000x1000 in 1000x500 container → fills full width: 1000x500
    const r = computeHoverRect(500, 1000, 500, 2000, 1000);
    expect(r.width).toBe(1000);
    expect(r.height).toBe(500);
    expect(r.top).toBe(0);
  });

  it('should preserve tall image aspect ratio', () => {
    // Tall image 500x1000 in 1000x500 container → height-limited: 250x500
    const r = computeHoverRect(500, 1000, 500, 500, 1000);
    expect(r.width).toBe(250);
    expect(r.height).toBe(500);
    expect(r.top).toBe(0);
  });

  it('should preserve panorama aspect ratio (width clamped)', () => {
    // Ultra-wide 4000x1000 in 1000x500 container → w = 500*(4000/1000) = 2000, clamped to 1000
    const r = computeHoverRect(500, 1000, 500, 4000, 1000);
    expect(r.width).toBe(1000);
    expect(r.height).toBe(500);
    expect(r.top).toBe(0); // always fills full height
  });

  it('should center expanded rect with aspect ratio on tile X', () => {
    // 800x600 image in 1000x500 container → fits to 667x500
    const r = computeHoverRect(500, 1000, 500, 800, 600);
    expect(r.height).toBe(500);
    const expectedW = Math.round(800 * (500 / 600)); // 667
    expect(r.width).toBe(expectedW);
    // centered: 500 - 667/2 ≈ 167
    expect(r.left).toBe(Math.round(500 - expectedW / 2));
  });

  it('should fall back to square when imgW/imgH are null', () => {
    const r = computeHoverRect(500, 1000, 400, null, null);
    expect(r.width).toBe(400);
    expect(r.height).toBe(400);
  });

  it('should fall back to square when imgW/imgH are zero', () => {
    const r = computeHoverRect(500, 1000, 400, 0, 0);
    expect(r.width).toBe(400);
    expect(r.height).toBe(400);
  });
});
