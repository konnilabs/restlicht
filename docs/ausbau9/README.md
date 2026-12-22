---
schema: restlicht.asset-release.v1
engine: "0.2.0"
catalog: ../ausgestaltung/aurora/kandidaten.json
models: [timeclock, airstairs, cablereel]
campaign_instances: 14
classic_instances: 2
changes_layout: false
---

# RESTLICHT · Stechuhr, Fluggasttreppe und Kabeltrommel

[Offline-Galerie](../Blender-Kandidaten.html) · [Vorige Modellrunde](../ausbau8/README.md) · [Montageregeln](../../tools/levels/assetsInventory.ts) · [Kartenvergleich](../kampagne/Vergleich.md)

| Office · Glasarchiv | Airport · Transitsteg | Tunnels · Unterstrom |
| --- | --- | --- |
| [![Stechuhr und Zeitkarten](office-face.jpg)](office-face.jpg) | [![Treppe 17 auf dem Vorfeld](airport-03.jpg)](airport-03.jpg) | [![Kabeltrommel mit seitlich eingeklipstem Stecker](tunnels-coil.jpg)](tunnels-coil.jpg) |
| [Blender](../../art/blender/generated/timeclock.blend) · [GLB](../../public/assets/models/timeclock.glb) · [Modellbau](../../tools/blender/timeclock.py) | [Blender](../../art/blender/generated/airstairs.blend) · [GLB](../../public/assets/models/airstairs.glb) · [Modellbau](../../tools/blender/airstairs.py) | [Blender](../../art/blender/generated/cablereel.blend) · [GLB](../../public/assets/models/cablereel.glb) · [Modellbau](../../tools/blender/cablereel.py) |

## Vergleich am selben Standort

Die Aufnahmen zeigen die Spielansicht bei 1.280 × 720 Pixeln auf **Hoch**. Die Raum-IDs des Generators beginnen bei 0. Die [Aufnahmedaten](../ausgestaltung/aurora/kandidaten.json) enthalten unter `implementation.views` Kameraposition, Blickrichtung, Sichtfeld und Lichtzustand.

| Vorher | Mit Blender-Modell | Ort |
| --- | --- | --- |
| [![Freie Wand neben der Tür](before-office-main.jpg)](before-office-main.jpg) | [![Stempeluhr auf Augenhöhe](office-main.jpg)](office-main.jpg) | Office 03 · Glasarchiv · ID 65 |
| [![Leere Fläche hinter dem Schlepper](before-airport-main.jpg)](before-airport-main.jpg) | [![Treppe im Morgenlicht](airport-main.jpg)](airport-main.jpg) | Airport 02 · Doppelterminal · ID 65 |
| [![Fenster vor dem Einbau](before-airport-classic.jpg)](before-airport-classic.jpg) | [![Treppe hinter der Verglasung](airport-classic.jpg)](airport-classic.jpg) | Airport · Klassiker |
| [![Leere Wartungskiste](before-tunnels-main.jpg)](before-tunnels-main.jpg) | [![Trommel auf den beiden Sicken](tunnels-main.jpg)](tunnels-main.jpg) | Tunnels 03 · Unterstrom · ID 125 |

## Office

Die Stechuhr zeigt **21:17 Uhr**. Zwei getrennte Zeiger stehen vor dem [Zifferblatt](office-dial.jpg). Im achtfachen Register hängen die [Zeitkarten 02 und 06](office-cards.jpg). Der [Aufdruck](../../src/timeclock.ts) folgt der Neigung der Karten. Auf der Stufe Sparsam lassen sich die kleinen Stempelzeiten aus der Hocke nur schwer lesen.

In [Spätschicht](office-01-36.jpg), [Querflügel](office-02-16.jpg) und Glasarchiv hängt jeweils eine Uhr in 1,16 m Höhe neben einer Nebentür ohne Garderobe. Zum Türrahmen bleiben 18 cm Abstand. Vor dem Gerät hält der Generator 68 cm frei. Im [integrierten Klassiker](office-classic.jpg) hängt die Uhr am östlichen Türpaar.

## Airport

Vier Reifen und vier Stützfüße tragen die [mobile Treppe](airport-side.jpg). Dreizehn Stufen führen zum Podest in 2,66 m Höhe. Die Treppe steht parallel zur Verglasung, ihre Mitte liegt 13,70 m vor der Fassade. Beim [Blick entlang der Fenster](airport-dawn.jpg) verschiebt sie sich vor dem weiter entfernten Tower.

Die [Position auf dem Vorfeld](../../src/airstairsMount.ts) gilt für Kampagne, Klassiker und [Schattenprojektion](../../src/airstairs.ts). Der [Vorfeldshader](../../src/airfield.ts) berechnet die Kontakte und den langen Morgenschatten ohne separaten Zeichenaufruf. Die Treppe erhält dasselbe Morgenlicht wie der Schlepper und bleibt vom Licht der Halle ausgenommen.

[Letzter Aufruf](airport-01.jpg) · [Doppelterminal aus der Hocke](airport-lower.jpg) · [Transitsteg mit Tower und Schlepper](airport-03.jpg)

## Tunnels

Die vier Gummifüße stehen auf zwei [Deckelsicken](tunnels-feet.jpg) in 1,0985 m Höhe. Der höchste Stapelpuffer liegt 21,5 mm darüber. Die Trommel übernimmt die Drehung der Wartungskiste. Der [Generator](../../tools/levels/assets.ts) bevorzugt seitlich beleuchtete Abzweige in der Nähe von Pumpen und hält Abstand zu Wandgeräten.

Am Rohrbügel ist der Stecker befestigt. Die [orangefarbene Wicklung](tunnels-side.jpg) läuft um die Spule. Auf der [Front](tunnels-face.jpg) sitzen vier Klappdeckel, eine Kurbel und der Rückstellknopf. Die [Materialfunktion](../../src/cablereel.ts) legt die Rillenschattierung entlang des Kabels. Im Tunnels-Klassiker bleibt die Kiste vor der Schlauchstation frei.

[Rücklauf · ID 94](tunnels-01-94.jpg) · [Druckkammer · ID 125](tunnels-02-125.jpg) · [Unterstrom · ID 125](tunnels-coil.jpg)

## Technische Prüfung

| Modell | Dreiecke | Materialien | GLB | Kampagne 01 / 02 / 03 | Klassiker |
| --- | ---: | ---: | ---: | ---: | ---: |
| timeclock | 1.598 | 3 | 76.972 Byte | 1 / 1 / 1 | 1 |
| airstairs | 5.256 | 4 | 241.944 Byte | 1 / 1 / 1 | 1 |
| cablereel | 2.194 | 3 | 92.028 Byte | 2 / 3 / 3 | 0 |

Die Kampagne enthält 7.013 Instanzen aus 59 der 66 GLBs. Gegenüber der vorigen Modellrunde kamen 14 Instanzen hinzu. Die neun Karten behalten ihre Wände, Hindernisse, Lichtanker und bisherigen Objektpositionen. Die drei neuen Modelle sind statische Dekoration.

In den drei Kampagnenansichten des Bildvergleichs stieg die Zahl der Zeichenaufrufe jeweils um vier. Office 03 stieg von 78 auf 82, Airport 02 von 69 auf 73 und Tunnels 03 von 66 auf 70. Im Büro und in den Tunnels entfällt ein Aufruf auf die Kontaktschatten. Die Treppe nutzt vier Materialgruppen.

Die [GLB-Prüfung](../../tools/blender/check.mjs) kontrolliert Abmessungen, Materialgruppen, Druckflächen und Bodenkontakte. Die [Montagetests](../../tests/aurora-mounts.test.ts) prüfen die Platzierung in allen neun Karten und die Sicken unter den Gummifüßen. Die [Tests der Klassiker](../../tests/placements.test.ts) prüfen die Abstände zum Türrahmen und zu den Vorfeldleuchten.
