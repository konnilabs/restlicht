---
schema: restlicht.asset-release.v1
engine: "0.2.0"
catalog: ../ausgestaltung/aurora/kandidaten.json
models: [coatrack, lockers, pumpsign]
campaign_instances: 25
classic_instances: 3
changes_layout: false
---

# RESTLICHT · Garderobe, Gepäckschließfächer und Pumpenraumschilder

[Galerie](../Blender-Kandidaten.html) · [Vorige Modellrunde](../ausbau6/README.md) · [Platzierungsregeln](../../tools/levels/assets.ts) · [Kartenvergleich](../kampagne/Vergleich.md)

| Office · Querflügel | Airport · Transitsteg | Tunnels · Rücklauf |
| --- | --- | --- |
| [![Schal an der Eschenleiste](office-detail.jpg)](office-detail.jpg) | [![Gepäckschließfächer im Westflügel](airport-detail.jpg)](airport-detail.jpg) | [![Emailletafel über Pumpenraum 68](tunnels-detail.jpg)](tunnels-detail.jpg) |
| [Blender](../../art/blender/generated/coatrack.blend) · [GLB](../../public/assets/models/coatrack.glb) · [Modellbau](../../tools/blender/coatrack.py) | [Blender](../../art/blender/generated/lockers.blend) · [GLB](../../public/assets/models/lockers.glb) · [Modellbau](../../tools/blender/lockers.py) | [Blender](../../art/blender/generated/pumpsign.blend) · [GLB](../../public/assets/models/pumpsign.glb) · [Modellbau](../../tools/blender/pumpsign.py) |

## Vergleich am selben Standort

Alle Bildpaare entstanden auf der Stufe **Hoch** bei 1.280 × 720 Pixeln. Die [Kamerapositionen](../ausgestaltung/aurora/kandidaten.json) stehen bei jedem Modell unter `implementation.views`. Die folgenden Raumnummern beginnen bei 1, die IDs im Generator bei 0.

| Vorher | Mit Blender-Modell | Ort |
| --- | --- | --- |
| [![Leere Wand neben der Tür](before-office-main.jpg)](before-office-main.jpg) | [![Schal in der Fensternische](office-main.jpg)](office-main.jpg) | Office 02 · Querflügel · Raum 49 |
| [![Freie Westwand](before-airport-main.jpg)](before-airport-main.jpg) | [![Schließfachanlage im Westflügel](airport-main.jpg)](airport-main.jpg) | Airport 03 · Transitsteg · Raum 73 |
| [![Rohrkontakt der alten Beschriftung](before-tunnels-main.jpg)](before-tunnels-main.jpg) | [![Neue Tafel unter vier Rohren](tunnels-main.jpg)](tunnels-main.jpg) | Tunnels 01 · Rücklauf · Zugang zu Raum 68 |
| [![Nebentür ohne Garderobe](before-office-classic.jpg)](before-office-classic.jpg) | [![Schal im Korridor](office-classic.jpg)](office-classic.jpg) | Office · Klassiker |
| [![Alte Pumpenbeschriftung](before-tunnels-02-classic.jpg)](before-tunnels-02-classic.jpg) | [![02 Pumpen unter der Leuchte](tunnels-02-classic.jpg)](tunnels-02-classic.jpg) | Tunnels · Klassiker · 02 |
| [![Altes Schild P 03](before-tunnels-03-classic.jpg)](before-tunnels-03-classic.jpg) | [![P 03 unter der Leuchte](tunnels-03-classic.jpg)](tunnels-03-classic.jpg) | Tunnels · Klassiker · 03 |

## Einbau und Material

**Office.** Eine Leiste mit vier gebogenen Doppelhaken hängt in jeder Karte neben einer geschlossenen Nebentür. Der Generator bevorzugt ruhige Fensterplätze. Zwischen Leiste und Türrahmen bleiben seitlich 20 cm, vor der Garderobe 64 cm. Der Schal hängt am dritten Haken. Zwei verschieden lange Enden und die Fransen sind modelliert. [Holzmaserung und Wollgewebe](../../src/coatrack.ts) teilen sich die Lichtstimmung der jeweiligen Wand. [Haken im Detail](office-hooks.jpg) · [Spätschicht, Raum 08](office-night.jpg) · [Glasarchiv, Raum 01](office-corner.jpg) · [Klassiker](office-scarf.jpg)

**Airport.** Jede Kampagnenkarte enthält an der massiven Westwand eine 3,80 m breite Anlage mit 20 nummerierten Fächern in sechs Spalten. Die Front steht 9 cm vor und endet 18 mm über der Fußleiste. Vor den Türen bleiben 1,20 m Platz. Das [gemeinsame Druckbild](../../src/lockers.ts) umfasst die Nummern, den zweisprachigen Schriftzug und die Tasten. Das dunkle Display mit dem Hinweis „Außer Betrieb“ kennzeichnet die Anlage als Dekoration. Im Klassiker belegen Kiosk und Terminalgrafiken die Wand. [Bedienfeld](airport-console.jpg) · [Letzter Aufruf, Raum 37](airport-wing.jpg) · [Doppelterminal, Raum 78](airport-row.jpg)

**Tunnels.** Bei elf der 19 Zugänge ragte die alte Textfläche 24 mm in die Deckenrohre. Jetzt trägt jeder Zugang eine 24 cm hohe Tafel auf der Gangseite. Ihre Unterkante liegt 30 mm über der Zarge, die Oberkante an den Querwänden 35 mm unter den Rohren. Die [Beschriftung](../../src/pumpsign.ts) sitzt direkt auf der Emaille. Alle Eingänge zu einem Pumpenraum teilen sich die Nummer und die Textur. Die beiden Schilder im Klassiker behalten ihre ursprünglichen Bezeichnungen, mit 9 cm Abstand zur Unterkante der Käfigleuchten. [Druckkammer, Raum 101](tunnels-side.jpg) · [Raum 143](tunnels-shadow.jpg) · [Unterstrom, Raum 153](tunnels-third.jpg)

## Technische Prüfung

| Modell | Dreiecke | Materialien | GLB | Kampagne 01 / 02 / 03 | Klassiker |
| --- | ---: | ---: | ---: | ---: | ---: |
| coatrack | 2.448 | 3 | 93.860 Byte | 1 / 1 / 1 | 1 |
| lockers | 3.156 | 3 | 210.364 Byte | 1 / 1 / 1 | 0 |
| pumpsign | 624 | 2 | 37.044 Byte | 6 / 6 / 7 | 2 |

Die neun Karten enthalten 6.984 GLB-Instanzen. Der Vergleich mit der vorigen Modellrunde ergibt dieselben Wände, Hindernisse, Öffnungen, Lichtanker, Einrichtungsgegenstände und Layoutrevisionen. Alle drei GLBs liegen im Offline-Cache der PWA. Die Blender-Quellen und die Generatorlogik bleiben in der Entwicklungsumgebung.

Die [Modellprüfung](../../tools/blender/check.mjs) kontrolliert Abmessungen, Anker, Materialgruppen, UV-Koordinaten und die Sichtbarkeit bedruckter Flächen. Die [Kampagnentests](../../tests/aurora-walls.test.ts) prüfen auch verschobene oder fehlende Schilder und falsche Raumnummern. Die [Klassikertests](../../tests/placements.test.ts) messen Abstände zu Türrahmen und Leuchten.
