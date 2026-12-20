# RESTLICHT · Gepäckanhänger, Tischtelefon und Abluftgitter

[Spiel starten](http://127.0.0.1:8082/) · [Interaktiver Vergleich](../ausgestaltung/index.html#airport/4) · [Blender-Übersicht](../Blender-Kandidaten.html)

Die drei Modelle sind in den Klassikern und allen neun Kampagnenkarten eingebaut. Zu den 6.848 Blender-Instanzen der Kampagne kommen 27 hinzu, in den Klassikern weitere neun. Die Modelle dienen als Kulisse. Das Telefon klingelt nicht und der Anhänger bleibt geparkt.

| Blender-Quelle | Klassiker | Karte 01 | 02 | 03 | Dreiecke pro Modell | GLB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Gepäckanhänger](../../art/blender/generated/trailer.blend) | 1 | 1 | 1 | 1 | 3.440 | [120,6 KiB](../../public/assets/models/trailer.glb) |
| [Tischtelefon](../../art/blender/generated/phone.blend) | 5 | 3 | 4 | 5 | 2.774 | [105,4 KiB](../../public/assets/models/phone.glb) |
| [Abluftgitter](../../art/blender/generated/grille.blend) | 3 | 3 | 4 | 5 | 1.344 | [65,9 KiB](../../public/assets/models/grille.glb) |

## Airport · Vorfeld

| Vorher | Heute |
| --- | --- |
| [![Schlepper vor den Hangars](trailer-before.jpg)](trailer-before.jpg) | [![Gespann vor den Hangars](trailer.jpg)](trailer.jpg) |

Der leere Anhänger steht in der markierten Spur hinter dem Schlepper. Die Deichsel führt vom Drehkranz über der Vorderachse bis zur [Zugöse](trailer-hitch.jpg). Ihr Innendurchmesser von 80 mm lässt Platz für den 66 mm starken Kupplungsbolzen. Die beiden Fahrzeuge teilen sich einen Bodenschatten. Unter den Reifen ist er am dunkelsten.

[Vergleich in Letzter Aufruf](../ausgestaltung/index.html#airport/4) · [Ladefläche und Rückstrahler](trailer-rear.jpg) · [Sparsam](trailer-low.jpg) · [Blender-Skript](../../tools/blender/trailer.py)

## Office · Doppelschreibtische

| Vorher | Heute |
| --- | --- |
| [![Tisch mit zwei Arbeitsplätzen](phone-wide-before.jpg)](phone-wide-before.jpg) | [![Gemeinsamer Apparat zwischen den Tastaturen](phone-wide.jpg)](phone-wide.jpg) |

Gleich im Startraum jeder Office-Kampagnenkarte steht ein Telefon. Die Geräte drehen sich mit dem jeweiligen Tisch. Vier Gummifüße sitzen auf der Tischplatte. Das gekippte Bedienfeld hat [einzeln beschriftete Tasten](phone-dial.jpg), ein dunkles Display und ein Etikett für die Nebenstelle. Das [Spiralkabel](phone.jpg) liegt links neben dem Hörer.

[Vergleich im Querflügel](../ausgestaltung/index.html#office/4) · [Mit Schreibblock](phone-note.jpg) · [Sparsam](phone-low.jpg) · [Blender-Skript](../../tools/blender/phone.py)

## Tunnels · Betonwände

| Vorher | Heute |
| --- | --- |
| [![Wandrohre am Lichtschacht](grille-hall-before.jpg)](grille-hall-before.jpg) | [![Abluftgitter zwischen Handrad und Wandleuchte](grille-hall.jpg)](grille-hall.jpg) |

Das 1,10 m breite Gitter sitzt mit seiner Mitte auf 1,95 m Höhe. [Zehn gekantete Lamellen](grille-detail.jpg), eine Gummidichtung und sechs Schlitzschrauben geben ihm auch aus der Nähe Tiefe. Die Staubspuren folgen der Drehung des Blechs. In der Kampagne wählt der Generator geschlossene Wandstücke gegenüber einem Durchgang.

[Vergleich in Rücklauf](../ausgestaltung/index.html#tunnels/5) · [Warmes Streiflicht](grille-warm.jpg) · [Sparsam](grille-low.jpg) · [Blender-Skript](../../tools/blender/grille.py)

## Prüfungen

[Alle 27 neuen Kampagnenplätze im Spiel](platzierungen.jpg) · [Karten und Objektzahlen](../kampagne/Vergleich.md)

* Der [Generator](../../tools/levels/assets.ts) prüft beim Export die Montage, die freien Flächen und die Abstände. Alle 6.848 vorhandenen Instanzen, Grundrisse, Lichtanker, Hindernisse und berechneten Routen der Kampagne sind gegenüber der [vorigen Fassung](../ausbau/README.md) unverändert. Die Layoutrevisionen und damit die Schlüssel der Bestzeiten bleiben gleich.
* Blender 5.3.1 erzeugte im zweiten Export alle drei GLBs bytegleich. Die drei Quelldateien enthalten zusammen 144 einzeln bearbeitbare Bauteile. Im Spiel werden sie pro Modell in drei Materialgruppen zusammengefasst.
* [Messungen](messungen.json) an 48 Kamerapositionen je Karte und Grafikstufe ergaben gegenüber dem [vorigen Stand](../ausbau/messungen.json) maximal drei zusätzliche Zeichenaufrufe für Airport und vier für Office einschließlich Kontaktschatten. In Tunnels waren es bis zu drei in der Kampagne und sechs im Klassiker, wenn die Wasserreflexion mitgezeichnet wurde. Das sind Renderaufrufe, keine Messungen der Bildrate.
* [Chromium](../kampagne/browser.json) und [WebKit](../kampagne/webkit.json) luden alle zwölf Karten offline. Beim PWA-Update auf `fe73c72e728a9f1813a6` behielten zwei geöffnete Tabs zunächst die bisherige Fassung. Nach Schließen und erneutem Start waren die neuen Modelle offline verfügbar. Einstellungen und Bestzeiten blieben erhalten.
