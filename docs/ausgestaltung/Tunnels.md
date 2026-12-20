# Tunnels · Licht, Leitungen und Wasser

Alle vier Modelle sind eingebaut. Im Klassiker ersetzen zehn [obere Doppelschellen](index.html#tunnels/7) einfache Ringe. Die folgende Bestandsaufnahme dokumentiert den Ausgangsstand.

**Als Erstes lohnt sich je ein kalter Lichtschacht an einer Weggabelung.** Das fertige Modell gibt einem ganzen Abschnitt eine wiedererkennbare Lichtstimmung und hält beide Wege frei. Als nächstes Blender-Objekt empfehle ich eine verschraubte Doppelrosette dort, wo die roten und grauen Rohrpaare in den Beton laufen.

## Sichtprobe in Unterstrom

| Aktueller Stand | Entwurf mit dem vorhandenen Lichtschacht |
| --- | --- |
| [![Leere Westwand an der Abzweigung](tunnels/03-aussenwand.jpg)](tunnels/03-aussenwand.jpg) | [![Kaltes Licht auf Decke, Boden und Kiste](tunnels/03-lichtschacht-entwurf.jpg)](tunnels/03-lichtschacht-entwurf.jpg) |

Der Blick geht vom östlichen Zugang auf die Westwand von Raum 209. Die [Anmarschrichtung durch zwei Durchgänge](bilder/tunnels-03-02.jpg) bietet freie Sicht auf diese Wand. Die warme Wandleuchte bleibt erhalten. Beide Abzweige bleiben gleichwertig.

Für den Entwurf habe ich eine Kopie der Karte im Arbeitsspeicher mit [shaft.glb](../../public/assets/models/shaft.glb), einer hellen Rückfläche und einem kühlen Lichtanker gerendert. Position der Kamera in Metern (5,76 / 69), Blick nach Westen, 70° Sichtfeld, 1.280 × 720, Hoch. Im selben Bild stieg die Zahl der Draw Calls von **53 auf 57**, die der Dreiecke von **219.098 auf 225.266**. Die Messung gilt für diese Ansicht ohne Lichtstrahlen und Staub. Das Spiel und die exportierten Karten sind unverändert.

## Was den Unterschied macht

Der [Klassiker](bilder/tunnels-00.jpg) verbindet drei umlaufende Wandrohre, einen blauen Schacht, Tropfen und einen Rost in einer einzigen Blickachse. In der Kampagne durchquert man viele 6 × 6 m große Räume mit denselben vier Deckenrohren. Die Wände wirken nach mehreren Durchgängen ähnlich. [Rücklauf](bilder/tunnels-01-04.jpg) hat eine überzeugende Schlauchstation. In [Druckkammer](bilder/tunnels-02-00.jpg) hängen zwei gleich aussehende Messkästen in derselben Sichtachse. In [Unterstrom](bilder/tunnels-03-10.jpg) bleibt als Orientierung oft nur eine Kiste.

| Karte und Originaldaten | Räume | GLB-Instanzen inkl. Ziel | Nur Traverse und Käfigleuchten¹ | Kisten | Messkästen | Haspeln |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [01 Rücklauf](../../public/levels/tunnels-01.json) | 168 | 746 | 34 | 80 | 69 | 23 |
| [02 Druckkammer](../../public/levels/tunnels-02.json) | 224 | 1.015 | 44 | 120 | 82 | 35 |
| [03 Unterstrom](../../public/levels/tunnels-03.json) | 285 | 1.269 | 53 | 168 | 98 | 39 |

¹ Gezählt nach `campaign.instances` pro Raum. Bauteile aus [renderCampaign.ts](../../src/renderCampaign.ts) wie Rohre, Wände und Zargen kommen hinzu. Von 677 Räumen haben 131 ausschließlich diese zwei Modelltypen. Viele davon dürfen leer bleiben. Die 368 bereits vorhandenen Kisten sprechen gegen eine pauschale Erhöhung ihrer Dichte.

## Vorhandene Modelle gezielt einsetzen

Der [Regelkatalog](../../tools/levels/assetsInventory.ts) reserviert vier fertige Tunnels-Modelle für den [Klassiker](../../src/tunnels.ts). Keines der vier erscheint in den drei Kampagnenexporten. Alle übrigen Tunnels-Modelle aus dem [Manifest](../../public/assets/models/manifest.json) werden dort eingesetzt.

| Priorität | Gruppe | Einbau und Umfang pro Kampagnenkarte |
| --- | --- | --- |
| 1 | [Lichtschacht](../shaft.jpg) | Einmal an einer massiven Außenwand, 2,60 m freie Breite und Mitte auf 2,34 m Höhe. Licht an die Wandnormale und den Modellanker koppeln. Strahlen und Staub erst nach Prüfung gegen Wände und Rohrleitungen ergänzen. |
| 2 | [Kondensatleitung](../condensate-detail.jpg) und [Ablauf](../drain-puddle.jpg) | Ein Pumpenraum mit sichtbarer Tropfquelle und kurzer feuchter Spur zum Rost. Gemeinsam 14.304 Dreiecke und neun Teilflächen mit eigenem Material. Weitere Roste nur an geeigneten Wartungsstellen. |
| 3 | [Kantenschutz](../cornerguard-detail.jpg) | Ein bis zwei Paare an stark beanspruchten Pumpenraumzugängen. Die Hülse ist außen 21,2 cm breit, die Kampagnenzarge 23,8 cm tief. Zuerst eine passende Zargenvariante bauen und bündig einlassen. Die lichte Breite von 2,10 bzw. 3,40 m bleibt erhalten. |

### Konkrete Einbauorte

Die Werte bezeichnen **interne Raum-IDs** und die Weltkoordinaten X / Z in Metern. Die Beschriftung der Pumpenräume zeigt die ID plus eins. Die Kandidaten liegen auf den Referenzwegen. Die Plätze wurden anhand von Modellgrenzen, Bedienflächen, Rohrlagen, Türen und Freihaltezonen vorgeprüft. Ein vollständiger Generatorlauf mit den neuen Regeln steht für die Umsetzung aus.

| Plan | Lichtschacht an der Westwand, Blickrichtung des Gitters +X | Kondensat an der vorhandenen Traverse, Höhe 3,35 m | Rostmitte im selben Raum |
| --- | --- | --- | --- |
| [01](../kampagne/tunnels-01.svg) | ID 112 bei 0,10 / 51 | ID 67 bei 69 / 27 | 70,20 / 28,10 |
| [02](../kampagne/tunnels-02.svg) | ID 96 bei 0,10 / 39 | ID 52 bei 27 / 21 | 27,70 / 22,10 |
| [03](../kampagne/tunnels-03.svg) | ID 209 bei 0,10 / 69 | ID 152 bei 3 / 51 | 4,20 / 52,10 |

* **Mechanik.** Die [Kupferleitung](../../tools/blender/condensate.py) sitzt mit zwei Halteplatten unter der Traverse. Beide Modelle teilen sich Ursprung und Drehung. Die [Platzierungsprüfung](../../tools/levels/assets.ts) braucht eine explizite Elternbeziehung für diese Überlappung. Die beiden Tropfpunkte folgen den transformierten Ankern `dropA` und `dropB`.
* **Entwässerung.** Der Rost taucht 11,8 cm in den Boden ein. Er benötigt eine eigene Regel für Bodeneinbau und pro Raum eine lokale Aussparung von 94 × 54 cm in [recessedFloor](../../src/floor.ts). Die 10 mm breite Auflage verdeckt die Fuge. Der Rost ist begehbar. Die Spur zwischen beiden Tropfpunkten und Rost bleibt frei von Pumpensockeln.
* **Ton und Wasser.** [audio.ts](../../src/audio.ts) verwendet derzeit die Pumpenräume als Ersatz für die fehlende Tropfquelle. Sobald eine Leitung vorhanden ist, wird sie zum Tonanker. [Kit](../../src/kit.ts), [Tropfen](../../src/condensate.ts) und [Wasser](../../src/puddles.ts) brauchen lokale Koordinaten für Tropfen, Schrittwellen und Reflexion. Zuerst eine begrenzte Feuchtigkeitsmaske testen. Eine bewegte Spiegelung verursacht einen zusätzlichen Renderdurchlauf und gehört separat gemessen.

## Neue Blender-Kandidaten

![Rohrpaare über dem ersten Durchgang von Druckkammer](tunnels/02-rohre.jpg)

Am Start von Druckkammer verschwinden die vier Rohre unmittelbar hinter den dunklen Ringen im Beton. Die [Größenprobe am Durchgang](probe/tunnels-02-mass-0-entwurf.jpg) und die [Nahansicht](probe/tunnels-02-mass-1-entwurf.jpg) zeigen Flansche mit Dichtungen als temporäre Geometrie in einer separaten Prüfszene. Die folgenden Werte sind **Planungsbudgets** je Modell und Karte.

| Rang | Objekt | Erste Position und Montage | Stück | Dreiecke je Stück |
| --- | --- | --- | ---: | ---: |
| 1 | Doppelrosette mit Gummilippen, geteiltem Stahlring und Sechskantschrauben | 02, ID 208, zum Durchgang Richtung Norden. Zentren X 2,31 und 3,69, Y 3,06, Z 78,10. Je zwei Öffnungen für Ø 25 cm mit 37 cm Achsabstand. Auf den Sturz setzen, Abstand zum vorhandenen Ring lassen. Bei Beschriftungen auslassen. | 8–16 | 700–1.100 |
| 2 | Verschraubtes Abluftgitter mit gekanteten Lamellen, dunklem Rückblech und Staubspur | 01, ID 32 an der freien Ostwand bei 29,90 / 15. Zweite Möglichkeit in 03, ID 198 bei 53,90 / 63. Etwa 1,10 × 0,50 m, Mitte 1,95 m hoch, maximal 9 cm tief. Nur an blinden Wandflächen mit freiem Blick aus dem Querflur. | 3–5 | 1.200–1.800 |
| 3 | Wandkasten mit zwei Kabelverschraubungen und gebogenen Schutzrohren | 02, ID 198 an der Nordwand bei 39 / 72,10. Kastenmitte auf 1,55 m, Tiefe bis 14 cm. Die Leuchte auf der Westwand bleibt frei. Leitungen an echten Durchführungen enden lassen. Auch im Klassiker an rohrfreien Teilflächen zwischen den Leitungen prüfen. | 3–6 | 1.500–2.300 |
| 4 | Zweiteilige Schelle mit Wandfuß für die oberen Wandrohre | Klassiker, Startgang über dem Schild P–03. Bestehende einfachen Ringe an ausgewählten beleuchteten Geraden aus [pipes.ts](../../src/pipes.ts) ersetzen. Für die Radien 87 und 52 mm eigene Sitze vorsehen. Bögen und Schachtumfahrung freihalten. | 6–10 | 350–600 |

## Kleine Änderungen mit sichtbarer Wirkung

* Die Pumpe in [01, ID 67](tunnels/01-pumpenraum.jpg) und die in [02, ID 142](bilder/tunnels-02-06.jpg) stehen im Halbdunkel. In beiden Räumen liegt der nächste eigene Lichtanker horizontal 4,64 m von der Pumpenmitte entfernt. Die zweite Käfigleuchte näher an die Bedienseite setzen und den Wartungsabstand von 44 cm respektieren. Danach prüfen, ob auf der Gegenseite weniger Details im hellen Licht verschwinden.
* 73 der 97 Haspeln sind gedreht. Der [Glanzlichtvektor](../../src/hosereel.ts) berücksichtigt die Kameradrehung, lässt die Instanzdrehung aus. Die lokale Lampenrichtung zusätzlich mit der Instanzmatrix drehen. Den Kontaktschatten aus dem Klassiker gemeinsam instanzieren und an der Wand begrenzen.
* Alle 249 Messkästen tragen laut [Druckvorlage](../../src/controllerPrint.ts) dieselbe Gruppennummer 02. Drei konsistente Pumpengruppen pro Karte über einen gemeinsamen Texturatlas markieren. So entsteht Orientierung ohne zusätzliches Wegweisersystem.

**Abnahme für den Ausbau.** Zuerst die Lichtschächte und Rohrdurchführungen getrennt messen. Neue GLBs auf ein bis zwei Materialgruppen begrenzen und über [Kit](../../src/kit.ts) und [Raumsichtbarkeit](../../src/visibility.ts) bündeln. Die Platzierung erfolgt beim Build. An denselben Kamerapunkten Hoch und Sparsam, Gehen und Ducken sowie 50° und 110° prüfen. Freie Laufwege, erreichbare Ausgänge, Lichtanker und Kollisionskörper beim erneuten Kartenexport kontrollieren. Für den Klassiker bleiben die durchgehenden Rohrbögen und die Wasserspiegelung Referenz.
