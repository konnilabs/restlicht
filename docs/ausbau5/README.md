# RESTLICHT · Lautsprecherzeile im Airport

[Spiel starten](http://127.0.0.1:8082/) · [Vorher und heute](../ausgestaltung/index.html#airport/7) · [Objektübersicht](../Blender-Kandidaten.html#airport/lautsprecherzeile) · [Blender-Quelle](../../art/blender/generated/speaker.blend) · [GLB](../../public/assets/models/speaker.glb)

![Geneigte Lautsprecherfront, Wartungsklappe und Einbau über Gate B4](ueberblick.jpg)

Die vier Airport-Karten enthalten zusammen 13 Lautsprecherzeilen. Ihre geschlossenen Gehäuse sind zur Wartezone geneigt. Sie bleiben stumm, damit die leere Halle ihre bisherige Geräuschkulisse behält.

## Einbauorte

| Karte | Anzahl | Ansichten aus dem Spiel |
| --- | ---: | --- |
| Klassiker | 4 | [Gate B2](gate2.jpg) · [Gate B3](speaker-gate.jpg) · [Gate B4](gate4.jpg) · [Transferflügel](speaker-front.jpg) |
| 01 · Letzter Aufruf | 2 | [Raum 21 am Pressekiosk](airport-01-21-hall.jpg) · [Halle 43](airport-01-43-hall.jpg) |
| 02 · Doppelterminal | 3 | [Raum 23](airport-02-23-hall.jpg) · [Halle 73](airport-02-73-hall.jpg) · [Start 89](airport-02-89-hall.jpg) |
| 03 · Transitsteg | 4 | [Raum 55](airport-03-55-hall.jpg) · [Halle 83 am Fenster](airport-03-83-hall.jpg) · [Raum 93](airport-03-93-hall.jpg) · [Start 109](airport-03-109-hall.jpg) |

Im [Klassiker](../../src/airport.ts) liegen die drei Geräte über den Gates direkt an der vorspringenden Blende. Im niedrigeren Transferflügel sitzt die Mitte des Gehäuses auf 3,20 m. Bis zur Decke bleiben 44 cm frei.

Der [Generator](../../tools/levels/assets.ts) wählt in der Kampagne durchgehende Innenwände. Die Unterkante liegt auf 4,92 m, gut 30 cm über der blauen Leiste. Die jeweils große Abflughalle wird bevorzugt. Eine Säule vor dem Lautsprecher schließt den Wandplatz aus. Die Raumzentren zweier gewählter Standorte liegen mindestens 20 m auseinander.

| Vorher | Heute |
| --- | --- |
| [![Transferflügel ohne Lautsprecher](speaker-before.jpg)](speaker-before.jpg) | [![Lautsprecher an der Wand im Transferflügel](speaker.jpg)](speaker.jpg) |
| [![Blende über Gate B3](speaker-gate-before.jpg)](speaker-gate-before.jpg) | [![Lautsprecher an der Blende](speaker-gate.jpg)](speaker-gate.jpg) |
| [![Pressekiosk vor dem Einbau](airport-01-21-hall-before.jpg)](airport-01-21-hall-before.jpg) | [![Pressekiosk mit Lautsprecherzeile](airport-01-21-hall.jpg)](airport-01-21-hall.jpg) |

## Modell und Prüfung

- Die [Blender-Datei](../../art/blender/generated/speaker.blend) enthält 29 einzeln bearbeitbare Teile. Das Gehäuse misst 1,86 × 0,36 × 0,20 m. Die [Wartungsklappe](detail.jpg) hat zwei Scharniere, fünf gefaltete Lamellen und einen Vierteldrehverschluss.
- Das [Material](../../src/speaker.ts) stellt sechs Membranen hinter einem versetzt gelochten Blech dar. In der Ferne geht das Lochmuster in einen gleichmäßigen Grauwert über. [Ansicht in Sparsam](speaker-low.jpg)
- Beim erneuten Export mit Blender 5.3.1 entstand dieselbe GLB-Datei mit 844 Dreiecken, zwei Materialien und 50.380 Bytes. Die [Modellprüfung](../../tools/blender/check.mjs) kontrolliert den Sitz von Gitter, Klappe, Lüftung und Wandauflage.
- Je 48 Kamerapositionen pro Karte und Grafikstufe ergaben in den [Messungen](messungen.json) höchstens drei zusätzliche Draw Calls pro Ansicht einschließlich des Kontaktschattens. Die Aufnahmen zeigen das Spiel mit identischen Kamerapositionen vor und nach dem Einbau.
- Die [Klassiker-Tests](../../tests/speaker.test.ts) und [Kampagnentests](../../tests/speaker-campaign.test.ts) prüfen die Montage. Bestehende Platzierungen, Lichtquellen, Kollisionen, Laufwege und Bestzeitkennungen bleiben unverändert.
- [Chromium](../kampagne/browser.json) und [WebKit](../kampagne/webkit.json) luden alle zwölf Karten offline. Beim PWA-Update blieb die bisherige Version in zwei geöffneten Tabs aktiv. Nach dem Wechsel stand die Lautsprecherzeile offline zur Verfügung.
