# RESTLICHT · Neue Sitzplätze, Lüftung und Elektrik

[Spiel starten](http://127.0.0.1:8082/) · [Bildvergleich](../ausgestaltung/index.html#airport/5) · [Blender-Übersicht](../Blender-Kandidaten.html) · [Alle 57 Kampagnenplätze](platzierungen.jpg)

![Zweierbank, Deckengitter und Wandkasten im Spiel](ueberblick.jpg)

Drei weitere Blender-Modelle sind in allen zwölf Karten eingebaut. Die 26 Ladebänke ersetzen vorhandene Sitzgruppen. Die 23 Gitter und 19 Kästen kommen hinzu. Alle drei Objekte dienen als Kulisse.

| Blender-Quelle | Klassiker | 01 | 02 | 03 | Dreiecke pro Modell | GLB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Zweierbank mit Ladeablage](../../art/blender/generated/chargebench.blend) | 2 | 6 | 8 | 10 | 4.464 | [158,8 KiB](../../public/assets/models/chargebench.glb) |
| [Deckenlüftungsgitter](../../art/blender/generated/ceilingvent.blend) | 5 | 4 | 6 | 8 | 768 | [46,6 KiB](../../public/assets/models/ceilingvent.glb) |
| [Wandkasten mit Schutzrohren](../../art/blender/generated/junctionbox.blend) | 4 | 4 | 5 | 6 | 2.259 | [87,0 KiB](../../public/assets/models/junctionbox.glb) |

## Airport · Zweierbank mit Ladeablage

| Vorher | Heute |
| --- | --- |
| [![Dreierbank im Gegenlicht](chargebench-front-before.jpg)](chargebench-front-before.jpg) | [![Ladeablage zwischen den Sitzen](chargebench-front.jpg)](chargebench-front.jpg) |

Der Generator stattet zuerst die Gates und dann ausgewählte Sitzgruppen am Fenster mit Ladeablagen aus. Zwischen den Sitzschalen sind zwei 16 mm tiefe Steckdosen mit Schutzkontakten, USB-A- und USB-C-Buchsen sowie eine gummierte Fläche mit Induktionssymbol zu sehen. Die Maße, die Füße und die Kollisionsfläche entsprechen der Dreierbank. Der Umbau kostet pro Bank 144 zusätzliche Dreiecke.

[Am Fenster in Letzter Aufruf](../ausgestaltung/index.html#airport/5) · [Ladebuchsen](chargebench-panel.jpg) · [Sparsam](chargebench-low.jpg) · [Blender-Skript](../../tools/blender/chargebench.py)

## Office · Deckenlüftungsgitter

| Vorher | Heute |
| --- | --- |
| [![Raster im Hauptgang](ceilingvent-before.jpg)](ceilingvent-before.jpg) | [![Deckengitter zwischen den Profilen](ceilingvent.jpg)](ceilingvent.jpg) |

Der quadratische Einsatz ist 60,5 cm breit. Das lässt in den 62,5 cm breiten Deckenfeldern je einen Zentimeter Rand. Fünf umlaufende Leitbleche, ein mittiges Lochblech und vier Schlitzverschlüsse unterscheiden das Gitter von der Wandlüftung in Tunnels. In der Kampagne gibt es je eines in allen acht Kopierräumen und an zehn Kreuzungen. Sämtliche Leuchten bleiben erhalten.

[Kopierraum in Spätschicht](../ausgestaltung/index.html#office/5) · [Lochblech](ceilingvent-screen.jpg) · [Sparsam](ceilingvent-low.jpg) · [Blender-Skript](../../tools/blender/ceilingvent.py)

## Tunnels · Wandkasten mit Schutzrohren

| Vorher | Heute |
| --- | --- |
| [![Handrad und Abluftgitter neben P–03](junctionbox-hall-before.jpg)](junctionbox-hall-before.jpg) | [![Wandkasten über dem Handrad](junctionbox-hall.jpg)](junctionbox-hall.jpg) |

Die beiden verzinkten Rohre führen von den Kabelverschraubungen über zwei Bögen in die Wand. Die Dichtungen liegen auf dem Beton auf. Die Kastenmitte sitzt auf 1,55 m Höhe. Im Klassiker ist der erste Kasten neben dem Schild P–03 zu finden. In der Kampagne bleiben Gitter und Kästen in getrennten Räumen.

[Druckkammer](../ausgestaltung/index.html#tunnels/6) · [Warnzeichen und Typenschild](junctionbox-detail.jpg) · [Wandanschluss](junctionbox-conduit.jpg) · [Sparsam](junctionbox-low.jpg) · [Blender-Skript](../../tools/blender/junctionbox.py)

## Prüfungen

* Der Vergleich mit dem [vorigen Build](../ausbau2/README.md) bestätigt unveränderte Grundrisse, Kollisionsflächen, Leuchten, Lösungswege und Layoutrevisionen. Die Zahl der Kampagneninstanzen steigt von 6.875 auf 6.908.
* Die Modelle enthalten zusammen 110 bearbeitbare Teile. Ein zweiter Blender-Export ergab bytegleiche GLBs, auch für die ursprüngliche Dreierbank. Die [Geometrieprüfungen](../../tools/blender/check.mjs) umfassen die Buchsentiefe, die Kontaktpunkte der Lamellen und die Wanddichtungen.
* An 48 Kamerapositionen je Karte und Grafikstufe stieg die Zahl der Zeichenaufrufe um höchstens vier in der Airport-Kampagne, zwei in Office und vier in der Tunnels-Kampagne. Im Tunnels-Klassiker waren es mit der Wasserreflexion bis zu acht. Die [Messungen](messungen.json) erfassen Renderaufwand und erlauben keine direkte Aussage zur Bildrate.
* [Chromium](../kampagne/browser.json) und [WebKit](../kampagne/webkit.json) luden alle zwölf Karten offline. Der Wechsel auf die PWA-Version `fe4329141a73b01a0cf8` mit zwei offenen Tabs erhielt Einstellungen und Bestzeiten.
