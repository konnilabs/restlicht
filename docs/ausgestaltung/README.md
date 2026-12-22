# RESTLICHT · Ausgestaltung der Welten

**Aurora Borealis** · [Wasserspender, Durchsagemikrofon und Faltenbalg](../ausbau10/README.md) · [Stechuhr, Fluggasttreppe und Kabeltrommel](../ausbau9/README.md) · [Gelenkleuchte, Kabinenkoffer und Steigleiter](../ausbau8/README.md) · [Garderobe, Schließfächer und Emailletafeln](../ausbau7/README.md) · [Archivkartons, Fallblattuhr und Kettenzug](../ausbau6/README.md) · [Alle 15 Modelle im Spiel](aurora/README.md) · [Interaktive Auswahl](../Blender-Kandidaten.html)

## Abgeschlossene erste Runde

[Interaktiven Bildvergleich öffnen](index.html) · [Airport](Airport.md) · [Office](Office.md) · [Tunnels](Tunnels.md) · [Vorhandene Blender-Modelle](../Blender-Kandidaten.html)

**Stand nach der Prüfung.** Alle 13 Blender-Vorschläge sind umgesetzt. Den Abschluss bildet die [Lautsprecherzeile am Flughafen](index.html#airport/7) mit [13 Einbauorten](../ausbau5/README.md). Der [vorige Bildvergleich](../ausbau4/README.md) zeigt 18 Markierungsleuchten, sieben Aktenvernichter und zehn Doppelschellen. Die oberen Wandrohrpaare gibt es nur im Tunnels-Klassiker.

In Office sind außerdem die [361 Beschriftungen und der Tassenaufdruck](../office-druck/README.md) wieder sichtbar.

Ältere Bildvergleiche zeigen [Ladebänke, Deckengitter und Wandkästen](../ausbau3/README.md), [Gepäckanhänger, Tischtelefon und Abluftgitter](../ausbau2/README.md) sowie [Pressekiosk, Pinnwand und Rohrdurchführungen](../ausbau/README.md). Die folgenden Empfehlungen und Messwerte beziehen sich auf die ursprüngliche Bestandsaufnahme.

**Den größten Unterschied macht eine bessere Orientierung im Airport.** In 199 der 291 Kampagnenräume kommen innen höchstens vier GLB-Typen vor. Zwischen Bänken, Stützen, Gepäckwagen und Lichtbändern sehen sich die Abzweige stark ähnlich. Erste Empfehlung sind einheitliche Gate-Codes und die vorhandenen Wegweiser. Als neues Modell eignet sich eine geschlossene Kioskfront. Sie macht das Terminal als Ort glaubwürdig, ohne die Stille aufzulösen.

| Airport 03 · Im Spiel | Gleicher Blick im Entwurf |
| --- | --- |
| [![Blick auf GATE / 57 vor dem Schalter B4](probe/airport-03-24-spiel.jpg)](probe/airport-03-24-spiel.jpg) | [![Wegweiser zu B4 und Wandfries](probe/airport-03-24-entwurf.jpg)](probe/airport-03-24-entwurf.jpg) |

Der Bildvergleich entstand mit dem Spielrenderer in separaten Prüfszenen. Die Entwürfe sind Vorschläge. Der Spielstand, die Build-Umgebung, die Karten und der Docker-Container blieben unverändert.

## Reihenfolge für den Ausbau

| Welt | Mit dem Bestand beginnen | Erstes neues Blender-Modell | Danach prüfen |
| --- | --- | --- | --- |
| [Airport](Airport.md) | 20 Gate-Zugänge mit B2–B4 abgleichen, drei verdeckte Tafeln freistellen und fünf Abhängungen vor den Gates prüfen. | [Geschlossener Pressekiosk](index.html#airport/2), zuerst je einer an den drei vorgeprüften Stirnwänden. | Flacher Gepäckanhänger, Zweierbank mit Ladepunkt, Markierungsleuchte, Lautsprecherzeile |
| [Office](Office.md) | 361 leere Kartenhalter beschriften und die Reflexe an 128 gedrehten Monitoren korrigieren. | [Pinnwand](index.html#office/1) in der Kreuzung vor Kopierraum 20. Die Nachbarkreuzung bleibt frei. | Festnetztelefon, Abluftgitter, Aktenvernichter |
| [Tunnels](Tunnels.md) | [Kalter Lichtschacht](index.html#tunnels/1) an jeweils einer Außenwand, später Kondensatleitung und Rost am Pumpenraum. | [Doppelrosette](index.html#tunnels/2) mit Dichtung am Rohrdurchlass. Zunächst über dem ersten Durchgang in Druckkammer. | Abluftgitter, Wandkasten mit Schutzrohren, obere Rohrschellen im Klassiker |

Die neun Kampagnenkarten verwenden 6.795 Instanzen aus 35 der 41 GLB-Dateien. Sechs fertige Modelle sind bisher dem Klassiker vorbehalten. Das sind Wegweiser, Trennwandrahmen, Lichtschacht, Kondensatleitung, Ablaufrost und Kantenschutz. Die [Montageregeln](../../tools/levels/assetsInventory.ts) brauchen für den Einsatz in weiteren Karten passende Anker und Freiräume. Für die Orientierung ist der Unterschied zwischen einem markanten Raum und seinen ruhigeren Nachbarn wertvoll.

## Wie die neuen Modelle im Raum wirken

| Erste Probestelle | Heute | Maßstäbliche 3D-Skizze |
| --- | --- | --- |
| Airport 03 · Raum 0 · [Schrägansicht](probe/airport-03-mass-1-entwurf.jpg) | [![Stirnwand im Transitsteg](probe/airport-03-mass-0-spiel.jpg)](probe/airport-03-mass-0-spiel.jpg) | [![Kiosk mit Rollladen vor der Wand](probe/airport-03-mass-0-entwurf.jpg)](probe/airport-03-mass-0-entwurf.jpg) |
| Office 01 · Raum 18 · [Nahansicht](probe/office-01-mass-1-entwurf.jpg) | [![Wand am Kopierraum](probe/office-01-mass-0-spiel.jpg)](probe/office-01-mass-0-spiel.jpg) | [![Pinnwand mit zwei Blättern](probe/office-01-mass-0-entwurf.jpg)](probe/office-01-mass-0-entwurf.jpg) |
| Tunnels 02 · Raum 208 · [Nahansicht](probe/tunnels-02-mass-1-entwurf.jpg) | [![Rohrpaare am Sturz](probe/tunnels-02-mass-0-spiel.jpg)](probe/tunnels-02-mass-0-spiel.jpg) | [![Flansche mit Verschraubungen an den Rohrpaaren](probe/tunnels-02-mass-0-entwurf.jpg)](probe/tunnels-02-mass-0-entwurf.jpg) |

Die drei Skizzen bestehen aus temporärer THREE.js-Geometrie. Sie prüfen Maßstab, Silhouette und Sichtbeziehungen. Für die spätere Blender-Ausarbeitung fehlen feinere Materialien, die endgültigen Kontaktflächen, der Export und die gemeinsamen Kollisionsprüfungen. Die Kameras stehen in [positionen.json](probe/positionen.json) in der Reihenfolge X, Z, Gier- und Neigungswinkel in Radiant.

## Gemessene Kosten der Wiederverwendung

- **Airport.** Je Qualitätsstufe wurden 160 identische Positionen zwischen dem Spiel und dem Entwurf verglichen. Dazu gehören die 144 regulären Blickpunkte der drei Kampagnenkarten und 16 zusätzliche Nah- und Schrägansichten. Die Kombination aus Hängeschildern, angepassten Gate-Texten und einem Wandfries in 03 kostete im ungünstigsten gemessenen Blick fünf zusätzliche Draw Calls und 2.470 Dreiecke. Am abgebildeten Zugang in 03 waren es fünf und 1.684. In der Nähe können die Stangen den zweiten Schriftzug verdecken. An diesen Zugängen genügt der goldene Rahmen über dem Durchgang. [Messpaare](probe/vergleich.json)
- **Tunnels.** Ein vorhandener Schacht mit Rückfläche und Lichtanker in Unterstrom erhöhte die Zahl der Draw Calls im geprüften Bild von 53 auf 57. Dazu kamen 6.168 Dreiecke. [Original](tunnels/03-aussenwand.jpg) und [Lichtprobe](tunnels/03-lichtschacht-entwurf.jpg)
- **Office.** Die Vorprüfung fand in 166 von 167 Nicht-Zielräumen Platz für die Pinnwand. Sechs einzelne Testläufe mit einem simulierten Aktenvernichter behielten die berechneten Wege bei. Die Kosten der neu zu modellierenden Objekte sind Schätzungen.

**Die Messungen belegen den Aufwand in den geprüften Ansichten.** Die Bildzeit auf Mobilgeräten ist noch offen. „Sparsam“ senkt hier die Auflösung und den Aufwand für Nachbearbeitung. Die Zahl der gerenderten Dreiecke bleibt auf den Kampagnenkarten fast gleich. Besonders im Office mit bis zu 174 Draw Calls in der Stichprobe lohnt es sich, zusätzliche Materialgruppen zu begrenzen. Wiederholte Kleinteile sollten [Instanzen](../../src/kit.ts) und [Raumsichtbarkeit](../../src/visibility.ts) nutzen.

## Ausgangswerte für die nächste Runde

Pro Spalte stehen Median und Maximum der Stichprobe. Raum- und Modellzahlen beziehen sich auf die generierten Exporte. Die drei von Hand ausgestatteten Klassiker haben andere Platzierungsroutinen.

| Karte | Räume | GLB-Instanzen | Draw Calls Hoch | Dreiecke Hoch | Draw Calls Sparsam |
| --- | ---: | ---: | ---: | ---: | ---: |
| Airport 01 | 72 | 508 | 83 / 116 | 262.475 / 556.068 | 69 / 102 |
| Airport 02 | 99 | 699 | 83,5 / 159 | 287.130 / 748.284 | 69,5 / 145 |
| Airport 03 | 120 | 849 | 83 / 160 | 299.238 / 830.502 | 69 / 146 |
| Airport Klassiker | – | – | 78 / 138 | 697.584 / 805.202 | 64 / 124 |
| Office 01 | 42 | 385 | 93,5 / 145 | 289.739 / 669.918 | 79,5 / 131 |
| Office 02 | 56 | 615 | 109 / 131 | 418.390 / 637.714 | 95 / 117 |
| Office 03 | 72 | 709 | 110 / 174 | 452.404 / 849.406 | 96 / 160 |
| Office Klassiker | – | – | 96,5 / 145 | 537.932 / 585.804 | 82,5 / 131 |
| Tunnels 01 | 168 | 746 | 60 / 81 | 277.600 / 458.500 | 46 / 67 |
| Tunnels 02 | 224 | 1015 | 61 / 78 | 268.322 / 546.052 | 47 / 64 |
| Tunnels 03 | 285 | 1269 | 62,5 / 88 | 278.634 / 617.582 | 48,5 / 74 |
| Tunnels Klassiker | – | – | 68 / 159 | 804.328 / 1.593.960 | 54 / 143 |

Der [Szenenprüfer](../../tools/scene.ts) renderte alle zwölf Karten in Chromium 161.0.8219.4 bei 70° vertikalem Sichtfeld, ruhigem Licht und abgeschaltetem Bobbing. Je Karte wurden 48 Positionen in „Hoch“ (1.280 × 720) und „Sparsam“ (934 × 526) abgetastet. Das ergibt 1.152 Messungen. Die Klickgalerie zeigt jeden vierten Punkt auf „Hoch“, jeweils zwölf je Karte. Die Positionen stammen aus den [Referenzrouten](../kampagne/) und dem [Navigator für Klassiker](../../src/route.ts). Der erste Blick entspricht dem Start. Bei den sechs Kampagnenkarten mit Fenstern ersetzt ein seitlicher Fensterblick Punkt 44. Die Stichprobe deckt einen Teil der Blickrichtungen und Seitenarme ab.

Die [Rohdaten](messungen.json) enthalten Kartenrevisionen, Modellhäufigkeiten, Blickpunkte und Rendererwerte. Die Raum-IDs beginnen bei null. Alle zwölf Karten sind im [Rundgang](index.html) lokal aufrufbar. Die Pfeiltasten wechseln in der Großansicht zwischen Vergleichsbildern oder Aufnahmen einer Karte.

## Technische Grenzen für die Umsetzung

Die neuen Regeln gehören in den Build. Für jedes Objekt zuerst Kontaktpunkt, Ausrichtung, Platzbedarf, Bedienseite und zulässige Nachbarn definieren. Bei Konflikten den Standort verwerfen. Ein Durchgang, ein Fenster oder der Weg zum Ziel hat Vorrang. Geteilte Beschriftungen über eine gemeinsame Textur führen. Der Generator braucht für die Auswahl der Ausstattung keinen Lösungsweg.

Bei rein optischen Ergänzungen bleibt die [Revision für Bestzeiten](../../tools/levels/catalog.ts#L38) stabil, solange die in die Revision einbezogenen Geometriedaten gleich bleiben. Sobald sich Kollisionskörper ändern, müssen Wege, Bestzeiten und Kamerafahrten erneut geprüft werden. Vor Veröffentlichung dieselben Ansichten in beiden Qualitätsstufen, im Stehen und in der Hocke sowie bei 50° und 110° gegenprüfen. Die Leistungsprüfung umfasst dann auch tatsächliche Bildzeiten im Browser und auf einem Mobilgerät.
