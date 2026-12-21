# RESTLICHT Engine

[0.2 „Aurora Borealis“](aurora-borealis.md) · [API-Verzeichnis](api/README.md) · [Licht](lighting.md) · [Materialien](materials.md) · [Speichern](storage.md) · [MCP-Ausblick](stdio-mcp.md)

[ADR-001](ADR-001-RESTLICHT-Engine.md) · [Auftrag](RESTLICHT-Codex-Engine-Extraktion.md) · [Migrationsprotokoll](Migration.md) · [Browservergleich](vergleich/README.md) · [Zwölf Zielwege](wege.md) · [Ressourcen](ressourcen.md)

RESTLICHT und das Arcade-Spiel [Farbflug](../../arcade/README.md) nutzen denselben TypeScript-Kern und dieselbe Three.js-Anbindung. Das Hauptspiel behält seine zwölf Karten, seinen Spielstand und die PWA. Die Beispiele werden getrennt gebaut. Die englischen Importnamen bezeichnen private Einstiegspunkte im Workspace.

## Bauen und starten

Vorausgesetzt sind Node ab 24, npm und Git. Auf einem neuen Rechner zuerst im Projektstamm ausführen.

```sh
npm ci
npm run sdk:sync
npm run build:all
```

| Ziel | Einzelner Build | Start nach dem Build |
| --- | --- | --- |
| Engine mit zehn ESM-Einstiegen und Deklarationen | `npm run build:engine` | `dist-engine/<Modul>/index.js` und `index.d.ts` |
| RESTLICHT | `npm run build` | `npm run preview` auf [4173](http://127.0.0.1:4173) |
| Farbflug mit Punkten und Pausenmenü | `npm run build:arcade` | `npm run preview:arcade` auf [4174](http://127.0.0.1:4174) |
| Farbflug ohne HUD | `npm run build:bare` | `npm run preview:bare` auf [4175](http://127.0.0.1:4175) |

`npm start` öffnet die RESTLICHT-Entwicklung auf dem von Vite gemeldeten Port. Bei Änderungen an zustandsbehaftetem TypeScript oder JSON lädt Vite das Dokument vollständig neu. Für die HUD-freie Variante genügt nach `npm ci` direkt `npm run build:bare`. Ein [kontrollierter Lauf ohne SDK](belege/bare-no-sdk.log) prüft diese Unabhängigkeit. Der [Dockerfile](../../Dockerfile) liefert ausschließlich die RESTLICHT-PWA aus. Ein lokales Prüfimage entsteht mit `docker build -t restlicht:aurora-0.2 .`.

![Farbflug mit XTend-HUD](arcade/dist-arcade-start.png)

[Ohne HUD](arcade/dist-arcade-bare-start.png) · [Schmales Touch-Layout](arcade/dist-arcade-mobile.png) · [Punkteanzeige](arcade/dist-arcade-point.png)

## Ein weiteres Spiel anbinden

Das [typgeprüfte ausführbare Beispiel](../../arcade/main.ts) zeigt den vollständigen Ablauf. TypeScript löst die Einstiegspunkte über die Pfade der jeweiligen Konfiguration auf, Vite verwendet [engineAlias](../../tools/engine/graph.ts). In Produktion zeigen diese Importe auf die gebauten ESM-Dateien. Die [Library-Konfiguration](../../vite.engine.config.ts) lässt Three.js und das SDK extern. Der Spielbuild löst genau die gewählten Adapter und ihre Abhängigkeiten auf.

1. `new Runtime<Action, Key, Delta, Control>()` aus `@engine/core` anlegen. Ein System je Verantwortlichkeit mit eindeutiger ID und gegebenenfalls `dependsOn` in Ausführungsreihenfolge registrieren. Die Startfunktion arbeitet synchron. Länger laufende Ladevorgänge erhalten einen eigenen Besitzer samt Abbruchsignal.
2. Eingaben an `hold`, `delta` oder `action` senden. `control` verarbeitet Pause, Fortsetzen und Neustart sofort. Bei einer neuen Runde `reset()` verwenden. Der Browserhost aus `@engine/browser` wird mit `rt.add(frames(rt))` zuletzt registriert. Anschließend `rt.start()` aufrufen. In Headless-Tests ersetzt `rt.frame(ms)` den Host.
3. `tick` aktualisiert das Spiel mit `dt` in Sekunden. Nur die Simulation ändert die Welt. Die Uhr begrenzt standardmäßig auf fünf Schritte bei 60 Hz. `render` erhält den Zeitstempel in Millisekunden, den Restanteil `alpha`, die Schrittzahl und `droppedMs`. Auch während der Pause bleibt die Ausgabe aktiv. RESTLICHT misst die aktive Wertungszeit separat.
4. Eine `ThreeSurface` aus `@engine/three` an die Canvas binden. Bei Bedarf `mount` aus `@engine/xtend` nach `readyXTend()` verwenden. Die [Punkteprojektion](../../arcade/hud.ts) sendet nur Punktzahl und Pausenstatus. Ein Tipp liefert die Zielkoordinaten als einmalige Aktion. [Round.step](../../arcade/round.ts) entscheidet über den Punkt, das HUD zeichnet die geänderte Zahl. Bei RESTLICHT führen M, 5 und die HUD-Taste über denselben Kartenbefehl zu Game und zur aktualisierten XTend-Ansicht.
5. Optional löst `AssetPool` aus `@engine/assets` IDs gegen das eigene Manifest auf. Pro Nutzer eine Lease anfordern und wieder freigeben. `@engine/geometry` bietet Rechtecke sowie Kreis- und Wegprüfungen. Farbflug braucht beides nicht. Am Ende `rt.dispose()` aufrufen. Die Systeme geben in umgekehrter Reihenfolge ihre Listener, Abonnements und Ressourcen frei.

## GitHub Actions

Bei jedem Push auf einen Branch oder Tag läuft [RESTLICHT CI](https://github.com/konnilabs/restlicht/actions/workflows/ci.yml). Unter **Actions → RESTLICHT CI → Run workflow** lässt sich ein Lauf auch manuell anstoßen. Die [Workflow-Datei](../../.github/workflows/ci.yml) legt die einzelnen Schritte fest.

Auf Ubuntu mit Node.js 24 lädt der Workflow den festgelegten XTend-Commit. `npm test` prüft das SDK, die Importgrenzen, die Engine, das Spiel und die GLBs. `npm run build:all` baut die Engine mit Typdeklarationen, die RESTLICHT-PWA sowie Farbflug mit und ohne HUD. Die Bundleprüfung kontrolliert unter anderem, dass die Variante ohne HUD frei von XTend und RESTLICHT-Inhalten bleibt.

Die CI vergleicht den Build mit der Markdown-Referenz und prüft die reproduzierbare Lichtberechnung. Chromium prüft die Adapter, beide Farbflug-Builds, die RESTLICHT-Steuerung, die Lichtwechsel am Bürofenster, die Materialmasken und den Datenaustausch. Der Kampagnentest startet die PWA offline neu und öffnet alle neun Kampagnenkarten und die drei Klassiker. Die vollständigen Zielläufe und der Bildvergleich mit den macOS-Referenzen bleiben Teil der separaten Abnahme. Der Workflow veröffentlicht keine Builds und führt kein Deployment durch.

## Wiederholbare Abnahme

Nach der Einrichtung mit lokalen Playwright-Browsern im Projektstamm ausführen. Für die Browserprüfungen wird Chromium benötigt, für den zusätzlichen WebKit-Lauf auch WebKit. Fehlende Browser lassen sich mit `npx playwright install chromium webkit` installieren.

```sh
npm test
npm run build:all
npm run test:surfaces
npm run test:arcade
npm run docs:check
npm run test:lighting
npm run test:storage
npm run test:routes
```

Der Lichttest und die Zielläufe legen ihre Ergebnisse unter `.tmp` ab. Der historische Bildvergleich `npm run test:vergleich` bezieht sich auf die Engine-Extraktion vor Aurora. Die Beleuchtung hat sich seitdem gezielt verändert. Referenzen bleiben unter [vergleich/vorher](vergleich/vorher) und [wege/vorher](wege/vorher). Die [Prüfung der Modulgrenzen](../../tools/engine/verify.mjs) ist in Test und Build integriert. `npm run check:apps` vergleicht nach den drei Builds die Ausgaben auf der Festplatte und die statischen und dynamischen Modulgraphen unter `.tmp/engine-graphs`. Der [isolierte Kerntest](../../tools/engine/verify.mjs) kopiert nur die gebaute JS-Datei und ihre Deklaration in ein temporäres Verzeichnis außerhalb des Projekts. TypeScript prüft mit ES2022, ohne DOM und globale Typen sowie mit vollständiger Deklarationsprüfung. Node führt das Beispiel dort aus.

Für die etablierten Browserprüfungen nach `npm run preview` den angezeigten Port einsetzen. `GAME_URL=http://127.0.0.1:4173/ npm run test:campaign -- --no-report` prüft auch den Offline-Neustart. Die älteren Befehle `test:browser`, `test:developer`, `test:lod` und `test:visual` liefen während der Abnahme in einer Kopie, weil einzelne Skripte Screenshots oder Titelbilder im Arbeitsverzeichnis schreiben. Für eigene Wiederholungen diese Ausgaben ebenfalls isolieren.
