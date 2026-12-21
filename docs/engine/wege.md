# RESTLICHT · Alle zwölf Ziele im Browser

[Prüfskript](../../tools/engine/routes.mjs) · [Ausgangsstand](wege/vorher/routes.json)

## Referenz für Aurora Borealis

Die [neue Referenz](wege/aurora/routes.json) stammt aus dem Produktionsbuild mit [Wasserspendern](../ausbau10/README.md). Die drei neuen Hindernisse ändern ausschließlich die Bestzeitenschlüssel der Office-Kampagne. Die zwölf Ergebniszeiten, Zahlen der Eingabebilder, Seeds, Start- und Zielpositionen sowie die übrigen neun Schlüssel stimmen mit dem ursprünglichen Vergleich überein. Alle drei älteren Office-Zeiten bleiben unter ihren bisherigen Schlüsseln gespeichert. Die unten dokumentierte Messung der Engine-Migration bleibt als historischer Vergleich erhalten.

## Wiederholen

Im Projektstamm nach dem lokalen Produktionsbuild mit installiertem Playwright-Chromium `npm run test:routes` ausführen. Für einen abweichenden Ausgabeort das Skript direkt aufrufen. Das zweite Argument muss ein neuer Ordner sein. Das optionale dritte Argument aktiviert den direkten Vergleich.

```sh
node tools/engine/routes.mjs dist .tmp/wege-01 docs/engine/wege/aurora/routes.json
```

Der Test startet den gewählten Build auf einem freien Loopback-Port mit Vite Preview und eigenem Browserprofil. Chromium 161.0.8219.4, 640 × 420 CSS-Pixel, DPR 1, Service Worker gesperrt. Grafik „Sparsam“ und Ton aus werden über das Menü gesetzt.

Die beiden isolierten Produktionsstände tragen die PWA-Kennungen `8ed70b2f0c7eae11b473` und `19dc84530f546af4acc8`. Für die Vergleichsläufe wurden folgende Befehle verwendet.

```sh
node tools/engine/routes.mjs .tmp/extract/old/dist docs/engine/wege/vorher
node tools/engine/routes.mjs .tmp/extract/routes/release docs/engine/wege/nachher docs/engine/wege/vorher/routes.json
```

## Prüfweg

1. Die drei Klassiker nutzen [route()](../../src/route.ts), die neun Kampagnenkarten die Wegpunkte ihrer [Analyzer-Berichte](../kampagne/). Am letzten Kampagnenpunkt zielt der Fahrer noch 18 cm hinter die Lamellen. Die Wegpunkte gehen nur an den Testfahrer. Er liest eine Kopie der Pose und liefert pro Bild normierte Bewegungsachsen und eine horizontale Blickänderung bis 0,15 rad. Das Spiel berechnet die Bewegung, Kollision und Zielwertung.
2. Der Test steuert `performance.now()` und die Frame-Aufrufe. Nach einem Leerlaufbild mit 1 ms Rest und dem ersten Eingabebild mit 1/60 s folgen bis zu 16 Aufrufe je nativem Browserbild mit je 83,33333333 ms. Das ergibt je fünf Simulationsschritte. Die Abrundung auf acht Nachkommastellen verhindert zusätzliche Teilschritte durch `ceil(120 × dt)` im Altstand. Die Messung belegt den Spielablauf unter kontrollierter Zeit. Aussagen zur realen Bildrate erfolgen separat.
3. Der Fahrer prüft die Startpose, die Level-ID, die gerenderte Szene und die Uhr bei null. Die Strecke summiert die Wege zwischen den abgelesenen Positionen bis zum letzten Bild vor der Zielauslösung. Kein einzelner Abstand darf über 3,1 m/s × 5/60 s plus 1 µm liegen. Nach der regulären Zielüberschreitung müssen die XTend-Anzeige, die gespeicherte Zeit und der zum Level gehörende Schlüssel übereinstimmen. Der Test protokolliert abgeschlossene `Storage.setItem`-Aufrufe und liest die tatsächlichen Werte zurück. Er setzt keine Rekorde.
4. Über „Erneut versuchen“ wird Office als Klassiker und in der Kampagne jeweils noch einmal durchlaufen. Die Karte bleibt mindestens eine Spielsekunde offen. Der zweite Lauf muss einen Kartenaufruf zeigen und darf die Bestzeit nicht überschreiben. „Nächstes Level“ führt jeweils bis zum letzten Eintrag. Nach Rückkehr zur Auswahl und Neuladen werden alle zwölf Zeiten und die drei Fortschrittsanzeigen geprüft.
5. Die Gegenprobe verlangt exakt gleiche IDs, Seeds, Versionen, Start- und Zielangaben, Schlüssel, Zeiten auf dem Ergebnisbildschirm, Schreibzahlen und Eingabebilder pro Erstlauf. Für Laufzeitberechnungen sind unter 0,01 ms Rundungsdifferenz zulässig. Strecke, letzte Position und Blickwinkel dürfen höchstens um die Bewegung eines 60-Hz-Schritts abweichen. Die Wiederholungen mit Karte prüfen die Wertungsregel. Ihre Menüwartezeit kann variieren.

## Ergebnis · bestanden

[Schlusslauf](wege/nachher/routes.json) · [Absolute Differenzen zum Ausgangsstand](wege/nachher/comparison.json)

Alle zwölf Karten führen über reguläre Eingaben zum Ziel. Die Erstläufe umfassen zusammen 3131,52 m bis zu den letzten Messpunkten. Startposition, Ergebnisanzeige, Anzahl der Eingabebilder und Rekordschlüssel stimmen durchgehend überein. Jeder Erstlauf schreibt genau eine Bestzeit. Beide Wiederholungen mit Karte waren langsamer und lösten keine weiteren Schreibvorgänge aus. Nach dem Neuladen waren alle zwölf Zeiten weiterhin sichtbar.

Die verlinkten Zeiten öffnen die tatsächlichen Ergebnisansichten. Die Angaben in Metern sind auf zwei Stellen gerundet.

| Level | Weg in m | Eingabebilder | Vorher | Nachher |
| --- | ---: | ---: | ---: | ---: |
| office | 38,75 | 188 | [00:15,58](wege/vorher/office.jpg) | [00:15,58](wege/nachher/office.jpg) |
| airport | 52,66 | 223 | [00:18,49](wege/vorher/airport.jpg) | [00:18,49](wege/nachher/airport.jpg) |
| tunnels | 57,40 | 270 | [00:22,41](wege/vorher/tunnels.jpg) | [00:22,41](wege/nachher/tunnels.jpg) |
| office-01 | 120,67 | 506 | [00:42,08](wege/vorher/office-01.jpg) | [00:42,08](wege/nachher/office-01.jpg) |
| office-02 | 139,72 | 614 | [00:51,08](wege/vorher/office-02.jpg) | [00:51,08](wege/nachher/office-02.jpg) |
| office-03 | 162,25 | 725 | [01:00,33](wege/vorher/office-03.jpg) | [01:00,33](wege/nachher/office-03.jpg) |
| airport-01 | 267,47 | 1153 | [01:35,99](wege/vorher/airport-01.jpg) | [01:35,99](wege/nachher/airport-01.jpg) |
| airport-02 | 311,36 | 1337 | [01:51,33](wege/vorher/airport-02.jpg) | [01:51,33](wege/nachher/airport-02.jpg) |
| airport-03 | 382,26 | 1624 | [02:15,24](wege/vorher/airport-03.jpg) | [02:15,24](wege/nachher/airport-03.jpg) |
| tunnels-01 | 435,51 | 2038 | [02:49,74](wege/vorher/tunnels-01.jpg) | [02:49,74](wege/nachher/tunnels-01.jpg) |
| tunnels-02 | 528,02 | 2481 | [03:26,66](wege/vorher/tunnels-02.jpg) | [03:26,66](wege/nachher/tunnels-02.jpg) |
| tunnels-03 | 635,45 | 2963 | [04:06,83](wege/vorher/tunnels-03.jpg) | [04:06,83](wege/nachher/tunnels-03.jpg) |
