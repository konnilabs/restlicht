# RESTLICHT · Markierungsleuchten, Aktenvernichter und obere Rohrschellen

[Spiel starten](http://127.0.0.1:8082/) · [Interaktiver Vergleich](../ausgestaltung/index.html#airport/6) · [Blender-Übersicht](../Blender-Kandidaten.html) · [Alle 35 Einbauorte](platzierungen.jpg)

![Eine Markierungsleuchte am Fenster, ein Aktenvernichter im Kopierraum und eine Doppelschelle an der Betonwand](ueberblick.jpg)

| Blender-Quelle | Klassiker | 01 | 02 | 03 | Dreiecke pro Modell | GLB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Markierungsleuchte](../../art/blender/generated/beacon.blend) | 6 | 3 | 4 | 5 | 900 | [37,5 KiB](../../public/assets/models/beacon.glb) |
| [Aktenvernichter](../../art/blender/generated/shredder.blend) | 1 | 2 | 2 | 2 | 2.604 | [140,2 KiB](../../public/assets/models/shredder.glb) |
| [Obere Doppelschelle](../../art/blender/generated/upperclamp.blend) | 10 | 0 | 0 | 0 | 860 | [47,7 KiB](../../public/assets/models/upperclamp.glb) |

## Airport · Vor der Glasfront

| Vorher | Heute |
| --- | --- |
| [![Alte Leuchte im Klassiker](beacon-before.jpg)](beacon-before.jpg) | [![Linse mit Schutzkorb und Metallkappe](beacon.jpg)](beacon.jpg) |

Der verschraubte Fuß steht auf dem Vorfeld, 49 cm vor der Glasfront. Der zwei Meter hohe Mast trägt eine [bernsteinfarbene Prismenlinse](beacon-lens.jpg). Sie leuchtet gleichmäßig und benötigt keine zusätzliche Lichtquelle. Beim Gehen wandern die Leuchten vor dem [entfernten Tower](beacon-tower.jpg) durch das Blickfeld.

Die sechs alten Leuchten im Klassiker sind ersetzt. Der [Generator](../../tools/levels/assets.ts) setzt zwölf weitere in die Mitte ausgewählter Fensterfelder. In [Letzter Aufruf](airport-01-1.jpg) sind es die Räume 17, 44 und 62, in [Doppelterminal](airport-02-2.jpg) 21, 43, 65 und 87 sowie in [Transitsteg](airport-03-2.jpg) 23, 47, 71, 95 und 119.

[Vergleich mit zweitem Blickwinkel](../ausgestaltung/index.html#airport/6) · [Grafikstufe Sparsam](beacon-low.jpg)

## Office · Neben dem Kopierer

| Vorher | Heute |
| --- | --- |
| [![Kopierer mit freiem Stellplatz](shredder-copy-before.jpg)](shredder-copy-before.jpg) | [![Kopierer und Aktenvernichter auf Rollen](shredder-copy.jpg)](shredder-copy.jpg) |

Der [Aktenvernichter](shredder.jpg) ist 43 cm breit, 68 cm hoch und 39 cm tief. Durch das Sichtfenster sind Papierschnipsel zu sehen. Neben dem 34 mm tiefen [Einzug](shredder-panel.jpg) steht der Schiebeschalter auf Null. Die vier Rollen werfen Kontaktschatten auf den Boden.

Die Bedienseite verläuft parallel zum Kopierer. Der Generator prüft nach allen anderen Möbeln den Stellplatz und 55 cm freien Platz davor. Das passt in [Office 01](office-01-0.jpg) in den Räumen 19 und 24, in [Office 02](office-02-1.jpg) in 2 und 33 und in [Office 03](office-03-1.jpg) in 34 und 36. In Office 02 Raum 11 und Office 03 Raum 24 bleibt die Fläche frei.

Die Geräte sind feste Hindernisse. Die drei Kampagnenkarten und der Klassiker haben deshalb neue Versionskennungen für die Zeitmessung. Frühere Bestzeiten bleiben unter ihren bisherigen Kennungen gespeichert.

[Vergleich mit zweitem Blickwinkel](../ausgestaltung/index.html#office/6) · [Grafikstufe Sparsam](shredder-low.jpg)

## Tunnels · Oberes Wandrohrpaar

| Vorher | Heute |
| --- | --- |
| [![Einfache Ringe vor der Biegung](upperclamp-bend-before.jpg)](upperclamp-bend-before.jpg) | [![Zwei Haltebänder und ein gemeinsamer Wandfuß](upperclamp-bend.jpg)](upperclamp-bend.jpg) |

Zehn Schellenpaare ersetzen 20 einfache Ringe auf beleuchteten Geraden, unter anderem [am Schild P–03](upperclamp-sign.jpg). Die beiden [gepolsterten Sitze](upperclamp.jpg) folgen den Rohrquerschnitten mit 87 und 52 mm Radius. Sie teilen sich eine verschraubte Grundplatte. Der [Rohrbau](../../src/pipes.ts) verbaut die Schelle nur an deckungsgleichen geraden Abschnitten beider Leitungen. Auf den drei Kampagnenkarten hängen die größeren Rohre an Deckentraversen.

[Vergleich mit zweitem Blickwinkel](../ausgestaltung/index.html#tunnels/7) · [Grafikstufe Sparsam](upperclamp-low.jpg)

## Prüfung

- Die Vorher-nachher-Paare zeigen die Spielansicht aus identischen Kamerapositionen. Die [Aufnahmen und Messungen](messungen.json) enthalten zusätzlich die Kameraposen und je 48 Messpunkte pro geänderter Karte in beiden Grafikstufen. Gegenüber der Vorgängerversion kamen pro Ansicht höchstens drei Draw Calls in Airport, vier in Office und sechs in Tunnels hinzu. In Tunnels erfasst die Messung auch die Wasserspiegelung.
- Die drei neuen GLBs waren beim erneuten Export mit Blender 5.3.1 bytegleich. Die [Modellprüfung](../../tools/blender/check.mjs) kontrolliert unter anderem Linsenposition, Einzug, Bodenkontakt und die Passung der Schellen. Alle 50 bisherigen Blender-Quellen und GLBs blieben unverändert.
- Die [Platzierungstests](../../tests/assetExpansion.test.ts) prüfen Scheibenmitte, Freiraum und Kollision. Die berechneten Hauptrouten aller neun Kampagnenkarten stimmen Punkt für Punkt mit der Vorgängerversion überein. Die drei Office-Strecken messen weiterhin 120,23 m, 138,32 m und 160,27 m.
- [Chromium](../kampagne/browser.json) und [WebKit](../kampagne/webkit.json) luden alle zwölf Karten offline. Chromium absolvierte Office 01 bis zum Ziel. Beim PWA-Update mit zwei offenen Tabs blieb die alte Fassung bis zum Schließen beider Tabs aktiv. Nach dem Wechsel waren die drei neuen Modelle offline abrufbar.
