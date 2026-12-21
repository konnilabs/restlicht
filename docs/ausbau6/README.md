---
schema: restlicht.asset-release.v1
engine: "0.2.0"
catalog: ../ausgestaltung/aurora/kandidaten.json
models: [archivebox, flipclock, hoist]
campaign_instances: 18
classic_instances: 1
changes_layout: false
---

# RESTLICHT · Archivkartons, Fallblattuhr und Kettenzug

[Interaktive Galerie](../Blender-Kandidaten.html) · [Ursprüngliche Stellproben](../ausgestaltung/aurora/README.md) · [Platzierungsregeln](../../tools/levels/assets.ts) · [Kartenvergleich](../kampagne/Vergleich.md)

| Office · Kopierraum 20 | Airport · Transitsteg | Tunnels · Unterstrom |
| --- | --- | --- |
| [![Archivkartons mit Griffschlitzen und Etiketten](office-detail.jpg)](office-detail.jpg) | [![Rückseite der Uhr vor der Fensterfront](airport-window.jpg)](airport-window.jpg) | [![Laufkatze mit Lastschild und gesichertem Haken](tunnels-near.jpg)](tunnels-near.jpg) |
| [Blender](../../art/blender/generated/archivebox.blend) · [GLB](../../public/assets/models/archivebox.glb) · [Modellbau](../../tools/blender/archivebox.py) | [Blender](../../art/blender/generated/flipclock.blend) · [GLB](../../public/assets/models/flipclock.glb) · [Modellbau](../../tools/blender/flipclock.py) | [Blender](../../art/blender/generated/hoist.blend) · [GLB](../../public/assets/models/hoist.glb) · [Modellbau](../../tools/blender/hoist.py) |

## Vergleich am selben Standort

Die Aufnahmen zeigen das Spiel mit Lichtproben auf **Hoch** bei 1.280 × 720 Pixeln. Die letzte Spalte führt zu weiteren Perspektiven. Raumnummern beginnen hier mit 1, die IDs im Levelgenerator mit 0.

| Vorher | Mit Blender-Modell | Weitere Ansichten |
| --- | --- | --- |
| [![Freie Schrankoberseite](../ausgestaltung/aurora/office-bestand.jpg)](../ausgestaltung/aurora/office-bestand.jpg) | [![Zwei Kartons über dem Aktenschrank](office-main.jpg)](office-main.jpg) | **Office** · [Querflügel](office-side.jpg) · [Glasarchiv](office-third.jpg) · [Klassiker](office-classic.jpg) |
| [![Freie Halle vor dem Einbau](../ausgestaltung/aurora/airport-bestand.jpg)](../ausgestaltung/aurora/airport-bestand.jpg) | [![Fallblattuhr vor der Sitzinsel](airport-main.jpg)](airport-main.jpg) | **Airport** · [Vorderseite](airport-detail.jpg) · [Rückseite](airport-back.jpg) · [Doppelterminal](airport-wing.jpg) |
| [![Pumpen vor dem Einbau](../ausgestaltung/aurora/tunnels-bestand.jpg)](../ausgestaltung/aurora/tunnels-bestand.jpg) | [![Schiene und Kettenzug über dem Motor](tunnels-main.jpg)](tunnels-main.jpg) | **Tunnels** · [Rücklauf](tunnels-dark.jpg) · [Druckkammer](tunnels-detail.jpg) · [Unterstrom](tunnels-bright.jpg) |

## Einbauorte

| Modell | Karte 01 | Karte 02 | Karte 03 | Integrierter Klassiker |
| --- | --- | --- | --- | --- |
| [Archivkartons](../Blender-Kandidaten.html#office/archivkartons-mit-griffschlitzen) | 20, 25, 37 | 06, 09, 21, 26 | 24, 35, 37, 54, 65 | Kopierraum 04 |
| [Fallblattuhr](../Blender-Kandidaten.html#airport/doppelseitige-fallblattuhr) | 43 | 73 | 71 | Keine vierteilige Abflughalle |
| [Kettenzug](../Blender-Kandidaten.html#tunnels/geparkter-kettenzug-ueber-der-pumpe) | 68 | 101 | 153 | Keine passende freie Schienenachse |

**Office.** Die 13 Paare ergeben 26 Kartons. Jedes Paar besteht aus zwei Schachteln mit getrennten Deckeln, durchbrochenen Griffen und zurückgesetzten Mappen. Die [Etiketten](../../src/archivebox.ts) und die Falze nutzen dieselben drei Materialgruppen in allen Räumen. Der [Auflagepunkt](../../src/archiveMount.ts) liegt auf der Deckplatte bei lokal X −0,43 m und Z +0,13 m. Die Kartons stehen 9,5 cm weiter vorn als in der Stellprobe. Damit ist das Etikett „Rechnungen“ auch aus der Nähe besser lesbar. Die Vorderkante des Deckels bleibt 5 cm hinter der Schrankkante.

**Airport.** Die doppelseitige Uhr steht wie die Abflugtafeln auf 05:42 Uhr. Beide Seiten tragen eigene Ziffern auf geteilten Blättern. Die Abhängung reicht von der Decke bei 7,25 m bis zum Gehäuse, dessen Unterkante auf 3,64 m liegt. Die Lichtprobe für das Modell sitzt auf Höhe der Ziffern bei 4,12 m. Die Uhr bekommt keine eigene Lichtquelle.

**Tunnels.** Eine zwei Meter lange Schiene folgt der Hauptpumpe. Der Rollenblock sitzt 44 cm neben der Schienenmitte über dem Motor. Neun Kettenglieder verbinden das Gehäuse mit dem gesicherten Haken. Dessen Unterkante liegt auf 2,18 m, 34 cm über dem höchsten Punkt des Aggregats. Zur Rohrtraverse bleiben seitlich 53,9 cm Platz. Der [Aufdruck](../../src/hoist.ts) sitzt auf der runden Abdeckung. Der Kettenzug bleibt in Parkposition.

## Aufwand und Prüfung

| GLB | Dreiecke pro Modell | Dateigröße | Zusätzliche Zeichenaufrufe und Dreiecke in der Vergleichsansicht |
| --- | ---: | ---: | ---: |
| archivebox | 1.392 | 91.908 Byte | +4 und +1.398 für beide Kartons mit Kontaktschatten |
| flipclock | 2.716 | 140.808 Byte | +3 und +2.716 |
| hoist | 4.984 | 190.080 Byte | +3 und +4.984 |

Die Bildwerte vergleichen jeweils eine feste Kameraposition mit dem [Ausgangsstand](../ausgestaltung/aurora/kandidaten.json). Die Kartons teilen sich einen instanzierten Schatten pro Kartenansicht. Die Zahl der sichtbaren Instanzen hängt von der Blickrichtung ab.

Der Generator verteilt die Modelle nach der bisherigen Einrichtung. Er prüft Träger, Achsen, Abstände und Überschneidungen. Die neun Kampagnenkarten verwenden 6.959 Instanzen aus 50 der 57 GLBs. Wände, Hindernisse, Lichtanker, Türen, Start und Ziel sowie die Layoutrevisionen sind gegenüber dem Stand vor dem Einbau unverändert. Damit bleiben die Bestzeiten gültig.

Die [Kampagnentests](../../tests/aurora-decor.test.ts) prüfen alle neun Karten und absichtlich verschobene oder gedrehte Modelle. Der [Klassikertest](../../tests/placements.test.ts) prüft den Schrank im Kopierraum. Mit `npm run assets:check` lassen sich die GLBs samt Ankern und Dreiecksbudgets prüfen. Nach einem neuen Blender-Export aktualisiert `npm run levels:bake` die Kampagnendaten. Die PWA übernimmt die GLBs beim nächsten Build in ihren Offline-Cache.
