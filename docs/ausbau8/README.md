---
schema: restlicht.asset-release.v1
engine: "0.2.0"
catalog: ../ausgestaltung/aurora/kandidaten.json
models: [tasklamp, suitcase, ladder]
campaign_instances: 15
classic_instances: 3
changes_layout: false
---

# RESTLICHT · Gelenkleuchte, Kabinenkoffer und gesperrte Steigleiter

[Interaktive Galerie](../Blender-Kandidaten.html) · [Vorige Modellrunde](../ausbau7/README.md) · [Montageregeln](../../tools/levels/assetsInventory.ts) · [Kartenvergleich](../kampagne/Vergleich.md)

| Office · Spätschicht | Airport · Transitsteg | Tunnels · Rücklauf |
| --- | --- | --- |
| [![Federn und Reflektor zwischen zwei Monitoren](office-detail.jpg)](office-detail.jpg) | [![Gepäckband auf der Hartschale](airport-tag.jpg)](airport-tag.jpg) | [![Die Luke liegt bündig unter der Decke](tunnels-hatch.jpg)](tunnels-hatch.jpg) |
| [Blender](../../art/blender/generated/tasklamp.blend) · [GLB](../../public/assets/models/tasklamp.glb) · [Modellbau](../../tools/blender/tasklamp.py) | [Blender](../../art/blender/generated/suitcase.blend) · [GLB](../../public/assets/models/suitcase.glb) · [Modellbau](../../tools/blender/suitcase.py) | [Blender](../../art/blender/generated/ladder.blend) · [GLB](../../public/assets/models/ladder.glb) · [Modellbau](../../tools/blender/ladder.py) |

## Vergleich am selben Standort

Die drei Bildpaare zeigen die Spielansicht bei 1.280 × 720 Pixeln auf **Hoch**. Die Raum-IDs des Generators beginnen bei 0. Die [Aufnahmedaten](../ausgestaltung/aurora/kandidaten.json) enthalten unter `implementation.views` Kameraposition, Blickrichtung, Sichtfeld und Lichtzustand.

| Vorher | Mit Blender-Modell | Ort |
| --- | --- | --- |
| [![Freie Fläche auf dem Tisch](before-office-main.jpg)](before-office-main.jpg) | [![Leuchte zwischen den Monitoren](office-main.jpg)](office-main.jpg) | Office 01 · Fensterplatz · ID 28 |
| [![Leerer Wagen](before-airport-main.jpg)](before-airport-main.jpg) | [![Ein Koffer auf dem Wagen](airport-main.jpg)](airport-main.jpg) | Airport 03 · Wartehalle · ID 71 |
| [![Käfigleuchte an der Betonwand](before-tunnels-main.jpg)](before-tunnels-main.jpg) | [![Leiter und Luke neben der Käfigleuchte](tunnels-main.jpg)](tunnels-main.jpg) | Tunnels 01 · Abzweig · ID 143 |

## Office

Die Gelenkleuchte bleibt ausgeschaltet. Am Fensterarbeitsplatz in „Spätschicht“ schaltet **L** im Entwicklermodus das Deckenpanel um. Bei gleichem Blickwinkel lässt sich der Schatten des Reflektors auf der Tischplatte und der Gelenke an der Wand verfolgen.

| Deckenpanel an · Ultra | Deckenpanel aus · Ultra |
| --- | --- |
| [![Schirm und Gelenke werfen Schatten](office-on.jpg)](office-on.jpg) | [![Fensterlicht am ausgeschalteten Panel](office-off.jpg)](office-off.jpg) |

Der Fuß steht auf 79 cm Höhe und 21,5 cm hinter der Tischmitte. Vorn bleibt Platz für ein Telefon. Die [Materialfunktion](../../src/tasklamp.ts) verleiht dem Schirm und den Stahlarmen unterschiedliche Reflexe. In [Querflügel](office-02.jpg) und [Glasarchiv](office-03.jpg) fällt kühles Fensterlicht auf den Lack. Im [integrierten Klassiker](../../src/office.ts) bleiben die drei Standfüße frei von Trennwandklemmen.

## Airport

Je ein Wagen an einer Sitzinsel trägt einen bordeauxroten Hartschalenkoffer. Die Rückseite folgt der um 8,25° geneigten Ablage und berührt vier Querstreben. Die [Doppelrollen](airport-wheel.jpg) bleiben innerhalb des Wagenumrisses. Der [gefaltete Anhänger](../../src/suitcase.ts) nennt den Flug RL 331 nach Oslo. Im Klassiker bleiben die drei ineinandergeschobenen Wagen leer.

[Letzter Aufruf · ID 43](airport-01.jpg) · [Doppelterminal · ID 83](airport-02.jpg) · [Transitsteg · ID 71](airport-close.jpg)

## Tunnels

Die Leiter beginnt 42 cm über dem Boden. Sechs Befestigungen halten sie an der Betonwand, 1,36 m nördlich der mittigen Käfigleuchte. Vor den Holmen bleiben mindestens 75 cm frei. Die 88 × 88 cm große Luke schließt in 3,35 m Höhe an die Decke an. Das [Sperrblech mit Vorhängeschloss](tunnels-lock.jpg) kennzeichnet den Aufstieg als gesperrt. Die [Beschriftung](../../src/ladder.ts) liegt auf der Oberfläche des Blechs. Im Klassiker beanspruchen umlaufende Wandrohre den Montagebereich und die Decke liegt höher.

[Rücklauf · Blick aus der Hocke](tunnels-low.jpg) · [Druckkammer · ID 205](tunnels-02.jpg) · [Unterstrom · ID 78](tunnels-03.jpg)

## Technische Prüfung

| Modell | Dreiecke | Materialien | GLB | Kampagne 01 / 02 / 03 | Klassiker |
| --- | ---: | ---: | ---: | ---: | ---: |
| tasklamp | 2.276 | 3 | 83.828 Byte | 2 / 3 / 4 | 3 |
| suitcase | 2.728 | 3 | 113.284 Byte | 1 / 1 / 1 | 0 |
| ladder | 2.388 | 3 | 135.424 Byte | 1 / 1 / 1 | 0 |

Die Kampagne enthält 6.999 Instanzen aus 56 der 63 GLBs. Der [Generator](../../tools/levels/assets.ts) wählt die neuen Standorte nach der übrigen Einrichtung aus. Die neun Karten behalten ihre Wände, Hindernisse, Lichtanker und bisherigen Objektpositionen. Die neuen Modelle benötigen keine zusätzlichen Lichtquellen oder Bodenkollisionen.

An den drei Vergleichspositionen stieg die Anzahl der Zeichenaufrufe im Szenenprüfer von 82 auf 86 in Office, von 74 auf 77 in Airport und von 61 auf 64 in Tunnels. Die zusätzliche Zeichenoperation im Office erzeugt den Kontaktschatten unter den Lampenfüßen. Die Messwerte gelten für die abgebildeten Blickwinkel auf **Hoch**.

Die [Modellprüfung](../../tools/blender/check.mjs) kontrolliert Anker, Materialgruppen, UV-Koordinaten, die geneigte Auflage und die Trennung von Leiter und Luke. Die [Montagetests](../../tests/aurora-fittings.test.ts) prüfen alle neun Karten und messen den Kontakt zwischen den tatsächlichen GLBs von Wagen und Koffer. Die [Tests des Klassikers](../../tests/placements.test.ts) prüfen Tischhöhe und Abstand zu Telefonen, Bildschirmen und Trennwänden.
