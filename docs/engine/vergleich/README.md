# RESTLICHT · Vergleich im Browser

## Beobachtungen im Produktionsbuild

| Bereich | Ergebnis | Beleg |
| --- | --- | --- |
| Auswahl, Start und Wiederholung | **bestanden**. Alte Bestzeiten für Kampagne und Klassiker, Einstellungen und Reihenfolge bleiben erhalten. Katalogfehler 503, abweichender Levelinhalt und beschädigter Stuhl führen zur Fehlermeldung. Die Wiederholung öffnet Office 01. | [Bedienung](nachher/actions/data.json) |
| Maus und Tastatur | **bestanden**. Beide Gruppierungen des Blickdeltas sind mit der jeweiligen Referenz identisch. M einschließlich Tastaturwiederholung, 5 und HUD-Taste öffnen oder schließen die Karte. Absichtliches Lösen des Pointer Lock löst keine Pause aus. Die Karte hat dieselbe RGBA-Prüfsumme. | [Mauswerte](nachher/drag/data.json) |
| Pause und Touch | **bestanden**. Escape, Fokusverlust und simuliertes Verstecken führen zur Pause. Fortsetzen, Neustart, I und K funktionieren. Das Canvas-Element bleibt dasselbe. Zwei Kontakte bewegen und drehen gleichzeitig. Abbruch, Ducken, Karte und Wechsel von 390 × 844 auf 844 × 390 funktionieren. | [Hocke](nachher/actions/touch.png) · [Karte](nachher/actions/touch-map.png) |
| Wege, Drehung und Kamera | **bestanden**. Größte Positionsdifferenz 1,086 cm bei 5,167 cm Budget. Unterschiede bei Winkeln, Augenhöhe und Haltung unter 4 × 10⁻¹⁴. Der 500-ms-Stau bewirkt mit fünf Nachholschritten 0,24959 m statt 0,76269 m. | [Tastaturspur](nachher/motion/data.json) |
| Ziellinie und Speicherung | **bestanden**. Beide Builds lieferten 13,95 s, 16,10 s mit Karte und 13,95 s. Drei Ergebnisse und genau ein Schreibvorgang mit dem Wert 13.950 ms unter `restlicht:best:office:2117:2`. Die Bestzeit bleibt nach Auswahl und Reload erhalten. | [Ergebnisse](nachher/results/data.json) · [Ansicht](nachher/results/first.png) |
| Ressourcen und Abbau | **bestanden**. Nach der Aufwärmphase blieben bei zehn Wechseln in beiden Builds 51 globale Listener, drei Audioquellen und ein ausstehender RAF-Aufruf stabil. Der Engine-Build hielt genau ein XTend-Abonnement. Vor der ersten Eingabe gab es keine Wiederholung identischer HUD-Publikationen. | [Messreihe](nachher/resources/data.json) |

In Office 01 waren es stets 94 Geometrien und 18 Texturen, in Airport 01 waren es 70 und 29. Der Modellcache des Engine-Builds hielt 20 bzw. 16 Einträge mit ebenso vielen aktiven Referenzen. Beim Messen standen keine Ladevorgänge aus. Der Neustart behielt dasselbe Canvas-Element. Nach zweimaligem Abbau blieben keine Audioquellen, zusätzlichen DOM-Listener, RAF-Aufrufe oder Shell-Abos übrig. Im ursprünglichen Build blieben nach dem Abbau ein RAF-Aufruf und zehn Listener gegenüber der leeren Playwright-Seite registriert.

**Bildvergleich bestanden.** Alle sechs Ansichten aus beiden Durchläufen waren pixelgleich mit den Referenzen. Auch die Sichtprüfung der Startbilder zeigte dieselben Schrankbeschriftungen und Schatten in Office, Sitzreihe, Säule und Tafel im Airport sowie Lichtkegel, Rohre und Transportkiste in Tunnels. Der Unterschied zwischen Hoch und Sparsam bei der Leuchtenüberstrahlung war schon im Ausgangsstand sichtbar. Auf dem schmalen emulierten Bildschirm blieben Karte, Spielerpfeil, Hocke und HUD deutlich erkennbar.

Während der [ersten Schlussmessung](nachher/scenes/data.json) liefen weitere Browserprüfungen. In dieser Situation lagen die Ladezeiten je Ansicht im Mittel um 73,3 bis 190,7 ms über der ursprünglichen Referenz. Die Framezeiten blieben bei 16,7 ms p50 und 16,7–16,8 ms p95. Bei der Nachmessung ohne weitere Browserläufe war die längere Ladezeit nicht reproduzierbar. Die zwölf erneut aufgenommenen PNG-Dateien waren bytegleich mit den vorhandenen Bildern des Schlusslaufs.

## Messwerte vor und nach der Extraktion

Die Tabelle vergleicht den [ursprünglichen Stand](vorher/scenes/data.json) mit der [Nachmessung ohne weitere Browserläufe](nachher/scenes/ruhig.json). Jede Zeile fasst zwei getrennte Aufrufe derselben Startansicht zusammen. Zeitangaben in Millisekunden. Der erste Wert steht für den Ausgangsstand, der zweite für den Engine-Build. Angegeben sind die Spannweiten der beiden Messungen je Stand. Ladezeit ist die Dauer vom Klick auf die Karte bis zum ersten Frame mit Spiel-HUD. Δ vergleicht die beiden Mittelwerte. Für die Framezeiten und Draw Calls entfallen die ersten 18 Bilder, danach folgen jeweils 60 Messungen ohne Bewegung.

| Karte und Stufe | Ladezeit | Δ Mittel | p50 | p95 | Draw Calls p50 | Bildvergleich |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Office 01 · Hoch | 380,8–447,2 → 381,2–381,3 | -32,8 | 16,7 → 16,7 | 16,7–16,8 → 16,7 | 108 → 108 | [vorher](vorher/scenes/office-01-Hoch-1.png) · [nachher](nachher/scenes/office-01-Hoch-1.png) |
| Office 01 · Sparsam | 382,0–397,5 → 364,8–397,8 | -8,4 | 16,7 → 16,7 | 16,7 → 16,8 | 94 → 94 | [vorher](vorher/scenes/office-01-Sparsam-1.png) · [nachher](nachher/scenes/office-01-Sparsam-1.png) |
| Airport 01 · Hoch | 747,6–764,6 → 713,3–732,7 | -33,1 | 16,7 → 16,7 | 16,8 → 16,7–16,8 | 84 → 84 | [vorher](vorher/scenes/airport-01-Hoch-1.png) · [nachher](nachher/scenes/airport-01-Hoch-1.png) |
| Airport 01 · Sparsam | 714,5–731,0 → 714,3–714,5 | -8,4 | 16,7 → 16,7 | 16,8 → 16,8 | 70 → 70 | [vorher](vorher/scenes/airport-01-Sparsam-1.png) · [nachher](nachher/scenes/airport-01-Sparsam-1.png) |
| Tunnels 01 · Hoch | 497,9–499,1 → 497,6–497,7 | -0,8 | 16,7 → 16,7 | 16,7–16,8 → 16,8 | 67 → 67 | [vorher](vorher/scenes/tunnels-01-Hoch-1.png) · [nachher](nachher/scenes/tunnels-01-Hoch-1.png) |
| Tunnels 01 · Sparsam | 497,7–498,8 → 479,7–497,4 | -9,7 | 16,7 → 16,7 | 16,7–16,8 → 16,7–16,8 | 53 → 53 | [vorher](vorher/scenes/tunnels-01-Sparsam-1.png) · [nachher](nachher/scenes/tunnels-01-Sparsam-1.png) |

Der Kaltstart bis zur Themenauswahl einschließlich geladener Schriften dauerte 71,5–122,3 → 68,2–120,4 ms. Je zwei Messungen erlauben keine belastbare Aussage zur Geschwindigkeit auf anderen Rechnern. Es gab kein vorgegebenes Laufzeitbudget. Die detaillierten Tabellen enthalten auch die tatsächliche Renderauflösung, Geometrien und Texturen.

| JS und CSS in assets/ | Bytes | Δ Bytes | gzip in Bytes | Δ gzip |
| --- | ---: | ---: | ---: | ---: |
| Im HTML referenziert | 1.222.337 → 1.252.986 | +30.649 | 342.645 → 351.461 | +8.816 |
| Übrige Dateien | 853.016 → 853.016 | 0 | 222.631 → 222.631 | 0 |

Die erste Gruppe umfasst die im HTML verlinkten Skripte, Preloads und Stylesheets. Die zweite enthält dynamische Chunks und weitere optionale JS-Dateien einschließlich des Classic-Loaders. Gzip wird je Datei berechnet. Die Zahlen beschreiben den Build-Inhalt. Wie viel ein einzelner Start überträgt, hängt von den geladenen Modulen und vom Cache ab.

## Prüfung wiederholen

Im Projektordner mit installiertem Playwright-Chromium und dem festgeschriebenen XTend-Checkout ausführen.

```sh
npm run build
npm run test:vergleich
```

Der [Prüflauf](../../../tools/engine-qa/check.mjs) startet je Test einen lokalen HTTP-Server auf einem freien Port. Er lädt den vorhandenen Produktionsbuild aus `dist`. Als Argument ist auch ein anderer Produktionsordner zulässig. Die neuen Daten landen in einem eigenen Ordner unter `.tmp/extract/qa`. Die archivierten Referenzdaten bleiben erhalten. Für einen einzelnen Fall beispielsweise `node tools/engine-qa/motion.mjs probe .tmp/extract/qa/bewegung-1 dist` mit einem noch freien Ziel verwenden. Die Skripte brechen bei bereits belegtem Testverzeichnis ab.

## Vergleichsgrundlage

Gemessen auf Apple M4 unter macOS 27.3 mit Chromium 161.0.8219.4 und WebGL 2 über ANGLE Metal. Die Grafikausgabe lief auf dem lokalen Grafikprozessor. Die Touch-Ereignisse kommen aus der Chromium-Emulation. Verstecken und Seitenwechsel werden zusätzlich als DOM-Ereignisse simuliert. Ein physisches Mobilgerät, Safari und ein realer Wechsel in den Hintergrund sind damit nicht geprüft. Schriften und Rasterung sind plattformabhängig. Auf anderen Geräten erfordern abweichende Pixel einen eigenen Vergleich.

Alle Browserprofile sind isoliert. Die HTTP-Antworten verwenden `no-store`, der Service Worker bleibt für diese Messungen gesperrt. So kann er weder die Ladezeiten noch die absichtlich fehlerhaften Antworten verändern. Den Offline-Start prüfen die separaten Spieltests. Auflösung ist 960 × 540 bei Pixeldichte 1, soweit unten nichts anderes steht. Die statischen Fälle verwenden ruhiges Licht, deaktivierten Ton und den Standardblick. Die Bewegung erfolgt ausschließlich über Eingaben. Kollision und Zielauslösung übernimmt das unveränderte Spiel des jeweiligen Builds.

| Test | Referenz | Vergleichsregel |
| --- | --- | --- |
| [Szenen](../../../tools/engine-qa/scenes.mjs) | [JSON](vorher/scenes/data.json) | Für jede der neun Kampagnenkarten sind ID, Katalogreihenfolge, Seed, Version, Revision, SHA-256, Start, Ziel und Trigger festgehalten. Bei jeder der sechs festen Startansichten müssen Pose, Qualität, HDR, Auflösung, Augenhöhe, Zahl der Dreiecke und Draw Calls übereinstimmen. |
| [Bedienung](../../../tools/engine-qa/actions.mjs) | [JSON](vorher/actions/data.json) | Exakte Auswahl, Eingabe- und Anzeigewerte, RGBA-Prüfsumme der Karte und Speicherschlüssel. Feste alte Options- und Rekordwerte werden nur in einem gesonderten Leseversuch vorgegeben. |
| [Mausbewegung](../../../tools/engine-qa/drag.mjs) | [JSON](vorher/drag/data.json) | Vier gleich große Deltas in einem bzw. in getrennten Frames. Je Variante gilt exakte Gleichheit. |
| [Bewegung](../../../tools/engine-qa/motion.mjs) | [JSON](vorher/motion/data.json) | Zwei identische Tastaturspuren bei kontrollierten 60 Hz. Die erlaubte Abweichung ist die Streuung der beiden Referenzläufe plus höchstens ein Bewegungsschritt. |
| [Ziel und Rekorde](../../../tools/engine-qa/results.mjs) | [JSON](vorher/results/data.json) | Drei Läufe über reguläre Eingabebefehle in Office Klassik mit leerer Bestzeitenliste. Je ein Ergebnis, genau ein Schreibvorgang insgesamt. Gespeicherte Zeit und Schlüssel müssen exakt den ursprünglichen Werten entsprechen. |
| [Ressourcen](../../../tools/engine-qa/resources.mjs) | [JSON](vorher/resources/data.json) | Nach Office 01 → Airport 01 → Office 01 zehn weitere Wechsel, je zwei Kartenöffnungen und ein Neustart. Je aktiver Szene gleiche Listener, Texturen, Geometrien und Modellreferenzen. |

Der gesicherte Ausgangsbuild liegt lokal in `.tmp/extract/old/dist`. Die Skripte können ihn mit `vorher` und einem frischen Ausgabeordner erneut charakterisieren. Die Rohdaten der ersten Vergleichsläufe bleiben unter `vorher`. Die Szenenbilder wurden je zweimal in eigenen Browserkontexten aufgenommen. Beide Referenzen waren in allen sechs Fällen pixelgleich. Der mittlere absolute RGB-Fehler muss deshalb null bleiben. Zusätzlich zählt der Vergleich Pixel mit mehr als acht Stufen Kanalabweichung. Die übrigen Bilder dokumentieren die Bedienung mit laufender Uhr. Für sie gilt kein Pixelvergleich.

Die Bewegungsprüfung stellt nach dem Laden die Zeit für RAF und `performance.now()` um und sendet DOM-Tastaturereignisse. Sie prüft Beschleunigung, Bremsweg, Türdurchquerung, Umkehr, Kontakt mit Schreibtisch und Stuhl, Drehung und Ducken. Der Test läuft bei 640 × 360 und sparsamer Grafik. Bei 3,1 m/s sind 5,167 cm pro Tick die obere Grenze, bei 2,25 rad/s entsprechend 0,0375 rad. Für die Hocke gilt die maximale Steigung der 230-ms-Überblendung mit Faktor 1,5, für die Kamera zusätzlich der Höhenunterschied von 0,6 m. Die Referenzstreuung war null. Der einzelne Stau von 500 ms wird getrennt nach der neuen Obergrenze von fünf Ticks beurteilt.

Bei der ersten Bedienungsprüfung des zweiten Schritts wich der vertikale Blickwinkel um eine Gleitkommastufe ab. Im unveränderten Ausgangsbuild ergaben vier zusammengefasste Bewegungen um je 3 Pixel ausgehend von −0,04 rad den Wert −0,1084. Verteilt auf vier Bilder ergab sich −0,10840000000000001. Der Unterschied folgt aus der Reihenfolge der Gleitkommaoperationen. Die Bedienungsprüfung lässt nun nach jedem Schritt 70 ms Renderzeit vergehen. Der eigenständige Maustest wiederholt beide Ereignisfolgen mit kontrollierter Gruppierung. Die ursprüngliche Referenz und die Forderung nach exakter Übereinstimmung blieben erhalten.

Die Zielprüfung verwendet die [vorhandene Navigation](../../../src/route.ts) als Testfahrer und setzt jedes RAF-Intervall auf 50 ms. Das ergibt drei Simulationsschritte je Bild. Das HUD muss beim ersten Lauf einen Rekord melden, beim zweiten nach dem Kartenaufruf eine langsamere Zeit und beim dritten Gleichstand. Die Prüfung beobachtet die echten Schreibvorgänge über `Storage.setItem`, die Ergebnisse über den DOM und die Rekordanzeige nach dem Wechsel zum Flughafen, der Rückkehr zur Auswahl und dem Neuladen.

Für die Ressourcenmessung läuft Ton mit drei aktiven Schleifen. Der Test erfasst gestartete Quellen bis zum Ende oder erfolgreichen sofortigen Stopp. Er registriert ausstehende RAF-Handles und liest nach der Garbage Collection die Listener auf Fenster, Dokument, Spiel-Canvas und UI über das Chrome DevTools Protocol aus. Der globale Messwert schließt Testwerkzeuge ein. Hier gilt die bestehende Grenze von höchstens drei zusätzlichen Listenern aus [tools/browser.mjs](../../../tools/browser.mjs). Die Listener der vier konkreten Ziele müssen exakt stabil sein. Zum Abschluss werden die verbliebenen Listener zweimal mit einem leeren Playwright-Profil verglichen. Das Spiel meldet zusätzlich Zahl der Abos, Publikationen, aktiven Frames sowie laufende und gehaltene Modelle. Im Altstand gab es diese zusätzlichen Messpunkte noch nicht.
