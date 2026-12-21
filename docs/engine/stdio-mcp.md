---
id: roadmap.stdio-mcp
title: Lokaler stdio-MCP-Server für die RESTLICHT-Engine
status: proposed
schema: restlicht.roadmap.v1
transport: stdio
runtime: node
language: typescript
access: read-only
protocol_reference: "2026-07-28"
---

# Lokaler stdio-MCP-Server für die RESTLICHT-Engine

**Mittelfristiger Entwurf.** RESTLICHT 0.2 liefert die Markdown-Dokumentation als Grundlage. Die hier beschriebenen Aufrufe sind ein Vorschlag für eine spätere Version. Es gibt noch keinen Serverprozess und keine MCP-Abhängigkeit im Spiel.

## Ziel und Grenzen

Ein Agent soll offline die Signatur einer Engine-Funktion finden, Beispiele lesen und prüfen können, ob ein Materialprofil gültig ist. Das Browsergame bleibt eigenständig. Der Entwicklungsrechner startet dafür einen lokalen TypeScript-Adapter unter Node.js. Die PWA, der Docker-Webserver und die Engine-Bundles laden den Adapter nie.

## Architektur

1. **Datenquelle.** Der Dokumentationsbuild `npm run docs:api` erzeugt aus den öffentlichen TypeScript-Exporten das [API-Verzeichnis](api/README.md) und die Modulreferenzen. Aus dem Frontmatter der generierten Markdown-Dateien liest der Adapter Modul-ID, Exportnamen und Dokumentversion. Die handgeschriebenen Leitfäden ergänzen die automatisch erzeugten Signaturen.
2. **Lokaler Prozess.** Ein MCP-Client startet den Adapter als Unterprozess. Der Server liest jeweils eine JSON-RPC-Nachricht pro Zeile von `stdin`. Nur MCP-Nachrichten gehen an `stdout`, Diagnosen an `stderr`. Beim Schließen der Eingabe gibt der Prozess alle Ressourcen frei. Maßgeblich ist die [offizielle stdio-Spezifikation](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio).
3. **Typisierung.** Beim Ausbau eine kompatible Version des [offiziellen TypeScript-SDKs](https://github.com/modelcontextprotocol/typescript-sdk) festschreiben und die [Versionsaushandlung](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning) durch das SDK abwickeln. Unterstützte Revisionen in der Kompatibilitätsprüfung dokumentieren.
4. **Zugriff.** Beim Start eine feste Liste freigegebener Dokumente aus dem Index aufbauen. Eingehende IDs ausschließlich gegen diese Liste auflösen. Außerhalb der Dokumentationswurzel liegende Ziele einschließlich symbolischer Links zurückweisen. Anfragen erhalten keinen Zugriff auf freie Dateipfade, Shell, Netzwerk, Zugangsdaten, Datenbanken oder Spielstände.

## Vorgeschlagene Ressourcen

Über [MCP Resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources) lassen sich mit `resources/list` verfügbare Dokumente finden und mit `resources/read` einzelne Inhalte lesen.

| URI | Medientyp | Inhalt |
| --- | --- | --- |
| `restlicht://engine/index` | `application/json` | Engine-Version, verfügbare Module und zugehörige URIs |
| `restlicht://engine/api/materials` | `text/markdown` | Exportierte Materialtypen und Signaturen |
| `restlicht://engine/guides/materials` | `text/markdown` | [Beispiele und Regeln für Oberflächen](materials.md) |

## Vorgeschlagene Werkzeuge

[Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) über `tools/list` und `tools/call` anbieten. Ein- und Ausgaben erhalten jeweils ein JSON-Schema. Die Umsetzung begrenzt Eingabegröße und Ergebnismenge und akzeptiert ausschließlich die dokumentierten Felder.

| Werkzeug | Eingabe | Ausgabe |
| --- | --- | --- |
| `lookup_export` | `module`, `symbol` als exakte Namen | Signatur, Beschreibung, URI zur vollständigen Dokumentation |
| `validate_materials` | `catalog` als JSON-Objekt | `valid` und Liste der gefundenen Probleme mit Feldpfad und Meldung |
| `check_bindings` | `module` und Liste von Exportnamen | Bekannte und fehlende Symbole im gebauten Index |

Für `validate_materials` dieselbe reine Prüffunktion `defineMaterials` wie im Spiel verwenden. Die Daten bleiben im Arbeitsspeicher. Ist eine Eingabe fachlich ungültig, erhält der Client den Prüfbericht. Ungültige MCP-Anfragen behandelt das SDK gemäß Protokoll.

## Beispielablauf

```json
{
  "name": "lookup_export",
  "arguments": { "module": "materials", "symbol": "surfaceQuery" }
}
```

Das Beispiel zeigt die Parameter eines Werkzeugaufrufs. Der Client liest anschließend die zurückgegebene Dokument-URI. Änderungen an der Anwendung trifft weiterhin der jeweilige Entwickler oder Agent über seine vorhandenen Werkzeuge.

## Abnahme vor Auslieferung

- Ein automatischer Test startet den Server als Unterprozess und liest die vollständige Ausgabe zeilenweise. Die Ausgabe enthält ausschließlich gültige MCP-Nachrichten.
- Ein Client findet `surfaceQuery`, liest die zugehörige Referenz und validiert einen gültigen und einen fehlerhaften Katalog offline.
- Ein unbekanntes Modul, ein fremder Pfad und ein ungültiges Schema ergeben einen kontrollierten Fehler. Die Datei- und Spielstanddaten bleiben unverändert.
- CI vergleicht den Index mit den tatsächlich exportierten Typen und Funktionen. Die Bundleprüfung schließt alle Servermodule und das SDK aus den Web- und Engine-Builds aus.
