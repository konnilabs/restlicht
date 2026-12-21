---
schema: restlicht.api-index.v1
version: "0.2.0"
modules: ["core","browser","assets","geometry","three","xtend","lighting","materials","storage","illumination"]
---

# RESTLICHT Engine · Aurora Borealis

Öffentliche Web-Module für TypeScript. Die Liste unter exports in jedem Dokument enthält die stabilen Namen des jeweiligen Einstiegspunkts. Importpfade beginnen mit `@engine/`. Die Deklarationen stammen aus dem ESM-Build. [Integration und Tests](../README.md) · [Release](../aurora-borealis.md) · [MCP-Ausblick](../stdio-mcp.md)

| Modul | Aufgabe | Exporte |
| --- | --- | ---: |
| [@engine/core](core.md) | Simulation und Lebenszyklus | 6 |
| [@engine/browser](browser.md) | Bildschleife im Browser | 1 |
| [@engine/assets](assets.md) | Gemeinsam genutzte Ressourcen | 4 |
| [@engine/geometry](geometry.md) | Geometrie und Kollision | 5 |
| [@engine/three](three.md) | WebGL-Fläche und GPU-Ressourcen | 5 |
| [@engine/xtend](xtend.md) | XTend und Benutzeroberflächen | 3 |
| [@engine/lighting](lighting.md) | Lichtproben und Qualitätsprofile | 11 |
| [@engine/materials](materials.md) | Oberflächen für Rendering, Audio und Physik | 9 |
| [@engine/storage](storage.md) | Speichern, Laden und Datentransfer | 15 |
| [@engine/illumination](illumination.md) | Lokale Beleuchtung im Three.js-Renderer | 3 |

## Aktualisierung

Nach einer API-Änderung `npm run docs:api` ausführen und die Änderungen prüfen. Die redaktionellen Hinweise stehen in `tools/engine/docs.ts`. Die CI vergleicht den frischen Build mit allen Markdown-Dateien über `npm run docs:check`.
