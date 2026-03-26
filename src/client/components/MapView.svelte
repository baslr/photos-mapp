<script lang="ts">
  import { onMount } from 'svelte';
  import L from 'leaflet';
  import type { ImageRecord, Bounds } from '../lib/api';

  interface Props {
    images: ImageRecord[];
    hoveredImageId: number | null;
    onBoundsChange: (bounds: Bounds) => void;
    onMarkerHover: (imageId: number | null) => void;
  }

  let { images, hoveredImageId, onBoundsChange, onMarkerHover }: Props = $props();

  let mapContainer: HTMLDivElement;
  let map: L.Map;
  let markerGroup: L.LayerGroup;
  let markerRefs = new Map<number, L.CircleMarker>();

  onMount(() => {
    map = L.map(mapContainer).setView([52.52, 13.405], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    markerGroup = L.layerGroup().addTo(map);

    // Emit initial bounds
    emitBounds();

    // Emit bounds on map move/zoom
    map.on('moveend', emitBounds);
    map.on('zoomend', emitBounds);

    return () => {
      map.remove();
    };
  });

  function emitBounds() {
    if (!map) return;
    const b = map.getBounds();
    onBoundsChange({
      south: b.getSouth(),
      north: b.getNorth(),
      west: b.getWest(),
      east: b.getEast(),
    });
  }

  // Update markers when images change
  $effect(() => {
    if (!markerGroup) return;

    markerGroup.clearLayers();
    markerRefs.clear();

    for (const img of images) {
      if (img.lat == null || img.lng == null) continue;

      const marker = L.circleMarker([img.lat, img.lng], {
        radius: 8,
        fillColor: '#e94560',
        color: '#fff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.85,
      });

      marker.on('mouseover', () => {
        onMarkerHover(img.id);
        marker.setStyle({ radius: 12, fillColor: '#ffd700' });
      });

      marker.on('mouseout', () => {
        onMarkerHover(null);
        marker.setStyle({ radius: 8, fillColor: '#e94560' });
      });

      marker.bindTooltip(img.filename, {
        direction: 'top',
        offset: [0, -10],
      });

      marker.addTo(markerGroup);
      markerRefs.set(img.id, marker);
    }
  });

  // Highlight marker when hoveredImageId changes (e.g. from tile hover)
  let prevHighlightedId: number | null = null;
  $effect(() => {
    const id = hoveredImageId;

    // Reset previous
    if (prevHighlightedId !== null && prevHighlightedId !== id) {
      const prev = markerRefs.get(prevHighlightedId);
      if (prev) {
        prev.setStyle({ radius: 8, fillColor: '#e94560' });
      }
    }

    // Highlight current
    if (id !== null) {
      const current = markerRefs.get(id);
      if (current) {
        current.setStyle({ radius: 12, fillColor: '#ffd700' });
      }
    }

    prevHighlightedId = id;
  });
</script>

<div class="map-wrapper" bind:this={mapContainer}></div>

<style>
  .map-wrapper {
    width: 100%;
    height: 100%;
  }
</style>
