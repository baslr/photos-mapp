<script lang="ts">
  import MapView from './components/MapView.svelte';
  import PhotoGrid from './components/PhotoGrid.svelte';
  import SettingsPanel from './components/SettingsPanel.svelte';
  import { fetchImages, type ImageRecord, type Bounds } from './lib/api';
  import { debounce } from './lib/debounce';

  let images: ImageRecord[] = $state([]);
  let hoveredImageId: number | null = $state(null);
  let currentBounds: Bounds | null = $state(null);
  let loading = $state(false);
  let settingsOpen = $state(false);

  const loadImages = debounce(async (bounds: Bounds) => {
    loading = true;
    try {
      images = await fetchImages(bounds);
    } catch (err) {
      console.error('Failed to load images:', err);
    } finally {
      loading = false;
    }
  }, 300);

  function handleBoundsChange(bounds: Bounds) {
    currentBounds = bounds;
    loadImages(bounds);
  }

  function handleMarkerHover(imageId: number | null) {
    hoveredImageId = imageId;
  }

  function handleTileHover(imageId: number | null) {
    hoveredImageId = imageId;
  }

  function handleSettingsClose() {
    settingsOpen = false;
    // Re-fetch to pick up newly indexed images
    if (currentBounds) {
      loadImages(currentBounds);
    }
  }
</script>

<div class="app-container">
  <div class="map-section">
    <MapView
      {images}
      {hoveredImageId}
      onBoundsChange={handleBoundsChange}
      onMarkerHover={handleMarkerHover}
    />
    <button class="settings-btn" onclick={() => settingsOpen = !settingsOpen} title="Settings">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
        <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
      </svg>
    </button>
    {#if loading}
      <div class="loading-indicator">Laden...</div>
    {/if}
  </div>

  <div class="grid-section">
    {#if images.length === 0 && !loading}
      <div class="empty-state">
        <p>Keine Fotos in diesem Bereich.</p>
        <p class="hint">Zoome heraus oder oeffne die Einstellungen, um Bildverzeichnisse hinzuzufuegen.</p>
      </div>
    {:else}
      <PhotoGrid {images} {hoveredImageId} onTileHover={handleTileHover} />
    {/if}
  </div>

  {#if settingsOpen}
    <SettingsPanel onClose={handleSettingsClose} />
  {/if}
</div>

<style>
  .settings-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 1000;
    background: white;
    border: 2px solid rgba(0, 0, 0, 0.2);
    border-radius: 6px;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: #333;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
    transition: background 0.2s;
  }

  .settings-btn:hover {
    background: #f0f0f0;
  }

  .loading-indicator {
    position: absolute;
    bottom: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1000;
    background: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 6px 16px;
    border-radius: 20px;
    font-size: 13px;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    text-align: center;
    opacity: 0.6;
  }

  .empty-state .hint {
    font-size: 13px;
    margin-top: 8px;
    opacity: 0.7;
  }
</style>
