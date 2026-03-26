<script lang="ts">
  import { thumbnailUrl, type ImageRecord } from '../lib/api';

  interface Props {
    image: ImageRecord;
    isHovered: boolean;
  }

  let { image, isHovered }: Props = $props();
</script>

<div class="photo-card">
  <img
    src={thumbnailUrl(image.thumbnail_hash)}
    alt={image.filename}
    loading="lazy"
  />
</div>

<style>
  .photo-card {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 6px;
    overflow: hidden;
    cursor: pointer;
    background: #0f3460;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  .photo-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
</style>
