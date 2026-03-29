# Photos-Mapp

A photo map application that displays geotagged images on an interactive Leaflet map with a tiled photo grid below. Hover over map markers to expand photos with smooth animations.

Eine Foto-Karten-App: Oben eine interaktive Leaflet-Karte, unten ein Foto-Grid im Dachziegel-Stil. Marker-Hover vergroessert Bilder mit Animation.

---

## Features / Funktionen

- **Interactive Map / Interaktive Karte** — Leaflet map with OpenStreetMap tiles. Circle markers show photo locations. / Leaflet-Karte mit OpenStreetMap. Kreis-Marker zeigen Foto-Standorte.
- **Tiled Photo Grid / Foto-Grid** — Photos displayed in a stacked tile layout with 50% vertical overlap. / Fotos im Dachziegel-Stapel mit 50% vertikalem Overlap.
- **Hover Animations** — Hovering a map marker expands the corresponding photo with a smooth CSS keyframe animation. / Marker-Hover loest eine Expand-Animation des zugehoerigen Fotos aus.
- **Automatic EXIF/GPS Extraction** — GPS coordinates are extracted from JPEG EXIF data automatically. / GPS-Koordinaten werden automatisch aus EXIF-Daten extrahiert.
- **Thumbnail Caching** — 200x200 cover-crop thumbnails are generated and cached by SHA-256 hash. / 200x200 Thumbnails werden erzeugt und per SHA-256-Hash gecacht.
- **Configurable Paths / Konfigurierbare Pfade** — Add or remove photo directories through the settings panel. / Bildverzeichnisse ueber das Settings-Panel verwalten.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Express 5, TypeScript, `node:sqlite` (built-in) |
| Frontend | Svelte 5 (Runes), Vite 8 |
| Map | Leaflet 1.9 + OpenStreetMap |
| Image Processing | sharp 0.34 (thumbnails + EXIF buffer), exif-reader 2 (GPS parsing) |
| Tests | Vitest 4, Supertest 7 — TDD, 66 tests |
| Module System | ESM (`"type": "module"`) |

---

## Prerequisites / Voraussetzungen

- **Node.js >= 22.5.0** (required for the built-in `node:sqlite` module / erforderlich fuer das eingebaute `node:sqlite`-Modul)
- **npm** (comes with Node.js)

> **Note / Hinweis:** This project uses Node's built-in SQLite module (`node:sqlite`), not an npm package. Make sure your Node.js version supports it. / Dieses Projekt nutzt das eingebaute SQLite-Modul von Node (`node:sqlite`), kein npm-Paket. Stelle sicher, dass deine Node.js-Version dies unterstuetzt.

---

## Setup / Einrichtung

### 1. Clone the repository / Repository klonen

```bash
git clone https://github.com/<your-username>/photos-mapp.git
cd photos-mapp
```

### 2. Install dependencies / Abhaengigkeiten installieren

```bash
npm install
```

### 3. Generate test images (optional) / Testbilder generieren (optional)

```bash
npm run generate-images
```

This creates 200 JPEG files with Berlin GPS coordinates in `test-images/`.

Erzeugt 200 JPEG-Dateien mit Berliner GPS-Koordinaten in `test-images/`.

### 4. Start development servers / Entwicklungsserver starten

```bash
npm run dev
```

This starts both the backend (port 3000) and the Vite dev server (port 5173) concurrently. Open [http://localhost:5173](http://localhost:5173) in your browser.

Startet Backend (Port 3000) und Vite-Dev-Server (Port 5173) gleichzeitig. Oeffne [http://localhost:5173](http://localhost:5173) im Browser.

### 5. Add photo directories / Foto-Verzeichnisse hinzufuegen

Open the settings panel in the app, add one or more directories containing geotagged JPEGs, and trigger indexing.

Oeffne das Settings-Panel in der App, fuege Verzeichnisse mit geogetaggten JPEGs hinzu und loese die Indexierung aus.

---

## Commands / Kommandos

| Task / Aufgabe | Command / Kommando |
|---|---|
| Dev (Server + Client) | `npm run dev` |
| Dev Server only / nur Server | `npm run dev:server` |
| Dev Client only / nur Client | `npm run dev:client` |
| Run tests / Tests ausfuehren | `npm test` |
| Watch tests / Tests im Watch-Modus | `npm run test:watch` |
| Build | `npm run build` |
| Generate test images / Testbilder | `npm run generate-images` |
| Type check | `npm run typecheck` |

---

## API Endpoints

| Method | Path | Description / Beschreibung |
|---|---|---|
| `GET` | `/api/images?bounds=south,west,north,east` | Images within map bounds / Bilder innerhalb der Kartengrenzen |
| `GET` | `/api/images/:id/full` | Full resolution image / Bild in voller Aufloesung |
| `GET` | `/api/thumbnails/:hash` | Cached 200x200 thumbnail / Gecachtes 200x200 Thumbnail |
| `GET` | `/api/settings/paths` | Configured directory paths / Konfigurierte Verzeichnispfade |
| `POST` | `/api/settings/paths` | Add a path `{path: "..."}` / Pfad hinzufuegen |
| `DELETE` | `/api/settings/paths/:id` | Remove a path / Pfad loeschen |
| `POST` | `/api/index` | Re-index all paths / Alle Pfade neu indexieren |

---

## Project Structure / Projektstruktur

```
photos-mapp/
├── src/
│   ├── server/          # Express backend (app factory, routes, services)
│   └── client/          # Svelte 5 frontend (components, lib, API wrapper)
├── tests/
│   ├── unit/            # Unit tests (db, exif, thumbnail, indexer, layout)
│   ├── integration/     # Route tests with Supertest + in-memory DB
│   └── fixtures/        # Test JPEG fixtures
├── scripts/             # Image generation scripts
├── data/                # SQLite database (gitignored)
├── thumbnails/          # Cached thumbnails (gitignored)
└── test-images/         # Generated test images (gitignored)
```

---

## Architecture / Architektur

- **App Factory Pattern**: `createApp(db, thumbDir)` — each test gets its own in-memory DB. / Jeder Test bekommt eine eigene In-Memory-DB.
- **Svelte 5 Runes**: Uses `$state`, `$derived`, `$effect`, `$props()` — no Svelte 4 store system. / Nutzt Runes statt das Svelte-4-Store-System.
- **Map-Grid Interaction / Karte-Grid-Interaktion**: Marker hover sets `hoveredImageId`, triggering the expand animation in the grid. / Marker-Hover setzt `hoveredImageId` und loest die Expand-Animation im Grid aus.
- **Pull-based Indexing**: Users trigger indexing manually via the settings panel. / Indexierung wird manuell ueber das Settings-Panel ausgeloest.

---

## License / Lizenz

This project is licensed under the [GNU Affero General Public License v3.0](LICENSE).

Dieses Projekt steht unter der [GNU Affero General Public License v3.0](LICENSE).
