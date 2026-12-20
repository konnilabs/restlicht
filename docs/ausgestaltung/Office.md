# Office · Welche Details sich aus der Entfernung lohnen

Alle vier Modelle sind eingebaut. Der [Aktenvernichter](index.html#office/6) hat die Wegeprüfung mit den endgültigen Kollisionskörpern bestanden. Inzwischen sind auch die [Schrankkarten, Ablagebeschriftungen und Tassenaufdrucke](../office-druck/README.md) korrigiert. Die folgende Bestandsaufnahme dokumentiert den Ausgangsstand.

**Als erstes neues Blender-Modell empfehle ich eine Pinnwand an der Kreuzung vor Kopierraum 20 in Spätschicht.** Wer von Süden kommt, blickt direkt auf eine von zwei Deckenleuchten angestrahlte, kahle Wand. Ein schmaler Aluminiumrahmen mit verblichenem Filz, zwei schräg angehefteten Blättern und den hellen Abdrücken entfernter Aushänge gibt diesem Ort ein Gesicht. Die Wege links und rechts bleiben frei. Die benachbarte Kreuzung darf leer bleiben.

![Spätschicht, Kreuzung 18. Die durchgehende Wand zwischen den beiden Öffnungen ist der vorgeschlagene Montageort.](office/pinnwand.jpg)

*Istzustand in Office 01, Raum-ID 18. [Blick von der anderen Seite der Kreuzung zum Kopierraum](bilder/office-01-05.jpg). Das Bild zeigt den aktuellen Spielstand. Die [Größenprobe in der Kreuzung](probe/office-01-mass-0-entwurf.jpg) und die [Nahansicht der Pinnwand](probe/office-01-mass-1-entwurf.jpg) zeigen temporäre Geometrie in einer separaten Prüfszene.*

## Was heute schon da ist

Die drei Kampagnenkarten enthalten zusammen **1.709 Blender-Instanzen** inklusive Leuchten, Vordachlüftern und Zielportalen. Nur sieben der 167 Räume außerhalb der Ziele enthalten weder Schreibtisch noch Schrank, Kopierer oder Pflanze. Auffällig sind vor allem die wiederkehrenden Kombinationen und die glatten Wandflächen über den Möbeln.

| Karte und Grundriss | Räume | GLB-Instanzen | Doppeltische | Schränke | Kopierer | Räume ohne die vier genannten Möbelarten |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Spätschicht](../kampagne/office-01.svg) | 42 | 385 | 18 | 29 | 2 | 5, 13, 17, 18 |
| [Querflügel](../kampagne/office-02.svg) | 56 | 615 | 34 | 40 | 3 | 48 |
| [Glasarchiv](../kampagne/office-03.svg) | 72 | 709 | 35 | 46 | 3 | 10, 67 |

Gezählt in den Exporten [01](../../public/levels/office-01.json), [02](../../public/levels/office-02.json) und [03](../../public/levels/office-03.json). Alle Raum-IDs sind nullbasiert. Die Beschilderung addiert eins. Im [Klassiker](bilder/office-00.jpg) stehen neun Doppeltische, zwei Schränke und ein Kopierer. Dort geben die blauen Trennwände und der warme Lichtstreifen vor Raum 04 der Startansicht Tiefe.

## Drei Verbesserungen mit vorhandenen Modellen

1. **Schrankkarten und Beschriftungen zurückbringen.** An der [klassischen Papierablage](../tray.jpg) und am [Aktenschrank](../cabinet.jpg) sind die Fächer gekennzeichnet. In der Kampagne bleiben 345 Halter an 115 Schränken und 16 Halter an acht Wandablagen leer. Den Text aus [office.ts](../../src/office.ts) über die vorhandenen Anker `card1…3` und `left/right` ausrichten. In Kopierräumen Papierformate und Toner verwenden, im übrigen Büro Aktenbereiche. Die 361 kleinen Flächen in einem gemeinsamen Texturatlas bündeln und mit der Raumsichtbarkeit ausblenden. Bei zwei Dreiecken je Feld sind das höchstens 288 zusätzliche Dreiecke auf der größten Karte.
2. **Abgeschaltete Monitore wieder matt spiegeln lassen.** Das [Modell](../../tools/blender/workstation.py) schaut lokal nach +Z. Der [Glas-Shader](../../src/workstation.ts) prüft die Vorderseite in Weltkoordinaten mit `nWorld.z < -.97`. Nur 46 der 174 Bildschirmfronten erfüllen die Bedingung. Die übrigen 128 verlieren den zusätzlichen Glanz. Die Front anhand der lokalen Normale und Höhe erkennen, den Reflex weiterhin in Weltkoordinaten berechnen. Dafür braucht es weder neue Lichtquellen noch weitere Draw Calls.
3. **Tür- und Kontaktschatten an die Karten binden.** Der [Tür-Shader](../../src/sidedoor.ts) wählt zwischen zwei festen Lampenpositionen des Klassikers. Bei 90 Nebentüren der Kampagne die nächstgelegene Leuchte im jeweiligen Raum verwenden und ihren Vektor in Türkoordinaten umrechnen. Die [Bodenschatten der Türen](../../src/sidedoor.ts) und [Kontaktflächen von Bechern](../../src/mug.ts) und [Blöcken](../../src/notepad.ts) werden im [Kampagnenrenderer](../../src/renderCampaign.ts) bisher nicht wie im Klassiker erzeugt. Die Schatten separat aus den exportierten Transformationen ableiten, damit kein Modell doppelt erscheint.

![Office 01, Kopierraum 20. Links die leeren Halter der Papierablage, rechts die unbeschrifteten Schranktüren.](office/kopierraum.jpg)

**Gegenprobe zu den Monitoren.** Vier Frontansichten bei identischem Abstand von 2,49 m zum Tischursprung, 70° Sichtfeld und −0,25 rad Kameraneigung. Die mittleren RGB-Werte eines 80 × 43 Pixel großen Ausschnitts im linken Bildschirm betrugen bei [−90° in Raum 36](office/bildschirm.jpg) und 0° in Raum 41 jeweils (0, 0, 1), bei +90° in Raum 64 (0, 1, 6), bei 180° in Raum 49 (10, 22, 38). Räume 36, 41/49 und 64 gehören zu 01, 02 und 03. Die Beleuchtung variiert zwischen den Räumen. Die feste Achsenabfrage lässt sich unabhängig davon im Shader prüfen.

## Nächste Blender-Kandidaten

Die Zahlen sind **Zielbudgets je Modell**. Stückzahlen gelten pro Kampagnenkarte. Für jede Materialgruppe möglichst nur ein zusammengefasstes Mesh exportieren. Kleine Beschriftungen und Löcher können Texturen übernehmen.

| Rang | Objekt und Gestaltung | Einsatz | Dreiecke je Stück | Materialien |
| --- | --- | --- | ---: | ---: |
| 1 | Pinnwand mit Filz, eloxierter Kante und einzelnen gewellten Blättern | 2–4 an geschlossenen Wänden gegenüber Eingängen, höchstens eine je Kreuzung | 1.200–2.000 | 2 |
| 2 | Festnetztelefon mit abgelegtem Hörer, kurzer Spiralschnur und dunklem Display | 3–6 mittig auf ausgewählten Doppeltischen, beispielsweise am [Start von Office 02](bilder/office-02-00.jpg) auf dem durch die Tür sichtbaren Tisch | 1.800–2.800 | 2 |
| 3 | Abluftgitter mit gekantetem Rahmen, tiefen Lamellen und dunklem Einsatz | 4–8 in Kopierräumen und über einzelnen Kreuzungen, um das gleichförmige Deckenraster zu unterbrechen | 450–800 | 1–2 |
| 4 | Aktenvernichter mit Sichtfenster, Einzug und zwei kleinen Rollenpaaren | 0–1 ausgeschaltet seitlich eines Kopierers, erstmals in Raum 19 von Office 01 | 2.000–3.200 | 2–3 |

**Der vorhandene Trennwandrahmen** ist das einzige der 16 Office-spezifischen GLBs, das in den drei Kampagnenkarten fehlt. Er ist in den [Montageregeln](../../tools/levels/assetsInventory.ts) ausdrücklich dem Klassiker vorbehalten. Der [Rahmen](../../public/assets/models/partition.glb) hat 2.836 Dreiecke und drei Materialgruppen. Für einen Versuch an zwei bis vier Tischen je Karte auch die [Stofffläche](../../src/partition.ts) mitdrehen. Die Tische stehen in der Kampagne an Wänden. Ihre Rückseiten sind kaum zu sehen. Deshalb hat die Pinnwand Vorrang.

## Geometrische Vorprüfung

In einer isolierten Prüfung der drei Exporte wurden die [Platzierungsfunktionen](../../tools/levels/assets.ts) mit maßhaltigen Hüllquadern gegen den vorhandenen Bestand ausgeführt. Maße in Metern, Koordinaten in der Reihenfolge X, Y, Z. Die Treffer bezeichnen einzelne mögliche Standorte. Eine gemeinsame Belegung und die spätere Spielbarkeit mit neuen Kollisionskörpern sind noch zu testen.

| Objekt | Geprüfte Regel und Ergebnis |
| --- | --- |
| Pinnwand | 1,72 × 0,92 × 0,065. Auf massiven Wänden mittig und an beiden freien Enden getestet. Platz in 166 von 167 Nicht-Zielräumen. In 01 an (33,75 · 1,52 · 15,10) nach +Z, in 03 an (33,75 · 1,52 · 59,90) nach −Z unterhalb der Uhrenhöhe. Die Fensternische 48 in 02 bewusst leer lassen. |
| Telefon | 0,22 × 0,11 × 0,235. Auf 87 von 87 Tischen zwischen den Tastaturen möglich, lokal (0 · 0,79 · 0,12), Drehung wie der Tisch. Nur den Kontakt mit dem eigenen Tisch freigeben. |
| Abluftgitter | 0,58 × 0,045 × 0,58. Oberkante bündig mit 3,06 m, in X und Z je 0,3125 m neben der Raummitte. Das passt zum [Deckenraster](../../src/textures.ts) von 62,5 cm und blieb in allen 167 Räumen frei. |
| Aktenvernichter | 0,43 × 0,68 × 0,39. Bei ±1,10 m seitlichem Versatz nur zwei Treffer. Mit zusätzlichen Versätzen von ±0,93, ±1,25 und ±1,40 m passen sechs von acht Positionen inklusive 55 cm Bedienraum. 02/11 und 03/24 überspringen. Eigener Boden-Kollisionskörper erforderlich. |
| Rahmen | Die Hülle des GLB passte an allen 87 Tischrückseiten bei lokal −0,53 m auf Z und 180° zusätzlicher Drehung. Prüfung ohne den absichtlich überlappenden Elterntisch. Für eine Freigabe müssen die Klemmen am Tisch, der Stoff und die zulässige Elternverbindung gesondert geprüft werden. |

**Wegeprüfung für den Aktenvernichter.** Der [Navigationsanalysator](../../tools/levels/analyzerNavigation.ts) erhielt nacheinander je einen simulierten Kollisionskörper in 01/19, 01/24, 02/2, 02/33, 03/34 und 03/36. Alle sechs Durchläufe behielten die vollständige berechnete Route der jeweiligen Karte bei (120,23 m, 138,32 m und 160,27 m). Diese Prüfung gilt für die Hüllquader. Das endgültige Modell braucht einen eigenen Test.

**Klassiker und Fenster.** Im [klassischen Grundriss](../../src/classics.json) bietet sich eine einzelne Pinnwand außen an der östlichen Kopierraumwand bei (12,10 · 1,52 · 10,50) nach +X an. Die [drei klassischen Ausblicke](../../src/city.ts) bleiben erhalten. Die Kampagne nutzt bereits je Karte ein durchgehendes Panorama. Bei einem späteren Ausbau auf mehrere Fassadenseiten können zwei klassische Aussichten mit umziehen. [Fenster und Technikdächer](bilder/office-03-11.jpg) bleiben frei.

## Aufwand und nächste Prüfung

Mit den oberen Stückzahlen kosten Pinnwände und Telefone zusammen maximal 24.800 zusätzliche Dreiecke pro Karte vor der Sichtbarkeitsprüfung. Bei jeweils zwei zusammengefassten Materialgruppen und einem gemeinsamen Erscheinungsbild je Typ sind etwa vier zusätzliche Draw Calls im Hauptpass zu erwarten. Die Schätzung setzt das vorhandene [Instancing](../../src/kit.ts) und die [Raumsichtbarkeit](../../src/visibility.ts) voraus. Farbvarianten durch gemeinsame Texturen oder Instanzfarben steuern. In der ersten Ausbaustufe bleiben alle Laufwege unverändert.

Als Vergleichspunkte lieferte der [Szenenprüfer](../../tools/scene.ts) in Chromium bei 1.152 × 648, Grafikstufe Hoch und 70° Sichtfeld vor der vorgeschlagenen Pinnwand 119 Draw Calls und 377.116 Dreiecke. Im Kopierraum 03/24 waren es 159 und 862.296. Die Framerate lässt sich aus dieser Momentaufnahme allein kaum abschätzen. Vor einer Freigabe beide Standorte stehend und geduckt in Hoch und Sparsam wiederholen, inklusive einer Messung auf einem Mobilgerät.

Neue Modelle im [Blender-Manifest](../../public/assets/models/manifest.json) und in den [Build-Regeln](../../tools/levels/assetsInventory.ts) registrieren. Die Platzierung deterministisch nach den bestehenden Möbeln ausführen, bei Konflikten weglassen. Raumzentren, Start, Ziel, Öffnungen und Bedienflächen schützen. Nach einer Katalogänderung [alle Karten neu exportieren und prüfen](../kampagne/README.md), insbesondere die Laufwege beim Aktenvernichter. Der Generator bleibt in der Build-Umgebung.
