# RESTLICHT · Schritte und Entwicklermodus

[Spiel starten](http://127.0.0.1:8082/) · [Kamerafahrt mit Spielton](Kamerafahrt.mp4) · [Hörprobe der drei Bodenbeläge](Schritte.wav)

Öffne **Einstellungen** im Menü oder in der Pause. **Eigene Schritte** sind anfangs an, der **Entwicklermodus** ist aus. RESTLICHT speichert beide Optionen lokal. Das Zurücksetzen stellt die Ausgangswerte wieder her. Alle Funktionen gelten für die neun Kampagnenkarten und die drei Klassiker.

## Eigene Schritte

Bei voller Gehgeschwindigkeit hörst du alle 0,59 Sekunden einen Schritt, geduckt alle 1,19 Sekunden. Die Kamera bewegt sich im selben Takt auf und ab. Der Bobbing-Regler verändert nur den Ausschlag.

Auf jedem Boden gibt es fünf kurze Klangvarianten. Links und rechts wechseln sich ab. Beim Ducken sinkt der Lautstärkefaktor auf 35 %. Die [Hörprobe](Schritte.wav) enthält je vier normale und zwei geduckte Schritte, ohne Umgebungsgeräusche und zum Vergleichen lauter wiedergegeben.

| Beginn | Boden | Klang |
| --- | --- | --- |
| 0,0 s | Office · Teppich | Weicher Auftritt mit gedämpftem Sohlenabrieb |
| 5,0 s | Airport · Terrazzo | Heller Absatz und kurze, klare Spitze |
| 10,0 s | Tunnels · Beton | Kräftiger Auftritt und raues Abrollen |

Der Kontakt richtet sich nach der gelaufenen Strecke. Drehen, Stillstand, Druck gegen eine Wand und die Bobbing-Vorschau erzeugen keine Schritte. Die Regler für Bobbing und ruhiges Licht verändern die Lautstärke nicht. **Eigene Schritte** lässt die fernen Schritte im Keller unberührt. **Ton** schaltet die gesamte Mischung stumm.

## Kamera und Statistik

| Taste im Spiel | Wirkung |
| --- | --- |
| **K** | Startet eine zufällige Kamerafahrt ab der aktuellen Position. Ein zweites K bringt dich zur Figur zurück. |
| **I** | Blendet die Statistik ein oder aus. Das funktioniert auch während der Kamerafahrt. |
| **Esc** | Beendet die Kamerafahrt und öffnet die normale Pause. Auch bei Fokusverlust pausiert das Spiel. |

Auf Touchgeräten erscheinen bei aktiviertem Entwicklermodus zwei zusätzliche Schaltflächen für K und I. In Menü, Einstellungen, Pause, Kartenansicht und Ergebnis sind die Tastenkürzel gesperrt. Die Statistik bleibt bei einem Wechsel zwischen Figur und Fahrt eingeschaltet. Ein Neustart oder Levelwechsel blendet sie aus.

Die Kamera fährt unabhängig von der Figur. Sie folgt freien Durchgängen, bevorzugt seltener besuchte Abzweige und bremst vor engen Kurven und Richtungswechseln. In Sackgassen kann sie umkehren. Es gibt keine festgelegte Endzeit. Während der Fahrt bleiben Uhr, Position, Blickrichtung, Kartenaufrufe und Bestzeiten der Figur erhalten. Es gibt keine Zielauslösung, keine Kameraschritte und keine durch die Fahrt erzeugten Wellen. Die räumliche Geräuschkulisse folgt der Kamera.

![Kamerafahrt mit Statistik](Statistik.jpg)

Die Anzeige rechts oben mittelt die Zeitabstände der gerenderten Frames über mindestens 250 ms. Die Säulen zeigen die letzten 48 Messfenster, höhere Säulen bedeuten längere Bildzeiten. Über 25 ms werden die Säulen gelb. Draw Calls und Dreiecke stammen aus dem zuletzt gerenderten Bild inklusive Nachbearbeitung. Geometrien und Texturen sind die von THREE.js geführten Ressourcen. Die letzte Zeile zeigt Qualitätsstufe und tatsächliche Renderauflösung. Alle Daten bleiben lokal.

[Einstellungen](Einstellungen.jpg) · [Anzeige auf dem Smartphone](Mobil.jpg) · [Statistik beim Spielen](Spiel.jpg)

## Prüfung

Bei der [Vergleichsmessung](Schritttakt.json) auf 9,55 m im klassischen Office sank die Anzahl der hörbaren Schritte und der vertikalen Kamerazyklen jeweils von zehn auf fünf. Die Gehgeschwindigkeit blieb bei 3,10 m/s. Bei 100 % Bobbing betrug der Kameraausschlag in beiden Versionen ±5,2 cm.

Die PWA-Version `bb02eb008dd5ec69a74b` bestand lokal und im Linux-Builder 183 Vitest-Tests, zwei SDK-Tests und die Prüfung von 41 GLB-Dateien. Der Docker-Container lieferte alle 106 Dateien bytegleich zum lokalen Build. Beim Wechsel von `60c3e3d867912bb1adec` blieben in zwei geöffneten Tabs die alte Version, Einstellungen und Bestzeiten erhalten. Nach Schließen und Wiederöffnen starteten Office 01, Airport 01 und Tunnels 01 einschließlich Kamerafahrt und Statistik offline in der neuen Version. Die Kamerafahrt benutzt nur bereits vorhandene Leveldaten. Die Audiobeispiele, das Video und die Testberichte liegen außerhalb des Spielpakets.

* [Kameratests](../../tests/tour.test.ts) prüfen Abstand zu Wänden, Objekten und Ausgang auf zwölf Karten, zufällige Startorte, Richtungswechsel und die Trennung von Kamera und pausiertem Spiel. Der Generator und sein Lösungsalgorithmus bleiben außerhalb der PWA.
* [Schritte](../../tests/footsteps.test.ts) und [Bewegung](../../tests/developer.test.ts) prüfen die Klänge, den Wechsel der Ohrseite, die Lautstärke, den Streckenbezug und die Statistik.
* [Chromium](chromium.json) und [WebKit](webkit.json) prüfen auf dem Docker-Build die Bedienelemente, Einstellungen, Bewegungen, Touchoberfläche in beiden Orientierungen, Ton, Anzeigen und die Rückkehr aus einer Kamerafahrt unmittelbar vor dem Ziel.
* Für einen lokalen Prüflauf mit installiertem Playwright dienen `npm run test:developer` und `npm run test:developer -- --webkit`. Mit der Umgebungsvariable `GAME_URL=http://127.0.0.1:8082/` wird der laufende Container angesprochen. Testbilder und Berichte bleiben unter `.tmp/developer/`.
