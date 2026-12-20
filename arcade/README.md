# Farbflug

Bewege die weiße Kugel mit WASD oder den Pfeiltasten. Ein Klick oder Tipp aufs Feld setzt ein Ziel. Jeder Kristall zählt einen Punkt. Hast du alle acht eingesammelt, verlasse die letzte Fundstelle für die nächste Runde.

**Esc** pausiert und setzt fort. **R** startet neu. Die HUD-Fassung bietet zusätzlich Schaltflächen und eine Punkteanzeige. Beim Wechsel ins Hochformat dreht sich das Feld. Die Pfeiltasten folgen weiter der Bildschirmrichtung.

## Lokaler Start

Im Projektstamm nach der Einrichtung mit `npm ci` und `npm run sdk:sync` ausführen.

| Fassung | Bauen | Starten |
| --- | --- | --- |
| Mit XTend-HUD | `npm run build:arcade` | `npm run preview:arcade` auf [Port 4174](http://127.0.0.1:4174/) |
| Ohne HUD | `npm run build:bare` | `npm run preview:bare` auf [Port 4175](http://127.0.0.1:4175/) |

Nach beiden Builds prüft `node tools/arcade-browser.mjs` die Produktionsdateien mit Playwright und Chromium. Der Test startet eigene lokale Server, erkennt die Kugel und den rosa Kristall im gerenderten Bild und prüft Pause, Fortsetzen, Punktgewinn, Neustart, Hochformat mit emulierter Touch-Eingabe und den Stopp der Frame-Schleife. Optional speichert `ARCADE_SHOTS=.tmp/arcade node tools/arcade-browser.mjs` die Prüfbilder.

## Integration

[main.ts](main.ts) ist das ausführbare Startbeispiel. Es erzeugt eine `Runtime` aus `@engine/core` und registriert Runde, Ausgaben, Eingabe und zuletzt `frames(rt)` aus `@engine/browser`. Nach `rt.start()` treibt der Browserhost die Schleife. Beim Verlassen der Seite baut `rt.dispose()` die Systeme in umgekehrter Reihenfolge ab.

1. Tastaturereignisse setzen gehaltene Werte mit `rt.hold`. Ein Tipp übergibt mit `rt.action` die Zielkoordinaten. Pause, Fortsetzen und Neustart nehmen über `rt.control` auch im Stillstand Befehle entgegen.
2. [Round.step](round.ts) bewegt die Kugel im festen Zeitschritt und zählt eingesammelte Kristalle. [board.ts](board.ts) zeichnet die Runde mit `ThreeSurface` aus `@engine/three`. Alle Formen entstehen lokal in THREE.js.
3. [hud.ts](hud.ts) bindet über `@engine/xtend` nur Punktzahl und Pausenstatus. Klicks senden dieselben Steuerbefehle wie die Tastatur. Für die zweite Fassung löst Vite den Import `@arcade/hud` vor dem Bündeln auf [bare.ts](bare.ts) auf. Dieser Einstieg benötigt weder XTend noch die HUD-Styles.
