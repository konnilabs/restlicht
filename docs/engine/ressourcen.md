# Phase 2a · THREE.js, Szenen und Assets

## Zuständigkeiten

- [ThreeSurface](../../engine/three/index.ts) bindet eine vorhandene Canvas an genau einen Renderer, berechnet die Puffergröße aus dem vom Spiel gelieferten Maßstab und meldet das Resize-Ereignis beim Abbau wieder ab. Die Anwendung liefert Frames. Die Hilfsfunktionen `collectResources` und `disposeTree` erfassen Geometrien, Materialien, Instanzen und Texturen einschließlich direkter Textur-Uniforms. Besitz fremder Ressourcen lässt sich beim Freigeben explizit ausnehmen.
- [View](../../src/view.ts) behält Blickfeld, Kameragang, Qualität, Belichtung, Wasser und Postprocessing. `clear()` beendet die Szene und die Renderpasses. `dispose()` schließt zusätzlich den Anwendungspool und den Renderer. Die bereits vorhandenen Zähler des Renderers erfassen GPU-Geometrien und Texturen. `stats().models` ergänzt belegte Modell-IDs, Referenzen und noch laufende Ladevorgänge.
- [AssetPool](../../engine/assets/index.ts) koppelt einen typisierten Katalog an einen Decoder und eine Freigabefunktion. Zwei Nutzer derselben ID teilen sich einen Ladevorgang. Jede Szene besitzt pro Modell eine Referenz. Die letzte Freigabe bricht einen laufenden Auftrag ab oder gibt seinen Wert frei. Jede Neuanforderung einer inzwischen entfernten ID erhält einen eigenen Eintrag. Verspätete Werte werden am alten Eintrag erkannt und freigegeben. Ein verspäteter Fehler kann keinen neueren Eintrag löschen. Es bleibt kein inaktiver GLB-Vorrat im Pool.
- [RESTLICHTs Decoder](../../src/modelAssets.ts) liest Dateinamen und erwartete Materialien direkt aus dem [Blender-Manifest](../../public/assets/models/manifest.json). Der Download läuft mit eigenem AbortSignal. Damit teilt THREEs URL-basierte Warteschlange einen abgebrochenen Download nicht mit einem späteren Aufruf. GLTFLoader decodiert dieselben Bytes. Ein fehlendes, leeres oder unvollständiges Pflichtmodell löst eine Meldung mit Dateinamen aus.
- [Kit](../../src/kit.ts) hält jede Ladegeneration in einer eigenen Instanz mit eigenem Signal. Erst nach allen Pflichtinhalten baut es die Instanzgruppen ein. Szenen besitzen ihre Materialkopien, Bild- und Texttexturen. Geteilte GLB-Geometrien und -Texturen gehören dem Pool. Bei Rohrtraversen verändert `traverseFinish` das Attribut `lightSlope` passend zu den einzelnen Plätzen. Diese Geometrie wird deshalb je Gruppe kopiert. Ein Bildabbruch entfernt die Quelle und verhindert, dass ein verspäteter Decode die Textur befüllt.

Die [bestehende Werkzeugregel](../../tools/levels/assetsInventory.ts) behält Blender-Vorrang in beiden Grafikmodi. Erlaubte prozedurale Teile sind `shell` (grundrissabhängige Architektur einschließlich Fenster, Dachtechnik und Portalanschlüsse) und `pipeRun` (variable Rohrstrecken). Schreibtisch und Lichtband sind Pflichtmodelle. Die Szene verändert keine Spielfeldmaße. Die Analysekarten, Instanzen, Kollisionsrechtecke, Seeds und Versionsschlüssel blieben unverändert.

## Bestandskorrektur

ADR-001 verlangt idempotenten Abbau, die Freigabe verspäteter Ergebnisse und eine Diagnose für fehlerhafte Pflichtmodelle. Die zusätzlichen Tests liefen zunächst gegen eine isolierte Kopie des vorhandenen Quellstands. Die vier Befunde betreffen die direkte Lebensdauer von Kit. Die bestehende zusätzliche Prüfung in main.ts verhinderte bereits, dass eine abgelöste Szene zur aktiven Ansicht wurde.

| Fall | [Altstand](belege/kit-alt.log) | [Zwischenkorrektur](belege/kit-korrektur.log) und [Adapter](belege/kit-engine.log) |
| --- | --- | --- |
| Dispose während Chair-Decode | fehlgeschlagen, vier Instanzgruppen nach Dispose | bestanden, keine und genau eine Geometriefreigabe |
| Chair decodiert, Desk defekt | fehlgeschlagen, Geometrie blieb ohne Dispose | bestanden, Dateidiagnose und genau eine Freigabe |
| Leere Chair-Szene | fehlgeschlagen, Ladevorgang galt als erfolgreich | bestanden, Fehler nennt chair.glb |
| Zwei Dispose-Aufrufe | fehlgeschlagen, Material zweimal freigegeben | bestanden, jede Ressource einmal |

Der Zwischenstand änderte den alten Loader isoliert. Bei der anschließenden Auslagerung wanderte die Testverzögerung von `loadAsync` an `parseAsync`. Der Office-Drucktest stellt weiterhin die Originaldateien bereit, jetzt am Fetch-Transport. Der Browserfall `interruptions()` beobachtet denselben GLB-Request bis zur Antwort oder bis zum bestätigten Abbruch. Die nach 30 Frames aktive Karte und die angefragten Karten bleiben exakte Prüfbedingungen. Im lokalen Produktionsbuild bestätigten [Chromium](belege/interruptions-chrome.log) und [WebKit](belege/interruptions-webkit.log) den Netzwerkabbruch. Die umgekehrte Reihenfolge der Decoder-Ergebnisse bleibt separat erzwungen.

## Nachweise und Wiederholung

1. `npx --no-install vitest run tests/kit-dispose.test.ts tests/engine-assets.test.ts tests/engine-three.test.ts tests/office-print.test.ts` prüft 16 Fälle. **Bestanden.** Alle 54 echten GLBs durchliefen den Decoder. Die Folge A → B → A liefert erst das neue A, dann den Fehler von B und zuletzt das alte A. Nur das neue A hängt in seiner Szene. Zwei zeitgleiche Kits teilen ein einziges Chair-GLB bis zur letzten Freigabe.
2. `node tests/engine-asset-browser.mjs` startet einen eigenen lokalen Vite-Server und zwei vollständige View-Lebenszyklen auf derselben WebGL-Canvas. **Bestanden.** Jeweils ein aktiver Resize-Listener und null nach zweifachem Dispose. Der Pool war nach jeder Szene leer. [Messwerte](belege/mesh-engine.json) stammen aus Chromium 161.0.8219.4 mit ANGLE-Metal-Startoption auf macOS. Die Messung belegt WebGL-Ausgaben und identifiziert keinen konkreten Grafiktreiber. Für Stuhl, Bank und Pumpe blieben sämtliche Materialslots bei 2, 12 und 36 m in Hoch und Sparsam sichtbar. Im Vergleich zum ausgeblendeten Modell änderten sich in 36 m Entfernung 69 bis 302 Pixel um mehr als fünf Helligkeitsstufen in mindestens einem Kanal. Die jeweils 18 Proben stimmen in beiden Durchläufen überein.
3. Der vorhandene `test:lod` prüft zusätzlich den Schreibtisch durch fünf offene Durchgänge. **Bestanden.** [Ausgangsstand](belege/lod-alt.json) und [Engine](belege/lod-engine.json) sind bytegleich. Bei beiden Grafikstufen und allen drei Distanzen waren vier Materialslots sichtbar. Keine Ersatzbox wurde im Messbild gezeichnet, kein Restpixel blieb nach Ausblenden des GLB. Die positive Gegenprobe zeichnete die Box, die beschädigte Datei wurde abgelehnt. Zum Schutz der bestehenden Dokumentation lief hierfür dieselbe Prüfroutine mit isoliertem Ausgabepfad. Wiederholung aus dem Projektordner in einer POSIX-Shell folgt unten.
4. `GAME_URL=http://127.0.0.1:5412/ node tools/levels/browser.mjs --online --no-report` enthält den isoliert geprüften Abbruchfall. Für WebKit zusätzlich `--webkit` verwenden. Der Port muss der lokal gestarteten Vorschau entsprechen.

```sh
mkdir -p .tmp
out=$(mktemp -d .tmp/lod-engine.XXXXXX)
sed "s@docs/kampagne@$out@g" tools/levels/lod.mjs > "$out/lod.mjs"
node "$out/lod.mjs"
cmp docs/engine/belege/lod-engine.json "$out/lod.json"
```

Der Bytevergleich gilt für die dokumentierte Umgebung. Andere Grafiktreiber, Browserstände und Auflösungen können die exakte Pixelzahl ändern. Die fachlichen Mindestprüfungen stehen im Prüfszenario selbst. Die Langzeitmessung mit vollständiger Spieloberfläche und Audioknoten gehört zum [Browservergleich](vergleich/README.md).

Rückweg gemäß [Migrationsprotokoll](Migration.md) nach den späteren Änderungen zuerst [06-assets](patches/06-assets.patch), für die ursprüngliche Loader-Fassung anschließend nach Rücknahme von Schritt 05 auch [04-kitfix](patches/04-kitfix.patch). Bei einem Konflikt den betroffenen Pfad einzeln prüfen.
