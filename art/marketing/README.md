# RESTLICHT · Marketing-Assets

## Logo aus dem Hauptmenü

Das vollständige Logo kombiniert die [goldene Bildmarke](../../public/icons/mark.svg) (`#FFBF53`) mit dem Schriftzug RESTLICHT in gebrochenem Weiß (`#F4F4EF`). Größen und Abstände entsprechen der [Desktopansicht](../../src/style.css) bei 1600 × 900 Pixeln. Beide Dateien haben einen transparenten Hintergrund. Auf dunklen Flächen ist der Schriftzug am besten lesbar.

- [SVG für Druck und Layout](RESTLICHT-Logo.svg) mit separaten Gruppen für Bildmarke und Schriftzug. Die Buchstaben aus Barlow Condensed Bold sind als Pfade enthalten.
- [PNG für Web und Präsentationen](RESTLICHT-Logo.png) mit 6000 × 900 Pixeln

## Tassenlogo

Die blaue Bildmarke besteht aus fünf mittig ausgerichteten Balken. Beide Dateien haben einen transparenten Hintergrund und zeigen die Druckfarbe vor dem Einfluss von Glasur, Licht und Kamerabelichtung.

- [SVG für Druck und Layout](RESTLICHT-Tassenlogo.svg)
- [PNG für Web und Präsentationen](RESTLICHT-Tassenlogo.png) mit 2920 × 3050 Pixeln

Die Farbe ist im sRGB-Farbraum `#355E7D`. Das Motiv im Spiel misst in der Frontalprojektion 23,36 × 24,40 mm. Der Export übernimmt die [Maße und die lineare RGB-Farbe](../../src/mug.ts) aus dem Material. Mit `node tools/mug-logo.mjs` im Projektordner werden beide Dateien neu geschrieben. Sie gehören zu den Entwicklungsdateien und liegen außerhalb des PWA-Pakets.

[Motiv auf der Tasse ansehen](../../docs/office-druck/cup-1.jpg)
