# RESTLICHT 1.0.0 · Abnahme am 18. Dezember 2026

Dieser Bericht beschreibt den Stand vor der [Kampagnenerweiterung](kampagne/Pruefung.md).

Der damalige lokale nginx-Container unter [Port 8082](http://127.0.0.1:8082/) liefert alle 94 Dateien bytegleich zum lokalen Production-Build aus. Der SDK-Nachweis nennt 32 tatsächlich gebündelte Module aus sechs Chunks. Der separate Prüfstand für Beleuchtung und der Testfahrer gehören nicht zum Spielbundle.

## Lauf und Grafik

Chromium 161.0.8219.4 mit Hardwarebeschleunigung über ANGLE und Metal auf Apple M4. Alle Messungen liefen in 1920 × 1080, Grafikstufe Hoch und HDR. Die Zeiten sind die Abstände aufeinanderfolgender requestAnimationFrame-Aufrufe nach 1,1 s Vorlauf und 15 verworfenen Fahrframes. Die Draw Calls schließen die Nachbearbeitung ein. Der [Testfahrer](../src/route.ts) nutzt den normalen Eingabepfad der Simulation. Er kann die Spielfigur weder versetzen noch die Uhr stellen.

| Level | Lauf | Zielzeit | Median | p95 | Draw Calls Median / Maximum |
|---|---:|---:|---:|---:|---:|
| Office | 1 | 00:14,01 | 16,7 ms | 16,7 ms | 87 / 138 |
| Airport | 1 | 00:18,23 | 16,7 ms | 16,7 ms | 68 / 134 |
| Tunnels | 1 | 00:20,63 | 16,7 ms | 16,7 ms | 64 / 156 |
| Office | 2 | 00:14,01 | 16,7 ms | 16,8 ms | 87 / 138 |
| Airport | 2 | 00:18,22 | 16,7 ms | 16,8 ms | 68 / 134 |
| Tunnels | 2 | 00:20,61 | 16,7 ms | 16,7 ms | 64 / 156 |

Die [Rohdaten](browser-klassik-stand.json) enthalten Frameanzahl sowie die beim Start jedes Laufs gemessenen Textur-, Geometrie- und Listenerzahlen. Die Wiederholungen zeigten keinen ansteigenden Verbrauch dieser Ressourcen. Die Anzeige nutzt durchgehend eine WebGL-Canvas und eine Animationsschleife.

Die Tabelle zeigt die Messung mit `npm run test:browser` und den Standardeinstellungen von Chromium. Der Median betrug 16,7 ms, das 95. Perzentil 16,7 bis 16,8 ms.

## Modelle und Fenster

| Ort | Modell | Anzahl | Dreiecke pro Modell | Materialien |
|---|---|---:|---:|---:|
| Office | [Bildschirmarbeitsplatz](workstation.jpg) | 18 | 3.408 | 4 |
| Airport | [Abflugtafel](departure.jpg) | 4 | 3.634 | 4 |
| Tunnels | [Pumpenaggregat](aggregate.jpg) | 7 | 13.016 | 5 |
| Office | [Blattrosette](plant.jpg) | 4 | 7.346 | 5 |
| Office | [Drachenbaum](plant-b.jpg) | 3 | 8.216 | 5 |
| Airport | [Geschlossener Gate-Schalter](counter.jpg) | 1 | 7.856 | 5 |
| Tunnels | [Wartungskiste](crate.jpg) | 6 | 10.196 | 5 |
| Office | [Aktenschrank](cabinet.jpg) | 2 | 6.192 | 5 |
| Airport | [Kontrollturm](tower.jpg) | 1 | 3.276 | 3 |
| Tunnels | [Pumpensteuerkasten](controller.jpg) | 1 | 8.854 | 5 |
| Office | [Rollcontainer](pedestal.jpg) | 18 | 1.676 | 4 |
| Airport | [Gepäckwagen](cart.jpg) | 3 | 6.624 | 4 |
| Tunnels | [Entwässerungsrost](drain.jpg) | 3 | 5.760 | 4 |
| Office | [Papierablage](tray.jpg) | 1 | 3.396 | 5 |
| Tunnels | [Lichtschachtrahmen](shaft.jpg) | 1 | 6.156 | 4 |
| Office | [Rahmen der Tischtrennwände](partition.jpg) | 9 | 2.836 | 3 |
| Airport | [Gate-Nummern](gateplate-b3.jpg) | 3 | 1.900 | 3 |
| Tunnels | [Rohrtraversen](traverse-shaft.jpg) | 9 | 5.172 | 4 |
| Office | [Nebentüren](sidedoor.jpg) | 4 | 3.800 | 4 |
| Airport | [Rundstützen](pillar.jpg) | 8 | 7.452 | 3 |
| Tunnels | [Schlauchhaspel](hosereel.jpg) | 1 | 12.968 | 5 |
| Office | [Wanduhr](wallclock.jpg) | 1 | 2.692 | 4 |
| Airport | [Prüfrahmen für Handgepäck](sizer-front.jpg) | 1 | 5.656 | 4 |
| Tunnels | [Schellen am unteren Wandrohr](pipeclamp-detail.jpg) | 198 | 388 | 3 |
| Office | [Schreibblock mit Kugelschreiber](notepad.jpg) | 10 | 1.040 | 4 |
| Airport | [Lichtbänder der Abflughalle](lightstrip.jpg) | 52 | 484 | 3 |
| Tunnels | [Kantenschutz an Durchgängen](cornerguard.jpg) | 4 | 2.700 | 3 |
| Office | [Keramikbecher](mug.jpg) | 8 | 2.168 | 3 |
| Airport | [Abgestellter Gepäckschlepper](tug.jpg) | 1 | 10.900 | 5 |
| Tunnels | [Kondensatleitung](condensate.jpg) | 1 | 8.544 | 5 |
| Office | [Dachlüfter](city-rail.jpg) | 4 | 3.760 | 3 |

Die [Platzierungstests](../tests/placements.test.ts) prüfen Tischkontakt und Orientierung der Bildschirmplätze, die Wandflächen und seitliche Freiräume aller vier Abflugtafeln und die sieben Pumpen einschließlich ihrer Ventilanschlüsse. Die Abflugtafeln bleiben in [Bereich B](departure-b.jpg) frei lesbar. Das [Handrad](valve.jpg) zeigt zum Gang. Der Schalter belegt 3,40 × 1,04 m und erscheint im Grundriss. Seine Arbeitsplatte ist 1,055 m hoch. Die Prüfung kontrolliert, dass der Schalter die Spielfigur stoppt, dass der Gang hinter ihm begehbar ist und die Wegpunkte im Airport unverändert bleiben. Die vorhandenen Bestzeiten gelten daher weiter.

Im [früheren Bildvergleich](blender-vergleich.jpg) stehen links die früheren und rechts die aktuellen Modelle. Die Bilder jeder Zeile wurden mit derselben Kameraposition und demselben Sichtfeld aufgenommen. Die [niedrige Pflanze](plant.jpg) vor dem Kopierraum hält das Schild 04 frei. Die sechs [Wartungskisten](crate-low.jpg) nutzen weiterhin die bisherigen Kollisionsflächen. Die [Anzeige am Gate](counter-front.jpg) kennzeichnet den geschlossenen Schalter. Auf der Rückseite stehen [Monitor und Tastatur](counter-back.jpg).

Im [Vergleich zum Vorfeld](vorfeld-vergleich.jpg) sind beide Bildspalten aus denselben Positionen mit identischem Sichtfeld aufgenommen. Die [Aktenschränke](cabinet-copy.jpg) behalten ihre Stellflächen. Die Prüfung kontrolliert die sechs Karten sowie die Ausrichtung der Fronten. Der [Steuerkasten](controller-hall.jpg) liegt an der Wand an. Seine 18 cm Tiefe lassen 12 cm bis zur nächsten zulässigen Kameraposition. Oberhalb und unterhalb des Kastens verlaufen die Rohrleitungen ohne Überschneidungen. Die Skalen und Schilder nutzen fünf geprüfte Bereiche einer gemeinsamen Textur.

### Keramikbecher, Gepäckschlepper und Kondensatleitung

Der [Vorher-nachher-Vergleich](objekte-vergleich.jpg) zeigt jeweils zwei Aufnahmen aus demselben Blickwinkel mit 70° vertikalem Sichtfeld und rechts die Nahansicht. Der gemeinsame Export reproduzierte alle 39 GLBs und das Manifest bytegleich. Die drei neuen Dateien belegen zusammen 684.228 Byte. Ihre Blender-Quellen enthalten vier, 190 und 74 einzeln editierbare Bauteile.

- **Office** · Die acht [Becher](mug-top.jpg) haben einen Durchmesser von 92 mm und sind 108 mm hoch. In der [Nahansicht](mug-detail.jpg) ist das Motiv des Schreibblocks zu sehen. Die [Geometrieprüfung](../tools/blender/check.mjs) tastet den Standring, den [glasierten Rand und die Innenseite](mug-rim.jpg) ab und kontrolliert die Öffnung im Henkel. Die Becher stehen bündig auf den 79 cm hohen Tischplatten. Die Henkel zeigen von den Mäusen weg. [Ansicht auf Sparsam](mug-low.jpg)
- **Airport** · Der [Schlepper](tug-apron.jpg) steht parallel zur Fensterfront. Die Längsachse liegt 9,5 m vor dem Glas. Alle vier Reifen berühren das Vorfeld. Zu den Bodenleuchten bleiben mindestens 1,648 m frei. Das Fahrzeug mit [leerem Sitz](tug-front.jpg) und [Zugkupplung](tug-hitch.jpg) ist 3,05 m lang, 1,43 m breit und 1,64 m hoch. Der Shader zeichnet einen weichen Schatten und eine vereinfachte Spiegelung auf den feuchten Beton. Das Fahrzeug liegt außerhalb der begehbaren Halle. [Ansicht auf Sparsam](tug-low.jpg)
- **Tunnels** · Zwei [Halter an der Traverse](condensate-valve.jpg) tragen den Kupferverteiler. Die Halter sitzen auf beiden Kanten des Stahlprofils, der Abstand zu den vier Hauptrohren beträgt mindestens 91 mm. Die [Messingstutzen](condensate-detail.jpg) liegen 2,715 m über dem Boden. Beim Blick [vom Gang](condensate-hall.jpg) erkennt man die Zuordnung zur Pfütze. Die Kamera kann nach oben schwenken, ohne dass die Tropfen stehen bleiben. [Ansicht auf Sparsam](condensate-low.jpg)

### Schreibblöcke, Lichtbänder und Kantenschutz

Der [Vorher-nachher-Vergleich](ausbau-vergleich.jpg) zeigt pro Level dieselbe Perspektive mit 70° vertikalem Sichtfeld und rechts jeweils eine Nahansicht. Die drei GLBs belegen zusammen 191.088 Byte. Die drei neuen Blender-Dateien enthalten 12, 17 und 17 einzeln editierbare Bauteile. Die Modelle teilen sich innerhalb eines Levels Geometrie und Materialien. Laufwege und Kollisionsflächen bleiben unverändert.

- **Office** · Die [zehn Blöcke](notepad-edge.jpg) liegen auf 79 cm Höhe bündig auf den Tischplatten. Griff und Schaft des [14,4 cm langen Stifts](notepad-pen.jpg) berühren das oberste Blatt. Von der Seite sind [Metallclip und umgebogene Ecke](notepad-page.jpg) sichtbar. Zur nächsten Maus bleiben mindestens 19 mm Platz. [Ansicht auf Sparsam](notepad-low.jpg)
- **Airport** · 48 Leuchtflächen sind 2,88 m lang, vier an den Stützen 1,80 m. Die [Halter](lightstrip-detail.jpg) schließen in 6,543 m Höhe mit den Trägern ab. Die Leuchtflächen blieben auf 6,4515 m. Die [äußerste Reihe](lightstrip-window.jpg) rückte 55 cm nach innen, damit 7 cm Abstand zu den Pfosten bleiben. Der Test ordnet jeder Leuchtfläche ein [Spiegelbild in der Glasfront](lightstrip-glass.jpg) mit passender Lage und Länge zu. [Ansicht auf Sparsam](lightstrip-low.jpg)
- **Tunnels** · Jedes [U-Profil](cornerguard-detail.jpg) umfasst ein 20 cm breites Mauerende. Acht Senkschrauben sitzen in dem 76 cm hohen Blech. Zwischen Unterkante und Sockelleiste bleiben 37,5 mm und bis zum Rohrbogen darüber 76 mm frei. Die Öffnungen an der [Pumpe](cornerguard.jpg) und am [Lichtschacht](cornerguard-side.jpg) messen zwischen den Schutzblechen 2,608 und 2,708 m. [Ansicht auf Sparsam](cornerguard-low.jpg)

### Wanduhr, Handgepäckrahmen und Rohrschellen

Der [Bildvergleich](details-vergleich.jpg) zeigt links und in der Mitte dieselbe Perspektive bei 70° vertikalem Sichtfeld. Rechts ist jeweils eine Nahansicht zu sehen. Die drei GLBs belegen zusammen 309.280 Byte. Ein frischer Export der Blender-Skripte reproduzierte die Geometrien und Anker der 23 Uhrenteile, 74 Bauteile des Prüfrahmens und elf Teile der Schelle. Alle drei Objekte dienen der Ausstattung des Levels.

- **Office** · Die [Uhr über Raum 04](wallclock.jpg) sitzt mit ihrer Rückseite auf dem [Türsturz](wallclock-lintel.jpg). Die Mitte liegt 2,69 m über dem Boden. Zwischen dem 40 cm großen Gehäuse und der Zarge bleiben 8,4 cm. Die [Zeiger](wallclock-face.jpg) stehen unabhängig von der Stoppuhr auf 21:17 Uhr. Ein Test vergleicht ihre Winkel mit der Szenenzeit, ein weiterer prüft ihre Oberflächen im GLB. Das Sensorlicht verändert die Helligkeit des Zifferblatts und die Reflexe am [Metallring](wallclock-side.jpg). [Ansicht in Sparsam](wallclock-low.jpg).
- **Airport** · Der [Prüfrahmen bei B6](sizer.jpg) steht an der [Fensterfront](sizer-window.jpg). Die vier Gummifüße berühren den Boden. Die Öffnung entspricht dem [Aufdruck](sizer-front.jpg) von 55 × 40 × 23 cm. Ein Quader dieser Größe kann bis auf die [Matte in der Wanne](sizer-tray.jpg) abgesenkt werden. Der Geometrietest misst die gelben Griffe in vier Richtungen und die freie Höhe an neun Punkten. Karte und Kollision nutzen die Standfläche von 88 × 52 cm. Alle neun Wegpunkte der Testroute bleiben gleich. [Ansicht in Sparsam](sizer-low.jpg).
- **Tunnels** · Die [198 Schellen](pipeclamp.jpg) sitzen auf geraden Rohrabschnitten. Jede Konsole liegt voll an der Wand an. Die [Gummieinlagen](pipeclamp-control.jpg) folgen dem zwölfseitigen Rohrprofil bei 138 mm Durchmesser und 132 mm Achsabstand zur Wand. Der [Anschluss der Haspel](pipeclamp-inlet.jpg) und die Halter der Handräder bleiben frei. Drei Instanzgruppen zeichnen alle 198 Schellen mit zusammen drei zusätzlichen Draw Calls. [Schelle am Lichtschacht in Sparsam](pipeclamp-low.jpg).

### Nebentüren, Rundstützen und Schlauchhaspel

Der [Vorher-nachher-Vergleich](einbau-vergleich.jpg) zeigt jeweils dieselbe Kameraposition und Blickrichtung bei 70° vertikalem Sichtfeld. Die neuen GLBs umfassen zusammen 849.904 Byte. Ein frischer Export der drei Blender-Skripte reproduzierte alle Geometrien und Anker der 70 Türbauteile, 51 Stützenteile und 81 Teile der Schlauchhaspel. Grundrisse, Spielerkollision und Bestzeiten bleiben unverändert.

- **Office** · Die vier [Nebentüren](sidedoor-east.jpg) messen 1,21 × 2,27 m. Die gefalzte Zarge lässt Platz für die Sockelleiste. Die [Drücker](sidedoor-handle.jpg) enden 18,4 cm vor der nächsten möglichen Kameraposition. Strahltests am GLB prüfen die acht schrägen [Lüftungslamellen](sidedoor-vent.jpg) und den Drücker. Die [Türen in Sparsam](sidedoor-low.jpg) verwenden dieselben Beschläge. Alle Türen bleiben geschlossen.
- **Airport** · Die [acht Stützen](pillar.jpg) sind 7,25 m hoch. Die [Sockel](pillar-base.jpg) passen in die bisherigen Kollisionsflächen von 85 × 85 cm. Der [ovale Kopf](pillar-head.jpg) wahrt 2 cm Abstand zur Blende am Terminalflügel. Die beiden Tragbalken bei Z 13 und 27 liegen mittig auf den Stützen. Vier der 52 Lichtbänder sind auf 1,80 m verkürzt. Die Fenster spiegeln die angepassten Längen. Die Prüfung kontrolliert die Abstände aller Lichtbänder und die Sicht auf die [Gate-Nummern](pillar-gate.jpg). [Halle in Sparsam](pillar-low.jpg).
- **Tunnels** · Die rote [Schlauchhaspel am Abzweig](hosereel-turn.jpg) sitzt rechts der Käfigleuchte. Die Nabe liegt 1,80 m über dem Boden. Die [Anschlussschelle](hosereel-detail.jpg) umschließt das 138 mm dicke Rohr mit einem zwölfseitigen Innenprofil. Strahltests prüfen den Durchlass und die Schelle in zwölf Richtungen. Zwischen dem Anschluss und der Gummieinlage der nächsten Wandschelle bleiben 17,7 cm frei. Die Haspel ragt 21,8 cm in den Gang. Die [Spritzdüse](hosereel-nozzle.jpg) ist fest eingehängt. [Ansicht in Sparsam](hosereel-low.jpg).

### Tischtrennwände, Gate-Nummern und Rohrtraversen

Der [Vorher-nachher-Vergleich](montage-vergleich.jpg) zeigt pro Level dieselbe Position und Blickrichtung bei 70° vertikalem Sichtfeld. Alle drei Modelle nutzen Instanzen und vorab berechnete Kontaktabschattung. Zusammen umfassen die drei GLBs 468.456 Byte. Beim Öffnen in Blender stimmten die Geometrie, Materialnamen und Anker der 60 Rahmenbauteile, 21 Schildbauteile und 91 Traversenteile mit einem frischen Export aus den drei Modellskripten überein.

- **Office** · Die neun [Rahmen](partition-aisle.jpg) sind 3,49 m breit und 1,40 m hoch. Die [obere Schiene](partition-cap.jpg) besteht aus zwei Profilen mit Nut. Die [Klemmhalter](partition-clamp.jpg) greifen um die Tischkante. Ein Strahltest am GLB prüft die Unterseiten der drei Schutzauflagen. Der Platzierungstest vergleicht alle 27 Auflagepunkte mit den 79 cm hohen Tischplatten. Geprüft wurde auch der [Blick aus der Hocke in Sparsam](partition-low.jpg).
- **Airport** · [B2 am Schalter](gateplate-b2.jpg) und [B4 am Eingang](gateplate-b4.jpg) sind seitlich an den Stützen vorbei ins Blickfeld gerückt. Die Mitten der drei Tafeln liegen 2,86 m hoch bei Z 14,85, 23,50 und 36,00 m. Die [Beschriftung](gateplate-b3.jpg) liegt 2 mm vor der Emaillefläche. Der Test prüft die Sicht auf beide Druckränder und die Mitte von vier Standorten aus, darunter der [Hauptgang](gateplate-aisle.jpg). Ein dunklerer Wandanstrich mindert die Überstrahlung unter B3 und B4. Der Sturz ragt nun 2 cm vor die Wand, sodass die Kante neben B4 nicht mehr flackert. Die acht Hängeschilder und die Laufwege bleiben unverändert. [Blick auf B3 in Sparsam](gateplate-low.jpg).
- **Tunnels** · Die [neun Traversen](traverse.jpg) hängen alle 2,05 m an der 3,42 m hohen Decke. Die Prüfung vergleicht alle 36 Montagepunkte mit den tatsächlichen Rohrachsen. Der GLB-Test prüft in jeder Öffnung an zwölf Winkeln den freien Durchgang und den Sitz der Gummieinlage. Das Licht wird an beiden Enden des Trägers abgetastet. Die Reflexe verändern sich zwischen [warmem Lampenlicht](traverse-warm.jpg) und dem [kalten Lichtschacht](traverse-detail.jpg). Die [Sparstufe](traverse-low.jpg) verwendet dasselbe Modell.

### Papierablage und Lichtschacht

Der [Bildvergleich](lichtschacht-vergleich.jpg) zeigt links die zuvor archivierte Fassung, rechts die aktuelle Fassung. Kamera, Augenhöhe und Sichtfeld stimmen zeilenweise überein.

- [Papierablage](tray-angle.jpg) · Die beiden Wandfächer messen zusammen 74 × 30 × 17 cm. Der [Abstand zum Kopierer](tray-room.jpg) beträgt 62 cm. Die Modelle enthalten den gefalzten Rücken, die geneigten Papierstapel, den Vordruck und ein vorstehendes Register. Die [Beschriftung](tray-crouch.jpg) liegt jeweils 1 mm vor der Einlegefläche. Der Modelltest prüft beide Flächen mit Strahltests.
- [Lichtschacht](shaft-room.jpg) · Das Gitter hat eine [verschraubte Zarge](shaft-detail.jpg) mit vier Ecklaschen. Der Achsabstand der 15 Stäbe beträgt 16,2 cm, die Breite je Stab 5,3 cm. Alle 28 freien Felder wurden in Blender und am exportierten GLB geprüft. Die 14 Lichtstrahlen nutzen dieselbe Geometrie und sitzen in den Zwischenräumen. Das Licht nimmt zum unteren Rand und zu den Seiten ab. [Ansicht im Sparmodus](shaft-low.jpg).

### Wasser und Tropfen

Die [Kamerafahrt entlang der Tropfen mit Spielton](condensate.mp4) dauert knapp 13 Sekunden. Die [Tests](../tests/puddles.test.ts) vergleichen für beide Tonspuren das Ende des freien Falls mit dem Einsatz der Wellen. Sie prüfen beide Auslässe einschließlich des Übergangs zum nächsten Durchlauf der Tonspur. Die bewegten Tropfen bleiben aus der zwischengespeicherten Spiegelung ausgeblendet. So bleiben bei stillstehender Kamera keine alten Tropfen im Spiegelbild stehen.

Die [Kamerafahrt mit Spielton](tunnels-wasser.mp4) dauert knapp 15 Sekunden. Die Kamera blickt zuerst vom Gang auf die Pfütze und sinkt beim Blick zum Schacht auf die geduckte Augenhöhe. Die [vorige Version](puddle-before.jpg) zeichnete das Gitter im Wassershader nach. Die [neue Version](puddle.jpg) spiegelt die tatsächliche Umgebung einschließlich der Rohre und der warmen Wandleuchte, auch außerhalb des direkten Sichtfelds. Der Beton bleibt unter der Wasseroberfläche sichtbar. Die Aussparung im Boden lässt den [Ablauf](drain.jpg) frei.

Der [Spiegeltest](../tests/puddles.test.ts) vergleicht die Projektion mit dem Schnittpunkt der Sichtlinie auf dem Boden für 1,62 m und 1,02 m Augenhöhe. Die [Tropfen](AUDIO.md) folgen der jeweiligen Tonspur. Ein Schritt im überfluteten Kern erzeugt eine breitere, schnell abklingende Welle. Die Position und der Blickwinkel der Figur verändern sich durch den Effekt nicht.

Beim [Bildtest](../tools/visual.mjs) blieb die Kamera fest. Staub war für die Differenzmessung ausgeblendet. In einem 480 × 380 Pixel großen Bereich über dem Wasser änderten sich in Hoch 7.251 und in Sparsam 6.383 Pixel um mindestens 12 Stufen im Blaukanal. Im oberen Kontrollstreifen mit 170 Pixeln Höhe überschritt in beiden Modi kein Pixel die Schwelle. Der [Nahblick](puddle-close.jpg) zeigt die Wellen, die [Gegenansicht](puddle-edge.jpg) die Spiegelung der Leuchten. Die [sparsame Variante](puddle-low.jpg) reduziert die Breite des Spiegelbildes von 768 auf 320 Pixel.

Ein [separater Kameratest](water.json) führte fünfmal über die Pfütze. Nach jedem Wechsel der Grafikstufe kehrten die Textur- und Geometriezahlen auf die Werte der jeweiligen Stufe zurück. Der Median betrug in beiden Stufen 16,7 ms. Bei den Fahrten über die Wasserfläche entstanden jeweils vier bis sechs Schrittwellen. Mit „Ruhiges Licht“ blieben Wellen und Animationszeit beim Gehen unverändert.

### Rollcontainer, Gepäckwagen und Entwässerungsroste

Die [Vergleichsbilder](ausstattung-vergleich.jpg) entstanden mit identischer Kameraposition, Haltung und Brennweite in jeder Zeile. Die früheren Bilder stammen aus der Version vor Einbau der drei Modelle. Die neuen Aufnahmen zeigen das Spiel mit den drei Blender-Modellen.

- [Office](pedestal-pair.jpg) · Alle 18 Container stehen auf vier Doppelrollen. Zwischen Deckel und Tischzarge bleiben 42,5 mm. Die Griffe liegen auf der Stuhlseite. Der [Blick im Stehen](pedestal-standing.jpg) und die [Nahaufnahme in der Hocke](pedestal.jpg) zeigen die Freiräume. Für die Container bleibt das Tischhindernis maßgeblich.
- [Airport](cart-bay.jpg) · Drei [Wagen](cart-crouch.jpg) stehen mit je 47 cm Versatz an der Glaswand. Die Geometrie wurde in Blender vom zusammengeschobenen Zustand bis zu 1,02 m Abstand in Zentimeterschritten auf Durchdringungen geprüft. Die gemeinsame Fläche auf der Karte entspricht dem Umriss der Gruppe. Ihre Mitte ist gesperrt, beide Enden sind zugänglich. Die Route mit und ohne Wagen ist identisch.
- [Tunnels](drain-puddle.jpg) · Der [Bodentest](../tests/floor.test.ts) misst die Fläche der Beton-Dreiecke und prüft die vier Kanten jeder Öffnung per Strahltest. Alle 26 Schlitze sind bis zur Wanne offen. Unter der Platte ist die Ablaufwanne sichtbar. Die Oberkante des Rahmens steht 2 mm über. Auch der Rost [vor dem Pumpensockel](drain-pump.jpg) und der Rost [zwischen zwei Pumpen](drain-aisle.jpg) lassen sich überqueren. Der [Sparmodus](drain-low.jpg) nutzt dieselben Ausschnitte.

### Bürofenster

Die drei Stadtmotive und ihre Zuordnung zu den Fensterabschnitten bleiben in dieser Fassung unverändert. Für die spätere Verteilung auf drei Gebäudeseiten siehe [Planung der Office-Erweiterung](../README.md#stadt-und-modelle).

Die [Kamerafahrt](office-panorama.mp4) zeigt die drei [Imagegen-Motive](../art/city/README.md) mit nahe gelegenen 3D-Objekten. Bahnsteige, Kanal und Hochhäuser sind im jeweiligen Hintergrundbild enthalten. Für die [Parallaxenprüfung](parallax.json) wurden bei 1.600 × 900 Pixeln zwei rote Positionslichter in drei Aufnahmen verfolgt. Der Blickwinkel und das Sichtfeld von 64° blieben konstant.

Beim [Seitwärtsschritt um 95 cm](city-step.jpg) aus der [Ausgangsposition](city-towers.jpg) verschob sich das Licht auf der nahen Dachantenne um 82 Pixel, das Licht auf dem entfernten Hochhaus um 10 Pixel. Beim [Absenken der Kamera um 60 cm](city-crouch.jpg) betrug die vertikale Verschiebung 51 beziehungsweise 6 Pixel.

## Parallaxe am Flughafen

Die [Kamerafahrt](airport-panorama.mp4) folgt der Glasfront und zeigt das [Vorfeld](apron.jpg) aus der Abflughalle. Im [Bildvergleich](tower-vergleich.jpg) stehen beide Türme vor derselben Kulisse. Das frühere Modell maß 8,16 m, seine Tür 55,6 cm. Der Maßstab des neuen [Blender-Modells](../art/blender/generated/tower.blend) ergibt sich aus der 2,0016 m hohen Tür. Der Faktor 3,6 bringt die Kanzelmitte auf 21,312 m und die Spitze auf 29,376 m über dem Beton. Die 155 Bauteile ergeben weiterhin drei Materialgruppen. Strahltests prüfen die fünf Eingangsstufen und die Neigung der zwölf Kanzelfenster.

Die Turmachse liegt bei X 69 und Z −3 m. Das Fundament steht auf dem [Vorfeld](apron-detail.jpg) bei Y −0,70 m. Von der Fassade sind es jetzt 39 m bis zur Achse, vom äußeren Rand 6 m. Die Markierung, der Schatten und die Spiegelung nutzen denselben Mittelpunkt wie das Modell. Die zwei ausgesparten Rollweglichter am alten Standort sind wieder eingesetzt. Die entfernten Gebäude bilden mit dem Himmel ein gemeinsames [Imagegen-Panorama](../art/airfield/README.md).

Für die [Messung](airfield.json) bei 1.600 × 900 Pixeln blieben Richtung und vertikales Sichtfeld von 50° konstant. In den Bildern wurden die Helligkeitsschwerpunkte von drei Lichtquellen verfolgt. Von der [Ausgangsposition](tower.jpg) bewegt sich die Kamera [95 cm an der Glaswand entlang](tower-step.jpg) und sinkt dann [60 cm in die Hocke](tower-crouch.jpg). Die Tabelle nennt die Beträge der Verschiebung in der jeweiligen Bewegungsachse. Einzelne Pixel können durch Kantenglättung und Farbwiedergabe abweichen.

| Lichtquelle | Seitwärtsschritt | Ducken |
|---|---:|---:|
| Eingelassene Bodenleuchte | 85 px | 50 px |
| Turmspitze | 18 px | 11 px |
| Flutlicht im Panorama | 3 px | 3 px |

Beim früheren Standort in 11 m Abstand zur Scheibe betrug der Versatz des Turmlichts 58 bzw. 37 Pixel. Von derselben Kameraposition aus verschiebt sich der neue Turm beim Gehen deutlich langsamer als die Bodenleuchten. Die [Nahansicht](apron-wide.jpg) und die [Sparstufe](tower-low.jpg) zeigen die getrennten Ebenen mit und ohne HDR-Ausgabepass. Am Rand des 45 × 140 Meter großen Bodens folgt die Bildabtastung derselben Blickrichtung wie im Himmel. Die Spiegelungen von Himmel, Turmschaft und Befeuerung sind angenähert.

## Ducken

Die [Vergleichsansicht](crouch-comparison.jpg) zeigt dieselbe Position [im Stehen](standing.jpg) und [in der Hocke](crouch.jpg). Der Test erfasste sowohl die simulierte Haltung als auch die tatsächliche Kamerahöhe. Im Offline-Test funktionierten beide Haltungen in allen drei Leveln. Bei 230 ms Übergang sinkt die Kamera von 1,62 auf 1,02 m. Die Figur ist geduckt 1,20 m hoch und geht mit 1,55 m/s. Alle drei Level lassen sich weiterhin im Stehen abschließen.

Ein separater Test mit einem temporären, 1,25 m hohen Durchgang im Office stoppte die stehende Figur 30 cm vor dem Hindernis. Nach dem Ducken war der Durchgang frei. Beim Loslassen der Taste unter der Decke blieb die Kamera auf 1,02 m und erreichte nach dem Verlassen wieder 1,62 m. Die [Simulationstests](../tests/crouch.test.ts) prüfen weitere lichte Höhen, gleichzeitige Bewegung, Pause, Karte und Neustart.

Chromium prüfte die beiden Umschalttasten einzeln und gemeinsam, das Loslassen sowie den Fokusverlust. Chromium und WebKit prüften die [Taste im Touch-HUD](mobile-crouch.jpg). In einem separaten Offline-Lauf mit Chromium blieb die Bewegung des ersten Fingers auch nach dem Ducken mit dem zweiten Finger erhalten. Karte und Pause behielten den gewählten Touch-Zustand, ein Neustart löschte ihn.

## Office-Beleuchtung

Die [Vergleichsansicht der Leuchte](panel-comparison.jpg) zeigt links die alte und rechts die neue Fassung. Die 21 Leuchten verwenden dasselbe [Blender-Modell](../art/blender/generated/panel.blend) mit 1.372 Dreiecken und drei Materialien. Zwei Röhren mit 32 mm Durchmesser, vier Fassungen und geformte Reflektoren ersetzen die beiden flachen Leuchtscheiben. [Kühler Flur](panel.jpg) und [warmer Kopierraum](panel-warm.jpg) verwenden getrennte Lichtfarben. Das weiche Einschalten steuert gleichzeitig die Röhren, die Aufhellung der Reflektoren und den Beitrag auf den Raumflächen.

## Blender-Übersicht

Alle 29 Vorschläge der [interaktiven Übersicht](Blender-Kandidaten.html) sind umgesetzt. Die Galerie öffnet direkt die eingebauten Objekte. Für jedes der drei zuletzt ergänzten Modelle gibt es sieben Bilder, davon zwei Vorher-nachher-Paare. Die Daten und Bilder liegen in der HTML-Datei. Der Eintrag „pose“ enthält die Parameter der [Spielansicht](../tools/scene.ts).

Chromium und WebKit prüften offline alle 29 Einträge und 190 Bildansichten mit 188 unterschiedlichen Bildern, die Großansicht, die Tastatur und einen Direktlink zur dritten Ansicht des Gepäckschleppers. Die Auswahl wurde zusätzlich bei 320, 390, 768 und 1.024 Pixeln Breite geprüft.

## Kopierraum

Der [Kopierer](copier.jpg) ersetzt die [vereinfachte Geometrie](copier-before.jpg) an derselben Stelle. Beide Ansichten verwenden dieselbe Kamera. Das geneigte [Bedienfeld](copier-display.jpg) übernimmt die Uhrzeit des Levels. Der Kopierer dient als Orientierungspunkt. Die Tasten sind modelliert und haben keine Spielfunktion.

Die [Blender-Datei](../art/blender/generated/copier.blend) enthält einzeln editierbare Bauteile. Der Export bündelt sie nach Material und berechnet die Kontaktabschattung für Gehäuse, Griffe und Einzüge. Das [GLB](../public/assets/models/copier.glb) hat 7.862 Dreiecke und sechs Materialien bei 330.472 Byte. Die Abmessungen von rund 1,24 × 1,39 × 0,83 m passen in den unveränderten Kollisionsbereich von 1,28 × 0,87 m. GLTFLoader prüft Bodenhöhe, Maße, Montagepunkte und die Ausrichtung der Displayfläche. Ein separater vollständiger Export mit Blender 5.3.1 reproduzierte alle 36 GLBs und das Manifest bytegleich.

Beim Offline-Test im [laufenden Spiel](copier-game.jpg) erreichte die Spielfigur den Kopierer über die Tastatur. Der Mittelpunkt stoppte bei z = 9,565 m und damit genau einen Spielerradius (30 cm) vor dem Kollisionsbereich. Die Maussteuerung erlaubte den Blick auf die Tasten in [Hoch](copier-high.jpg) und [Sparsam](copier-low.jpg).

## Funktion

- 78 Vitest-Fälle, zwei separate SDK-Prüfungen und 39 GLTFLoader-Modellprüfungen erfolgreich. Der isolierte falsche Pin und die Registry-Falle wurden abgewiesen.
- Die Halterungen aller 24 Kellerleuchten liegen an der Wand an. Ein zweiter Test entfernt die Seitenwand am Durchgang und prüft, dass dabei die zugehörige Leuchte entfällt. Der Bildvergleich zeigt den Durchgang [vorher](leuchte-vorher.jpg) und [nachher](leuchte.jpg) aus derselben Kameraposition.
- Chromium erreichte je zweimal die [Office-Ergebnisse](result-office.jpg), [Airport-Ergebnisse](result-airport.jpg) und [Tunnels-Ergebnisse](result-tunnels.jpg). Tastatur, Maus, Kartentaste, Fokusverlust, Neustart, Bestzeiten und Wechsel zwischen den Levels wurden geprüft.
- [Kameraregler und Grafik](settings.jpg) wurden über XTend verändert und nach dem Neuladen geprüft. Die Tests simulierten ein fehlendes Stuhlmodell und separat ein fehlendes Hochhauspanorama sowie ein fehlendes Flughafenpanorama. Das Spiel benannte die fehlende Datei. Nach Aufhebung der Störung ließ sich das Level über „Erneut versuchen“ laden.
- Die PWA startete in Chromium offline neu und lud alle drei Orte. Keramikbecher, Gepäckschlepper und Kondensatleitung wurden nach dem Versionswechsel offline aus dem neuen Cache geladen. Alle fünf FLAC-Dateien wurden dekodiert und auf Pegel geprüft.
- Bei einem sofortigen Levelstart während der ersten PWA-Installation lieferte WebKit gelegentlich unvollständige GLB-Daten. Das ließ sich über die Längenangabe im GLB-Header nachweisen. Der [Service Worker](../tools/sw.js) schreibt den geprüften Download jetzt nur in den Offline-Cache und umgeht dabei den HTTP-Cache. Der [WebKit-Test](../tools/webkit.mjs) prüft für jedes Level den Erststart in einem eigenen Browserkontext. In neun zusätzlichen Kaltstarts am Container waren alle 39 Modelle vollständig. Anschließend ließ sich jedes Level auch offline laden.
- Während der Aktualisierung von `f630aaa55082e54654c6` auf `6eb87339ed25b9e7272f` blieb in beiden offenen Tabs die vorherige Fassung aktiv. Die installierte neue Version wartete im Hintergrund. Nach Schließen beider Tabs und erneutem Start war nur noch der neue Cache vorhanden. Bestzeit und Einstellungen blieben erhalten. Der Cache des neuen Builds enthält 94 Dateien. Alle 93 SHA-256-Prüfsummen im Service Worker stimmen mit den ausgelieferten Dateien überein.
- Chromium prüfte Zwei-Finger-Steuerung, Karte, Pause und den Wechsel von 390 × 844 auf 844 × 390. WebKit 27.2 prüfte die drei Levelstarts, Kartentasten, Pausen und den aktiven Service Worker mit 393 × 852. Zusätzliche WebKit-Aufnahmen zeigen das Vorfeld [im Hochformat](airport-mobile.jpg) und [bei 110° Sichtfeld](airport-fov110.jpg). Das waren emulierte Touch-Fenster auf dem Mac. Eine Installation auf physischer Mobilhardware wurde nicht geprüft.

## Bildvergleich

Bei [ausgeschaltetem](light-off.jpg) und [eingeschaltetem](light-on.jpg) Deckenfeld blieben Kamera, Belichtung und direkte Ausgabe ohne Bloom identisch. Vor der Wand änderte sich der Kanalwert im Mittel um 44,99 von 255 Stufen. Hinter der Wand blieben sämtliche gemessenen Kanalwerte unverändert. Die [Messung](light.json) erfolgte vor JPEG-Kompression.

[Office in Hoch](office.jpg) · [Office in Sparsam](office-low.jpg) · [Zweiter Office-Blick](office-2.jpg) · [Airport](airport.jpg) · [Glasfront](airport-2.jpg) · [Tunnels](tunnels.jpg) · [Seitenschacht](tunnels-2.jpg) · [Rohrbögen](pump.jpg) · [Handrad](valve.jpg) · [Ausgang](exit.jpg)
