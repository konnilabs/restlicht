# ADR-001 · RESTLICHT Engine als modulare TypeScript-Laufzeit

| Merkmal | Wert |
| --- | --- |
| Status | Vorgeschlagen |
| Datum | 20. Dezember 2026 |
| Geltungsbereich | Engine, Referenzspiel RESTLICHT und Build-Werkzeuge |
| Entscheidungsfrage | Welche Teile des Spiels können weitere Spiele unverändert verwenden und wer kontrolliert die Laufzeit? |

## Entscheidung

Wir extrahieren die RESTLICHT Engine schrittweise aus dem bestehenden Spiel. Ein kleiner TypeScript-Kern steuert Zeit, Ausführungsreihenfolge und Lebensdauer der Systeme. Das Spiel wählt beim Start die Systeme aus und definiert seine Regeln. THREE.js übernimmt die 3D-Darstellung. Ein optionaler Adapter bindet ausgewählte XTend-Module für HUD, Menüs und Telemetrie ein. Vite baut Engine und Spiele als getrennte Ziele.

**Die Simulation ist die einzige Instanz, die den Spielzustand verbindlich ändern darf.** Darstellungs- und UI-Systeme lesen daraus abgeleitete Daten. Diese Grenze ermöglicht es, Spielregeln ohne Browser, GPU oder UI zu testen.

## Kontext und Ziele

RESTLICHT wird bereits in TypeScript entwickelt und mit Vite gebaut. Für die geplante Kampagne sollen Office, Airport und Tunnels jeweils drei vorab erzeugte Karten erhalten. Ein weiteres Spiel kann denselben Szenenwechsel, dieselbe Eingabeverarbeitung und dieselbe HUD-Anbindung benötigen, ohne Räume, Türen oder einen Levelgenerator zu kennen.

Die Architektur soll diese Wiederverwendung ermöglichen und den bestehenden Spielbetrieb während der Extraktion erhalten. Der erste Zielbetrieb ist der Browser. Ein eigener Editor, eine Gameplay-Sprache, eine fest vorgeschriebene Physikbibliothek, Multiplayer und ein öffentlicher Paketkatalog liegen außerhalb dieser Entscheidung.

## Verantwortlichkeiten und Abhängigkeiten

Die Pfeile zeigen die Richtung der Importe. Die Modulnamen beschreiben zunächst interne Grenzen im Workspace.

```mermaid
flowchart TD
    G["Spiel und Startkonfiguration"] --> C["Core"]
    G --> R["Three-Adapter"]
    G --> U["XTend-Adapter"]
    G --> A["Asset-Verwaltung"]
    R --> C
    U --> C
    R --> T["THREE.js"]
    U --> X["XTend-Module"]
    B["Generator und Analyzer"] --> D["Datenformate und Prüfregeln"]
    A --> D
    G --> D
```

| Bereich | Verantwortung | Grenze |
| --- | --- | --- |
| Core | Uhr, Systemreihenfolge, Pause, Befehlswarteschlange und Abbau | Keine Importe aus DOM, THREE.js, XTend, Vite oder Spielen |
| Spiel | Weltzustand, Aktionen, Ziele, Schwierigkeitskurve und HUD-Inhalte | Verwendet öffentliche Engine-Einstiegspunkte |
| Three-Adapter | Kamera, Szenengraph, Materialien, Instancing und GPU-Ressourcen | THREE.js-Typen bleiben außerhalb der Core-API |
| XTend-Adapter | Projektionen in Modelle übertragen, Surfaces verwalten und Befehle entgegennehmen | Importiert nur die aktivierten XTend-Module |
| Asset-Verwaltung | IDs, Manifest, Ladezustand und gemeinsame Nutzung | Konkrete Decoder werden beim Start eingebunden |
| Werkzeuge | Karten erzeugen, prüfen und exportieren | Laufzeit lädt geprüfte Daten unabhängig vom Generator |

Das Spiel darf spezielle Shader und eigene THREE.js-Objekte in seinem Darstellungscode verwenden. Der Kern erhält dafür keine allgemeine Kopie der THREE.js-API. XTend bleibt unabhängig von der Engine. Fabric kann Messwerte abonnieren, ohne die Simulation zu steuern.

## Laufzeitvertrag

1. **Start.** Das Spiel registriert Systeme in definierter Reihenfolge. Die Engine prüft Abhängigkeiten vor dem Start. Scheitert die Initialisierung, gibt sie bereits initialisierte Systeme in umgekehrter Reihenfolge frei.
2. **Eingabe.** Geräte und UI übersetzen Aktionen in typisierte Befehle. Einmalige Aktionen werden genau einmal verarbeitet, auch wenn ein Frame mehrere Simulationsschritte umfasst.
3. **Simulation.** Eine einzige Schleife führt feste Zeitschritte aus. Als Startwert gelten 60 Schritte pro Sekunde und höchstens fünf Nachholschritte pro Frame. Bei Überlast verwirft die Uhr überschüssige ganze Schritte und meldet die verlorene Zeit. Diese Werte sind konfigurierbar.
4. **Darstellung.** Der Renderer darf zwischen zwei Zuständen interpolieren. Das HUD erhält nur geänderte Anzeigewerte. Ein Ladebildschirm oder ein Menü kann unabhängig von der Simulationsfrequenz reagieren.
5. **Pause.** Die Laufzeit verarbeitet Steuerbefehle wie Fortsetzen auch bei angehaltener Simulation. Sie verwirft pausierte Spielaktionen und setzt beim Fortsetzen die Zeitbasis zurück. So löst ein Hintergrundtab keine nachträgliche Bewegung aus.
6. **Abbau.** Beim Szenenwechsel beendet die Engine alte Abonnements und Ladeaufträge. Verspätete Ergebnisse einer abgelösten Szene werden freigegeben. Gemeinsam genutzte Ressourcen bleiben bis zur letzten Freigabe erhalten. Wiederholtes Aufrufen von `dispose()` bleibt folgenlos.

### Beispiel aus RESTLICHT

Tastatur und Touch-HUD senden denselben Befehl `toggleFlashlight`. Das Spiel prüft im nächsten Tick den Batteriestand und entscheidet, ob Licht verfügbar ist. Der Three-Adapter liest den resultierenden Lichtzustand. XTend erhält den Schaltzustand und die gerundete Prozentanzeige. Sinkt die Ladung von 81,4 auf 81,3 Prozent, bleibt die Anzeige bei 81 Prozent und benötigt kein Update.

Diese Befehle und Anzeigefelder gehören zum Spiel. Ein Arcade-Spiel kann über denselben Mechanismus Punkte und verbleibende Versuche anzeigen.

## Assets, Level und Analyse

Blender ist das bevorzugte Authoring-Werkzeug. Für die Laufzeit werden exportierte glTF- oder GLB-Dateien über stabile Asset-IDs aufgelöst. Ein geeignetes Blender-Asset hat Vorrang vor prozeduraler THREE.js-Ersatzgeometrie. Die Wahl der Quelle und die Wahl der Detailstufe sind getrennte Entscheidungen. Ein Blender-Modell kann eigene LOD-Stufen mitbringen.

Das Manifest hält Anker, Abmessungen, Freiräume und Kollisionsformen fest. Die sichtbare Detailstufe verändert weder Kollision noch Begehbarkeit. Fehlt ein Pflichtmodell, schlägt die Inhaltsprüfung fehl. Für ausdrücklich ersetzbare Assets dokumentiert der Build die verwendete Ersatzgeometrie.

Die Engine stellt wiederverwendbare Prüfungen für Platzierung und Erreichbarkeit bereit. Das Spiel legt fest, welche Objekte auf dem Boden stehen, welche Wandflächen zulässig sind und welche Ziele erreicht werden müssen. Der Analyzer prüft die fertig möblierte Karte mit den Bewegungsmaßen des Spiels. Ein freier Weg im leeren Grundriss reicht als Nachweis nicht aus.

Für die erste Kampagne erzeugt ein separates Werkzeug die neun Karten vor dem Spielstart. Pro Karte werden Seed, Generatorversion, Regelversion, Asset-Manifest-Version und Prüfbericht abgelegt. Das Spiel lädt das exportierte Ergebnis. Andere Spiele können diese Werkzeuge vollständig weglassen.

## Build und Distribution

- **Engine.** Vite Library Mode erzeugt ESM mit getrennten Einstiegspunkten. TypeScript erzeugt die Deklarationen. THREE.js und XTend bleiben externe Abhängigkeiten ihrer jeweiligen Adapter. Der reine Core benötigt beide Bibliotheken weder beim Import noch bei der Typprüfung.
- **Spiel.** Der Vite-Anwendungsbuild bündelt die ausgewählten Module und referenzierten Inhalte. Ein eigener Typprüfschritt läuft vor dem Produktionsbuild. RMTX wird bei Bedarf über den vorhandenen XTend-Compiler verarbeitet. Ein eigenes Vite-Plugin ist eine spätere Option.
- **Entwicklung.** Änderungen an zustandsbehafteten Systemen lösen zunächst einen vollständigen Neustart aus. Hot Reload einzelner Systeme setzt einen getesteten Abbau und eine definierte Zustandsübernahme voraus.
- **Verteilung.** Die erste Integration verwendet lokale Workspace-Module. Paketnamen, Registry, Lizenzierung und Veröffentlichung bleiben offen.

## Bewertete Alternativen

| Alternative | Vorteil | Grund für die Entscheidung dagegen |
| --- | --- | --- |
| Gemeinsamen Code je Spiel kopieren | Schnellster Start eines zweiten Projekts | Fehlerkorrekturen an Zeitsteuerung und Ressourcenverwaltung müssten mehrfach gepflegt werden |
| Gesamte Welt im reaktiven XTend-Modell halten | Direkte Bindung aller Werte an UI-Komponenten | Koppelt Simulation und UI-Lebensdauer und erschwert isolierte Tests |
| Vorab eine vollständige Engine mit eigenen Abstraktionen für alle Subsysteme bauen | Einheitliche API von Beginn an | Die Anforderungen weiterer Genres sind noch unklar. Eine frühe Festlegung erhöht den späteren Umbauaufwand |

## Konsequenzen

Der Kern lässt sich ohne Grafiktreiber testen. Ein Spiel kann XTend, Levelwerkzeuge oder Telemetrie einzeln weglassen. Dafür müssen die Entwickler die Übergabe zwischen Simulation, Darstellung und UI explizit pflegen. Die Befehlswarteschlange kann bis zum nächsten Tick zusätzliche Latenz erzeugen. Das Verwerfen von Nachholzeit eignet sich für lokale Spiele. Vor einer synchronisierten Mehrspielersimulation muss die Zeitstrategie erneut entschieden werden.

## Einführung und Abnahme

| Schritt | Änderung | Nachweis |
| --- | --- | --- |
| 1 | Bestehendes Spiel als Vergleichsbasis erfassen | Reproduzierbarer Ablauf für Start, Eingabe, Pause, Szenenwechsel und Neustart sowie Messwerte für Framezeiten und Bundlegröße |
| 2 | Uhr, Befehle und Lifecycle extrahieren | Derselbe Befehlsverlauf ergibt nach gleicher Tickzahl bei 30, 60 und 120 Renderframes pro Sekunde denselben Testzustand |
| 3 | THREE.js und XTend über Adapter anbinden | Ein Tastendruck schaltet genau einmal. Fortsetzen funktioniert im Pausenmenü. Nach zehn Szenenwechseln steigen aktive Listener und gehaltene Szenenressourcen nicht weiter an |
| 4 | Wiederverwendung prüfen | Ein kleines Arcade-Beispiel baut mit demselben Kern ohne RESTLICHT-Inhalte. Eine Variante ohne HUD enthält laut Buildprüfung kein XTend |
| 5 | Kampagne separat integrieren | Je drei geprüfte Karten pro Setting. Ein absichtlich blockierter Pflichtweg lässt die Prüfung reproduzierbar fehlschlagen |

Die Schritte 1 bis 4 belegen die Wiederverwendbarkeit der ersten Engine-Fassung. Schritt 5 gehört zur Abnahme des Referenzspiels. Bis zur erfolgreichen Umstellung eines Bereichs bleibt sein vorheriger Stand über einen separat rücksetzbaren Commit verfügbar.

## Offene Folgeentscheidungen

- Welche konkreten XTend-Einstiegspunkte und Versionsbereiche benötigen die Adapter?
- Welche Framezeit-, Speicher- und Ladezeitbudgets ergeben sich auf den Zielgeräten aus der Vergleichsmessung?
- Wann rechtfertigt ein zweiter Anwendungsfall die Auslagerung von Physik, Audio oder Navigation in eigenständige Pakete?

**Bezugsdokument** · RESTLICHT-Codex-Levelgenerator-und-Analyzer.md vom 18. Dezember 2026. Es beschreibt den geplanten Kampagnenumfang. Dieses ADR ist ein Architekturvorschlag und enthält keine Aussage über den aktuellen Implementierungsstand einzelner Module.
