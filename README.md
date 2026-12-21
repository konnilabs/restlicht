# RESTLICHT Game Engine

[![RESTLICHT CI](https://github.com/konnilabs/restlicht/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/konnilabs/restlicht/actions/workflows/ci.yml)

Die **RESTLICHT Engine** ist eine modulare TypeScript-Laufzeit für Browserspiele mit [Three.js](https://threejs.org/) und optionaler [XTend](https://github.com/konnilabs/xtend)-Oberfläche. Dieses Repository enthält die [zehn Engine-Module](docs/engine/api/README.md), das [Referenzspiel RESTLICHT](src/), das eigenständige Arcade-Beispiel [Farbflug](arcade/README.md) und die Werkzeuge zum Erstellen von Leveln und Modellen.

[Entwicklung einrichten](#lokale-entwicklung) · [Engine einbinden](docs/engine/README.md) · [Mit Docker starten](#start-mit-docker) · [Tests](#materialien-und-prüfungen) · [Lizenz](LICENSE)

## RESTLICHT

Im First-Person-Labyrinth RESTLICHT zählen Orientierung und Zeit. Finde die türkisfarbenen Lichtlamellen, merke dir den Weg und verbessere im nächsten Lauf deine Zeit. In der Kampagne gibt es je drei feste Karten für Office, Airport und Tunnels. Die Schaltfläche **Klassiker** öffnet die drei ursprünglichen Karten mit den bisherigen Bestzeiten.

[Grundrisse und Spielbilder](docs/kampagne/index.html) · [Levelgenerator und Analyzer](docs/kampagne/README.md) · [Kartenvergleich](docs/kampagne/Vergleich.md) · [Prüfbericht](docs/kampagne/Pruefung.md)

Die Kartenwerkzeuge liegen in `tools/levels` und laufen auf dem Entwicklungsrechner oder im Builder. Die PWA liest den freigegebenen Index und lädt die gewählte Karte. `npm run build` überprüft den Katalog. Zum Ändern der Karten dienen `npm run levels:generate`, `npm run levels:analyze`, `npm run levels:bake` und `npm run levels:verify`.

[Vorher und nachher vergleichen](docs/kampagne/details/index.html) · [Zielportal in Blender](art/blender/generated/exit.blend) · [Alle zwölf Ausgänge](docs/kampagne/Portale.jpg)

![Levelauswahl](docs/menu.jpg)

## RESTLICHT Engine

[0.2 „Aurora Borealis“](docs/engine/aurora-borealis.md) erweitert die TypeScript-Engine für das Web um [Lichtproben und Qualitätsprofile](docs/engine/lighting.md), [lokale Schatten](docs/engine/api/illumination.md), [gemeinsame Materialien für Licht und Ton](docs/engine/materials.md) und [Spielstände](docs/engine/storage.md). Der [API-Index](docs/engine/api/README.md) enthält alle öffentlichen Einstiegspunkte mit typgeprüften Beispielen. Das Referenzspiel behält die Versionsnummer 1.0.0.

[Integration, Builds und Tests](docs/engine/README.md) · [Migrationsprotokoll](docs/engine/Migration.md) · [Vorher und nachher](docs/engine/vergleich/README.md) · [Alle zwölf Ziele](docs/engine/wege.md)

`npm run build` erzeugt die Engine und die RESTLICHT-PWA. `npm run build:all` baut zusätzlich [Farbflug](arcade/README.md) mit und ohne XTend-HUD. Die beiden Arcade-Ausgaben liegen außerhalb von `dist` und des Spielcontainers.

## Start mit Docker

Mit Docker und Compose im Projektverzeichnis ausführen.

```sh
docker compose up -d --build --wait
```

[Spiel öffnen](http://127.0.0.1:8082/) · [Gebündelte XTend-Module](http://127.0.0.1:8082/xtend.json)

Für den Erstbau ist Internetzugriff nötig. Das Image `restlicht:aurora-0.2` enthält nur nginx und die fertige Web-App. Die Voreinstellung bindet Port 8082 an den lokalen Rechner. Mit `PORT=8090 docker compose up -d --wait` lässt sich der Port wechseln. Weitere Befehle sind `docker compose ps` für den Status, `docker compose up -d --wait` für den normalen Start und `docker compose down` zum Beenden. Nach Änderungen den Build-Befehl wiederholen.

Für andere Geräte einen HTTPS-Reverse-Proxy auf die App legen und am Stamm einer eigenen Domain ausliefern. Für die PWA genügen lokal Loopback oder localhost. Nach dem ersten vollständigen Laden kann man die App über das Browsermenü installieren und offline starten.

### PWA-Updates und Cache-Busting

Nach einem Update das Spiel einmal online öffnen oder neu laden. Den Download abwarten, alle RESTLICHT-Tabs und App-Fenster schließen und das Spiel wieder öffnen. Laufende Partien behalten ihre bisherige Version. Bestzeiten und Einstellungen bleiben im Browser unter derselben Adresse erhalten. Den Browser-Cache musst du dafür nicht leeren.

Der [Build](tools/precache.mjs) erzeugt die Cache-Version aus den SHA-256-Prüfsummen aller ausgelieferten Spieldateien und dem Code des [Service Workers](tools/sw.js). So lösen auch geänderte Modelle, Bilder und Audiodateien unter demselben Namen ein Update aus. Der Worker prüft den vollständigen Download und entfernt beim Aktivieren die alten RESTLICHT-Caches. Während der Installation schreibt er die Dateien nur in den Offline-Cache. So kann WebKit ein Level gleichzeitig laden, ohne beim Lesen derselben Modelle aus dem HTTP-Cache gestört zu werden.

## Steuerung

| Aktion | Desktop | Touch |
|---|---|---|
| Gehen | WASD oder ↑ und ↓ | Links ziehen |
| Ducken | Linke oder rechte Umschalttaste (Shift) halten | Figur neben der Karte antippen, erneut zum Aufstehen |
| Umsehen | Mit gedrückter Maus ziehen, alternativ klicken für Mausfang. ← und → drehen. | Rechts wischen |
| Grundriss | M oder 5 | Kartentaste |
| Pause | Esc oder Fokusverlust | Pausentaste |
| Kamerafahrt im Entwicklermodus | K | K antippen |
| Statistik im Entwicklermodus | I | I antippen |
| Prüflicht im Entwicklermodus bei Hoch und Ultra | F | Tastatur |
| Deckenpanel in Office 01, Raum 28, im Entwicklermodus | L | Tastatur |

Ab der ersten Bewegung oder dem ersten Kartenaufruf läuft die Uhr. Auf der Karte bleibt die Spielfigur stehen. Die Uhr läuft weiter. Die Karte zeigt die Blickrichtung in Gelb und das Ziel in Türkis. Bei einer Pause steht auch die Uhr. Das Überqueren der Schwelle vor den 15 Lichtlamellen löst das Ergebnis aus. Der Durchgang ist 2,42 m breit.

Beim Ducken sinkt die Augenhöhe in 230 ms von 1,62 auf 1,02 m. Die Gehgeschwindigkeit halbiert sich auf 1,55 m/s. Auch Ducken im Stand startet die Uhr. Beim Loslassen unter einer niedrigen Decke wartet die Figur mit dem Aufstehen, bis sie ganz aus dem Durchgang heraus ist.

Alle zwölf Karten bleiben im Stehen lösbar. Für spätere Grundrisse nimmt `level.lowCeilings` Rechtecke mit `x` und `z` als Mittelpunkt, `w` und `d` für Breite und Tiefe sowie `clearance` für die lichte Höhe in Metern auf. Kamera, Kollision, Deckenunterseite und gestrichelter Umriss auf der Karte verwenden diese Angaben. Die Figur benötigt stehend 1,80 m und vollständig geduckt 1,20 m Platz. Ein [Testkorridor](tests/crouch.test.ts) prüft beide Grenzwerte.

**Einstellungen** sind im Menü und in der Pause verfügbar. Das vertikale Sichtfeld reicht von 50° bis 110°. Standard sind 70° im Querformat und 82° im Hochformat. Die Schrittbewegung reicht von Aus bis 100 % und folgt der tatsächlich gelaufenen Strecke. Beim Einstellen in der Pause sieht man kurz eine Vorschau. Die Optionen für Blickempfindlichkeit, Ton, ruhiges Licht und Grafik werden ebenfalls gespeichert. Die Einstellung „Sparsam“ reduziert die Auflösung und verzichtet auf HDR, Bloom und Staub. Auf Touchgeräten ist sie voreingestellt.

**Grafik** lässt sich während einer Pause auf Sparsam, Hoch oder Ultra stellen. Hoch und Ultra berechnen lokale Schatten. Ultra verfeinert die Schatten und Spiegelungen und ergänzt Lichtstreuung. Die Statistik zeigt die wirksame Stufe.

**Einstellungen → Spieldaten** exportiert Bestzeiten und Einstellungen als `restlicht.json`. Zum Umzug die Datei in der zweiten Installation importieren, die Vorschau prüfen und die Übernahme bestätigen. Einstellungen sind optional. Je Kartenversion bleibt die schnellste Zeit erhalten. Beim ersten Start nach dem Update übernimmt die App im selben Browserprofil unter derselben Adresse die bisherigen Daten in IndexedDB.

**Eigene Schritte** sind standardmäßig eingeschaltet. Bei voller Gehgeschwindigkeit hörst du etwa 101 Schritte pro Minute. Die Kamera bewegt sich im selben Takt auf und ab. Du kannst sie unabhängig vom Bobbing und von den fernen Schritten in Tunnels abschalten. Der Schalter **Ton** gilt für alle Geräusche. [Hörprobe der drei Böden](docs/entwicklermodus/Schritte.wav)

**Entwicklermodus** in den Einstellungen einschalten. **K** startet die zufällige Kamerafahrt und bringt dich beim nächsten Druck zur Figur zurück. Deine Zeit pausiert während der Fahrt. **I** zeigt die Statistik rechts oben auch während der Fahrt. **Esc** beendet die Fahrt und öffnet die Pause. [Details und Tests](docs/entwicklermodus/README.md) · [Video mit Spielton](docs/entwicklermodus/Kamerafahrt.mp4)

## Lokale Entwicklung

Git, Node.js ab 24 und npm werden benötigt. Die Docker-Baustufe verwendet Node 24 und npm 11.17.0. Die vorgebauten Laufzeitmodule des SDK liegen im Git-Checkout. Für den ersten lokalen Start das Repository klonen und das festgelegte SDK laden.

```sh
git clone https://github.com/konnilabs/restlicht.git
cd restlicht
npm ci
npm run sdk:sync
npm start
```

Danach genügt `npm start`. Vite meldet die lokale URL, üblicherweise [Port 5173](http://127.0.0.1:5173/). Mit `npm run build` entsteht die statische App in `dist/`. Mit `npm run preview` kann man diesen Build lokal testen.

XTend 0.9.1 und sein RMT-Kernel stammen ausschließlich aus [konnilabs/xtend](https://github.com/konnilabs/xtend/tree/825c71127b8ea8aa011c713f74813cdc188bd822) am Commit `825c71127b8ea8aa011c713f74813cdc188bd822`. [Der Pin](sdk/xtend.lock.json) gilt für Entwicklung, TypeScript, Tests und Build. `npm run sdk:verify` kontrolliert Git-Remote, detached HEAD, Quellstand, Exporte und App-Lockfile. Ein verifizierter Checkout unter `.sdk/xtend` funktioniert ohne Netzwerk. Der Build prüft zusätzlich die Dateiinhalte und schreibt die Modulpfade aller Chunks nach `dist/xtend.json`. Nur `npm run sdk:sync -- --update` aktualisiert auf einen kompatiblen main-Stand.

[XTend](src/ui.ts) verwaltet die Oberfläche und gebundene Daten. [TypeScript](src/sim.ts) berechnet die Bewegung auf den [Kampagnenkarten](public/levels/index.json) und [Klassikern](src/classics.json). [THREE.js 0.187.0](src/view.ts) zeichnet die Welt auf eine dauerhafte WebGL-2-Canvas. Die Beleuchtung kombiniert vorab berechnete Sichtlinien, Kontaktabschattung und gefilterte Projektionen. Die Wasserspiegelung nutzt eine zweite Kamera in einem begrenzten Bereich vor dem Lichtschacht. Der hohe Modus nutzt bei verfügbarer Hardware ein HDR-Zwischenziel und einen abschließenden Ausgabepass.

## Marketing-Assets und Office-Aufdrucke

[Pre-Alpha-Trailer](Trailer/RESTLICHT-Pre-Alpha-Trailer.mp4) · [720p](Trailer/RESTLICHT-Pre-Alpha-Trailer-720p.mp4) · [Titelkarte](Trailer/RESTLICHT-Pre-Alpha-Titelkarte.png)

Das vollständige Hauptmenü-Logo mit Bildmarke und Schriftzug liegt als [SVG mit Schriftpfaden](art/marketing/RESTLICHT-Logo.svg) und [transparente PNG mit 6000 × 900 Pixeln](art/marketing/RESTLICHT-Logo.png) vor.

Das blaue Tassenmotiv liegt als [SVG](art/marketing/RESTLICHT-Tassenlogo.svg) und [transparente PNG](art/marketing/RESTLICHT-Tassenlogo.png) im Ordner [art/marketing](art/marketing/README.md). Mit `node tools/mug-logo.mjs` lassen sich beide Fassungen aus den Werten des Tassenmaterials neu exportieren.

Der [Bildvergleich](docs/office-druck/README.md) zeigt den Tassenaufdruck und die 361 Beschriftungen der Aktenschränke und Papierablagen in der Kampagne.

## Blender-Ergänzungen für Kampagne und Klassiker

| [Wasserspender mit Restfüllung](docs/Blender-Kandidaten.html#office/wasserspender-mit-restfuellung) | [Durchsagemikrofon am Gate](docs/Blender-Kandidaten.html#airport/durchsagemikrofon-am-gate) | [Faltenbalg am Deckenrohr](docs/Blender-Kandidaten.html#tunnels/faltenbalg-am-deckenrohr) |
| --- | --- | --- |
| [![Wasserspender mit Wasserlinie in der Flasche](docs/ausbau10/office-face.jpg)](docs/ausbau10/office-face.jpg) | [![Mikrofon von der Personalseite aus](docs/ausbau10/airport-staff.jpg)](docs/ausbau10/airport-staff.jpg) | [![Faltenbalg unter der Betondecke](docs/ausbau10/tunnels-near.jpg)](docs/ausbau10/tunnels-near.jpg) |

Der [aktuelle Bildvergleich](docs/ausbau10/README.md) zeigt drei Wasserspender, zehn Durchsagemikrofone und zehn Faltenbälge. Die Wasserspender ändern die Kollisionsflächen der drei Office-Kampagnenkarten. Frühere Bestzeiten bleiben unter ihren alten Kartenversionen gespeichert. Alle neun berechneten Hauptrouten sind unverändert.

| [Stechuhr mit Kartenfach](docs/Blender-Kandidaten.html#office/stechuhr-mit-kartenfach) | [Mobile Fluggasttreppe](docs/Blender-Kandidaten.html#airport/mobile-fluggasttreppe) | [Kabeltrommel auf der Wartungskiste](docs/Blender-Kandidaten.html#tunnels/kabeltrommel-auf-der-wartungskiste) |
| --- | --- | --- |
| [![Stechuhr mit zwei Zeitkarten](docs/ausbau9/office-face.jpg)](docs/ausbau9/office-face.jpg) | [![Fluggasttreppe zwischen Tower und Schlepper](docs/ausbau9/airport-03.jpg)](docs/ausbau9/airport-03.jpg) | [![Orange Kabeltrommel vor der Pumpe](docs/ausbau9/tunnels-coil.jpg)](docs/ausbau9/tunnels-coil.jpg) |

Der [vorige Bildvergleich](docs/ausbau9/README.md) zeigt vier Stechuhren, vier mobile Fluggasttreppen und acht Kabeltrommeln. Beim Gehen an der Glasfront lässt sich beobachten, wie sich die Treppe vor dem weiter entfernten Tower verschiebt.

| [Gelenkleuchte am Doppeltisch](docs/Blender-Kandidaten.html#office/gelenkleuchte-am-doppeltisch) | [Vergessener Kabinenkoffer](docs/Blender-Kandidaten.html#airport/vergessener-kabinenkoffer) | [Gesperrte Steigleiter mit Deckenluke](docs/Blender-Kandidaten.html#tunnels/gesperrte-steigleiter-mit-deckenluke) |
| --- | --- | --- |
| [![Gelenkleuchte unter dem eingeschalteten Deckenpanel](docs/ausbau8/office-on.jpg)](docs/ausbau8/office-on.jpg) | [![Hartschalenkoffer mit Gepäckanhänger](docs/ausbau8/airport-tag.jpg)](docs/ausbau8/airport-tag.jpg) | [![Verriegelte Leiter unter der geschlossenen Luke](docs/ausbau8/tunnels-main.jpg)](docs/ausbau8/tunnels-main.jpg) |

Der [Bildvergleich zur dritten Modellrunde](docs/ausbau8/README.md) zeigt zwölf Gelenkleuchten, drei Kabinenkoffer und drei gesperrte Aufstiege. Am Fensterplatz in „Spätschicht“ lässt sich im Entwicklermodus mit **L** das Deckenpanel umschalten. Dabei verändert sich der Schatten des Gelenkarms auf Tisch und Wand.

| [Wandgarderobe mit Schal](docs/Blender-Kandidaten.html#office/wandgarderobe-mit-vergessenem-schal) | [Gepäckschließfächer](docs/Blender-Kandidaten.html#airport/gepaeckschliessfaecher) | [Pumpenraumschild](docs/Blender-Kandidaten.html#tunnels/emailliertes-pumpenraumschild) |
| --- | --- | --- |
| [![Schal neben der Tür](docs/ausbau7/office-main.jpg)](docs/ausbau7/office-main.jpg) | [![20 Schließfächer im Westflügel](docs/ausbau7/airport-detail.jpg)](docs/ausbau7/airport-detail.jpg) | [![Emailletafel über Raum 68](docs/ausbau7/tunnels-detail.jpg)](docs/ausbau7/tunnels-detail.jpg) |

Der [Bildvergleich zur zweiten Modellrunde](docs/ausbau7/README.md) zeigt vier Garderoben, drei Schließfachanlagen und 21 Emailletafeln. Die neuen Schilder schließen an allen 19 Zugängen der Kampagne sauber zwischen Zarge und Deckenrohren ab. In den integrierten Klassikern gibt es eine Garderobe und zwei der Schilder.

| [Archivkartons](docs/Blender-Kandidaten.html#office/archivkartons-mit-griffschlitzen) | [Fallblattuhr](docs/Blender-Kandidaten.html#airport/doppelseitige-fallblattuhr) | [Kettenzug](docs/Blender-Kandidaten.html#tunnels/geparkter-kettenzug-ueber-der-pumpe) |
| --- | --- | --- |
| [![Zwei Archivkartons](docs/ausbau6/office-detail.jpg)](docs/ausbau6/office-detail.jpg) | [![05:42 Uhr am Fenster](docs/ausbau6/airport-window.jpg)](docs/ausbau6/airport-window.jpg) | [![Kettenzug über dem Motor](docs/ausbau6/tunnels-near.jpg)](docs/ausbau6/tunnels-near.jpg) |

Der [Bildvergleich zur ersten Modellrunde nach Aurora Borealis](docs/ausbau6/README.md) zeigt 13 Kartonpaare im Office, drei Uhren in den Abflughallen und drei Kettenzüge über den Pumpen. Die neun Kampagnenkarten und der Office-Klassiker behalten ihre Laufwege und Bestzeiten.

[![Lautsprecherzeile, Wartungsklappe und Gate B4](docs/ausbau5/ueberblick.jpg)](docs/ausbau5/README.md)

Die [Lautsprecherzeile](art/blender/generated/speaker.blend) ergänzt die Gates B2 bis B4 und den Transferflügel des Airport-Klassikers. In den drei Kampagnenkarten hängen neun weitere Geräte, davon je eines in der großen Abflughalle. Die Lautsprecher bleiben stumm. Der [Bildvergleich](docs/ausgestaltung/index.html#airport/7) zeigt zwei Einbauorte.

[![Markierungsleuchte am Fenster, Aktenvernichter und obere Rohrschellen](docs/ausbau4/ueberblick.jpg)](docs/ausbau4/README.md)

Im [vorigen Bildvergleich](docs/ausbau4/README.md) stehen 18 [Markierungsleuchten](art/blender/generated/beacon.blend) außen vor den Airport-Fenstern. Sieben [Aktenvernichter](art/blender/generated/shredder.blend) ergänzen die Kopierräume. Durch die neue Kollision erhalten alle vier Office-Karten eigene Bestzeiten. Die bisherigen Zeiten bleiben getrennt gespeichert. Im Tunnels-Klassiker halten zehn [Doppelschellen](art/blender/generated/upperclamp.blend) die oberen Rohrpaare an der Wand.

[![Ladebank, Deckenlüftungsgitter und Wandkasten in RESTLICHT](docs/ausbau3/ueberblick.jpg)](docs/ausbau3/README.md)

Der [vorige Ausbau](docs/ausbau3/README.md) umfasst 26 [Zweierbänke mit Ladeablage](art/blender/generated/chargebench.blend), 23 [Deckengitter](art/blender/generated/ceilingvent.blend) und 19 [Wandkästen](art/blender/generated/junctionbox.blend). An den Gates und Fenstern ersetzen die neuen Bänke ausgewählte Dreierbänke. Die Kollisionsflächen bleiben erhalten.

Der [vorige Bildvergleich](docs/ausbau2/README.md) zeigt den [Gepäckanhänger](art/blender/generated/trailer.blend) am Schlepper, das [Tischtelefon](art/blender/generated/phone.blend) zwischen zwei Tastaturen und das [Abluftgitter](art/blender/generated/grille.blend) an den Tunnelwänden. Die drei Modelle ergänzen alle zwölf Karten. Beim Export prüft der Generator die Montagepunkte. Die PWA enthält die fertig platzierten Objekte.

Der [vorherige Ausbau](docs/ausbau/README.md) ergänzt die Wandflächen. Die [geschlossenen Pressekioske](art/blender/generated/kiosk.blend) stehen in der Abflughalle, die [Pinnwände](art/blender/generated/pinboard.blend) in Bürofluren und die [Doppelrosetten](art/blender/generated/pipesleeve.blend) an den Rohrdurchführungen. Der Generator wählt Wände und Durchgänge beim Export aus. Die Grundrisse und Bestzeiten bleiben erhalten.

Der [Doppelschreibtisch](art/blender/generated/desk.blend) trägt die vorhandenen Bildschirmarbeitsplätze und lässt Platz für Rollcontainer und Kabelkanal. Der [Rohranschluss](art/blender/generated/hosefeed.blend) verbindet Schlauchhaspel und Schellen in den neuen Tunnelkarten. Der [Rollenvergleich](docs/kampagne/Vergleich.md) zählt die tatsächlich verwendeten Modelle.

## Stadt und Modelle der Klassiker

In der Kampagne blickt jede Office-Karte auf ein eigenes Panorama mit 140 m Projektionsradius. Das [Technikdach](docs/kampagne/details/index.html#office-02) überspannt die komplette Fassade. Dachlüfter aus dem Blender-Katalog, Leitungen, Antennen und der beleuchtete Dachrand erzeugen Parallaxe.

Die [Kamerafahrt](docs/office-panorama.mp4) zeigt die drei Fensterabschnitte im klassischen Office. Vom Start aus liegt die Fensterwand links. Beim Gehen Richtung Ausgang wechseln die Motive an den beiden Trennwänden von den [Bürotürmen](docs/city-towers.jpg) zum [Kanal](docs/city-canal.jpg) und zum [Bahnhof](docs/city-rail.jpg).

Die [Stadtansicht](src/city.ts) projiziert im Klassiker pro Raum ein [Imagegen-Panorama](art/city/README.md) auf einen virtuellen Zylinder mit 70 Metern Radius. Fensterrahmen, Leitungen, Antennen und [Dachlüfter](art/blender/generated/vent.blend) sind räumliche Modelle. Ein [Schritt zur Seite](docs/city-step.jpg) oder [Ducken](docs/city-crouch.jpg) verschiebt sie vor dem Hintergrund. Die entfernten Gebäude bilden pro Panorama eine gemeinsame Ebene in der Tiefe. Für die Büroaussicht lädt die PWA die drei JPEGs und die GLBs. Die hochaufgelösten PNG-Originale, die Blender-Dateien und das Video gehören zum Projektarchiv.

**Für die nächste Erweiterung der Office-Karte** bleiben die drei Motive erhalten. Zurzeit liegen alle Fenster an derselben Gebäudeseite. Sobald die Karte weitere Außenwände mit Fenstern erhält, soll ein Motiv an der jetzigen Fassade bleiben und je eines an zwei andere Gebäudeseiten umziehen. Alle Fenster derselben Seite sollen dann eine zusammenhängende Aussicht zeigen. Die Zuordnung der Motive bleibt bis zur Planung des neuen Grundrisses offen.

### Vorfeld am Terminal B

An den [Lichtbändern](docs/kampagne/details/index.html#airport-01) richtet ein Reflektor die Abstrahlung nach unten. Der schwache Lichtschein oberhalb folgt der Länge des Diffusors. In den Kampagnenkarten sind je Raum vier Leuchten montiert.

Die [Kamerafahrt](docs/airport-panorama.mp4) zeigt die Glasfront um 05:42 Uhr. [Office und Airport](src/panorama.ts) verwenden dieselbe Projektion. Für die vollständige Flughafenfassade gibt es ein einziges [Panorama](art/airfield/README.md) mit 180 Metern Radius. Die entfernten Hangars, der gegenüberliegende Terminalflügel und die Wolken bewegen sich als eine gemeinsame Bildebene. Lichtpfosten, eingelassene Rollweglichter, die Rahmen der Glasscheiben und der Turm besitzen eigene Geometrie.

Das [Vorfeld](src/airfield.ts) ist eine horizontale Fläche von 45 × 140 Metern, 70 Zentimeter unter dem Boden der Halle. Sie trägt eine eigene Betontextur mit fünf Meter breiten Feldern, gelben und weißen Markierungen und einem Sicherheitsring am Turm. Die Spiegelungen auf dem feuchten Beton nähern den Himmel, den Turmschaft und die Bodenlichter an. Am Rand blendet die Oberfläche in dieselbe Blickrichtung des Panoramas über. Die PWA lädt [Hintergrund](public/assets/airfield/dawn.jpg) und [Beton](public/assets/airfield/apron.jpg) auch für das Offline-Spiel. Die PNG-Originale und Kamerafahrten liegen nur im Projektarchiv.

Der [Kontrollturm](docs/tower-vergleich.jpg) steht am gegenüberliegenden Rand des Vorfelds. Seine Achse ist 39 m von der Glasfront entfernt. Als Maßstab dient die 2 m hohe Eingangstür. Mit Mast und Hindernisfeuer erreicht der Turm 29,38 m. Der [Seitwärtsschritt am Fenster](docs/tower-step.jpg) zeigt die Tiefenstaffelung zwischen Bodenleuchten, Turm und Hangars.

### Ausgestaltung der Themenwelten

Alle 15 Vorschläge aus der [Bestandsaufnahme zu Aurora Borealis](docs/ausgestaltung/aurora/README.md) sind umgesetzt. Den Abschluss bilden der [Wasserspender mit Restfüllung](docs/Blender-Kandidaten.html#office/wasserspender-mit-restfuellung), das [Durchsagemikrofon am Gate](docs/Blender-Kandidaten.html#airport/durchsagemikrofon-am-gate) und der [Faltenbalg am Deckenrohr](docs/Blender-Kandidaten.html#tunnels/faltenbalg-am-deckenrohr). Die [Standortdaten](docs/ausgestaltung/aurora/kandidaten.json) enthalten Kamerapositionen und Montagepunkte.

Die [offenen Abflughallen](docs/airport-hallen/index.html) verbinden in jeder der drei Airport-Karten vier Module zu einer 20 × 20 m großen Halle. Alle 37 grün markierten Durchgänge sind verbreitert. Der [Prüfbericht](docs/airport-hallen/README.md) zeigt die neuen Wege und den Vergleich zur ursprünglichen Studie.

Der [Bildvergleich zur Ausgestaltung](docs/ausgestaltung/index.html) zeigt den Stand vor dem Ausbau, die Entwürfe und die fertigen Modelle aus identischen Blickwinkeln. Im [Prüfbericht](docs/ausgestaltung/README.md) sind die ursprünglichen 13 Blender-Kandidaten dokumentiert. Alle 13 sind jetzt im Spiel.

### Eingebaute Blender-Modelle

Die [interaktive Asset-Übersicht](docs/Blender-Kandidaten.html) enthält 57 umgesetzte Modelleinträge in insgesamt 364 Ansichten. Sie funktioniert offline. Ein Klick öffnet die Großansicht. Die Pfeiltasten wechseln das Bild.

[Lautsprecherzeile](docs/Blender-Kandidaten.html#airport/lautsprecherzeile) · [Markierungsleuchten](docs/Blender-Kandidaten.html#airport/markierungsleuchten-am-fenster) · [Aktenvernichter](docs/Blender-Kandidaten.html#office/aktenvernichter) · [Obere Rohrschellen](docs/Blender-Kandidaten.html#tunnels/obere-rohrschellen)

[Zweierbank mit Ladeablage](docs/Blender-Kandidaten.html#airport/zweierbank-mit-ladeablage) · [Deckenlüftungsgitter](docs/Blender-Kandidaten.html#office/deckenlueftungsgitter) · [Wandkasten mit Schutzrohren](docs/Blender-Kandidaten.html#tunnels/wandkasten-mit-schutzrohren)

[Gepäckanhänger](docs/Blender-Kandidaten.html#airport/gepaeckanhaenger) · [Tischtelefon](docs/Blender-Kandidaten.html#office/tischtelefon) · [Abluftgitter](docs/Blender-Kandidaten.html#tunnels/abluftgitter)

[Pinnwand](docs/Blender-Kandidaten.html#office/pinnwand) · [Pressekiosk](docs/Blender-Kandidaten.html#airport/pressekiosk) · [Rohrdurchführungen](docs/Blender-Kandidaten.html#tunnels/rohrdurchfuehrungen)

Der [vorherige Bildvergleich](docs/objekte-vergleich.jpg) zeigt die Keramikbecher, den Gepäckschlepper und die Kondensatleitung. In der Übersicht gibt es für jedes der drei Modelle sieben Aufnahmen, darunter zwei Bildpaare mit identischer Kameraposition und je eine Aufnahme auf „Sparsam“.

[Keramikbecher](docs/Blender-Kandidaten.html#office/keramikbecher) · [Abgestellter Gepäckschlepper](docs/Blender-Kandidaten.html#airport/abgestellter-gepaeckschlepper) · [Kondensatleitung über der Pfütze](docs/Blender-Kandidaten.html#tunnels/kondensatleitung-ueber-der-pfuetze)

[Schreibblock mit Kugelschreiber](docs/Blender-Kandidaten.html#office/schreibblock-mit-kugelschreiber) · [Lichtbänder der Abflughalle](docs/Blender-Kandidaten.html#airport/lichtbaender-der-abflughalle) · [Kantenschutz an Durchgängen](docs/Blender-Kandidaten.html#tunnels/kantenschutz-an-durchgaengen)

[Wanduhr über Raum 04](docs/Blender-Kandidaten.html#office/wanduhr-ueber-raum-04) · [Prüfrahmen für Handgepäck](docs/Blender-Kandidaten.html#airport/pruefrahmen-fuer-handgepaeck) · [Schellen am unteren Wandrohr](docs/Blender-Kandidaten.html#tunnels/schellen-am-unteren-wandrohr)

[Geschlossene Nebentüren](docs/Blender-Kandidaten.html#office/geschlossene-nebentueren) · [Rundstützen der Abflughalle](docs/Blender-Kandidaten.html#airport/rundstuetzen-der-abflughalle) · [Schlauchhaspel am Abzweig](docs/Blender-Kandidaten.html#tunnels/schlauchhaspel-am-abzweig)

[Rahmen der Tischtrennwände](docs/Blender-Kandidaten.html#office/rahmen-der-tischtrennwaende) · [Gate-Nummern B2 bis B4](docs/Blender-Kandidaten.html#airport/gate-nummern-b2-bis-b4) · [Rohrtraversen an der Decke](docs/Blender-Kandidaten.html#tunnels/rohrtraversen-an-der-decke)

Frühere Vergleiche zeigen [Schreibblock, Lichtbänder und Kantenschutz](docs/ausbau-vergleich.jpg), [Wanduhr, Handgepäckrahmen und Rohrschellen](docs/details-vergleich.jpg), [Nebentüren, Rundstützen und Schlauchhaspel](docs/einbau-vergleich.jpg), [Tischtrennwände, Gate-Nummern und Rohrtraversen](docs/montage-vergleich.jpg), [Papierablage, Lichtschacht und Wasser](docs/lichtschacht-vergleich.jpg), [Rollcontainer, Gepäckwagen und Entwässerungsroste](docs/ausstattung-vergleich.jpg), [Schränke, Turm, Vorfeld und Steuerkasten](docs/vorfeld-vergleich.jpg) sowie [Pflanzen, Schalter und Wartungskisten](docs/blender-vergleich.jpg).

| Level | Blender-Modell | Verwendung |
|---|---|---|
| Office | [Bildschirmarbeitsplatz](art/blender/generated/workstation.blend) | [18 Plätze](docs/workstation.jpg) mit Monitor, Standfuß, Tastatur, Maus und Kabeln |
| Office | [Blattrosette](art/blender/generated/plant.blend) und [Drachenbaum](art/blender/generated/plant_b.blend) | Vier [niedrige Pflanzen](docs/plant.jpg) und drei [Drachenbäume](docs/plant-b.jpg) mit geriffelten Töpfen und Untersetzern |
| Office | [Aktenschrank](art/blender/generated/cabinet.blend) | Zwei Schränke mit sechs verschiedenen Einsteckkarten im [Archiv](docs/cabinet.jpg) und [Kopierraum](docs/cabinet-copy.jpg) |
| Office | [Rollcontainer](art/blender/generated/pedestal.blend) | [18 Container](docs/pedestal.jpg) mit drei Schubladen und vier Doppelrollen, je zwei pro Doppelschreibtisch |
| Office | [Papierablage](art/blender/generated/tray.blend) | Zwei [beschriftete A4-Fächer](docs/tray.jpg) links neben dem [Kopierer](docs/tray-angle.jpg) |
| Office | [Rahmen der Tischtrennwände](art/blender/generated/partition.blend) | [Neun Rahmen](docs/partition.jpg) mit [Endkappen](docs/partition-cap.jpg) und 27 [Klemmhaltern](docs/partition-clamp.jpg) auf den Tischplatten |
| Office | [Nebentüren](art/blender/generated/sidedoor.blend) | Vier [geschlossene Türen](docs/sidedoor.jpg) mit [Edelstahldrückern](docs/sidedoor-handle.jpg), Schließzylindern und [geneigten Lamellen](docs/sidedoor-vent.jpg) |
| Office | [Wanduhr](art/blender/generated/wallclock.blend) | [Über Raum 04](docs/wallclock.jpg) zeigen die [Zeiger](docs/wallclock-face.jpg) dieselbe Zeit wie der Kopierer. Der [Metallrand](docs/wallclock-side.jpg) reflektiert das Sensorlicht. |
| Office | [Schreibblock](art/blender/generated/notepad.blend) | [Zehn A4-Blöcke](docs/notepad.jpg) mit [Kugelschreiber](docs/notepad-pen.jpg), [umgebogener Ecke](docs/notepad-page.jpg) und versetzten Papierlagen auf Karton |
| Office | [Keramikbecher](art/blender/generated/mug.blend) | [Acht Becher](docs/mug.jpg) mit [Henkel und Büromotiv](docs/mug-detail.jpg), [blauem Trinkrand](docs/mug-rim.jpg) und unglasiertem Standring |
| Airport | [Abflugtafel](art/blender/generated/departure.blend) | Vier Monitore in [A](docs/departure.jpg) und [B](docs/departure-b.jpg) mit lokal gezeichneten Flugdaten |
| Airport | [Geschlossener Gate-Schalter](art/blender/generated/counter.blend) | [Terminal B](docs/counter.jpg) mit abgesperrter Ausgabe und begehbarem [Arbeitsbereich](docs/counter-back.jpg) |
| Airport | [Kontrollturm](art/blender/generated/tower.blend) | [Turm](docs/tower.jpg) mit zwölf geneigten Kanzelfenstern, Wartungsgalerie, Antennen und Hindernisfeuer |
| Airport | [Gepäckwagen](art/blender/generated/cart.blend) | [Drei leere Wagen](docs/cart.jpg) an der Glasfront bei B6 mit einer gemeinsamen Kollisionsfläche von 0,64 × 1,96 m |
| Airport | [Gate-Nummern](art/blender/generated/gateplate.blend) | [B2](docs/gateplate-b2.jpg), [B3](docs/gateplate-b3.jpg) und [B4](docs/gateplate-b4.jpg) auf emaillierten Tafeln mit gefalztem Rand und Kontaktabschattung an der Wand |
| Airport | [Rundstützen](art/blender/generated/pillar.blend) | [Acht Stützen](docs/pillar.jpg) mit [Edelstahlsockel](docs/pillar-base.jpg), Anprallschutz und [ovalem Deckenanschluss](docs/pillar-head.jpg) |
| Airport | [Handgepäckrahmen](art/blender/generated/sizer.blend) | [Bei B6](docs/sizer-window.jpg) mit [zweisprachigem Schild](docs/sizer-front.jpg), Gummifüßen und [Messöffnung](docs/sizer-tray.jpg) für 55 × 40 × 23 cm |
| Airport | [Lichtbänder](art/blender/generated/lightstrip.blend) | [52 Leuchten](docs/lightstrip.jpg) mit [Metallprofil, Haltern und opaler Abdeckung](docs/lightstrip-detail.jpg). Die [Glasfront](docs/lightstrip-glass.jpg) spiegelt die beiden Längen. |
| Airport | [Gepäckschlepper](art/blender/generated/tug.blend) | [Geparkt auf dem Vorfeld](docs/tug.jpg) mit [offenem Fahrerplatz](docs/tug-front.jpg), Warnstreifen und [Zugkupplung](docs/tug-hitch.jpg) |
| Tunnels | [Pumpenaggregat](art/blender/generated/pump.blend) | [Sieben Pumpen](docs/aggregate.jpg) mit Motor, [Lüftergitter](docs/aggregate-fan.jpg) und Handrad zum Gang |
| Tunnels | [Wartungskiste](art/blender/generated/crate.blend) | Sechs [Transportkisten](docs/crate.jpg) mit Griffmulden, Eckschutz und [Spannverschlüssen](docs/crate-low.jpg) |
| Tunnels | [Pumpensteuerkasten](art/blender/generated/controller.blend) | [Pumpgruppe 02](docs/controller.jpg) mit zwei analogen Manometern und [gemeinsamer Beschriftung](src/controllerPrint.ts) |
| Tunnels | [Entwässerungsrost](art/blender/generated/drain.blend) | Drei begehbare Roste am [Pfützenrand](docs/drain-puddle.jpg), vor dem [Pumpensockel](docs/drain-pump.jpg) und [zwischen zwei Pumpen](docs/drain-aisle.jpg) |
| Tunnels | [Lichtschachtrahmen](art/blender/generated/shaft.blend) | Verschraubte [Stahlzarge](docs/shaft.jpg) mit Dichtung, [Ecklaschen](docs/shaft-detail.jpg) und 15 Gitterstäben |
| Tunnels | [Rohrtraverse](art/blender/generated/traverse.blend) | Neun [Stahlprofile](docs/traverse.jpg) mit 36 [Rohrlagern](docs/traverse-detail.jpg) zwischen [Wandleuchten](docs/traverse-warm.jpg) und [Schacht](docs/traverse-shaft.jpg) |
| Tunnels | [Schlauchhaspel](art/blender/generated/hosereel.blend) | [Stahltrommel](docs/hosereel.jpg) mit [Schlauchwicklung und Absperrhahn](docs/hosereel-detail.jpg) sowie [eingehängter Spritzdüse](docs/hosereel-nozzle.jpg) am Abzweig |
| Tunnels | [Rohrschelle](art/blender/generated/pipeclamp.blend) | [198 Befestigungen](docs/pipeclamp.jpg) am unteren Wandrohr mit [Gummieinlage und Spannschrauben](docs/pipeclamp-detail.jpg). Der [Abzweig der Haspel](docs/pipeclamp-inlet.jpg) bleibt frei. |
| Tunnels | [Kantenschutz](art/blender/generated/cornerguard.blend) | Vier [abgekantete Bleche](docs/cornerguard-detail.jpg) mit Senkschrauben und Warnstreifen an der [ersten Pumpe](docs/cornerguard.jpg) und am [Lichtschacht](docs/cornerguard-shaft.jpg) |
| Tunnels | [Kondensatleitung](art/blender/generated/condensate.blend) | [Kupferleitung unter der Traverse](docs/condensate.jpg) mit [Absperrhahn](docs/condensate-valve.jpg) und [zwei tropfenden Auslässen](docs/condensate-detail.jpg) |

Die Rollcontainer und Gepäckwagen sind fest platzierte Kulissen. Ihre [Kontaktschatten](src/shadows.ts) orientieren sich an den Radpositionen der Blender-Modelle. Die Rollcontainer stehen innerhalb der bisherigen Tischflächen. Die Gepäckwagen erscheinen als gemeinsame Gruppe im Grundriss.

Jeder [Ablauf](docs/drain.jpg) hat eine Gussplatte mit 26 offenen Schlitzen über einer eigenen Wanne. Die [Bodenfläche](src/floor.ts) mitsamt der Wasserschicht endet unter den Rändern der Rahmen. Alle drei Roste sind im Stehen und geduckt begehbar.

### Wasser am Lichtschacht

Die [Aufnahme mit Spielton](docs/condensate.mp4) folgt den Wassertropfen von der [Kondensatleitung](src/condensate.ts) bis zur Pfütze. Die Auslässe hängen 2,715 m über dem Boden. Tropfen und Wellenringe nutzen dieselbe Zeitquelle wie der Ton.

Die [Kamerafahrt mit Spielton](docs/tunnels-wasser.mp4) zeigt die [Pfütze](docs/puddle.jpg) neben dem ersten Ablauf. Die [Spiegelung](src/puddles.ts) folgt der Augenhöhe und der Position im Raum. Der Boden bleibt unter dem Wasser sichtbar. Glanz, dunkle Ränder und kleine Wasserinseln gehen in den trockenen Beton über. Der Effekt ist auf den Bereich am Schacht begrenzt.

Die fünf stärksten [Tropfen der Aufnahme](docs/AUDIO.md) lösen kleine Wellen aus. Ohne FLAC dienen die synthetischen Tropfen als Taktgeber. Bei ausgeschaltetem Ton läuft die Animation mit der Spielzeit weiter. Wer durch die Mitte der Pfütze geht, erzeugt breitere Wellen. „Ruhiges Licht“ hält Tropfen und Wellen an. Die Spiegelung folgt weiterhin der Kamera.

In Ultra ist das Spiegelbild 1.280 Pixel breit, in [Hoch](docs/puddle.jpg) 768 Pixel und in [Sparsam](docs/puddle-low.jpg) 320 Pixel. Außerhalb des Sichtfelds oder in großer Entfernung entfällt der zusätzliche Renderdurchgang. Bei fester Augenposition genügt das gespeicherte Spiegelbild auch für einen Schwenk. Die Videos und Vergleichsbilder gehören zum Projektarchiv und werden vom Spiel nicht geladen.

## Materialien und Prüfungen

Für die Entwicklung stehen die [Blender-Skripte](tools/blender/), die [editierbaren Modelle](art/blender/generated/) und die [fertigen GLBs](public/assets/models/) bereit. Blender kann beim Speichern den absoluten Dateipfad in den Metadaten hinterlegen. Vor der Weitergabe geänderter Quelldateien diese Angaben prüfen.

- `npm run assets:build` erzeugt die 69 [Blender-Quellen](art/blender/generated) und [GLBs mit Manifest](public/assets/models/manifest.json) neu. Getestet mit Blender 5.3.1 über die CLI. Bei Bedarf `BLENDER_BIN` auf die ausführbare Datei setzen. Nur der Neubau benötigt Blender. Für einzelne Modelle etwa `node tools/blender/build.mjs --model counter` aufrufen. Beide Pflanzenvarianten `plant` und `plant_b` verwenden dieselbe [Quelldatei](tools/blender/plant.py).
- `node tools/blender/build.mjs --model copier` baut gezielt den [Kopierer](art/blender/generated/copier.blend) und aktualisiert seinen Eintrag im vorhandenen Manifest. Danach prüft `npm run assets:check` alle Modelle. Die Bauteile bleiben in Blender einzeln editierbar. Der Export fasst sie pro Material zusammen und speichert die Kontaktabschattung als Vertexfarben. Das [Display](docs/copier-display.jpg) erhält seine Beschriftung und die Uhrzeit des Levels in THREE.js.
- `node tools/blender/build.mjs --model panel` erzeugt die [Rasterleuchte](docs/panel.jpg) mit zwei Röhren, Fassungen und Reflektoren. Vier Abtastpunkte je aktiver Leuchte berechnen beim Laden den Lichtfall auf die Raumflächen. Im Betrieb folgt die Helligkeit des zuschaltbaren Deckenfelds demselben Regler wie die Emission der Röhren und die Reflexe im Gehäuse.
- [Audioquellen und Bearbeitung](docs/AUDIO.md) dokumentieren die fünf lokal eingebundenen CC0-Aufnahmen. Der Ton startet erst nach einer Interaktion.
- `npm test` prüft SDK-Herkunft einschließlich eines absichtlich falschen Pins, Kernel, Simulation, Wege, Lichtabschattung, Wandkontakt der Kellerleuchten, Ventilausrichtung und GLTFLoader. Die [Platzierungstests](tests/placements.test.ts) prüfen auch die Freiräume unter den Tischen und an der Gepäckwagenreihe, den Sitz der Klemmen, die Sichtlinien zu den Gate-Nummern und die Lage der Rohre in den Traversen. Sie prüfen außerdem die Türzargen, die Abstände der Lichtbänder zu den Stützen und den Rohranschluss der Schlauchhaspel. Hinzu kommen die Zeigerstellung der Wanduhr, die Stellfläche des Handgepäckrahmens und der Wandkontakt jeder unteren Rohrschelle. Die Tests prüfen außerdem die Auflage der Schreibblöcke, die Halter und Spiegelungen aller Lichtbänder sowie den freien Durchgang zwischen den Schutzblechen. Sie kontrollieren den Abstand der Becher zur Maus, die vier Radkontakte des Schleppers auf dem Vorfeld und die beiden Tropfstellen. Der [Bodentest](tests/floor.test.ts) kontrolliert die Größe der Öffnungen und den Verlauf der Textur an den Rändern. Die [Wassertests](tests/puddles.test.ts) prüfen die Projektion in beiden Augenhöhen und den Einsatz der Tropfen.
- Für die Browserprüfungen einmalig `npx playwright install chromium` ausführen. `npm run test:visual` erzeugt die Menübilder und [Lichtvergleiche](docs/light.json) mit einer separaten Vite-Ansicht. Der [Parallaxentest im Office](docs/parallax.json) verfolgt die roten Positionslichter an der Dachantenne und auf dem Hochhaus beim Seitwärtsschritt und Ducken. Im [Airport](docs/airfield.json) vergleicht der Test die Bewegung des Turmlichts und einer Bodenleuchte mit einem entfernten Flutlicht. Nach einem Neubau der Bilder das Spiel neu bauen.
- `npm run test:browser` prüft den laufenden Docker-Build. Eine andere Instanz kann mit `GAME_URL=http://127.0.0.1:4173/ npm run test:browser` geprüft werden. Der Testfahrer verwendet dieselben Bewegungsbefehle wie die Eingabesteuerung. Die [Messdaten](docs/browser.json) enthalten beide Läufe, die Framezeiten und die Zahl der Zeichenaufrufe über alle Renderpässe.

- Für einen Vergleich ohne Chromium-Energiesparmodus gibt es `npm run test:browser -- --benchmark`. Dafür legt das Skript ein temporäres Profil an und schreibt den Vergleich nach `docs/benchmark.json`. Die vorhandene [Vergleichsmessung](docs/benchmark.json) dokumentiert eine frühere Fassung vor dem Einbau der Pflanzen, des Schalters und der Kisten. Das persönliche Browserprofil und die Energieeinstellungen des Rechners bleiben unverändert.
- `npx playwright install webkit` und anschließend `node tools/webkit.mjs` prüfen alle drei Levelstarts, Karten und Pausen in einem mobilen WebKit-Fenster.

[Office](docs/office.jpg) · [Kopierer](docs/copier.jpg) · [Airport](docs/airport.jpg) · [Tunnels](docs/tunnels.jpg) · [Pumpenraum](docs/pump.jpg) · [Wandleuchte](docs/leuchte.jpg) · [Ausgang](docs/exit.jpg)

Die [frühere Abnahme](docs/PRUEFUNG.md) dokumentiert den Stand der drei Klassiker vor der Erweiterung.

## Lizenz und Quellen

[Apache License 2.0](LICENSE) · [Feldaufnahmen](docs/AUDIO.md) · [Büropanoramen](art/city/README.md) · [Vorfeld](art/airfield/README.md) · [Barlow Condensed in der Dokumentation](docs/Barlow-Condensed-LICENSE.txt)

Der Produktionsbuild legt die Lizenztexte von XTend, Three.js und den verwendeten Schriften im Ausgabeverzeichnis ab.
