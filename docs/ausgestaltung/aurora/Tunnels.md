---
schema: restlicht.art-review.v1
theme: tunnels
engine: "0.2.0"
revision: faa7443
status: completed
implemented: 5
remaining: 0
maps: ["tunnels-01", "tunnels-02", "tunnels-03", "tunnels"]
units: m
coordinate_order: [x, y, z]
---

# Tunnels · Wartung an der Pumpenstrecke

**[Rang 5 ist umgesetzt](../../ausbau10/README.md).** Die drei Karten enthalten zwei, drei und vier [Faltenbälge](../../ausbau10/tunnels-near.jpg) am äußeren Deckenrohr. Im [Klassiker](../../ausbau10/tunnels-classic.jpg) sitzt ein weiterer am Lichtschacht. Die folgende Standortstudie zeigt die ursprünglichen Vorschläge. Der [Einbaubericht](../../ausbau10/README.md) listet die gewählten Räume.

**[Rang 4 ist umgesetzt](../../ausbau9/README.md).** Zwei, drei und drei [Kabeltrommeln](../../ausbau9/tunnels-coil.jpg) stehen auf den Deckelsicken der Wartungskisten. Die Montagehöhe beträgt 1,0985 m. Der Generator hält die Sicht auf Wandeinbauten frei.

**[Rang 3 ist umgesetzt](../../ausbau8/README.md).** Die drei Leitern sitzen in den Räumen mit den IDs 143, 205 und 78. Die [Deckenluke](../../ausbau8/tunnels-hatch.jpg) schließt auf 3,35 m mit der Decke ab. Die gesperrten Aufstiege bleiben reine Dekoration.

**[Rang 2 ist umgesetzt](../../ausbau7/README.md).** Alle 19 Zugänge und zwei Wandflächen im Klassiker tragen Emailletafeln. Die Überschneidungen mit Rohren und Leuchten sind behoben.

**[Rang 1 ist umgesetzt](../../ausbau6/README.md).** In jedem der drei Kampagnenlevel hängt ein Kettenzug an der vorgeschlagenen Stelle. Die folgenden Bestandszahlen beschreiben die Prüfung vor dem Einbau.

**Kettenzug in Druckkammer.** Durch den Westzugang von Pumpenraum 101 sieht man zwei Maschinen. Über dem blauen Motor an der Ostwand bleibt zwischen Traverse und Beton Platz für eine kurze Laufschiene. Der ockergelbe Rollenblock und ein einzelner Stahlhaken zeichnen sich unter der Decke ab. Auf dem Boden bleiben beide Wege und die Bedienseite der Pumpe frei.

**Ursprünglicher Befund.** An 11 von 19 Zugängen reichten die Schilder rechnerisch 24 mm in die Deckenrohre. Gut sichtbar war die Überdeckung in Rücklauf am Zugang zur Nummer 68.

## Bestand nach Aurora

Die [vorige Runde](../Tunnels.md) brachte Doppelrosetten, Abluftgitter, Wandkästen und im integrierten Klassiker die oberen Rohrschellen. Die folgenden Zahlen stammen aus den aktuellen Exporten. Als ruhige Räume zählen hier Module, die laut Modellliste allein eine Traverse und Käfigleuchten enthalten. Die vier Deckenrohre gehören zur [Architektur](../../../src/renderCampaign.ts).

| Kampagnenkarte | Räume | GLB-Instanzen | Ruhige Räume | Pumpen | Kisten | Schilder mit Rohrkontakt / gesamt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [01 Rücklauf](../../../public/levels/tunnels-01.json) | 168 | 761 | 30 | 33 | 80 | 5 / 6 |
| [02 Druckkammer](../../../public/levels/tunnels-02.json) | 224 | 1.036 | 41 | 46 | 120 | 4 / 6 |
| [03 Unterstrom](../../../public/levels/tunnels-03.json) | 285 | 1.296 | 49 | 55 | 168 | 2 / 7 |

## Ursprüngliche Vorschläge in Einbaureihenfolge

Die Stückzahlen sind Zielwerte je Kampagnenkarte. Dreieckszahlen sind Budgets pro GLB. Alle Maße in Metern, bei der Schiene in Längsrichtung × Höhe × Breite.

| Rang | Motiv und Ausarbeitung | Maße | Zielzahl | Dreiecke · Aufwand |
| --- | --- | --- | --- | --- |
| 1 | **Geparkter Kettenzug über der Pumpe.** Verschraubte Deckenplatten, I-Träger, ockergelbe Laufkatze und kurzer Kettenstrang mit gesichertem Haken. Matt lackierte Flächen und blanke Hakenkante im seitlichen Käfiglicht. | 2,00 × 1,17 × max. 0,42 | 1 | 3.000–5.000 · hoch |
| 2 | **Emailliertes Pumpenraumschild.** Aufgekantetes Trägerblech, vier Schraubenköpfe und eine rotbraune Front mit heller Beschriftung. Die bisherigen Textflächen ersetzen. | 1,66 × 0,24 × 0,036 | 6 / 6 / 7 | 350–650 · gering |
| 3 | **Gesperrte Steigleiter mit Deckenluke.** Verzinkte Holme, geriffelte Sprossen, Wandfüße und ein verriegeltes Sperrblech. Die geschlossene Luke bleibt dunkel, damit sie kein zweites Ziel andeutet. | 0,58 × 2,81 × 0,18, Luke 0,88 × 0,88 | 1 | 1.600–2.500 · mittel |
| 4 | **Kabeltrommel auf der Wartungskiste.** Dunkler Rohrbügel, vier Gummifüße, eng gewickeltes orangefarbenes Kabel und eingeklipster Stecker. Das Kabel endet am Bügel. | 0,40 × 0,44 × 0,30 | 2–3 | 1.200–2.200 · mittel |
| 5 | **Faltenbalg am Deckenrohr.** Zwei Flansche mit Zugankern und sechs Wellen im Edelstahl. Den Glanz auf die Faltenkämme begrenzen. | Länge 0,48, Außen-Ø 0,33 | 2–4 | 900–1.500 · mittel |

## Probeanker für die Kampagne

Die Zahlen vor den Klammern sind interne Raum-IDs ab null. Im Spiel trägt der Pumpenraum die Nummer ID + 1. Die Klammern enthalten Weltkoordinaten in der Reihenfolge **X · Y · Z**. Beim Schild ist der Raum auf der beschrifteten Seite des Durchgangs angegeben.

| Objekt und Bezugspunkt | 01 Rücklauf | 02 Druckkammer | 03 Unterstrom |
| --- | --- | --- | --- |
| Kettenzug · Mitte der Schiene an der Decke | 67 (67 · 3,35 · 27) | 100 (29 · 3,35 · 39) | 152 (1 · 3,35 · 51) |
| Schild · Rückseite am Sturz | 81 → 67 (69 · 2,78 · 30,10) | 36 → 52 (27 · 2,78 · 17,90) | 171 → 152 (3 · 2,78 · 54,10) |
| Leiter · Unterkante an der Wand | 143 (23,90 · 0,42 · 61,64) | 205 (78,10 · 0,42 · 73,64) | 78 (17,90 · 0,42 · 25,64) |
| Trommel · Fußebene auf der Kiste | 94 (63 · 1,0985 · 41,06) | 125 (81 · 1,0985 · 47,06) | 125 (70,9725 · 1,0985 · 36,94) |
| Faltenbalg · Achse des äußeren grauen Rohrs | 144 (27,875 · 3,06 · 61,90) | 79 (93,875 · 3,06 · 25,90) | 137 (27,875 · 3,06 · 43,90) |

1. **Schiene über dem Motor.** Die Drehung des [Pumpensockels](../../../tools/blender/pump.py) übernehmen, in den drei Proben +90°, −90°, +90°. Die Aufhängung sitzt an der Betondecke. Lokale X-Positionen der beiden Platten ±0,78 m, Rollenblock bei −0,44 m. Mit maximal 42 cm Gesamtbreite verbleiben 51,5 cm zur Traverse. Hakenunterkante 2,18 m, höchster Punkt der Pumpe 1,84 m. Die dunklere Pumpe in 01 zuerst mit dem Prüflicht vergleichen. Bei unlesbarer Silhouette den Standort wechseln.
2. **Tafel über der Zarge.** Bisher reicht die Schriftfläche von 2,681 bis 2,959 m. An Nord- und Südzugängen liegt die Unterkante der vier Rohre auf 2,935 m. Die Tafel von 2,66 bis 2,90 m lässt unten 30 mm zur Zarge und oben 35 mm zu den Rohren. Die Aufschrift samt Raumnummer per gemeinsamer Textur direkt auf die Front legen, die alte Ebene entfernen.
3. **Aufstieg neben der Leuchte.** Die Wände `v24-63`, `v78-75` und `v18-27` sind jeweils sechs Meter lang. Die Leiter sitzt 1,36 m nördlich der mittigen Lampe. 75 cm vor der Leiter frei halten. Die Luke sitzt 61 cm vor der Wand unter der Decke. Zwischen Luke und Holmen die Deckenleiste frei lassen. Bei ungünstigem Blickwinkel auch geduckt prüfen.
4. **Trommel auf den Deckelsicken.** Vier Strahltests am [Kistenmodell](../../../public/assets/models/crate.glb) trafen bei lokal X ±0,14 und Z ±0,13 die Sicken auf Y 1,0985. Der [vorhandene Anker](../../../tools/blender/crate.py) `lid` auf 1,12 m würde die Füße um 21,5 mm schweben lassen. Die Drehung der Kiste übernehmen. Kisten unter anderen Einrichtungen aussparen.
5. **Kompensator am Rohr.** An der äußeren grauen Leitung ist X = Raumzentrum + 0,875 m. Die Probe sitzt jeweils 1,10 m nördlich der Traverse. Der Achsabstand von 37 cm lässt bei 33 cm Außendurchmesser 8 cm zur Nachbarleitung. Die Kontur um das bestehende Rohr mit 25 cm Durchmesser legen. Die Endringe und Durchführungen bleiben frei.

## Integrierter Klassiker und Abnahme

Im [Klassiker](../../../src/tunnels.ts) steht die Kiste bei (13,60 · 0 · 28,50) im Schatten vor der lange einsehbaren Schlauchstation. Den Deckel dort frei lassen. Am Schild „02 / PUMPEN“ überlagern sich dagegen die Höhenbereiche von Käfigleuchte und alter Textfläche. Als zweite Verwendung der Emailletafel bietet sich die Rückseite bei (19,96 · 1,67 · 13,10) an. Bei 24 cm Höhe bleiben 9 cm bis zur Unterkante der Leuchte. Das umlaufende untere [Wandrohr](../../../src/pipes.ts) liegt auf 1,245 m. Den Zugang am blauen Lichtschacht weiterhin frei halten.

Der [Szenenprüfer](../../../tools/scene.ts) zeigte die 15 Kampagnenstellen und zwei Ansichten des Klassikers in Chromium auf Hoch mit aktiven Lichtproben. Für die Kampagne wurden 37 Hüllkörper einschließlich der Luken und Bedienflächen gegen die bestehenden GLBs aus dem [Manifest](../../../public/assets/models/manifest.json) geprüft. Die eigene Kiste blieb beim Test ihrer Auflage ausgenommen. Die Standorte liegen in Räumen der Referenzwege. Die spätere Auswahl im [Generator](../../../tools/levels/assets.ts) sollte ausschließlich über lokale Träger und Nachbarn erfolgen.

Alle fünf Modelle kommen ohne neue Standfläche am Boden aus. Die [Montageregeln](../../../tools/levels/assetsInventory.ts) verankern den Faltenbalg an der vierten Rohrachse. Der [Einbaubericht](../../ausbau10/README.md) dokumentiert die zusätzlichen Zeichenaufrufe und zeigt das Modell unter warmem und kaltem Licht.
