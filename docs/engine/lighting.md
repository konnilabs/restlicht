---
schema: restlicht.guide.v1
version: "0.2.0"
id: "lighting"
module: "@engine/lighting"
source: "engine/lighting/index.ts"
adapter: "@engine/illumination"
build: "npm run lighting:bake"
check: "npm run lighting:bake -- --check"
tests: ["tests/lighting-bake.test.ts", "tests/airport-light.test.ts", "tests/world.test.ts"]
format: "RLP1"
units: { position: m, color: linear-rgb, time: ms }
---

# Lichtproben und Qualitätsstufen

In Office 01 beleuchten zwei Panels den Fensterarbeitsplatz. Schaltet man die nähere Leuchte aus, muss ihr Licht zugleich von Tisch, Keramiktasse und Teppich verschwinden. Das Fenster und das zweite Panel tragen weiterhin zur Beleuchtung bei. Deshalb berechnet die Engine das indirekte Licht fester Quellen vorab und behandelt den schaltbaren Anteil gesondert.

[API und Signaturen](api/lighting.md) · [Lokale Schatten und Glanz](api/illumination.md) · [Quellcode](../../engine/lighting/index.ts) · [Tests](../../tests/lighting-bake.test.ts)

## Einbindung in ein Spiel

`@engine/lighting` ist unabhängig von Three.js. Das Modul kodiert und liest räumliche Lichtproben, prüft Sichtlinien und liefert Qualitätsprofile. Eine Spielanwendung legt Raumgeometrie, Bildgestaltung und Leuchten fest. Der optionale Adapter `@engine/illumination` ergänzt die lokale Beleuchtung in Three.js.

1. Im Build für jede Karte ein unveränderliches `ProbeLayout` festlegen. Der Ursprung liegt in der unteren Ecke des Raums. X und Z bilden die Bodenebene, Y zeigt nach oben.
2. Pro Zelle einen linearen RGB-Wert für das indirekte Licht berechnen. Die Probe liegt mittig zwischen den Zellgrenzen. `encodeProbes` liefert die Bytes für eine Karte.
3. Beim Laden der Karte die Bytes mit `new ProbeField(layout, revision, bytes)` dekodieren. Das Layout und die Revision müssen denen im Build entsprechen.
4. `sample` mit der Weltposition und einem wiederverwendbaren Farbobjekt aufrufen. Das Ergebnis zur Grundbeleuchtung addieren. Die eigentliche Oberflächenfarbe fließt erst beim Schattieren der empfangenden Fläche ein.

```ts
import { encodeProbes, ProbeField, type ProbeLayout } from '@engine/lighting'

const layout: ProbeLayout = {
  width: 4, height: 3, depth: 2,
  nx: 2, ny: 1, nz: 1,
  barriers: [{ x: 2, z: 1, w: 0.2, d: 2, bottom: 0 }]
}

// Im Build liegen zwei benachbarte Räume mit verschiedenen Lichtfarben vor.
const light = new Float32Array([0.3, 0.1, 0.03, 0.03, 0.12, 0.32])
const bytes = encodeProbes(layout, 'raum-v1', light)

// Zur Laufzeit steht die Probe links der Wand nur unter warmem Licht.
const field = new ProbeField(layout, 'raum-v1', bytes)
const rgb = { r: 0, g: 0, b: 0 }
if (field.sample(1.85, 1.5, 1, rgb)) console.log(rgb)
```

## Datenvertrag und Sichtbarkeit

| Element | Vertrag |
| --- | --- |
| `ProbeLayout` | Positive, endliche Ausdehnungen `width`, `height` und `depth` in Metern. `nx`, `ny` und `nz` sind positive ganze Zellzahlen. Nach dem Aufbau das Layout und seine Hindernisse unverändert lassen. |
| `LightBarrier` | `x` und `z` sind die Mitte eines achsparallelen Rechtecks. `w` und `d` sind seine volle Breite und Tiefe. Die Sperre reicht von `bottom` bis zur Decke. Eine Wand beginnt bei 0, ein Türsturz an der lichten Durchgangshöhe. |
| `lightVisible(barriers, x, y, z, tx, ty, tz)` | Prüft das gesamte Segment einschließlich der Dicke des Sturzes. Eine bis zu 2 mm breite Toleranz vermeidet, dass sich eine Wandfläche selbst verdeckt. Glas ohne sichtbare Abschattung bleibt außerhalb der Liste. |
| `encodeProbes(grid, revision, values)` | Erwartet `Float32Array` mit `3 × nx × ny × nz` endlichen, nichtnegativen Werten. Pro Probe folgen R, G und B. X läuft am schnellsten, danach Z, zuletzt Y. Werte über 2 sättigen. |
| `revision` | Anwendungsspezifische Zeichenkette. Sie muss sich bei einer Änderung der Lichtquellen, Albedowerte oder des Berechnungsverfahrens ändern. Geometrie, Raster und Sperren berücksichtigt der Encoder zusätzlich. |
| `ProbeField.sample(x, y, z, out)` | Interpoliert bis zu acht sichtbare Proben in linearem RGB. Gesperrte Proben erhalten kein Gewicht, die verbleibenden Gewichte werden normiert. Das Ziel `Irradiance` wird überschrieben. Ohne Abdeckung gibt die Methode `false` zurück und setzt alle Kanäle auf null. |

Das Binärformat `RLP1` verwendet zwölf Byte für den Kopf. Die ersten vier Byte sind `52 4c 50 01` in Hexadezimaldarstellung. Zwei vorzeichenlose 32-Bit-Werte in Big-Endian-Reihenfolge prüfen die Eingaben und die Nutzdaten. Jede Probe kostet anschließend drei Byte. Ein Kanal speichert `round(255 × sqrt(min(1, Licht / 2)))`. Die Dekodierung vor der Interpolation verbessert die Abstufung in dunklen Fluren. Die Prüfsummen erkennen alte oder beschädigte Lichtdaten. Für die Integrität der installierten Spieldateien sorgt der [PWA-Build](../../tools/precache.mjs).

## Berechnung in RESTLICHT

Der [Build](../../tools/lighting/bake.ts) arbeitet in zwei Schritten. Zuerst fällt Licht von Lampen und Fenstern auf kleine Flächenelemente der Böden, Decken und Wände. Zwei Abtastpunkte verteilen die Leistung länglicher Leuchten. Eine Wand kann dadurch nur ein Ende eines Lichtbands abschatten. Nahe Wandleuchten in Tunnels benötigen feinere Elemente als Deckenleuchten in der Halle.

Danach sammelt jede Probe Licht von den sichtbaren Flächenelementen. Die Gewichtung berücksichtigt lineare Albedo, projizierte Fläche, Abstand und Abschattung. Die Prüfung von Wänden und Stürzen erfolgt auf beiden Teilstrecken und erneut bei der Interpolation zur Laufzeit. Das Verfahren nähert eine diffuse Reflexion an. Möbel werfen in dieser Berechnung kein indirektes Licht zurück. Direkte Schatten, Glanz und Spiegelungen werden separat behandelt.

| Karte | Horizontales Raster | Höhenlagen |
| --- | ---: | ---: |
| Office und Tunnels, Kampagne | 1,5 m | 3 |
| Airport, Kampagne | 2 m | 4 |
| Integrierte Klassiker | 1 m | 3 im Office und in Tunnels, 4 im Airport |

Die zwölf Karten von Aurora Borealis benötigen zusammen 248.274 Byte vor Kompression. Das größte Feld enthält 13.680 Proben und benötigt nach der Dekodierung 164.160 Byte für RGB-Werte. Hinzu kommen die Sichtbarkeitsindizes. Die PWA hält die Dateien offline bereit. Die Spielinstanz dekodiert beim Start einer Karte nur das zugehörige Feld.

### Quellen und Versionswechsel

- [Leuchtenmaße](../../src/lighting.json) geben Rohrlänge und -abstand sowie die Länge und Höhe der Lichtbänder in Metern an. Das [gemeinsame Leuchtenmodell](../../src/classicLamps.ts) hält die Positionen der integrierten Klassiker für Renderer und Build zusammen.
- [Materialprofile](../../src/materials.json) liefern die diffuse Albedo. Die [Eingaben](../../src/lightingBake.ts) schließen Glas aus den Sperren aus und berücksichtigen niedrige Decken sowie die Öffnungshöhe an Portalen.
- `switchablePanel` markiert in `office-01` den Montagepunkt `28/light/0/1.5`. Im Office-Klassiker ist die Leuchte vor dem Kopierraum schaltbar. Beide Quellen bleiben außerhalb der indirekten Berechnung. Ihr direkter Beitrag wird an den aktuellen Schaltwert gekoppelt.
- [Die Laufzeit](../../src/light.ts) wertet Proben zusammen mit der Grundbeleuchtung aus. [Instanzgradienten](../../src/incident.ts) übernehmen den örtlichen Lichtverlauf für Blender-Modelle. Die Originalgeometrie im Modellcache bleibt dabei unverändert.
- Bei einer Änderung des Verfahrens den Wert `solver` in `bakeInputs` erhöhen. Eine reine Lichtänderung verändert keine Bestzeitenschlüssel. Der Levelgenerator und der Löser unter `tools/lighting` bleiben im Build.

## Qualitätswahl

`qualities` listet die Werte von `Quality` in aufsteigender Reihenfolge. `profiles` enthält die Grenzen pro Stufe. Die Werte für Schatten und Spiegelungen sind Auflösungsbudgets in Pixeln.

| Stufe | Renderfaktor | Schatten | Spiegelung | HDR-Samples | Bloom |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sparsam | 0,73 | 0 | 320 | 0 | 0 |
| Hoch | 1 | 1.024 | 768 | 2 | 0,27 |
| Ultra | 1 | 2.048 | 1.280 | 4 | 0,32 |

`effectiveQuality(preference, hdr, maxTextureSize)` wählt für Ultra bei fehlendem HDR-Ziel oder einer maximalen Texturgröße unter 2.048 die Stufe Hoch. Die gespeicherte Präferenz bleibt erhalten. `renderScale(quality, w, h, dpr)` nimmt die wirksame Stufe, positive CSS-Abmessungen und die Pixeldichte des Geräts entgegen. Es begrenzt die Pixeldichte und das Gesamtbudget der Bildfläche vor Anwendung des Renderfaktors. Audio und Spielbewegung bleiben stufenunabhängig.

## Build, Prüfung und Fehlerbehandlung

```sh
npm run lighting:bake
npm run lighting:bake -- --check
node_modules/.bin/vitest run tests/lighting-bake.test.ts tests/airport-light.test.ts tests/world.test.ts
```

`npm run dev` und `npm run build` erzeugen die Dateien unter `public/lighting/<Karten-ID>.rlp`. Für eingebaute Klassiker lautet die ID beispielsweise `classic-office`. Nach Änderungen während eines laufenden Entwicklungsservers die Daten erneut erzeugen und die Seite neu laden. `--check` berechnet die Daten nochmals und schlägt bei einer fehlenden oder abweichenden Datei fehl. Die Tests erzeugen ihre Prüfdaten direkt im Arbeitsspeicher.

Ein falsches Format, veraltete Eingaben oder abweichende Nutzdaten lösen beim Anlegen eines `ProbeField` einen Fehler aus. `loadLightingBake(level, signal)` protokolliert Lade- und Formatfehler als Warnung und lässt die Szene mit ihrer Grundbeleuchtung starten. Ein abgebrochener Ladevorgang verwirft das Ergebnis und propagiert den Abbruch. `lightingBake(level)` findet nur das bereits geladene Feld desselben Levelobjekts. Sobald die Anwendung die letzte Referenz auf ein Level freigibt, kann der Speicher des zugehörigen Felds wiederverwendet werden.
