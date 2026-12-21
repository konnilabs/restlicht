---
schema: restlicht.release.v1
id: aurora-borealis
status: local-validation
engine_version: "0.2.0"
lighting_version: "2.0"
game_version: "1.0.0"
platform: web
language: TypeScript
graphics: WebGL2
entry: api/README.md
manifest: ../../engine/release.json
added_modules: ["@engine/lighting", "@engine/illumination", "@engine/materials", "@engine/storage"]
guides: ["lighting.md", "materials.md", "storage.md"]
measurements: ["aurora/referenz.json", "aurora/messung.json"]
baseline: "a5ad857"
pending: ["physical-mobile-validation"]
roadmap: ["stdio-mcp.md"]
---

# RESTLICHT Engine 0.2 „Aurora Borealis“

Aurora Borealis erweitert die Web-Engine um vier TypeScript-Module. Das Labyrinthspiel verwendet sie auf allen neun Kampagnenkarten und den drei integrierten Klassikern. Die alte eigenständige Fassung bleibt als Artefakt erhalten. Die [Engine-Version](../../engine/release.json), die Version des Spiels, die Kartenrevisionen und das Speicherformat werden unabhängig verwaltet.

[Installation](README.md) · [API-Verzeichnis](api/README.md) · [Lichtberechnung](lighting.md) · [Materialien](materials.md) · [Spielstände](storage.md)

## Den Unterschied im Office sehen

In **Office 01 „Spätschicht“** stehen in Raum 28 zwei Schreibtische am Fenster. Unter **Einstellungen** die Grafikstufe Hoch und den Entwicklermodus wählen. Am Arbeitsplatz **L** drücken. Das warme Licht des näheren Deckenpanels verschwindet von der Wand, der Tischplatte, den Tassen und dem Teppich. Das kühle Licht des Fensters und die zweite Leuchte bleiben sichtbar. Ein weiterer Tastendruck schaltet das Panel wieder ein.

| [Vor dem Update](aurora/office-vorher.jpg) | [Aurora mit Panel](aurora/office-an.jpg) | [Aurora ohne Panel](aurora/office-aus.jpg) |
| --- | --- | --- |
| ![Arbeitsplatz vor dem Update](aurora/office-vorher.jpg) | ![Licht und Schatten der vorderen Leuchte](aurora/office-an.jpg) | ![Verbleibendes Fensterlicht und zweite Leuchte](aurora/office-aus.jpg) |

Alle drei Aufnahmen zeigen dieselbe Kameraposition auf Hoch bei 1.280 × 720 Pixeln und 58° vertikalem Sichtfeld. In [Ultra](aurora/office-ultra.jpg) lassen sich insbesondere die Konturen der Schatten unter den Stühlen und hinter den Monitoren vergleichen. **F** schaltet in Hoch und Ultra ein bewegliches Prüflicht ein. **I** zeigt die wirksame Qualität und Messwerte, **K** startet die Kamerafahrt. L und F sind Tastaturfunktionen im Entwicklermodus.

| [Airport 03 · Morgenlicht auf Terrazzo](aurora/airport.jpg) | [Tunnels · Wasserfilm am Ablaufrost](aurora/tunnels.jpg) |
| --- | --- |
| ![Fensterfront und Bodenreflexion](aurora/airport.jpg) | ![Beton, Wasser und Metall im Tunnel](aurora/tunnels.jpg) |

## Was die Engine übernimmt

| Einstieg | Aufgabe der Engine | Aufgabe des Spiels |
| --- | --- | --- |
| [@engine/lighting](api/lighting.md) | Lichtproben kodieren und abfragen, Sichtlinien prüfen, Grafikprofil bestimmen | Positionen, Abmessungen, Albedo und Lichtquellen für den Build liefern |
| [@engine/illumination](api/illumination.md) | Three.js-Materialien mit lokalen Schatten, Glanz und optionaler Lichtstreuung ergänzen | Geeignete Leuchte auswählen, sichtbare Schattenwerfer und Kamera aktualisieren |
| [@engine/materials](api/materials.md) | Profile prüfen und überlagerte Oberflächen am Auftrittspunkt auflösen | GLB-Materialien zuordnen und den Schrittklang aus dem Profil erzeugen |
| [@engine/storage](api/storage.md) | Daten prüfen, atomar lesen und schreiben, versionierte Dateien kodieren | Rekordschlüssel, Übernahmeregeln, Vorschau und Bestätigung definieren |

### Licht und Qualität

Der [Build](../../tools/lighting/bake.ts) berechnet eine diffuse Reflexion an Wänden, Böden und Decken. Das gemeinsame Raster benötigt für alle zwölf Karten 248.274 Byte vor Kompression. Die Architektur und die instanzierten Blender-Modelle lesen daraus örtliche Lichtwerte. Möbel erhalten zusätzlich einen räumlichen Helligkeitsverlauf. Die Modelle teilen weiterhin ihre Geometrie. Wenn die Sichtbarkeitsprüfung Instanzen ausblendet, ordnet sie die Lichtwerte in derselben Reihenfolge neu an.

Für den Pilotraum fiel die Wahl auf Lichtproben und die bestehende direkte Flächenbeleuchtung. Damit bleiben Lichtdaten klein und das Panel lässt sich separat steuern. Die indirekte Berechnung erfasst keine Lichtreflexion von Möbeln. Für feinere lokale Details dient eine einzelne Schattenkarte. Die direkt sichtbare Leuchte, ihr Lichtanteil und die Schatten reagieren gemeinsam auf das Umschalten. Der Build schließt die schaltbare Quelle aus dem festen Anteil aus.

1. Pro Szene eine `LocalIllumination` anlegen. Vor dem ersten Zeichnen `bind(material, finish, pbr)` aufrufen. Bei `MeshStandardMaterial` ist `pbr` wahr. Für deckende Schattenwerfer `cast(mesh)` aufrufen. Dafür bleibt die Three.js-Ebene 29 reserviert.
2. Nach dem Sichtbarkeitstest und vor dem Spiegelbild `update(renderer, scene, size, emitter, eye, revision, intensity)` aufrufen. Alle Positionen und Reichweiten verwenden Meter. Für eine feste Leuchte bleibt `eye` leer. Eine Kamera aktiviert stattdessen den Prüflichtkegel. Eine geänderte Auswahl oder Position von Schattenwerfern erfordert eine neue `revision`.
3. Ein unveränderter Schattenwurf verwendet das vorige Ergebnis. Die Eigenschaft `generation` signalisiert, wann die Spiegelung neu gezeichnet werden muss. Größe null gibt das Schattenziel frei. Beim Szenenwechsel `dispose()` aufrufen. [Beispiel im Spiel](../../src/kit.ts) und [Tests zur Lebensdauer](../../tests/illumination.test.ts).

**Sparsam** reduziert die Bildauflösung und verwendet die vorberechnete Beleuchtung ohne lokalen Schattenpass. **Hoch** ergänzt eine Schattenkarte mit 1.024 Pixeln Kantenlänge und fünf Tiefenabfragen je beleuchtetem Bildpunkt. **Ultra** verwendet 2.048 Pixel, 13 Abfragen, feinere Wasserspiegelungen und sechs Abtastungen für lokale Lichtstreuung. Unterstützt die GPU das benötigte HDR-Ziel oder die Texturgröße für Ultra nicht, verwendet der Renderer Hoch und behält die gespeicherte Präferenz. Die [Profilgrenzen](lighting.md#qualitätswahl) gelten für die Darstellung. Ein Wechsel lässt den Lauf aktiv.

### Materialien und Schritte

[Der Materialkatalog](../../src/materials.json) enthält optische und akustische Werte. Die [TypeScript-Zuordnung](../../src/materials.ts) verbindet die Profile mit Bodenarten und ausgewählten Materialnamen der Blender-Modelle. Weitere GLB-Materialien behalten die Werte aus Blender. Auf der Tunnels-Klassikerkarte hat der Metallrost Vorrang vor Wasser und Wasser Vorrang vor Beton. Nur diese Karte enthält die überlagerten Ablaufroste und Wasserflächen. Die Qualitätsstufe beeinflusst den Klang nicht. Die Physik kann das Ergebnis abfragen. Geschwindigkeit und Bremsweg bleiben unverändert.

Der [Maskentest](../../tests/materials-browser.mjs) verglich 65.536 Punkte im Browser zwischen Shader und TypeScript. Sieben Punkte an der Schwelle ergaben durch unterschiedliche numerische Genauigkeit eine andere Zuordnung. Der Test lässt einen kleinen Toleranzbereich zu. Die Metallflächen haben in beiden Abfragen Vorrang.

### Spielstände und Migration

Beim ersten Start unter derselben Adresse und im selben Browserprofil übernimmt RESTLICHT Bestzeiten und Einstellungen aus dem bisherigen lokalen Speicher in IndexedDB. Die Kartenrevision bleibt Teil des Schlüssels. Für eine andere Adresse, ein anderes Profil oder einen anderen Rechner unter **Einstellungen → Spieldaten** exportieren und die JSON-Datei am Ziel importieren. Die Vorschau zeigt neue, schnellere und übersprungene Einträge. Einstellungen lassen sich separat übernehmen. Eine laufende Partie ist kein Bestandteil der Datei.

[GameStorage](../../engine/storage/stm.ts) stellt unter anderem `load`, `save` und `patch` bereit. [DatabaseManager](../../engine/storage/dbm.ts) führt zusammengehörige Änderungen in einer Transaktion aus. Bei konkurrierenden Zeiten bleibt das Minimum erhalten. Ein Versionskonflikt für Einstellungen erfordert eine neue Vorschau. Die Engine setzt keine eigene globale Obergrenze für parallele Aufträge. Der Adapter bestimmt die Isolation. Die Web-App nutzt IndexedDB. Eine simulierte Host-Brücke prüft die transportierbare Schnittstelle für spätere Adapter. PostgreSQL, Electron und CEF sind mögliche Erweiterungen.

## Dokumentation für Entwickler und Agenten

Beim [API-Index](api/README.md) beginnen. Der YAML-Kopf enthält das Schema `restlicht.api-index.v1`, die Engine-Version und eine Liste der Module. Für jedes Modul führt `api/<name>.md` zum Schema `restlicht.module.v1` mit Importpfad, Quellpfad und exportierten Namen. Unter **Beispiel** steht ein typgeprüfter Aufruf, unter **Öffentliche Signaturen** die Deklaration aus dem Build. Der Build legt die Laufzeitversion in `dist-engine/release.json` ab.

Bei einer API-Änderung den Kommentar am TypeScript-Export und gegebenenfalls das Beispiel in [docs.ts](../../tools/engine/docs.ts) anpassen. Dann `npm run docs:api` ausführen und die erzeugten Markdown-Dateien mit der Änderung übernehmen. Die CI vergleicht alle zehn Referenzen mit dem frischen Build und prüft die Beispiele gegen dessen Deklarationen. Der [Entwurf für den lokalen stdio-MCP-Server](stdio-mcp.md) nutzt diese Dateien als Quelle. Der Server ist als spätere Erweiterung der Entwicklungsumgebung vorgesehen.

## Messung und Reproduktion

[Referenz vor Aurora](aurora/referenz.json) · [Messwerte für Aurora](aurora/messung.json) · [Messprogramm](../../tools/lighting/acceptance.mjs)

Chromium 161.0.8219.4 mit ANGLE/Metal auf Apple M4, Fenster 1.280 × 720. Je Karte startet eine eigene lokale Vite-Testszene mit Hoch. Danach folgen die verfügbaren Qualitätsstufen in derselben Szene. Nach dem Aufwärmen wurden 60 Bildabstände über `requestAnimationFrame` erfasst. In Office 01 fährt die Kamera zum Tisch, auf den übrigen Karten schwenkt sie am Startpunkt. Der Zeitwert enthält die Synchronisation mit der Bildausgabe. Er misst die Bildfolge im Browser und erlaubt keine Aussage über die verbleibende GPU-Leistung.

| Stand | Läufe | Median der Bildabstände | Größtes 95. Perzentil je Lauf | Median des belegten JS-Heaps |
| --- | ---: | ---: | ---: | ---: |
| Vorher · Sparsam | 12 | 16,7 ms | 16,8 ms | 15,2 MiB |
| Vorher · Hoch | 12 | 16,7 ms | 16,8 ms | 16,5 MiB |
| Aurora · Sparsam | 12 | 16,7 ms | 16,8 ms | 16,7 MiB |
| Aurora · Hoch | 12 | 16,7 ms | 16,8 ms | 17,5 MiB |
| Aurora · Ultra | 12 | 16,7 ms | 16,8 ms | 19,9 MiB |

Der Median von der Seitennavigation bis zur gezeichneten Testszene stieg von 531 auf 609,5 ms. `sceneReadyMs` wird pro Karte einmal gemessen und für alle Stufen derselben Karte wiederholt. Der Wert enthält lokale Entwicklungsmodule und Shaderaufbau. `jsHeapBytes` ist eine Momentaufnahme nach der Fahrt. Die automatische Speicherbereinigung beeinflusst den Wert. Texturen und Geometrien werden gezählt. GPU-Speicher in Byte und thermische Dauerlast wurden nicht gemessen. `shadows` bezeichnet den Änderungszähler der lokalen Beleuchtung, auch beim Abschalten.

Das Desktop-Ziel von etwa 60 Bildern pro Sekunde wurde im kurzen Lauf erreicht. Ein Test auf physischen Mobilgeräten für das 30-FPS-Ziel von Sparsam steht aus. Die emulierte Touch-Ansicht im PWA-Test prüft die Bedienelemente.

Die lokalen Prüfungen umfassten 320 Vitest-Tests, zwei SDK-Tests, die Builds für Engine, RESTLICHT und beide Farbflug-Varianten sowie den Docker-Build. Chromium und WebKit öffneten alle zwölf Karten nach einem Offline-Neustart. Die zwölf automatisierten Zielläufe in Chromium ergaben dieselben angezeigten Zeiten wie die Referenz. Beim Wechsel der PWA vom vorherigen Produktionsbuild zu Aurora übernahm Chromium die Bestzeit und die Einstellungen und öffnete Office 01 ohne Netzverbindung.

Nach der [Einrichtung](README.md#bauen-und-starten) und Installation von Playwright Chromium im Projektstamm ausführen.

```sh
npm test
npm run build:all
npm run docs:check
npm run lighting:bake -- --check
npm run test:lighting -- --all
node tests/materials-browser.mjs
npm run test:storage
npm run test:routes
```

Der kurze Lichttest ohne `--all` prüft die Wirkung des Panels in drei Bildbereichen und das bewegliche Licht. Der vollständige Lauf legt Bilder und `report.json` unter `.tmp/aurora/measure` ab. Für einen Vergleich die Engine-Version aus Commit `a5ad857` separat über Vite starten und `AURORA_BASELINE_URL=http://127.0.0.1:5318/ npm run test:lighting -- --all` mit ihrem tatsächlichen Port ausführen. Die Referenz landet in `.tmp/aurora/reference`.

Für den Update-Test einen separaten Produktionsbuild der bisherigen Engine-Version bereithalten. `npm run test:upgrade -- /pfad/zum/vorigen/dist` startet beide Builds nacheinander unter derselben lokalen Adresse in einem isolierten Browserprofil. Der Test wartet, bis der neue Service Worker aktiv und der alte Cache entfernt ist. Dann öffnet er Office 01 offline, prüft alle zwölf Lichtdateien sowie die übernommenen Einstellungen und eine Bestzeit. Die normale CI benötigt nur den aktuellen Build und prüft dessen Offline-Neustart. Die vollständigen Zielläufe vergleichen alle zwölf Karten mit den bisherigen Zeiten.
