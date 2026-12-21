---
id: engine.materials
title: Materialprofile und Oberflächenabfrage
status: implemented
module: "@engine/materials"
schema: restlicht.guide.v1
version: "0.2.0"
catalog_version: 1
source: engine/materials/index.ts
catalog: src/materials.json
tests:
  - tests/materials.test.ts
  - tests/footsteps.test.ts
  - tests/materials-browser.mjs
---

# Materialprofile und Oberflächenabfrage

[Generierte Signaturen](api/materials.md) · [API-Verzeichnis](api/README.md)

Das Modul [`@engine/materials`](../../engine/materials/index.ts) liefert unveränderliche Profile für Grafik, Ton und spätere Physiksysteme. Es benötigt weder DOM noch Three.js oder ein Audiogerät. Die Engine wertet Material-IDs und räumliche Masken aus. Das Spiel liefert den Katalog und legt die Lage der Oberflächen fest.

## Beispiel für ein eigenes Spiel

```ts
import { defineMaterials, surfaceQuery } from '@engine/materials'

const materials = defineMaterials({
  version: 1,
  profiles: {
    stone: {
      light: { albedo: 0.3, roughness: 0.78, metalness: 0, reflectance: 0.14 },
      step: { attackMs: 4, grain: 0.6, brush: 0.5, peak: 0.7, ringHz: 0, splash: 0 },
      physics: { friction: 0.7, restitution: 0.2 },
    },
    grate: {
      light: { albedo: 0.12, roughness: 0.5, metalness: 0.42, reflectance: 0.58 },
      step: { attackMs: 1.8, grain: 0.88, brush: 0.15, peak: 0.76, ringHz: 434, splash: 0 },
    },
  },
})

const at = surfaceQuery(materials.stone, [
  { surface: materials.grate, contains: (x, z) => Math.abs(x - 2) <= 0.5 && Math.abs(z - 3) <= 0.25 },
])
const hit = at(2, 3)
// hit.id === 'grate', hit.step?.ringHz === 434, hit.physics === undefined
```

## API-Vertrag

| Export | Eingabe oder Bedeutung | Ergebnis |
| --- | --- | --- |
| `defineMaterials<Id>()` | `{ version: 1, profiles: Record<Id, MaterialProfile> }` | Geprüfter, eingefrorener `MaterialCatalog<Id>` mit direktem Zugriff wie `materials.stone` |
| `MaterialCatalog<Id>` | Stabile Profilnamen als Schlüssel | Jedem Schlüssel ist eine `Surface` mit derselben ID zugeordnet |
| `MaterialProfile` | Pflichtfeld `light`, optionale Felder `step` und `physics` | Rendererunabhängiger Datensatz |
| `Surface<Id>` | Profil mit einer schreibgeschützten `id` | Identisches Objekt bei jeder Abfrage derselben Oberfläche |
| `SurfaceLayer<Id>` | `surface` und `contains(x, z)` | Lokale Überlagerung mit boolescher Maske |
| `surfaceQuery(base, layers?)` | Basisprofil und geordnete Schichten von unten nach oben | Funktion `(x, z) => Surface`. Die oberste passende Schicht gewinnt. Andernfalls gilt das Basisprofil. |

Die Koordinaten beziehen sich auf die horizontale XZ-Ebene. RESTLICHT verwendet Meter. Die Abfrage übernimmt die Schichtreihenfolge beim Anlegen und wertet die Masken bei jedem Aufruf aus. Eigene Masken sollten ohne Seiteneffekte arbeiten und auf Grafikeinstellungen verzichten.

## Schema der Profile

Alle Werte müssen endliche Zahlen sein. Ein optionaler Abschnitt muss, falls vorhanden, vollständig sein. Grenzen sind einschließlich beider Endpunkte angegeben.

| Typ | Feld | Bereich und Einheit | Verwendung |
| --- | --- | --- | --- |
| `SurfaceLight` | `albedo` | 0–1, linear | Diffuser Rückstrahlanteil für die Lichtberechnung |
| `SurfaceLight` | `roughness` | 0–1 | Von glatt bis rau |
| `SurfaceLight` | `metalness` | 0–1 | Metallanteil |
| `SurfaceLight` | `reflectance` | 0–1 | Stärke der lokalen Reflexion |
| `StepProfile` | `attackMs` | 0,1–100 ms | Anstieg des Fersenimpulses |
| `StepProfile` | `grain`, `brush`, `peak` | jeweils 0–1 | Körnung, Sohlenabrieb und Spitzenpegel |
| `StepProfile` | `ringHz` | 0–4000 Hz | Metallresonanz, 0 deaktiviert sie |
| `StepProfile` | `splash` | 0–1 | Spritzwasseranteil, 0 deaktiviert ihn |
| `ContactPhysics` | `friction`, `restitution` | jeweils 0–1 | Vorbereitete Reibung und Rückprallstärke |

`defineMaterials` wirft bei ungültigen Werten, unbekannten Feldern, falscher Version oder leerem Katalog synchron einen Fehler. IDs folgen `^[A-Za-z][A-Za-z0-9._-]*$`. Beim Laden einer ID aus fremden Daten zuerst mit `Object.hasOwn(catalog, id)` prüfen, ob der Schlüssel vorhanden ist. Eine spätere Änderung des Eingabeobjekts verändert den geprüften Katalog nicht.

## Integration in RESTLICHT

1. Im [JSON-Katalog](../../src/materials.json) ein Profil ergänzen. Ein neues Material benötigt eine eigene stabile ID. `version` bezeichnet das Datenformat. Die [Lichtberechnung beim Build](../../tools/lighting/cli.ts) prüft den Katalog erneut.
2. In [materials.ts](../../src/materials.ts) die Zuordnung pflegen. `floorFinish` verbindet beide Leveltypen und den Ton. `finishProfile` liefert die Flächeneigenschaften. `modelProfile` löst bekannte GLB-Slots über `materialSlots` auf. Unbekannte Slots behalten ihre im Modell hinterlegten Werte.
3. Begehbare Flächen benötigen ein Schrittprofil. `floorSounds` nennt alle beim Eintritt vorzubereitenden Varianten. `surfaceAt(level, x, z)` liefert das Profil für den tatsächlichen Kontaktpunkt. [footsteps.ts](../../src/footsteps.ts) berechnet fünf Varianten pro Schrittprofil und Audiokontext. Die entfernten Schritte in [audio.ts](../../src/audio.ts) bleiben Teil der Hintergrundkulisse.
4. Eine zusätzliche Überlagerung bekommt eine Maske und die entsprechende sichtbare Geometrie oder Schattierung. Im Tunnels-Klassiker liegt der Rost über dem Wasserfilm und dieser über dem Beton. [standingWater.ts](../../src/standingWater.ts) beschreibt die Kontur für CPU und GLSL. [puddles.ts](../../src/puddles.ts) verwendet dieselbe Schichtabfrage für Schrittwellen. Die Kampagnenkarten besitzen dort keine Pfütze.
5. Die Simulation nutzt die vorbereiteten Physikwerte in 0.2 noch nicht. Änderungen an Reibung und Rückprall beeinflussen daher weder Laufwege noch Rekorde.

## Prüfung

```sh
npm run typecheck
npm run lighting:bake
npx vitest run tests/materials.test.ts tests/footsteps.test.ts tests/puddles.test.ts
node tests/materials-browser.mjs
```

Der letzte Test benötigt Playwright-Chromium mit WebGL2. Er vergleicht 65 536 Abtastpunkte der CPU- und GPU-Masken vor der Kantenglättung und prüft die Überdeckung durch Metall. Für Rundungsunterschiede an der Wasserlinie sind weniger als 0,3 % abweichende Punkte zulässig.
