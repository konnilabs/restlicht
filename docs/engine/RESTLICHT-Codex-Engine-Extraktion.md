# Codex-Auftrag · RESTLICHT Engine aus dem laufenden Spiel extrahieren

**Arbeite im bestehenden lokalen RESTLICHT-Projekt. Implementiere die Schritte 1 bis 4 aus ADR-001 schrittweise bis zur überprüften Nutzung durch zwei Anwendungen.** RESTLICHT bleibt das spielbare Referenzprojekt. Ein kleines, unabhängiges Arcade-Beispiel belegt, dass die Engine ohne RESTLICHT-Inhalte funktioniert. Liefere ausführbaren Code, Tests, eine kurze Integrationsanleitung und einen belegten Vorher-nachher-Vergleich. Setze nach der Bestandsaufnahme selbstständig mit der Implementierung fort. Die Phasen 0 bis 3 dieses Auftrags entsprechen den Schritten 1 bis 4 im ADR.

Grundlage ist `ADR-001-RESTLICHT-Engine.md` vom 20. Dezember 2026, Status „Vorgeschlagen“. Lies die Datei, sofern sie im Projekt oder als Anlage vorliegt. Die für diesen Auftrag maßgeblichen Entscheidungen stehen auch hier. Konkrete Pfade, Exportnamen, Befehle und bereits implementierte Funktionen sind am Checkout zu ermitteln. Die Beispiele im ADR begründen keine neuen Spielfunktionen.

## 1. Auftrag und Änderungsgrenzen

Du darfst und sollst den bestehenden Spielcode technisch korrigieren, wenn das für eine gemeinsame, zuverlässige Implementierung erforderlich ist. **Bewahre das belegte Spielverhalten und ersetze bei Bedarf die Technik dahinter.** Verhindere, dass eine neue Engine nur neben der eigentlichen Spiellogik existiert.

- Lies die geltenden `AGENTS.md`, Projektanleitungen, ADRs, Tests und CI-Konfigurationen. Prüfe Git-Status, Arbeitsverzeichnis, Paketmanager, Lockfiles, TypeScript-, Vite- und SDK-Konfiguration. Fehlt das Spiel, suche den richtigen Projektordner im bereitgestellten Workspace. Erfinde bei fehlenden Quellen kein Ersatzprojekt.
- Bewahre fremde Änderungen, auch unversionierte Assets und Arbeiten an Licht, Modellen und Levels. Prüfe vor Änderungen an parallel bearbeiteten Dateien den aktuellen Stand. Kein pauschales Zurücksetzen, Bereinigen oder Stashen. Arbeite lokal, ohne Push, Merge, Publish oder Deployment.
- Behalte die bestehende Toolchain, den Spieleinstieg und die üblichen Start-, Test- und Buildbefehle funktionsfähig. Keine gleichzeitige Modernisierung von Vite, TypeScript, THREE.js oder XTend. Änderungen an Lockfiles nur gezielt und nachvollziehbar.
- Erhalte den verifizierten GitHub-Pin von [konnilabs/xtend](https://github.com/konnilabs/xtend) für alle genutzten XTend-Module einschließlich RMT-Kernel. Prüfe Lock, Checkout und tatsächliche Auflösung in Entwicklung, Typprüfung, Tests und Build. Kein Wechsel auf Registry-Pakete, kein SDK-Update, keine Änderung am SDK, keine Attrappe. Bei fehlendem Nachweis verwende den vorhandenen Wiederherstellungsweg für genau diesen Pin. Dokumentiere verbleibende Blocker.
- Keine neuen Kampagnen, Mechaniken, UI-Redesigns oder pauschalen Blender-Neuexporte. Ein Editor, ein eigener Compiler, ein ECS-Umbau, eine neue Physikbibliothek und öffentliche npm-Pakete liegen außerhalb des Auftrags. Nutze lokale ESM-Module und die vorhandene Workspace-Struktur.

### Wann eine Bestandskorrektur gerechtfertigt ist

Ordne jeden Befund vor der Änderung ein. Halte den Befund und die Entscheidung im Migrationsprotokoll knapp fest.

| Befund | Vorgehen | Erforderlicher Nachweis |
| --- | --- | --- |
| Bestehender Code erfüllt den Vertrag | Übernehmen, bei Bedarf Grenze oder Import ändern | Derselbe Verhaltenstest besteht vor und nach der Umstellung |
| Zwei Implementierungen lösen dieselbe Aufgabe unterschiedlich | Abweichungen reproduzieren, gemeinsame Regel und legitime Spielvarianten bestimmen, beide Aufrufer migrieren | Tests aller Varianten, genau ein verantwortlicher Pfad |
| Technischer Fehler oder Widerspruch zu einer belegten Spielregel | Zuerst einen gezielt fehlschlagenden Test schreiben, Ursache separat korrigieren und anschließend extrahieren | Quelle der Sollregel, vorheriger Fehler, grüner Test und dokumentierte beabsichtigte Differenz |
| Verhalten ist mehrdeutig oder beeinflusst Balancing, Rekorde oder Inhalte ohne klare Sollregel | Bisheriges Verhalten erhalten, Entscheidung beim Spiel belassen und offene Frage dokumentieren | Charakterisierungstest und klare Grenze der verbleibenden Arbeit |
| Unabhängiger Altfehler | Separat melden und nur beheben, wenn er die Extraktion oder ihre Prüfung blockiert | Reproduktion am Ausgangsstand |

Beispiel: Wenn Tastatur und XTend-Kartentaste getrennt den Kartenmodus umschalten, führe beide auf einen typisierten Spielbefehl zurück. Die Engine transportiert den Befehl. **RESTLICHT** entscheidet, ob die Karte geöffnet werden darf, ob die Uhr startet und wann der Aufruf gezählt wird. Vermeide eine zweite Kartensteuerung im Adapter oder eine Engine-Option wie `isRestlicht`.

## 2. Phase 0 · Ausgangsstand reproduzierbar sichern

1. Erfasse Ausgangs-Commit, relevante lokale Abweichungen, SDK-SHA, Toolversionen und aktive Konfiguration. Der Vergleich muss den tatsächlich vorgefundenen Arbeitsstand einschließen. Sichere bei Bedarf eine isolierte lokale Vergleichskopie ohne Geheimnisse. Verwende für Tests eigene Browserprofile und Kopien der Speicherdaten.
2. Verfolge mindestens zwei vollständige Abläufe im Code. Untersuche den Weg von Eingabe über Simulation bis zu Bild und XTend-HUD sowie den Weg von Levelauswahl über Laden, Ziel und Bestzeit bis zum Neustart. Erfasse pro Bereich die heutigen Dateien, Besitzer des Zustands, Schreibzugriffe, Ereignisse, Abonnements, Zeitquellen und Freigaben. Suche speziell nach doppelten Schleifen, Modul-Singletons und impliziten Seiteneffekten beim Import.
3. Führe die vorhandenen Prüfungen und einen lokalen Production-Build vor der ersten Änderung an der Laufzeit aus. Dokumentiere bereits rote Tests einschließlich Reproduktion. Ergänze fehlende Charakterisierungstests direkt gegen den Altstand. Prüfe, dass sie echte Fehler erkennen, etwa durch eine isolierte doppelte Eingabe oder absichtlich ungültige Testdaten.
4. Lege für die Matrix unten feste Testdaten und Messbedingungen fest. Speichere Eingabefolgen, Level-ID, Seed, Layoutversion, Kameraposen, Auflösung, Pixeldichte, Grafikmodus, Browser und Hardware. Verwende kontrollierte Zeit und Zufallsquellen, wo möglich. Erfasse fachliche Zustände und sichtbare Ergebnisse unabhängig vom internen Objektaufbau.
5. Lege vor der Migration Vergleichstoleranzen fest. Nutze bestehende Budgets, sonst wiederholte Referenzläufe unter gleichen Bedingungen. Diskrete Ergebnisse wie IDs, Ereigniszahlen, Zielstatus und gespeicherte Schlüssel müssen exakt stimmen. Begründe kleine numerische oder bildliche Toleranzen durch gemessene Streuung. Bewahre die ursprünglichen Referenzen auch nach legitimen Fehlerkorrekturen auf.

**Lege eine kleine Wiederanlaufhilfe im Projekt an.** Halte im Migrationsprotokoll nach jedem geprüften Schritt den letzten funktionierenden Stand, den nächsten offenen Test und etwaige temporäre Exporte fest. Bei einer Fortsetzung überprüfe zuerst den aktuellen Diff und reproduziere die letzte erfolgreiche Prüfung. Überschreibe dabei keine Referenzdaten.

### Verbindliche Vergleichsmatrix für RESTLICHT

Gleiche diese aus den bisherigen Spielaufträgen abgeleiteten Fälle mit dem Checkout ab. Schütze zusätzlich inzwischen hinzugekommene Funktionen. Markiere tatsächlich fehlende Funktionen als solche. Führe sie nicht allein für diesen Auftrag ein.

| Bereich | Prüffall und Erwartung |
| --- | --- |
| Start und Auswahl | Kaltstart, erneutes Laden, Levelauswahl, Ladefehler und Wiederholung. Bestehende IDs, Reihenfolge, Seeds, Startposition und Ziel bleiben erhalten. |
| Desktop und Touch | WASD, Pfeile, Maus, Pointer Lock und Touch mit gleichzeitiger Bewegung und Drehung. Teste kurze Tastendrücke, Halten, Loslassen, Fokusverlust, Touch-Abbruch und Größenwechsel. Vergleiche Wegstrecke, Rotation, Beschleunigung und Interaktionsreichweite. |
| Karte und Uhr | Teste erste Bewegung und ersten Kartenaufruf als getrennte Startfälle. M, 5 und HUD-Taste öffnen dieselbe Karte. Bewegung ruht, Laufzeit zählt weiter, Position und Blickrichtung stimmen. Absichtliches Lösen des Pointer Lock löst keine zusätzliche Pause aus. |
| Pause und Rückkehr | Escape, Menü, Fokusverlust und versteckter Tab. Spielzeit und Bewegung ruhen. Fortsetzen per XTend bleibt möglich. Keine nachgeholte Bewegung, klemmenden Tasten oder Zeitsprünge. |
| Raum und Darstellung | Prüfe Wandgleiten, Engstellen, Ecken, Türrahmen, möblierte Pflichtwege und lange Frames. Vergleiche feste Ansichten je vorhandenem Setting und Grafikmodus, Lichtabschattung, Schatten, LOD, Zielerkennung, Audio und Optionen. |
| Zieleinlauf und Persistenz | Durchquere die Lichtlamellen regulär. Genau ein Ergebnis und ein gültiger Speichervorgang bei neuer Bestzeit. Prüfe langsameren zweiten Lauf, Gleichstand nach Bestandsregel, Kartenaufrufe, Neustart, nächstes Level und Rückkehr zur Auswahl. Lade alte Rekorde und Optionen vor und nach einem Reload. |
| Ressourcen und Leistung | Vergleiche initiale und nachgeladene Bundlegrößen, Ladezeit bis zur Spielbarkeit, Framezeiten p50/p95, Draw Calls und verfügbare Ressourcenindikatoren. Gleiche Route, Aufwärmphase und Cachestrategie verwenden. Messwerte und Streuung angeben. |

## 3. Arbeitsweise für jeden Migrationsschritt

Bearbeite jeweils einen zusammenhängenden Pfad von seinem Aufrufer bis zum beobachtbaren Ergebnis. Halte das Spiel am Ende jedes Schritts startfähig.

1. Sichere den betroffenen Vertrag gegen den bisherigen Code. Korrigiere einen belegten Fehler möglichst vor dem Verschieben in einem eigenen, kleinen Änderungsschritt.
2. Extrahiere die kleinste gemeinsam nutzbare Funktion. Stelle die echten RESTLICHT-Aufrufer um. Verwende vorübergehend einen schmalen Kompatibilitätsexport, wenn er Importpfade schützt. Er darf keine zweite Logik enthalten.
3. Vergleiche alten und neuen Pfad in getrennten Testläufen mit denselben Daten. Im produktiven Spiel gibt es niemals parallel aktive Schleifen, Eingabe-Handler, Renderer oder Schreibpfade für Rekorde.
4. Führe für jeden Schritt mindestens Typprüfung, betroffene Tests, Importprüfung, Spielbuild und einen kurzen Browserlauf für Start, betroffene Funktion, Pause und Neustart aus. Wiederhole die vollständige relevante Matrix an jeder Phasengrenze. Prüfe den Diff auf unbeabsichtigte Änderungen.
5. Entferne abgelöste Implementierungen und temporäre Schalter nach bestandenem Vergleich. Prüfe verbleibende Verweise einschließlich dynamischer Imports. Halte Änderungen als kleine, separat rücknehmbare lokale Commits fest, soweit im Projekt zulässig, sonst als klar getrennte Patches mit Rückweg. Nimm keine fremden Änderungen auf. Bei einem Rückbau bleiben fremde Änderungen erhalten.
6. Bei einer neuen Abweichung isoliere den ersten fehlerhaften Schritt. Repariere die Ursache oder nimm ausschließlich den eigenen betroffenen Schritt zurück. Setze abhängige Umstellungen erst nach erfolgreicher Prüfung fort. Arbeite bei externen Blockern an unabhängigen Teilen weiter. Kein Abschwächen von Tests, Überschreiben von Baselines oder blindes Regenerieren von Nachweisen.

## 4. Phase 1 · Kern und Laufzeitvertrag

Extrahiere in dieser Reihenfolge zuerst Lifecycle, dann Befehlsverarbeitung und zuletzt die Uhr. Migriere den realen Spielpfad jeweils mit. Die folgenden Bezeichnungen sind Verantwortungsbereiche und keine vorgeschriebene Paketliste.

- **Core** besitzt instanzgebundene Systemregistrierung, Reihenfolge, Start, Pause, Fortsetzen und Abbau. Prüfe Abhängigkeiten vor dem Start. Bei Fehlern räume bereits gestartete Systeme in umgekehrter Reihenfolge auf. Das fehlschlagende System gibt auch teilweise erworbene Ressourcen frei. Wiederholtes `dispose()` bleibt folgenlos. Teste zwei nacheinander und zwei unabhängig nebeneinander erzeugte Instanzen.
- **Host** liefert Zeit und Frame-Anstöße. Nur eine Stelle treibt die Spielsimulation und das Rendering. Browser-APIs, Canvas, globale Listener und Sichtbarkeitswechsel liegen außerhalb des Kerns. Nutze im Test eine kontrollierbare Uhr. Keine Abhängigkeit des Core von DOM, THREE.js, XTend, Vite oder einem Spiel, auch nicht über Typen.
- **Simulation** besitzt allein den verbindlichen Weltzustand. Typisierte Befehle trennen einmalige Aktionen, gehaltene Eingaben und aufsummierte Bewegungsdeltas. Verliere bei null Ticks kein Ereignis. Verbrauche einmalige Aktionen und Pointer-Deltas bei mehreren Ticks genau einmal. Verarbeite Steuerbefehle wie Fortsetzen auch ohne laufenden Simulationstick. Verwirf pausierte Spielaktionen und bereinige Eingaben bei Fokus- und Szenenwechsel.
- **Zeit** verwendet nach ADR konfigurierbar 60 feste Schritte pro Sekunde und maximal fünf Nachholschritte pro Frame als Ausgangswerte. Erhalte den Restbruchteil, verwerfe überzählige ganze Schritte und melde die verworfene Zeit. Setze die Zeitbasis nach Pause zurück. Wechselt der Bestand von variablem Delta auf feste Schritte, behandle das als eigene Verhaltensmigration. Vergleiche Geschwindigkeiten, Dämpfung, Kamera, Kollision und Trigger mit dem Altstand.
- **Wertung** verbleibt im Spiel. Trenne die monotone aktive Laufzeit von der Anzahl simulierter Ticks und von der Renderfrequenz. Verlorene Simulationsschritte dürfen keinen Rekordvorteil erzeugen. Kartenansicht, Pause und Zielzeit folgen den belegten Spielregeln.

**Konkreter Uhrentest:** Öffne die Karte bei einer kontrollierten Zeit von 0 s, schließe sie nach 4 s, bewege dich für 3 s, pausiere für 10 s und laufe weitere 2 s. Bei der beschriebenen Spielregel müssen 9 s aktive Laufzeit, ein Kartenaufruf und Bewegungen nur aus den beiden aktiven Bewegungsphasen resultieren. Prüfe den Fall ergänzend zur echten Browserinteraktion.

**Abnahme:** Spiele dieselbe tickgenaue Eingabespur bei 30, 60 und 120 Renderframes pro Sekunde bis zur gleichen Tickzahl ab. Vergleiche Zustände, Ereignisse und Reihenfolge. Prüfe Überlast getrennt, etwa 8,5 Schrittintervalle ab leerem Akkumulator mit fünf ausgeführten, drei verworfenen und einem halben verbleibenden Intervall. Prüfe zusätzlich zeitbasierte reale Eingaben gegen den Altstand. Gleichheit zwischen drei neuen Testläufen allein belegt keine Bestandstreue.

## 5. Phase 2 · Darstellung, XTend und Assets

### THREE.js und Szenen

Extrahiere Canvas-Anbindung, Rendering, Größenänderung und Ressourcenlebensdauer. Behalte RESTLICHT-spezifische Kameraeffekte, Lichtregie, Materialien und Shader beim Spiel. Erlaube direkten THREE.js-Zugriff im Darstellungscode. Vermeide einen allgemeinen Nachbau der THREE.js-API. Interpolation beeinflusst ausschließlich die Darstellung.

Trenne Ressourcen je Anwendung, Szene und gemeinsamem Cache. Teste A → B → A mit absichtlich vertauschten Ladeabschlüssen, einem fehlgeschlagenen Ladevorgang und einem gemeinsam genutzten GLB. Ein verspätetes Ergebnis des ersten A darf auch im zweiten A nichts mehr einhängen. Nutze eine eindeutige Ladegeneration oder einen gleichwertigen Besitznachweis. Gib geteilte Ressourcen erst nach dem letzten Nutzer frei.

**Abnahme:** Nach einer Aufwärmphase mindestens zehn Szenenwechsel durchführen. Vergleiche bei gleicher aktiver Szene nach abgeschlossenen Lade- und Freigabevorgängen Listener, Abonnements, Frame-Callbacks, laufende Audioknoten und gehaltene Szenenressourcen. Erkläre verbleibende Caches. Prüfe doppelten Abbau, Neustart und eine unveränderte Canvas-Identität während HUD-Aktualisierungen.

### XTend und Zustandsübergabe

Binde nur die benötigten öffentlichen SDK-Exporte ein. Erhalte die echte XTend-Shell mit bestehenden Datenbindungen und Surfaces. Nutze vorhandene RMTX-Kompilierung, sofern im Einsatz. Fabric bleibt optionaler Beobachter. Der Adapter übernimmt Anbindung und Abmeldung. Das Spiel definiert seine UI-Projektionen, Befehle, Texte und fachlichen Regeln.

Übertrage nur geänderte Anzeigewerte in geeigneter Frequenz. Übergib keine veränderlichen Weltobjekte oder vollständigen Szenengraphen an den Store. UI-lokaler Zustand wie Menüfokus verbleibt in der UI. Prüfe nach erneutem Mount den vollständigen Anfangszustand, auch wenn seit dem letzten Mount keine Werte geändert wurden.

**Abnahme:** Ein echtes XTend-Steuerelement beeinflusst das Spiel genau einmal. Die Simulation aktualisiert die gebundene Ergebnisansicht. Ein unveränderter Anzeigewert löst keine erneute Modellpublikation aus. Wiederholtes Öffnen und Schließen erzeugt keine zusätzlichen Abonnements.

### Assets und bestehende Levelwerkzeuge

Extrahiere gemeinsame Mechanismen für IDs, Manifest, Laden und Freigabe. Halte Decoder und konkrete Spielkataloge austauschbar. Ein passendes Blender-GLB hat auf jeder Grafikstufe und Distanz Vorrang vor prozeduraler Ersatzgeometrie. Ein beschädigtes Pflichtmodell führt zu einer klaren Diagnose. Dokumentiere ausdrücklich freigegebene Ersatzfälle. Prüfe die tatsächlich sichtbaren Meshes nahe, mittel und fern. LOD darf weder Kollision noch Begehbarkeit verändern.

Nutze gemeinsame browserunabhängige Datenverträge und dieselbe Geometriegrundlage für Spiel, Übersichtskarte, Kollision und vorhandene Prüfwerkzeuge. Halte Kandidatensuche, Generator und Analyzer aus dem Spielbundle heraus. Falls vorhanden, prüfe die Erreichbarkeit nach Möblierung mit den realen Bewegungsmaßen und einen absichtlich blockierten Pflichtweg. Behalte Katalog, Seed, Layoutversion und Zuordnung der Bestzeiten bei. Erzeuge Testexporte ausschließlich isoliert.

**ADR-Schritt 5 bleibt separat.** Sind bereits neun Kampagnenkarten vorhanden, schütze alle neun. Liegen weniger vor, prüfe den vorhandenen Bestand. Erzeuge keine fehlenden Karten als Nebenwirkung dieser Extraktion.

## 6. Phase 3 · Plattformnachweis mit zwei Verbrauchern

1. Baue die Engine mit Vite im Library Mode als ESM mit getrennten öffentlichen Einstiegspunkten. Erzeuge TypeScript-Deklarationen. Externalisiere THREE.js und XTend einschließlich verwendeter Subpfade in den jeweiligen Adapter-Builds. Der Vite-App-Build löst die tatsächlichen Abhängigkeiten auf. Verhindere doppelte Laufzeitkopien. Vermeide gemeinsame Re-Exports, die optionale Adapter ungewollt laden.
2. Teste das **gebaute** Core-Artefakt in einem isolierten Verzeichnis außerhalb der Workspace-Auflösung. Importiere und betreibe es ohne Browser und GPU. Prüfe die Deklarationen ohne DOM-Lib, THREE.js, XTend, implizite globale Typen oder interne Pfadaliase. Deaktiviere für diesen Test das Überspringen der Deklarationsprüfung. Prüfe Modulgrenzen automatisiert in den bestehenden Projektprüfungen.
3. Baue und starte RESTLICHT über die öffentlichen Engine-Einstiege. Belege am produktiven Modulgraphen einschließlich dynamischer Chunks die Verwendung des extrahierten Codes und des gepinnten XTend-SDK samt Kernel. Prüfe die Herkunftskontrolle mit einer isolierten ungültigen Pin-Fixture. Die normale RESTLICHT-Prüfung muss bei fehlendem XTend weiterhin scheitern.
4. Erstelle ein kleines eigenes Arcade-Beispiel, etwa einen steuerbaren Körper, der farbige Punkte sammelt. Nutze denselben gebauten Kern, denselben Three-Adapter und denselben Befehls-, Pause- und Neustartpfad. Eigene Regeln und einfache Geometrie genügen. Keine RESTLICHT-Imports, Assets, Einstellungen oder Datenformate für Labyrinthe. Nutze für eine HUD-Variante denselben XTend-Adapter mit eigener Punkteanzeige.
5. Baue eine zweite Variante des Beispiels ohne HUD und ohne XTend. Prüfe statische und dynamische Chunks, aufgelöste Modul-IDs und kopierte Assets. Belege, dass weder XTend noch RESTLICHT-Inhalte oder Offline-Werkzeuge enthalten sind. Führe die Variante im Browser aus. Ein ausgeblendetes HUD oder ein ungenutzter, aber ausgelieferter Chunk besteht die Prüfung nicht.
6. Prüfe den Änderungsbedarf des zweiten Verbrauchers. Wenn er Code kopieren, RESTLICHT-Daten vortäuschen oder interne Pfade importieren musste, korrigiere die gemeinsame Grenze und migriere beide Anwendungen erneut. Dokumentiere ein kurzes, tatsächlich typgeprüftes Startbeispiel und den Weg vom Befehl zur Anzeige.

## 7. Abschluss und Übergabe

Führe die vorhandenen CI-relevanten Befehle, SDK-Prüfung, Typprüfung, Tests, Engine- und App-Builds sowie die vollständige Vergleichsmatrix auf dem finalen Stand aus. Starte die Production-Builds lokal. Durchlaufe alle vorhandenen spielbaren Karten über reguläre Bewegungsbefehle und Kollision bis zum Ergebnis. Ein Testfahrer darf dieselben Eingaben liefern. Teleport, direkte Zielauslösung und manipulierte Speicherstände ersetzen keinen Durchlauf.

Prüfe Desktop und schmales Touch-Layout. Sieh die Vergleichsbilder aus dem Spiel selbst an. Untersuche reproduzierbare Verschlechterungen außerhalb der vorher festgelegten Toleranz und korrigiere sie vor der Abnahme. Unterscheide echte Geräte, emulierte Eingaben und Software-Rendering. Dokumentiere fehlende Prüfmöglichkeiten statt erfolgreiche Messungen zu unterstellen.

Liefere im Projekt eine kurze, wiederholbare Prüfanleitung und ein Migrationsprotokoll. Berichte zum Abschluss mit konkreten Pfaden und tatsächlich ausgeführten Befehlen.

- **Architektur:** Welche Aufgaben sind wohin gewandert, welche bleiben bewusst beim Spiel und welche doppelten Pfade wurden entfernt?
- **Bestandskorrekturen:** Jeweils Befund, Sollregel, reproduzierender Test, Änderung und beobachtbarer Unterschied.
- **Nachweise:** Pro Phase Ausgangsstand, Ergebnis, Messwerte, Differenz, Status, Belegpfad und gezielter Rückweg. Verwende die Statuswerte „bestanden“, „fehlgeschlagen“, „blockiert“ oder „nicht vorhanden“.
- **Wiederverwendung:** Start- und Buildbefehle für RESTLICHT sowie beide Arcade-Varianten, Import- und Bundle-Nachweise und kleinster belegter Integrationsweg.
- **Restpunkte:** Ungeprüfte Risiken, bestehende Altfehler und offene Entscheidungen getrennt ausweisen. Benenne bei einem Blocker den letzten nachweislich spielbaren Stand und den nächsten konkreten Prüfschritt.

**Abgeschlossen ist die Extraktion, wenn RESTLICHT die gemeinsame Engine tatsächlich nutzt, die geschützten Abläufe den Vergleich bestehen und der unabhängige Verbraucher die Modulgrenzen nachweist.** Kennzeichne fehlende Nachweise ausdrücklich als offene Abnahme. Beschränke Aussagen zur Regressionsfreiheit auf die geprüften Szenarien und Umgebungen.
