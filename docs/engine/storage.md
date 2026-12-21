---
title: "Aurora Borealis – Speichern und Datenübertragung"
module: "@engine/storage"
schema: restlicht.guide.v1
version: "0.2.0"
id: engine.storage
status: implemented
source: engine/storage/index.ts
release: "0.2"
entry: "engine/storage/index.ts"
language: "de"
runtime: ["web", "host"]
wire_format: "restlicht-engine-save"
format_version: 1
example_game: "restlicht"
example_schema: 1
test: ["npx vitest run tests/storage.test.ts", "npm run test:storage"]
---

# Speichern und Datenübertragung

Ein Spiel verwendet `GameStorage` für Einstellungen, Rekorde oder eigene Spielstände. Der Browser speichert über `IndexedDBStore`. Ein Desktop-Host kann exakt dieselben Aufträge übernehmen. Die Zeitmessung und der Renderloop lesen nur den Sitzungsstand. Die Speicherverwaltung ist ein optionaler Einstieg der Engine und kennt weder Spielkarten noch Three.js oder XTend.

## Einbindung

Der öffentliche Einstieg ist `@engine/storage`, im gebauten ESM-Paket `dist-engine/storage/index.js`. Das folgende Beispiel legt eine Bestzeit je Profil und Karte an.

```ts
import { DatabaseManager, GameStorage, IndexedDBStore } from '@engine/storage'

const db = new DatabaseManager(new IndexedDBStore(), 'mein-spiel', 'profil-1')
const best = db.register({
  name: 'best:course-a:3',
  schema: 1,
  policy: 'minimum',
  accepts: (x: unknown): x is number =>
    typeof x === 'number' && Number.isFinite(x) && x > 0,
})
const storage = new GameStorage(db)
const before = await storage.load(best)
const result = await storage.save(best, 48_000)
console.log(before, result.value, result.changed, result.version)
db.close()
```

Bei gleichzeitig gemeldeten 48 und 52 Sekunden bleibt der Wert 48 000 erhalten. Die Antwort gilt erst nach erfolgreichem Abschluss der gesamten Transaktion. Die Oberfläche darf einen neuen Rekord anhand von `result.changed` anzeigen.

## Zuständigkeiten und öffentliche Typen

| Export | Aufgabe |
| --- | --- |
| `GameStorage` | Öffentliche Methoden für das Spiel, Ergebnisprüfung und Schutz vor unbestätigten Wiederholungen |
| `StorageKey<T>` | Registrierte Definition eines Schlüssels mit `name`, `schema`, `accepts`, `policy` und optional `initial` und `migrate` |
| `DatabaseManager` | Registriert Schlüssel, trennt Spiel und Profil, wendet Schreibregeln und Migrationen innerhalb einer Transaktion an |
| `StoragePort` | Austauschbare Schnittstelle `execute(commands)` für lokale Aufrufe oder einen vertrauenswürdigen Host |
| `StorageCommand` | Serialisierbarer Auftrag mit Schlüsselname und Operation, bei Schreibvorgängen mit Wert und optionaler erwarteter Version |
| `StorageChange<T>` | `previous` und `value`, Schreibzähler `version` und Änderungsindikator `changed` |
| `TransactionStore` | Hostseitiger Vertrag `run(keys, write, update)` für einen konsistenten Lesevorgang oder eine atomare Änderung |
| `StoredValue` | Persistenter Datensatz aus `schema`, `version` und `value` |
| `IndexedDBStore` | Browseradapter. Standarddatenbank `restlicht-engine` und Objektspeicher `entries`. Die Verbindung öffnet bei der ersten Anfrage. |
| `MemoryStore` | Speicher für Tests und kurzlebige Sitzungen. Werte bleiben bis zum Freigeben dieser Instanz erhalten. |
| `StorageFault` und `StorageCode` | Gemeinsame Fehler mit maschinenlesbarem Feld `code` |
| `SaveFormat<T>` | Spielkennung, Schema, Bytegrenze, Prüffunktion und optionale Dateimigration |
| `encodeSave` und `decodeSave` | Erzeugen und prüfen den UTF-8-JSON-Rahmen. Beide Funktionen arbeiten ausschließlich im Arbeitsspeicher. |

Quellen für die Implementierung sind [stm.ts](../../engine/storage/stm.ts), [dbm.ts](../../engine/storage/dbm.ts) und [transfer.ts](../../engine/storage/transfer.ts).

## API und Konfliktregeln

Der Host erstellt `new DatabaseManager(store, gameId, profile)`. Ohne Profil gilt `default`. `register(definition)` gibt den typisierten Schlüssel zurück. Doppelte Namen, ein leeres Namensfeld oder eine ungültige Schemaversion führen zu `invalid`. Definiere die Schlüssel einmal beim Laden eines geprüften Katalogs.

| Methode von `GameStorage` | Ergebnis und Verhalten |
| --- | --- |
| `load(key)` | Liefert den geprüften Wert oder `null` für einen fehlenden Eintrag. |
| `read(key)` | Gibt zusätzlich den Versionszähler des Eintrags zurück. Bei fehlendem Eintrag gilt Version 0. |
| `save(key, value, expectedVersion?)` | Schreibt gemäß Schlüsselregel. Eine falsche erwartete Version verwirft den gesamten Auftrag mit `conflict`. |
| `patch(key, fields, expectedVersion?)` | Übernimmt einzelne Felder eines flachen Objekts. Der Host prüft den vollständig zusammengeführten Datensatz. |
| `seed(key, value)` | Initialisiert ausschließlich fehlende Daten, beispielsweise beim ersten Start nach einem Versionswechsel. |
| `transaction(commands)` | Sendet die gesamte Liste an den Host. Jeder Schlüssel darf nur einmal vorkommen. Die Antworten folgen der Eingabereihenfolge. |

Die Regel `replace` erlaubt den vollständigen Austausch eines geprüften Werts, optional mit Versionsvergleich. `minimum` hält die kleinste gültige Zahl. `patch` erlaubt zusätzlich partielle Objektänderungen. Bei einem fehlenden Objekt kann `initial` eine Ausgangsstruktur bereitstellen. `save` und `seed` schreiben vollständige Datensätze, `patch` ersetzt nur Felder der obersten Ebene.

```ts
const controls = db.register({
  name: 'controls',
  schema: 1,
  policy: 'patch',
  initial: { sensitivity: 1, invertY: false },
  accepts: (v: unknown): v is { sensitivity: number; invertY: boolean } =>
    typeof v === 'object' && v !== null &&
    'sensitivity' in v && typeof v.sensitivity === 'number' &&
    Number.isFinite(v.sensitivity) && v.sensitivity > 0 &&
    'invertY' in v && typeof v.invertY === 'boolean',
})
await storage.patch(controls, { sensitivity: 1.25 })
const current = await storage.read(controls)
await storage.transaction([
  { op: 'save', key: best.name, value: 47_500 },
  { op: 'patch', key: controls.name, value: { invertY: true }, expectedVersion: current.version },
])
```

Ein Schreibkonflikt bei `controls` verwirft auch die Rekordänderung. Bei getrennten Änderungen an Sichtfeld und Schrittbewegung genügt je ein `patch` ohne Versionsbedingung. Die jeweils andere Änderung bleibt erhalten. Unabhängige Lesevorgänge dürfen gleichzeitig laufen. Für überlappende Schreibvorgänge gilt die Transaktionssteuerung des jeweiligen Speichers, auch bei mehreren Browserfenstern.

## Migration und Fehler

Ein gespeichertes Objekt hat einen eigenen Schreibzähler und eine Schemaversion. Die Kartenrevision gehört zum Spielschlüssel. Die Versionsnummer der Engine beeinflusst keinen dieser Werte. Bei einem älteren Schema erhält `migrate(value, fromSchema)` den alten Inhalt und muss die aktuelle Form liefern. Die Engine prüft das Ergebnis über `accepts`. Der reine Lesevorgang lässt das Original unverändert. Die aktualisierte Form wird bei einer erfolgreichen Änderung gespeichert.

| Fehlercode | Reaktion |
| --- | --- |
| `invalid` | Schlüssel, Befehl, Dateiformat oder Werte korrigieren. |
| `corrupt` | Bestehende Daten unverändert lassen. Prüfer oder Migration kontrollieren. |
| `newer` | Eine Spielversion mit Unterstützung für das neuere Schema verwenden. |
| `foreign` | Eine Datei für das aktuell geöffnete Spiel wählen. |
| `too-large` | Die konfigurierte Bytegrenze vor dem Einlesen prüfen. |
| `conflict` | Aktuellen Stand neu laden und vor dem Überschreiben nochmals bestätigen. |
| `quota`, `unavailable` | Fehlende Dauerhaftigkeit anzeigen. Die Sitzung kann im Arbeitsspeicher fortgesetzt werden. |
| `uncertain` | Der Host konnte den Schreibstatus nicht bestätigen. Vor einem weiteren Schreibversuch betroffene Schlüssel neu lesen und das Ergebnis abgleichen. |

Beim Herunterfahren zunächst ausstehende Bestätigungen verarbeiten und dann `db.close()` aufrufen. Eine verspätete Antwort für einen alten Lauf darf dessen Ergebnis bestätigen, aber keine neue Szene umschalten.

## Dateiformat und Beispiel

Ein Export enthält nur die freigegebenen Nutzdaten des Spiels. Die Prüffunktion gehört zur Anwendung. Der Wrapper enthält keine Plattformpfade, Zugangsdaten, Modellinhalte oder internen Schreibzähler.

```json
{
  "format": "restlicht-engine-save",
  "formatVersion": 1,
  "gameId": "restlicht",
  "schemaVersion": 1,
  "data": {
    "settings": { "fov": 82 },
    "bestTimes": [
      { "type": "campaign", "levelId": "office-01", "revision": "6a6bdda249472b32", "timeMs": 48000 },
      { "type": "classic", "levelId": "office", "seed": 2117, "version": 2, "timeMs": 13950 }
    ]
  }
}
```

`encodeSave(codec, data)` liefert ein `Uint8Array`. `decodeSave(codec, bytes)` prüft die Bytegrenze, UTF-8, gültiges JSON, Format und Spielkennung, anschließend Migration und Schema der Nutzdaten. `fileFormat` in [src/storage.ts](../../src/storage.ts) begrenzt RESTLICHT-Dateien auf 1 MiB. Pro Kartenversion ist ein positiver endlicher Zahlenwert in Millisekunden erlaubt. In einer Datei dürfen keine doppelten Kartenschlüssel vorkommen.

**Bedienung.** Unter Einstellungen → Spieldaten → Daten exportieren erzeugt die PWA `restlicht.json`. Der Export wartet ausstehende Aufträge ab und liest die bestätigten Werte in einer Transaktion. Unter Daten importieren zeigt das Spiel vor Änderungen eine Vorschau. Die schnellste gültige Zeit je Version bleibt erhalten. Einstellungen des Zielgeräts bleiben aktiv, bis die Person vor dem Import „Einstellungen übernehmen“ einschaltet. Nach zwischenzeitlichen Änderungen an den Einstellungen fordert das Spiel eine neue Bestätigung an.

**Umfang.** Das Spiel berechnet den Kampagnenfortschritt aus den gespeicherten Zeiten. Laufende Partien sind flüchtig. Ein Transfer kann zwischen kompatiblen Installationen auch offline stattfinden. Er synchronisiert keine Geräte automatisch.

## Host-Anbindung

Der Renderer erhält einen `StoragePort`. Für Electron kann eine Preload-Funktion eine geprüfte Anfrage an den Hauptprozess weiterreichen. In CEF kann der Message Router denselben Auftrag transportieren. Der Host prüft Absender, Profil und erlaubte Schlüssel. Er allein führt `DatabaseManager.execute` aus und gibt erst nach Commit Erfolg zurück. Eine spätere Server-API kann dieselbe Semantik mit PostgreSQL umsetzen.

Für einen neuen Backend-Adapter implementiere `TransactionStore.run`. Die Methode liest die angeforderten Schlüssel in der übergebenen Reihenfolge in einer Transaktion. Sie ruft die synchrone Funktion `update` mit diesen Datensätzen auf. An jeder Stelle bedeutet `undefined` im Ergebnis, diese Zeile unverändert zu lassen. Schlägt die Prüfung oder das Schreiben einer Zeile fehl, muss der gesamte Auftrag zurückgerollt werden. Der Callback bleibt auf dem Host. Über Prozessgrenzen gehen ausschließlich die serialisierbaren Aufträge und Ergebnisse.

## Tests

- [Unit-Tests](../../tests/storage.test.ts) testen Profiltrennung, konkurrierende Aktualisierungen, Migrationen, Verbindungsabbruch und eine simulierte Desktop-Brücke mit JSON-Nachrichten.
- [Browserprüfung](../../tools/engine/storage.mjs) testet zwei Tabs mit echter IndexedDB, abgebrochene Vorschauen und Export/Import zwischen getrennten Browserprofilen. Ohne `GAME_URL` startet der Test einen Vite-Server. Mit `GAME_URL` erwartet er die gebaute PWA samt Service Worker.

```sh
npx vitest run tests/storage.test.ts
npm run test:storage
GAME_URL=http://127.0.0.1:4173/ npm run test:storage
```
