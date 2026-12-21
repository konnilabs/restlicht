---
schema: restlicht.art-review.v1
theme: office
engine: "0.2.0"
revision: faa7443
status: completed
implemented: 5
remaining: 0
maps: ["office-01", "office-02", "office-03", "office"]
units: m
coordinate_order: [x, y, z]
---

# Office · Spuren der letzten Schicht

**[Rang 5 ist umgesetzt](../../ausbau10/README.md).** Die [Wasserspender](../../ausbau10/office-face.jpg) stehen in den Räumen mit den IDs 17, 41 und 52. Die [Wasserlinie](../../ausbau10/office-bottle.jpg) reagiert auf die Blickrichtung. Alle drei Karten haben neue Bestzeitenrevisionen. Der integrierte Office-Klassiker bleibt unverändert.

**[Rang 4 ist umgesetzt](../../ausbau9/README.md).** Die Stechuhren hängen jeweils an einer Nebentür ohne Garderobe, in der Kampagne in den Räumen mit den IDs 36, 16 und 65. Im [integrierten Klassiker](../../ausbau9/office-classic.jpg) hängt die Uhr am östlichen Türpaar.

**[Rang 3 ist umgesetzt](../../ausbau8/README.md).** Die Kampagnenkarten enthalten zwei, drei und vier Gelenkleuchten. Drei weitere stehen im integrierten Klassiker. Am Pilotplatz zeigen die Aufnahmen mit [eingeschaltetem](../../ausbau8/office-on.jpg) und [ausgeschaltetem](../../ausbau8/office-off.jpg) Deckenpanel den Schattensprung.

**[Rang 2 ist umgesetzt](../../ausbau7/README.md).** Die vier Garderoben hängen jeweils neben einer Nebentür, mit 20 cm Abstand zum Rahmen.

**[Rang 1 ist umgesetzt](../../ausbau6/README.md).** Die Kartons stehen 9,5 cm näher an der vorderen Schrankkante als im Entwurf. Die folgenden Anker und Stückzahlen beschreiben die ursprüngliche Stellprobe.

**Erste Wahl sind zwei Archivkartons auf dem Schrank im Kopierraum 20.** Vom südlichen Eingang in Spätschicht sieht man die ganze Schrankkante vor der warm beleuchteten Wand. Der höhere Karton aus Kraftpappe und der etwas zurückgesetzte blaugraue Karton unterbrechen diese Linie. Aus der Nähe kommen die Griffschlitze und das lose Ende eines Etiketts dazu. Die Schranktüren bleiben lesbar und die Laufwege frei.

Die drei Karten haben zusammen 170 Räume, 115 baugleiche Aktenschränke und 87 Doppeltische. Der größte Gewinn liegt in den Unterschieden zwischen benachbarten Räumen. Wenige klar erkennbare Dinge auf Schulterhöhe oder darüber helfen, eine Abzweigung wiederzuerkennen. In der [vorigen Runde](../Office.md) kamen bereits Pinnwände, Tischtelefone, Deckengitter und Aktenvernichter hinzu.

## Ursprüngliche Vorschläge in Einbaureihenfolge

Die Stückzahlen sind Zielwerte **je Karte**. Die Dreieckszahlen sind Budgets pro GLB, bei den Kartons für das ganze Paar. Alle Maße folgen der Reihenfolge Breite × Höhe × Tiefe.

| Rang | Motiv und Ausarbeitung | Maße in Metern | Zielzahl | Dreiecke · Aufwand |
| --- | --- | --- | --- | --- |
| 1 | **Archivkartons mit Griffschlitzen.** Unterschiedlich hohe Deckel, gefalzte Ecken, vertiefte Schlitze und zwei kurze Lageretiketten. Matte Pappe hebt sich von der lackierten Stahlkante ab. | 0,96 × 0,325 × 0,44 | 3–5 Paare | 900–1.500 · gering |
| 2 | **Wandgarderobe mit vergessenem Schal.** Vier gebogene Doppelhaken auf Esche. Nur an einer Leiste pro Karte hängt ein rostfarbener Schal. Große Falten und ein kürzeres Ende geben ihm im Fensterlicht eine markante Form. | 1,04 × 1,08 × 0,165 | 1–2 | 1.600–2.600 · mittel |
| 3 | **Gelenkleuchte am Doppeltisch.** Flacher Fuß, zwei geknickte Arme und ein emaillierter Reflektor. Die Leuchte bleibt aus. Am Pilotplatz muss das Deckenpanel den Schatten der Gelenke auf der Platte verändern. | 0,43 × 0,52 × 0,33 | 2–4 | 1.400–2.300 · mittel |
| 4 | **Stechuhr mit Kartenfach.** Mechanischer Stempler mit Hebel und zwei vergilbten Zeitkarten im fast leeren Register. Das kalte Streiflicht sollte die gestaffelten Fachkanten erfassen. Auf ein leuchtendes Display verzichten, damit keine Bedienaufforderung entsteht. | 0,59 × 0,66 × 0,16 | 1 | 1.200–2.000 · mittel |
| 5 | **Wasserspender mit Restfüllung.** Zwei Druckhebel, Tropfschale, bläuliche Flaschenrippen und ein schmaler Wasserstand. Zuerst eine getönte, undurchsichtige Außenhülle mit Glanz testen, damit die Glasfassade dahinter sauber bleibt. | 0,45 × 1,435 × 0,48 | 1 | 2.200–3.600 · hoch |

## Konkrete Anker und Freiräume

Raum-IDs zählen ab null. Der Kopierraum mit der ID 19 trägt im Spiel die Nummer 20. Die Weltkoordinaten bezeichnen jeweils die untere Mitte, bei Wandmodellen die untere Mitte der Rückseite. Die lokale Vorderseite zeigt nach +Z. Drehungen erfolgen um Y.

| Modell | Erste Stelle und Weltkoordinaten (X · Y · Z) | Montage |
| --- | --- | --- |
| Kartons | [Spätschicht](../../../public/levels/office-01.json), ID 19, `19/cabinet` · (43,21 · 2,00 · 15,665), 0° | Neuer Auflagepunkt auf der [Schrankdeckplatte](../../../tools/blender/cabinet.py) bei lokal (−0,43 · 2,00 · 0,035). Die Schrankdrehung übernehmen. Uhren im Umkreis von 1,17 m um den Auflagepunkt in der Bodenebene aussparen. |
| Garderobe | [Querflügel](../../../public/levels/office-02.json), ID 48, `h3.75-45` · (2,425 · 0,85 · 45,10), 0° | An derselben Massivwand wie die Nebentür, seitlich um ±1,325 m gegen die Türmitte versetzt. Das lässt 20 cm zum Rahmen. Vorne 64 cm frei halten. In der Fensternische bleibt der Boden leer. |
| Leuchte | Spätschicht, ID 28, `28/desk` · (3,75 · 0,79 · 37,005), 180° | [Tischanker](../../../tools/blender/desk.py) um lokal −0,215 m in Z verschieben. Hinter dem vorderen Telefonplatz bleiben rund 5 cm Abstand. Ein zusätzlicher Lichtpass entfällt. Mit **L** in beiden Schaltzuständen des Pilotpanels vergleichen. |
| Stechuhr | [Glasarchiv](../../../public/levels/office-03.json), ID 65, `h18.75-60` · (17,67 · 1,16 · 59,90), 180° | 1,08 m seitlich zur Türmitte, mit 68 cm Bedienraum. An einer Tür entweder Stechuhr oder Garderobe wählen. Griffe, Türrahmen und Glasflächen freihalten. |
| Wasserspender | Spätschicht, ID 17, `v22.5-18.75/1` · (22,97 · 0 · 21,5225), +90° | An der Kreuzung mit vier Panels das Wandstück südlich der breiten Öffnung nutzen. Gehäuserückseite 13 cm vor der Wand, 70 cm freier Raum vor den Hebeln. Die Sicht zum Fenster bleibt offen. |

**Integrierter Klassiker.** Im warmen Kopierraum 04 bietet sich der Schrank bei (11,4 · 0 · 10,6) an. Der gleiche lokale Versatz ergibt (11,365 · 2,00 · 10,17) bei −90°. Am zweiten Schrank würde das Paar vor dem Archivschriftzug stehen. Dort bleibt die Oberkante frei. Die [klassischen Tische](../../../src/office.ts) tragen zusätzliche Trennwände. Vor einer Übernahme der Leuchte den Abstand zu deren Klemmen prüfen.

## Ergebnis der Platzprobe

Die drei [Kartenexporte](../../../public/levels/) wurden mit den tatsächlichen GLB-Abmessungen aus dem [Manifest](../../../public/assets/models/manifest.json) und den Funktionen `context`, `occupied` und `issue` aus der [Möbelplatzierung](../../../tools/levels/assets.ts) geprüft. Die neuen Objekte waren maßhaltige Hüllquader in einer separaten Prüfung. Je Kartonpaar und Leuchte blieb nur der eigene Träger vom Kollisionsvergleich ausgenommen. Wandmodelle wurden beidseits der vorhandenen Nebentüren geprüft. Beim Spender zählen Kreuzungen mit mindestens einer freien mittigen Position auf einem massiven Wandstück außerhalb der Bedien- und Durchgangsflächen. Kreuzungen mit Pinnwänden blieben ausgenommen.

| Karte | GLB-Instanzen heute | Schränke für Kartons | Türen für Garderobe | Tische für Leuchte | Türen für Stechuhr | Kreuzungen für Spender |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Office 01 | 396 | 29 / 29 | 5 / 22 | 18 / 18 | 6 / 22 | 7 |
| Office 02 | 630 | 33 / 40 | 8 / 31 | 34 / 34 | 11 / 31 | 10 |
| Office 03 | 728 | 43 / 46 | 9 / 37 | 35 / 35 | 15 / 37 | 14 |

**Die Standorte sind einzeln geprüft.** Für den Bodenständer wurde zusätzlich je ein Kollisionskörper pro Karte in den [Navigationsanalysator](../../../tools/levels/analyzerNavigation.ts) eingesetzt. In 01/17, 02/41 bei (13,6225 · 0 · 44,53), 180°, und 03/52 bei (59,53 · 0 · 38,8775), −90°, blieb jeweils die gesamte Punktfolge zum Ziel erhalten. Die Wege maßen 120,23 m, 138,32 m und 160,27 m. Ein neuer Bodenkörper verändert dennoch die [Bestzeitenrevision](../../../tools/levels/catalog.ts#L38). Die rechnerische Vorprüfung und der endgültige Einbau erzielten dieselben Weglängen.

Für die Sichtprüfung diente der [Szenenprüfer](../../../tools/scene.ts) in Chromium mit aktivierten Lichtproben auf Hoch. Zusätzlich zu den fünf Nahansichten wurde die Sicht vom südlichen Eingang des Kopierraums geprüft, bei (41,25 · 22,58) in X/Z, Blickwinkeln −0,172 und −0,04 rad sowie 65° vertikalem Sichtfeld. Am Klassiker lag die Kamera bei (9 · 10,96), −1,26 und 0,04 rad sowie 64°. Die Kartonprobe veranschaulicht den Maßstab. Materialien und Platzierung der endgültigen Modelle zeigen die oben verlinkten Bildvergleiche.

Die [Montageregeln](../../../tools/levels/assetsInventory.ts) enthalten die Schrankauflage und die fünf neuen Modellrollen. Im Querflügel steht der Wasserspender am anderen Wandstück derselben Kreuzung bei (14,53 · 0 · 44,0225), −90°. Die [Montagetests](../../../tests/aurora-utilities.test.ts) prüfen den freien Platz vor den Hebeln und die gesperrte Stellfläche in allen drei Karten.
