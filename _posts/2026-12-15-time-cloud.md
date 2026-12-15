---
layout: post
title: "time-cloud: Zeiterfassung im Browser, local-first mit optionalem Cloud-Sync"
categories: zeiterfassung, pwa, javascript, local-first, pocketbase, turso, sqlite, ai-generated
# meta: "Springfield"
# modified_date: 2016-05-27
published: true
excerpt_separator: <!--end_excerpt-->
---

[time-cloud.msh.li](https://time-cloud.msh.li/) ist eine schlanke Zeiterfassung, die komplett im Browser läuft: kein Build, keine Abhängigkeiten, keine Pflicht zum Server. Wer will, synchronisiert die Daten über eine eigene Datenbank (PocketBase, Turso oder Cloudflare D1) zwischen mehreren Geräten.

<!--end_excerpt-->

Repo: [MrJack91/time](https://github.com/MrJack91/time)

> Hinweis: Das Repo ist privat. Dieser Blog ist vor allem als Notiz für mich gedacht. Wer Zugriff möchte, meldet sich gerne via GitHub bei mir ([MrJack91](https://github.com/MrJack91)).

## Warum noch eine Zeiterfassung?

Die meisten Tools sind entweder zu schwerfällig (Login, Teams, Abo) oder zu simpel (kein sauberer Report). Ich wollte etwas, das:

* sofort startet, auch offline,
* mit der Tastatur schnell bedienbar ist,
* die Daten bei mir behält,
* und trotzdem auf Laptop und Handy denselben Stand zeigt.

Das Ergebnis ist eine einzige `index.html` mit etwas Vanilla-JavaScript (`app.js`, `cloud.js`) und CSS, insgesamt rund 3000 Zeilen.

## Erfassen

Erfasst wird in der Hierarchie **Kunde → Projekt → Task → Bemerkung**.

* **Autocomplete** für alle Felder, zuletzt Verwendetes zuerst. Unbekannter Text legt mit „Neu: …“ direkt einen neuen Eintrag an.
* Ist weder Kunde noch Projekt gesetzt, kann man direkt den Task suchen: Kunde und Projekt werden ergänzt.
* **Start / Stopp:** Die Startzeit ist schon vor dem Start vorbelegt (jetzt, auf 5 Minuten abgerundet, oder lückenlos an den letzten Eintrag anschliessend).
* **Nächster Eintrag** (`Enter` / `Ctrl+Enter`) stoppt den laufenden Timer und startet direkt den nächsten.
* **Startzeit in der Zukunft:** Um :28 schon auf :30 stellen, der Timer zeigt bis dahin „ab …“.
* **Manuell erfassen** mit Von/Bis oder Dauer (`1:30`, `1.5`, `45m`).
* In der **Tagesliste** lassen sich Von/Bis direkt anklicken und ändern. Überschneidungen werden erkannt und der Nachbar auf Wunsch gekürzt, Lücken lassen sich per Klick füllen. Löschen geht ohne Rückfrage, dafür mit „Rückgängig“.

## Report

Tag, ISO-Woche, Monat oder freier Zeitraum, mit `‹ ›` blättern. Drill-Down über **Kunde → Projekt → Task → Bemerkung → Einzeleinträge**, jeweils mit `h:mm`, Dezimalstunden und Anteil. Der Zeitraum lässt sich als CSV (`;`-getrennt, Excel-tauglich) exportieren.

## Local-first

Alle Daten liegen im `localStorage` des Browsers. Die App funktioniert auch per Doppelklick auf `index.html` (`file://`).

Über `https://` ausgeliefert ist sie eine **PWA**: installierbar auf Desktop und Handy (Android: *App installieren*, iOS: *Zum Home-Bildschirm*) und dank Service Worker auch offline nutzbar. Cloud-Anfragen fängt der Service Worker bewusst nicht ab.

> Achtung iOS: Die installierte App hat einen eigenen Speicher, getrennt von Safari. Daten per Sync oder Export/Import übernehmen.

## Sync-Varianten

| Variante | Wie | Geeignet für |
| :--- | :--- | :--- |
| **Export / Import** | JSON-Backup, Import mit *Zusammenführen* oder *Ersetzen* | Backup, Umzug |
| **Datei-Sync** | JSON-Datei in OneDrive / Dropbox / Netzlaufwerk (File System Access API) | Chrome/Edge Desktop, ohne Server |
| **PocketBase** | Self-hosted, Login mit E-Mail/Passwort, Realtime | Eigener Server, alle Geräte |
| **Turso** | HTTP-Pipeline direkt aus dem Browser (URL + Token) | Ohne eigenen Server |
| **Cloudflare D1** | Über einen kleinen Worker | Ohne eigenen Server |

Die Provider stecken hinter einer gemeinsamen Schnittstelle in `cloud.js`; die App selbst kennt keine Details:

```js
// Each provider implements the same interface
connect(cfg)                    // check connection, create tables / log in
sync(cfg, { cursor, push })     // pull changes since cursor, upsert pushed records
subscribe?(cfg, onChange)       // optional live updates (PocketBase realtime)
```

### Wie der Abgleich funktioniert

* Die App arbeitet **immer lokal**. Änderungen gehen ~1 s später raus, Änderungen anderer Geräte werden alle 30 s (bei sichtbarer Seite), beim Zurückkehren in den Tab und bei wieder verfügbarem Netz geholt. PocketBase meldet sie live.
* **IDs werden im Browser erzeugt** (15 Zeichen `[a-z0-9]`), dadurch sind Upserts idempotent.
* **Konflikte:** pro Datensatz gewinnt das neuere `updatedAt` (Last-Write-Wins, massgebend ist die Uhr der Geräte).
* **Löschen** wird als `archived = true` übertragen (Tombstone), damit ein gelöschter Eintrag nicht vom anderen Gerät wieder auftaucht.
* Doppelt angelegte, gleichnamige Stammdaten werden zusammengelegt.

Für Turso gibt es zusätzlich eine **Nutzungsstatistik** (Rows read/written, Storage) mit Hochrechnung aufs Monatsende. Weil `api.turso.tech` keine CORS-Header sendet, läuft das über einen kleinen Proxy (nginx oder Cloudflare Worker).

## PocketBase selbst hosten

Für PocketBase liegt ein fertiges Docker-Setup bei, lokal und produktiv mit demselben Image:

* Collections, Regeln und Indizes kommen per Migration (`pb_migrations/`), kein manueller Import im Admin-UI.
* Ein Hook richtet beim Start Batch-API, Rate Limits, tägliches Backup sowie Superuser und App-Benutzer aus der `.env` ein.
* HTTPS via Caddy (Let's Encrypt) im Compose-Profil `prod`.

```bash
cd pocketbase
cp .env.example .env          # adjust e-mails / passwords
docker compose up -d --build
```

Für die lokale Entwicklung startet `./dev.sh` PocketBase im Docker und liefert die App unter `http://127.0.0.1:8000` aus.

> Eine per `https://` ausgelieferte App darf keinen `http://`-Server ansprechen (Mixed Content). Zum lokalen Testen also auch die App per `http://` öffnen.

## Deployment

Die App ist statisch, das Deployment entsprechend simpel:

```bash
rsync -avmc --delete --delete-excluded \
  --chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r \
  --filter='merge .rsyncignore' \
  ./ /var/www/time-cloud.msh.li/
```

## Tests

Ohne Abhängigkeiten, nur Node.js ≥ 22.5 (`node:sqlite`):

```bash
npm test              # all tests
npm test -- sql       # only tests whose file name contains "sql"
```

Getestet werden die Turso- und D1-Provider gegen echtes SQLite, PocketBase gegen eine echte Instanz (inkl. Realtime) und End-to-End zwei Browser-Profile mit Playwright, die sich gegenseitig synchronisieren.

## Entstehung

Das Projekt ist innerhalb von rund zwei Wochen entstanden, zum grössten Teil zusammen mit Claude Code, mit dem in [diesem Beitrag]({% post_url 2026-11-23-ai-cli-workflow %}) beschriebenen Workflow. Gerade beim Sync (Tombstones, Konflikte, mehrere Provider) haben sich die automatisierten Tests mit echten Datenbanken und zwei Browsern bezahlt gemacht.

> Dieser Beitrag wurde mit AI (Claude) erstellt und von mir geprüft.
