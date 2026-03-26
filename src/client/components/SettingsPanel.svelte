<script lang="ts">
  import { fetchPaths, addPath, deletePath, triggerIndex, type SettingsPath, type IndexResult } from '../lib/api';
  import { onMount } from 'svelte';

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  let paths: SettingsPath[] = $state([]);
  let newPath = $state('');
  let indexing = $state(false);
  let indexResults: IndexResult[] | null = $state(null);
  let error: string | null = $state(null);

  onMount(async () => {
    await loadPaths();
  });

  async function loadPaths() {
    try {
      paths = await fetchPaths();
      error = null;
    } catch (err) {
      error = 'Pfade konnten nicht geladen werden';
    }
  }

  async function handleAdd() {
    if (!newPath.trim()) return;
    try {
      await addPath(newPath.trim());
      newPath = '';
      await loadPaths();
      error = null;
    } catch (err) {
      error = 'Pfad konnte nicht hinzugefuegt werden (evtl. Duplikat)';
    }
  }

  async function handleDelete(id: number) {
    try {
      await deletePath(id);
      await loadPaths();
      error = null;
    } catch (err) {
      error = 'Pfad konnte nicht geloescht werden';
    }
  }

  async function handleIndex() {
    indexing = true;
    indexResults = null;
    try {
      const result = await triggerIndex();
      indexResults = result.results;
      error = null;
    } catch (err) {
      error = 'Indexierung fehlgeschlagen';
    } finally {
      indexing = false;
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') handleAdd();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="overlay-bg" onclick={onClose} onkeydown={null}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="panel" onclick={(e) => e.stopPropagation()} onkeydown={null}>
    <div class="panel-header">
      <h2>Einstellungen</h2>
      <button class="close-btn" onclick={onClose}>&times;</button>
    </div>

    <div class="section">
      <h3>Bildverzeichnisse</h3>

      <div class="path-input">
        <input
          type="text"
          bind:value={newPath}
          placeholder="/pfad/zu/bildern"
          onkeydown={handleKeydown}
        />
        <button onclick={handleAdd}>Hinzufuegen</button>
      </div>

      {#if paths.length === 0}
        <p class="no-paths">Keine Pfade konfiguriert</p>
      {:else}
        <ul class="path-list">
          {#each paths as p (p.id)}
            <li>
              <span class="path-text">{p.path}</span>
              <button class="delete-btn" onclick={() => handleDelete(p.id)}>&times;</button>
            </li>
          {/each}
        </ul>
      {/if}

      <button class="index-btn" onclick={handleIndex} disabled={indexing || paths.length === 0}>
        {indexing ? 'Indexiere...' : 'Neu indexieren'}
      </button>

      {#if indexResults}
        <div class="results">
          {#each indexResults as r}
            <div class="result-item">
              <strong>{r.path}</strong>:
              {r.indexed} neu, {r.skipped} uebersprungen, {r.total} gesamt
              {#if r.errors.length > 0}
                <span class="result-errors">({r.errors.length} Fehler)</span>
              {/if}
            </div>
          {/each}
        </div>
      {/if}

      {#if error}
        <p class="error">{error}</p>
      {/if}
    </div>
  </div>
</div>

<style>
  .overlay-bg {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 2000;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .panel {
    background: #1a1a2e;
    border: 1px solid #0f3460;
    border-radius: 12px;
    width: 90%;
    max-width: 500px;
    max-height: 80vh;
    overflow-y: auto;
    padding: 24px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }

  .panel-header h2 {
    font-size: 20px;
    color: #e94560;
  }

  .close-btn {
    background: none;
    border: none;
    color: #888;
    font-size: 28px;
    cursor: pointer;
    padding: 0 4px;
    line-height: 1;
  }

  .close-btn:hover {
    color: #e94560;
  }

  .section h3 {
    font-size: 14px;
    color: #aaa;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-bottom: 12px;
  }

  .path-input {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
  }

  .path-input input {
    flex: 1;
    padding: 8px 12px;
    border: 1px solid #0f3460;
    border-radius: 6px;
    background: #16213e;
    color: #eee;
    font-size: 14px;
  }

  .path-input input::placeholder {
    color: #555;
  }

  .path-input button {
    padding: 8px 16px;
    background: #0f3460;
    border: none;
    border-radius: 6px;
    color: #eee;
    cursor: pointer;
    font-size: 14px;
    white-space: nowrap;
  }

  .path-input button:hover {
    background: #533483;
  }

  .no-paths {
    color: #555;
    font-size: 13px;
    margin: 8px 0;
  }

  .path-list {
    list-style: none;
    margin-bottom: 16px;
  }

  .path-list li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    background: #16213e;
    border-radius: 6px;
    margin-bottom: 4px;
  }

  .path-text {
    font-family: monospace;
    font-size: 13px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .delete-btn {
    background: none;
    border: none;
    color: #666;
    font-size: 20px;
    cursor: pointer;
    padding: 0 4px;
    line-height: 1;
  }

  .delete-btn:hover {
    color: #e94560;
  }

  .index-btn {
    width: 100%;
    padding: 10px;
    background: #e94560;
    border: none;
    border-radius: 6px;
    color: white;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    margin-top: 8px;
  }

  .index-btn:hover:not(:disabled) {
    background: #c73050;
  }

  .index-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .results {
    margin-top: 12px;
    padding: 12px;
    background: #16213e;
    border-radius: 6px;
    font-size: 13px;
  }

  .result-item {
    margin-bottom: 4px;
  }

  .result-errors {
    color: #e94560;
  }

  .error {
    color: #e94560;
    font-size: 13px;
    margin-top: 8px;
  }
</style>
