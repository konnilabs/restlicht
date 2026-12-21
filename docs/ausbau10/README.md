---
schema: restlicht.asset-release.v1
engine: "0.2.0"
catalog: ../ausgestaltung/aurora/kandidaten.json
models: [cooler, gatemic, bellows]
campaign_instances: 21
classic_instances: 2
changes_layout: true
changed_obstacles: [office-01, office-02, office-03]
changed_routes: []
---

# RESTLICHT · Wasserspender, Durchsagemikrofon und Faltenbalg

[Offline-Galerie](../Blender-Kandidaten.html) · [Vorige Modellrunde](../ausbau9/README.md) · [Alle 15 Einbauten](../ausgestaltung/aurora/README.md) · [Montageregeln](../../tools/levels/assetsInventory.ts)

| Office · Spätschicht | Airport · Doppelterminal | Tunnels · Unterstrom |
| --- | --- | --- |
| [![Wasserspender an der Bürokreuzung](office-face.jpg)](office-face.jpg) | [![Durchsagemikrofon vom Personalplatz aus](airport-staff.jpg)](airport-staff.jpg) | [![Streiflicht auf den sechs Edelstahlwellen](tunnels-near.jpg)](tunnels-near.jpg) |
| [Blender](../../art/blender/generated/cooler.blend) · [GLB](../../public/assets/models/cooler.glb) · [Modellbau](../../tools/blender/cooler.py) | [Blender](../../art/blender/generated/gatemic.blend) · [GLB](../../public/assets/models/gatemic.glb) · [Modellbau](../../tools/blender/gatemic.py) | [Blender](../../art/blender/generated/bellows.blend) · [GLB](../../public/assets/models/bellows.glb) · [Modellbau](../../tools/blender/bellows.py) |

## Vergleich am selben Standort

Alle Bildpaare zeigen den Spielrenderer bei 1.280 × 720 Pixeln auf **Hoch**. Die [Aufnahmedaten](../ausgestaltung/aurora/kandidaten.json) enthalten unter `implementation.views` die Kameraeinstellungen. Die Raum-IDs beginnen bei 0.

| Karte | Vorher | Jetzt |
| --- | --- | --- |
| Office 01 · Raum 17 | [![Freie Wand an der Kreuzung](before-office-main.jpg)](before-office-main.jpg) | [![Wasserspender am Durchgang](office-main.jpg)](office-main.jpg) |
| Airport 02 · Raum 60 | [![Geschlossener Schalter B3](before-airport-main.jpg)](before-airport-main.jpg) | [![Mikrofon an Gate B3](airport-main.jpg)](airport-main.jpg) |
| Tunnels 03 · Raum 137 | [![Vier durchgehende Leitungen](before-tunnels-main.jpg)](before-tunnels-main.jpg) | [![Faltenbalg am rechten Rohr](tunnels-main.jpg)](tunnels-main.jpg) |

## Office

Die [Wasserlinie](office-bottle.jpg) liegt 1,121 m über dem Boden. Beim Vorbeigehen verschiebt sich ihr hinterer Rand. Der [Flaschenshader](../../src/cooler.ts) berechnet diesen Effekt auf der getönten Außenhülle. Sie schreibt reguläre Tiefenwerte und lässt sich so auch vor den Bürofenstern darstellen. Die [beiden Druckhebel](office-tray.jpg) tragen Symbole für heißes und kaltes Wasser.

Der [Generator](../../tools/levels/assets.ts) sucht eine Kreuzung ohne Pinnwand. Hinter dem 45 cm breiten Gehäuse bleiben 13 cm Wandabstand, vor der Bedienseite 70 cm Platz. Der Spender erhält einen Kollisionskörper von 45 × 48 cm. Der Office-Klassiker behält seinen Grundriss und bleibt ohne Spender.

[Spätschicht · ID 17](office-face.jpg) · [Querflügel · ID 41](office-02-41.jpg) · [Glasarchiv · ID 52](office-03-52.jpg)

## Airport

Am [geschlossenen Schalter](airport-face.jpg) zeigt die [Mikrofonkapsel](airport-capsule.jpg) zum Personal. Die Anlage bleibt stumm. Der [Materialcode](../../src/gatemic.ts) zeichnet das Lochgitter, die Rillen des Schwanenhalses und das Symbol auf der [Sprechtaste](airport-key.jpg). Die [Montage](../../src/gatemicMount.ts) folgt der Drehung des Schalters. Der Sockel steht auf der Thekenplatte in 1,055 m Höhe. Neun Strahlen prüfen die Auflage am tatsächlichen Schaltermodell.

[Letzter Aufruf · ID 12](airport-01-12.jpg) · [Doppelterminal · ID 60](airport-staff.jpg) · [Transitsteg · ID 12](airport-03-12.jpg) · [Klassiker](airport-classic.jpg)

## Tunnels

Die [beiden Flansche](tunnels-side.jpg) umschließen das äußere graue Deckenrohr. Vier Zuganker halten den 48 cm langen Faltenbalg. Sein Innendurchmesser von 25 cm lässt das vorhandene Rohr durchlaufen. Die [Glanzlichter](../../src/bellows.ts) betonen die sechs Wellen. In der Kampagne liegt der Mittelpunkt 1,10 m vor der jeweiligen Traverse, im [Klassiker](tunnels-classic.jpg) mittig zwischen zwei Traversen am Lichtschacht.

| Karte | Räume mit Faltenbalg |
| --- | --- |
| [Rücklauf](tunnels-01-97.jpg) | 26, 97 |
| [Druckkammer](tunnels-02-161.jpg) | 64, 108, 161 |
| [Unterstrom](tunnels-near.jpg) | 82, 94, 137, 256 |

## Prüfung und Bestzeiten

| Modell | Dreiecke | Materialien | GLB | Kampagne 01 / 02 / 03 | Klassiker |
| --- | ---: | ---: | ---: | ---: | ---: |
| cooler | 3.548 | 3 | 148.656 Byte | 1 / 1 / 1 | 0 |
| gatemic | 1.084 | 3 | 49.268 Byte | 3 / 3 / 3 | 1 |
| bellows | 1.488 | 2 | 54.108 Byte | 2 / 3 / 4 | 1 |

Die Kampagne nutzt 62 der 69 GLBs und enthält 7.034 Instanzen. Für die drei obigen Bildpaare stieg die Zahl der Zeichenaufrufe von 141 auf 145, von 93 auf 97 und von 55 auf 57. Wasserspender und Mikrofon erhalten jeweils einen eigenen Kontaktschatten.

Die neun berechneten Routen stimmen Punkt für Punkt mit dem Stand der vorigen Modellrunde überein. Alle bisherigen Objekte, Wände und Lichtanker bleiben an ihrem Platz. Die drei zusätzlichen Kollisionskörper ändern die [Bestzeitenrevision](../../tools/levels/catalog.ts) der Office-Kampagne. Frühere Zeiten bleiben lokal unter ihrer alten Revision gespeichert. Die [aktuellen Zielläufe](../engine/wege/aurora/routes.json) zeigen dieselben Ergebniszeiten und Eingabebilder wie der [ursprüngliche Vergleich](../engine/wege/vorher/routes.json).

| Karte | Vorige Revision | Neue Revision | Länge |
| --- | --- | --- | ---: |
| Spätschicht | `6a6bdda249472b32` | `3a460e423e34d7d7` | 120,23 m |
| Querflügel | `e24f8320f1d124cb` | `f2291982a98b8b7b` | 138,32 m |
| Glasarchiv | `237614f6d84bc9b0` | `7594956fc3b23876` | 160,27 m |

[GLB-Prüfung](../../tools/blender/check.mjs) · [Montagetests](../../tests/aurora-utilities.test.ts) · [Klassiker](../../tests/placements.test.ts) · [Bestzeiten](../../tests/storage.test.ts)
