# RESTLICHT · Klang und Quellen

Im Office summen Leuchtstoffröhren über dem Teppich. Beim Kopierer kommt der Lüfter hinzu. Für den Airport liefert ein leerer Konzertsaal in Dallas den Raumklang. Erst an der Glasfront wird ein tiefes Rollen hörbar. In den Tunnels läuft die Lüftung eines Kupferbergwerks. Wasser tropft in der Nähe der Pfütze. Aus einem Seitengang kommen vereinzelt Schritte mit langem Nachhall.

## Eigene Schritte

Die [Schritte der Figur](../src/footsteps.ts) entstehen im Browser aus einer kurzen Folge von Fersenauftritt, Abrollen und Sohlenabrieb. Pro Material werden fünf eigene Varianten mit Web Audio erzeugt und wiederverwendet. Es sind keine zusätzlichen Aufnahmen nötig. Der [Schrittzyklus](../src/gait.ts) folgt der realen Bewegung und steuert zugleich das Bobbing und die Wellen auf der Pfütze. Die eigenen Schritte klingen trocken und wechseln leicht die Stereoseite. Die weiter unten dokumentierte Aufnahme der fernen Schritte bleibt ein räumlicher Teil der Kellerkulisse.

[Hörprobe und Einstellungen](entwicklermodus/README.md)

## Feldaufnahmen

Die fünf verlinkten Freesound-Seiten wiesen am **18. Dezember 2026** jeweils [CC0 1.0 Universell](https://creativecommons.org/publicdomain/zero/1.0/deed.de) aus. Das erlaubt Kopieren, Bearbeiten und Weitergeben auch für kommerzielle Zwecke. Die Quellenangaben sind freiwillig. Für die Bearbeitung dienten die öffentlich verlinkten HQ-Vorschauen. Die Zeitangaben beziehen sich auf diese MP3-Dateien.

| Datei im Spiel | Titel und Quelle | Urheber | Ausgangsdatei | Ausschnitt und Bearbeitung |
|---|---|---|---|---|
| [office.flac](../public/audio/office.flac) | [Factory Fluorescent light buzz](https://freesound.org/people/janbezouska/sounds/537769/) | janbezouska | [HQ-MP3](https://cdn.freesound.org/previews/537/537769_3287894-hq.mp3) | 1,0–12,0 s, 1,5 s Überblendung, 9,5 s Schleife |
| [airport.flac](../public/audio/airport.flac) | [Room Tone: McFarlin Auditorium](https://freesound.org/people/lakewoodsound/sounds/705421/) | lakewoodsound | [HQ-MP3](https://cdn.freesound.org/previews/705/705421_2250422-hq.mp3) | 1,5–14,0 s, 1,5 s Überblendung, 11 s Schleife |
| [tunnels.flac](../public/audio/tunnels.flac) | [MiningVentilator_ST.wav](https://freesound.org/people/blaukreuz/sounds/440123/) | blaukreuz | [HQ-MP3](https://cdn.freesound.org/previews/440/440123_623488-hq.mp3) | 4,0–21,6 s, 1,6 s Überblendung, 16 s Schleife |
| [drops.flac](../public/audio/drops.flac) | [Drip drops leaky basement](https://freesound.org/people/antwerpsounddesign/sounds/547253/) | antwerpsounddesign | [HQ-MP3](https://cdn.freesound.org/previews/547/547253_11512256-hq.mp3) | 0,02–13,37 s, Mono, weich ein- und ausgeblendet, im Spiel auf 82 % verlangsamt |
| [steps.flac](../public/audio/steps.flac) | [Echoing footsteps down hallway.wav](https://freesound.org/people/theshuggie/sounds/371014/) | theshuggie | [HQ-MP3](https://cdn.freesound.org/previews/371/371014_4541240-hq.mp3) | 13,15–19,10 s, Mono, weich ein- und ausgeblendet, im Spiel 82–92 % Geschwindigkeit |

Alle Aufnahmen sind im Pegel angepasst, bandbegrenzt und als FLAC mit 24 kHz und 16 Bit gespeichert. Die drei Grundgeräusche bleiben in Stereo. Die beiden Mono-Effekte erhalten ihre Richtung im Spiel. Der erste Schritt ist etwa 5,5 Sekunden nach dem Laden der Aufnahme zu hören. Zwischen den Folgen bleiben 16 bis 30 Sekunden Stille auf dieser Spur.

## Wiedergabe und Neubau

[Web Audio](../src/audio.ts) erzeugt zusätzlich Luftströmung, Motoren, das Rollen vor der Glasfront und leise Tropfen. Entfernung, Blickrichtung und Wände beeinflussen die örtlichen Quellen. Bei fehlenden Audiodateien oder fehlender FLAC-Unterstützung bleibt die synthetische Grundkulisse hörbar. Die Aufnahmen liegen lokal in `public/audio` und belegen zusammen 2.100.595 Bytes. Der Service Worker nimmt sie in den Offline-Cache auf. Das Spiel benötigt keine Verbindung zu Freesound.

### Tropfen am Lichtschacht

Die [Tropfenzeiten](../src/drops.ts) beziehen sich auf die lokal gekürzte Datei. Ihre fünf Hauptimpulse liegen bei 0,160, 3,275, 4,764, 7,970 und 10,020 Sekunden. Bei der Wiedergaberate 0,82 dauert ein Durchlauf rund 16,28 Sekunden. Das Wasser liest die Audiouhr ab dem Start der dekodierten Aufnahme. Damit die Wellen dem hörbaren Tropfen folgen, blendet der Mixer dann die synthetischen Tropfen aus. Ohne FLAC verwendet er den 12-Sekunden-Zyklus der Synthese. Beim Austausch der Aufnahme müssen Länge und Einsatzzeiten geprüft werden.

### Neubau

Ein Neubau der Aufnahmen ist für Spielstart, Docker und Production-Build optional. Auf macOS mit Python 3, `curl` und `afconvert` im Projektordner ausführen.

```sh
python3 tools/audio/build.py
```

Das [Skript](../tools/audio/build.py) prüft den SHA-256-Wert der verwendeten MP3-Abschnitte vor dem Dekodieren. Für den lokalen Neubau ohne Download kann als Argument ein Verzeichnis mit den verlinkten MP3s übergeben werden. Die Dateinamen bestehen aus der Freesound-ID und der Endung `.mp3`, etwa `537769.mp3`.
