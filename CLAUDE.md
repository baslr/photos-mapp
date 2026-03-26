# Photos-Mapp

Foto-Karten-App: Oben Leaflet-Karte, unten Foto-Grid im Dachziegel-Stil. Marker-Hover vergroessert Bilder mit Animation.

## Tech-Stack

- **Backend**: Express 5, TypeScript, `node:sqlite` (built-in, kein npm-Paket)
- **Frontend**: Svelte 5 (Runes: `$state`, `$derived`, `$effect`, `$props()`), Vite 8
- **Karte**: Leaflet 1.9 + OpenStreetMap
- **Bildverarbeitung**: sharp 0.34 (Thumbnails + EXIF-Buffer), exif-reader 2 (GPS parsen)
- **Tests**: Vitest 4, Supertest 7 — TDD, 66 Tests
- **Modul-System**: ESM (`"type": "module"`)

## Projekt-Struktur

```
photos-mapp/
├── src/
│   ├── server/
│   │   ├── index.ts                  # Server-Start (Port 3000, DB data/photos.db)
│   │   ├── app.ts                    # Express App-Factory (testbar mit In-Memory-DB)
│   │   ├── db.ts                     # node:sqlite DatabaseSync, Schema, WAL-Modus
│   │   ├── services/
│   │   │   ├── exif.service.ts       # extractGps(filepath) -> {lat,lng} | null
│   │   │   ├── thumbnail.service.ts  # 200x200 cover-crop JPEG, SHA-256-Hash als Dateiname
│   │   │   ├── indexer.service.ts    # Rekursiv Verzeichnisse scannen, GPS + Thumbnail + DB
│   │   │   └── image-query.service.ts# SQL: lat/lng BETWEEN Bounds
│   │   └── routes/
│   │       ├── images.routes.ts      # GET /api/images?bounds= + GET /api/images/:id/full
│   │       ├── thumbnails.routes.ts  # GET /api/thumbnails/:hash
│   │       ├── settings.routes.ts    # GET/POST/DELETE /api/settings/paths
│   │       └── index.routes.ts       # POST /api/index
│   └── client/
│       ├── index.html / main.ts      # Svelte 5 mount() API
│       ├── App.svelte                # Root: Karte oben (50vh), Grid unten (50vh)
│       ├── components/
│       │   ├── MapView.svelte        # Leaflet, CircleMarker, Hover-Events
│       │   ├── PhotoGrid.svelte      # Dachziegel-Stapel + Expand/Collapse-Animation
│       │   ├── PhotoCard.svelte      # Einzelne Thumbnail-Kachel
│       │   └── SettingsPanel.svelte  # Modal: Pfade verwalten, Indexierung ausloesen
│       └── lib/
│           ├── api.ts                # Typisierte Fetch-Wrapper fuer alle Endpoints
│           ├── layout.ts             # Pure Funktionen: computeStackLayout, fitImageInContainer, computeHoverRect
│           └── debounce.ts           # Generisches Debounce
├── tests/
│   ├── unit/                         # db, exif, thumbnail, indexer, image-query, layout
│   ├── integration/                  # Alle Routes mit Supertest + In-Memory-DB
│   └── fixtures/                     # sample-gps.jpg, sample-no-gps.jpg, sample-corrupt.jpg
├── scripts/
│   ├── generate-test-images.ts       # 200 JPEGs mit Berlin-GPS (piexifjs + sharp)
│   ├── generate-fixtures.ts          # 3 Test-Fixtures erzeugen
│   └── verify-exif.ts               # Debug: EXIF aus Testbildern lesen
├── data/photos.db                    # SQLite auf Platte (gitignored)
├── thumbnails/                       # Gecachte 200x200 JPEGs (gitignored)
└── test-images/                      # 200 generierte Testbilder (gitignored)
```

## Kommandos

| Aufgabe | Kommando |
|---|---|
| Dev (Server + Client) | `npm run dev` |
| Dev Server allein | `npm run dev:server` (tsx watch, Port 3000) |
| Dev Client allein | `npm run dev:client` (Vite, Port 5173, Proxy /api -> 3000) |
| Tests | `npm test` |
| Tests Watch | `npm run test:watch` |
| Build | `npm run build` |
| Testbilder generieren | `npm run generate-images` |
| Typecheck | `npm run typecheck` |

## Datenbank-Schema (node:sqlite)

```sql
-- images: GPS-Koordinaten nullable (Bilder ohne GPS werden mit NULL gespeichert)
CREATE TABLE images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filepath TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  lat REAL,
  lng REAL,
  thumbnail_hash TEXT,
  indexed_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX idx_images_coords ON images(lat, lng);

-- settings: Konfigurierte Bildverzeichnis-Pfade
CREATE TABLE settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT NOT NULL UNIQUE
);
```

## API Endpoints

| Methode | Pfad | Beschreibung |
|---|---|---|
| `GET` | `/api/images?bounds=south,west,north,east` | Bilder innerhalb der Kartengrenze |
| `GET` | `/api/images/:id/full` | Original-Bild in voller Aufloesung |
| `GET` | `/api/thumbnails/:hash` | Gecachtes 200x200 Thumbnail |
| `GET` | `/api/settings/paths` | Konfigurierte Verzeichnispfade |
| `POST` | `/api/settings/paths` | Pfad hinzufuegen `{path: "..."}` |
| `DELETE` | `/api/settings/paths/:id` | Pfad loeschen |
| `POST` | `/api/index` | Alle Pfade neu indexieren |

## Layout-System (src/client/lib/layout.ts)

Drei pure, unit-getestete Funktionen:

- **`computeStackLayout(count, containerW, containerH)`**: Berechnet optimale Spaltenanzahl und Kachelgroesse fuer Dachziegel-Stapel (50% vertikaler Overlap). Maximiert Kachelgroesse.
- **`fitImageInContainer(imgW, imgH, containerW, containerH)`**: Classic "contain"-Fitting mit Zentrierung.
- **`computeHoverRect(tileCenterX, containerW, containerH)`**: Position des expandierten Hover-Bildes — quadratisch, volle Container-Hoehe, horizontal auf Kachel-X zentriert, am Rand geclampt.

## Animations-System (PhotoGrid.svelte)

CSS-Keyframe-Animationen mit dynamischen CSS Custom Properties:

- **Expand** (`expandFromTile`): Kachel-Position -> Lift um Overlap nach oben (frei vom Dachziegel) -> Volle Container-Hoehe
- **Collapse** (`collapseToTile`): Umgekehrt — gross -> Lift-Position -> zurueck in den Stapel
- Bei Hover wird sofort das Thumbnail gross gezeigt, dann faded das Full-Res-Bild darueber ein

## Architektur-Hinweise

- **App-Factory-Pattern**: `createApp(db, thumbDir)` — jeder Test bekommt eigene In-Memory-DB
- **Svelte 5 Runes**: `$state`, `$derived`, `$effect`, `$props()` — kein Svelte-4-Store-System
- **Svelte 5 mount**: `mount(App, {target})` statt `new App({target})`
- **Express 5**: Neuere API als Express 4
- **Thumbnail-Hash**: SHA-256 des Dateipfads (nicht Inhalt), erste 16 Hex-Zeichen
- **Karte <-> Grid Interaktion**: Marker-Hover setzt `hoveredImageId`, loest Expand-Animation aus
- **Indexierung ist Pull-basiert**: User loest ueber Settings-Panel "Neu indexieren" aus
- **Deutsche UI**: Alle User-sichtbaren Strings auf Deutsch
