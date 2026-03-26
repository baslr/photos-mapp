<script lang="ts">
  import { thumbnailUrl, type ImageRecord } from '../lib/api';
  import { computeStackLayout, computeHoverRect } from '../lib/layout';

  interface Props {
    images: ImageRecord[];
    hoveredImageId: number | null;
  }

  let { images, hoveredImageId }: Props = $props();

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

  let hoveredImage = $derived(images.find((img) => img.id === hoveredImageId) ?? null);

  // Which flat index + column/row does the hovered image belong to?
  let hoveredIdx = $derived.by(() => {
    if (!hoveredImageId) return -1;
    return images.findIndex((img) => img.id === hoveredImageId);
  });

  let hoveredColIdx = $derived(hoveredIdx >= 0 ? hoveredIdx % layout.cols : 0);

  // Row within the column (how many items above it in that column)
  let hoveredRowIdx = $derived(hoveredIdx >= 0 ? Math.floor(hoveredIdx / layout.cols) : 0);

  // Tile position within the container (px)
  // Columns are centered via flexbox: leftOffset = (containerW - cols*size) / 2
  let tilePos = $derived.by(() => {
    const totalW = layout.cols * layout.size;
    const leftOffset = (containerW - totalW) / 2;
    const x = leftOffset + hoveredColIdx * layout.size;
    // Y: first tile at 0, subsequent tiles overlap by 50%
    const y = hoveredRowIdx * layout.overlap;
    return { x, y };
  });

  let tileCenterX = $derived(tilePos.x + layout.size / 2);

  let hoverRect = $derived(computeHoverRect(tileCenterX, containerW, containerH));

  // Animation start: tile position. Lift: 30% of tile height upward.
  let animStart = $derived.by(() => {
    const liftY = tilePos.y - layout.size * 0.3;
    return {
      left: tilePos.x,
      top: Math.max(0, liftY),
      size: layout.size,
    };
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

<div class="photo-stacks" bind:this={containerEl}>
  {#each columns as column, colIdx (colIdx)}
    <div class="stack-column" style:--size="{layout.size}px" style:--overlap="-{layout.overlap}px">
      {#each column as image, rowIdx (image.id)}
        <div
          class="stack-item"
          class:first={rowIdx === 0}
          style="z-index: {rowIdx};"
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

  {#if hoveredImage}
    <div
      class="hover-expanded"
      style="
        --from-left: {animStart.left}px;
        --from-top: {tilePos.y}px;
        --from-size: {animStart.size}px;
        --lift-top: {animStart.top}px;
        --to-left: {hoverRect.left}px;
        --to-top: {hoverRect.top}px;
        --to-width: {hoverRect.width}px;
        --to-height: {hoverRect.height}px;
      "
    >
      <img
        class="hover-thumb"
        src={thumbnailUrl(hoveredImage.thumbnail_hash)}
        alt={hoveredImage.filename}
      />
      <img
        class="hover-full"
        src={`/api/images/${hoveredImage.id}/full`}
        alt={hoveredImage.filename}
      />
      <div class="hover-label">
        <span>{hoveredImage.filename}</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .photo-stacks {
    display: flex;
    justify-content: center;
    align-items: flex-start;
    height: 100%;
    overflow: hidden;
    padding: 4px;
    position: relative;
  }

  .stack-column {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .stack-item {
    width: var(--size);
    height: var(--size);
    margin-top: var(--overlap);
    position: relative;
    flex-shrink: 0;
  }

  .stack-item.first {
    margin-top: 0;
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

  .hover-expanded {
    position: absolute;
    z-index: 10000;
    overflow: hidden;
    pointer-events: none;
    border-radius: 4px;
    box-shadow: 0 12px 50px rgba(0, 0, 0, 0.7);
    animation: expandFromTile 0.6s ease forwards;
  }

  @keyframes expandFromTile {
    0% {
      left: var(--from-left);
      top: var(--from-top);
      width: var(--from-size);
      height: var(--from-size);
    }
    30% {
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

  .hover-thumb,
  .hover-full {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .hover-thumb {
    z-index: 0;
  }

  .hover-full {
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
  }
</style>
