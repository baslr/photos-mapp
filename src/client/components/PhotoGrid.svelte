<script lang="ts">
  import { thumbnailUrl, type ImageRecord } from '../lib/api';
  import { computeStackLayout, computeHoverRect } from '../lib/layout';

  interface Props {
    images: ImageRecord[];
    hoveredImageId: number | null;
    onTileHover: (imageId: number | null) => void;
  }

  let { images, hoveredImageId, onTileHover }: Props = $props();

  let containerEl: HTMLDivElement;
  let containerW = $state(0);
  let containerH = $state(0);

  $effect(() => {
    if (!containerEl) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      containerW = r.width;
      containerH = r.height;
    });
    ro.observe(containerEl);
    return () => ro.disconnect();
  });

  let layout = $derived(computeStackLayout(images.length, containerW, containerH));

  // --- Refs to stack tiles so we can measure their position ---
  let tileEls = new Map<number, HTMLDivElement>();

  function trackTile(el: HTMLDivElement, id: number) {
    tileEls.set(id, el);
    return {
      destroy() { tileEls.delete(id); }
    };
  }

  // --- Animation state ---
  type AnimPhase = 'idle' | 'lift' | 'scale' | 'shrink' | 'drop';

  let animPhase = $state<AnimPhase>('idle');
  let animImageId = $state<number | null>(null);
  let animImage = $state<ImageRecord | null>(null);
  let animZIndex = $state(0);
  let animBaseZIndex = $state(0); // the tile's original z-index (rowIdx)
  let animVars = $state('');

  // Measure tile position relative to container and compute CSS vars
  function measureAndComputeVars(imageId: number): { vars: string; rowIdx: number } | null {
    const tileEl = tileEls.get(imageId);
    if (!tileEl || !containerEl) return null;

    // Find the image's index in the flat list to derive its rowIdx in the column
    const flatIdx = images.findIndex((i) => i.id === imageId);
    if (flatIdx < 0) return null;
    const rowIdx = Math.floor(flatIdx / layout.cols);

    const containerRect = containerEl.getBoundingClientRect();
    const tileRect = tileEl.getBoundingClientRect();

    const fromLeft = tileRect.left - containerRect.left;
    const fromTop = tileRect.top - containerRect.top;
    const fromSize = tileRect.width; // tiles are square
    const liftTop = fromTop - layout.overlap;

    const centerX = fromLeft + fromSize / 2;
    const img = images.find((i) => i.id === imageId);
    const hr = computeHoverRect(centerX, containerW, containerH, img?.width, img?.height);

    const vars = [
      `--from-left:${fromLeft}px`,
      `--from-top:${fromTop}px`,
      `--from-size:${fromSize}px`,
      `--lift-top:${liftTop}px`,
      `--to-left:${hr.left}px`,
      `--to-top:${hr.top}px`,
      `--to-width:${hr.width}px`,
      `--to-height:${hr.height}px`,
    ].join(';');

    return { vars, rowIdx };
  }

  function handleAnimEnd(e: AnimationEvent) {
    // Ignore bubbled events from children (e.g. the fadeIn on .hover-full)
    if (e.target !== e.currentTarget) return;

    if (animPhase === 'lift') {
      // Lift done → raise z-index above everything, start scale
      animZIndex = 10000;
      animPhase = 'scale';
    } else if (animPhase === 'shrink') {
      // Shrink done → restore to tile's original z-index, start drop
      animZIndex = animBaseZIndex;
      animPhase = 'drop';
    } else if (animPhase === 'drop') {
      // Drop done → back to idle
      animPhase = 'idle';
      animImageId = null;
      animImage = null;
      animVars = '';
    }
  }

  // Track hover changes
  let prevHoveredId: number | null = null;
  $effect(() => {
    const currentId = hoveredImageId;

    if (prevHoveredId !== null && currentId === null) {
      // Hover ended → start closing
      const img = images.find((i) => i.id === prevHoveredId);
      if (img) {
        // Re-measure from the expanded position is not needed;
        // the vars are still set from when we opened
        animImage = img;
        animImageId = prevHoveredId;
        animPhase = 'shrink';
        animZIndex = 10000;
      }
    }

    if (currentId !== null) {
      // New hover started → measure real tile position, start opening
      const result = measureAndComputeVars(currentId);
      const img = images.find((i) => i.id === currentId);
      if (result && img) {
        animVars = result.vars;
        animBaseZIndex = result.rowIdx;
        animImage = img;
        animImageId = currentId;
        animPhase = 'lift';
        animZIndex = result.rowIdx; // same z-index as the original tile
      }
    }

    prevHoveredId = currentId;
  });

  let columns = $derived.by(() => {
    const result: ImageRecord[][] = [];
    for (let c = 0; c < layout.cols; c++) {
      result.push([]);
    }
    images.forEach((img, i) => {
      result[i % layout.cols].push(img);
    });
    return result;
  });
</script>

<div class="photo-stacks" bind:this={containerEl} style="grid-template-columns: repeat({layout.cols}, 1fr);">
  <!-- Stack layout (grid-based, each column = 1fr) -->
  {#each columns as column, colIdx (colIdx)}
    <div class="stack-column" style:--overlap="-{layout.overlap}px">
      {#each column as image, rowIdx (image.id)}
        <div
          class="stack-item"
          class:first={rowIdx === 0}
          class:hidden-for-anim={animImageId === image.id}
          style="z-index: {rowIdx};"
          role="button"
          tabindex="-1"
          use:trackTile={image.id}
          onmouseenter={() => onTileHover(image.id)}
          onmouseleave={() => onTileHover(null)}
        >
          <div class="tile">
            <img
              src={thumbnailUrl(image.thumbnail_hash)}
              alt={image.filename}
              loading="lazy"
            />
          </div>
        </div>
      {/each}
    </div>
  {/each}

  <!-- Animation overlay — same image, absolutely positioned, animates from tile's real position -->
  {#if animImage && animPhase !== 'idle'}
    <div
      class="anim-clone"
      class:phase-lift={animPhase === 'lift'}
      class:phase-scale={animPhase === 'scale'}
      class:phase-shrink={animPhase === 'shrink'}
      class:phase-drop={animPhase === 'drop'}
      style="{animVars}; z-index: {animZIndex};"
      onanimationend={handleAnimEnd}
    >
      <img
        class="clone-thumb"
        src={thumbnailUrl(animImage.thumbnail_hash)}
        alt={animImage.filename}
      />
      {#if animPhase === 'scale' || animPhase === 'shrink'}
        <img
          class="clone-full"
          src={`/api/images/${animImage.id}/full`}
          alt={animImage.filename}
        />
      {/if}
      {#if animPhase === 'scale' || animPhase === 'shrink'}
        <div class="hover-label">
          <span>{animImage.filename}</span>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .photo-stacks {
    display: grid;
    height: 100%;
    overflow: hidden;
    padding: 4px;
    position: relative;
  }

  .stack-column {
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }

  .stack-item {
    width: 100%;
    aspect-ratio: 1;
    margin-top: var(--overlap);
    position: relative;
    flex-shrink: 0;
  }

  .stack-item.first {
    margin-top: 0;
  }

  /* Hide the original tile while its clone is animating */
  .stack-item.hidden-for-anim .tile {
    visibility: hidden;
  }

  .tile {
    width: 100%;
    height: 100%;
    border-radius: 6px;
    overflow: hidden;
    cursor: pointer;
    background: #0f3460;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  .tile img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* === Animation clone (absolutely positioned, starts at tile's measured position) === */

  .anim-clone {
    position: absolute;
    border-radius: 6px;
    overflow: hidden;
    pointer-events: none;
    background: #111;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  .clone-thumb {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* When expanded, show the image properly — no cropping */
  .phase-scale .clone-thumb,
  .phase-shrink .clone-thumb {
    object-fit: contain;
  }

  /* === Phase animations === */

  .anim-clone.phase-lift {
    animation: anim-lift 300ms ease forwards;
  }

  .anim-clone.phase-scale {
    animation: anim-scale 600ms ease forwards;
    box-shadow: 0 12px 50px rgba(0, 0, 0, 0.7);
    background: #111;
  }

  .anim-clone.phase-shrink {
    animation: anim-shrink 600ms ease forwards;
    box-shadow: 0 12px 50px rgba(0, 0, 0, 0.7);
    background: #111;
  }

  .anim-clone.phase-drop {
    animation: anim-drop 300ms ease forwards;
  }

  /* --- Expand keyframes --- */

  @keyframes anim-lift {
    0% {
      left: var(--from-left);
      top: var(--from-top);
      width: var(--from-size);
      height: var(--from-size);
    }
    100% {
      left: var(--from-left);
      top: var(--lift-top);
      width: var(--from-size);
      height: var(--from-size);
    }
  }

  @keyframes anim-scale {
    0% {
      left: var(--from-left);
      top: var(--lift-top);
      width: var(--from-size);
      height: var(--from-size);
    }
    100% {
      left: var(--to-left);
      top: var(--to-top);
      width: var(--to-width);
      height: var(--to-height);
    }
  }

  /* --- Collapse keyframes --- */

  @keyframes anim-shrink {
    0% {
      left: var(--to-left);
      top: var(--to-top);
      width: var(--to-width);
      height: var(--to-height);
    }
    100% {
      left: var(--from-left);
      top: var(--lift-top);
      width: var(--from-size);
      height: var(--from-size);
    }
  }

  @keyframes anim-drop {
    0% {
      left: var(--from-left);
      top: var(--lift-top);
      width: var(--from-size);
      height: var(--from-size);
    }
    100% {
      left: var(--from-left);
      top: var(--from-top);
      width: var(--from-size);
      height: var(--from-size);
    }
  }

  /* --- Full-res overlay & label --- */

  .clone-full {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    z-index: 1;
    animation: fadeIn 0.15s ease forwards;
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  .hover-label {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
    padding: 8px 12px;
    z-index: 2;
    color: #fff;
    font-size: 14px;
    pointer-events: none;
  }
</style>
