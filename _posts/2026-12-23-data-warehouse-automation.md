---
layout: post
title: "Data Warehouse Automation: Der Entwickler schreibt eine View, der Rest wird generiert"
categories: data warehouse, sap hana, python, prefect, sql, docker, monitoring, ai-generated
published: true
excerpt_separator: <!--end_excerpt-->
---

Wie ein Data Warehouse auf SAP HANA fast vollständig automatisiert läuft: Code-Generator, Deployment aus Git, dynamische Orchestrierung mit Prefect, Audit und Monitoring. Alles mit Python, SQL und Open Source rundherum.

<!--end_excerpt-->

> Hinweis: Beschrieben sind nur Konzepte und Learnings aus einem früheren Projekt. Der Code ist nicht öffentlich, alle Beispiele sind für diesen Beitrag neu geschrieben und vereinfacht.

## Die Idee

In einem Data Warehouse ist fast alles Wiederholung: laden, Nulls behandeln, historisieren, prüfen, berechtigen, deployen. Individuell ist nur die Business-Logik.

Also schreibt der Entwickler genau diese, als **eine SQL-View pro Entität**. Alles andere ergibt sich aus Namenskonventionen, Metadaten und etwas Konfiguration.

```
Quellen ──► Landing Zone ──► Transformation ──► Dimensionen / Fakten ──► Data Marts
            (1:1-Kopie)      (SQL-Views)        (historisiert)

Generator      erzeugt Views, Tabellen und Lade-Prozeduren
Deployment     DB ⇄ Git, DEV → TEST → PROD
Orchestrierung Prefect, Reihenfolge zur Laufzeit berechnet
Betrieb        Audit, Dashboard, Monitoring, Status-Mail
```

## 1. Generator: SQL, das SQL schreibt

Ein Python-CLI liest die Struktur der Zieltabelle aus den Systemtabellen und erzeugt daraus:

* eine **Zwischen-View** mit einheitlichem Null-Handling: leere Strings werden `null`, Pflichtfelder erhalten Defaults (`-1`, `n.a.`, `1900-01-01`, `9999-12-31`)
* die **Staging-Tabelle** und die **Zugriffs-Views** inkl. Grants
* pro Entität eine **SQLScript-Library** mit der ganzen Ladelogik, inkl. Logging und Laufzeit pro Schritt

Für Dimensionen ist das eine **SCD Type 2**-Historisierung: Änderungen erkennen, alte Version abschliessen, neue einfügen, Löschungen markieren. Fakten werden komplett oder als Delta geladen.

Kommt ein Fakt vor seiner Dimension an, wird ein Platzhalter angelegt (**Early Arriving**) und später mit den echten Daten ergänzt. So gehen Joins nie ins Leere.

> Der grösste Gewinn: Ein Fehler in der Ladelogik wird einmal im Generator behoben, neu generiert, und ist überall weg.

## 2. Deployment: Die Datenbank gehört ins Git

Entwickelt wird direkt auf der DEV-Datenbank. Das Tool holt den Stand ins Git und bringt ihn auf die nächste Umgebung:

* **commit:** liest alle DDLs parallel aus der DB und schreibt sie als Dateien ins Repo, inkl. Kommentaren, Annotationen und Konfigurationsdaten
* **deploy:** vergleicht Branch und Ziel-DB und erzeugt nur das nötige Delta-Script
* **clone:** kopiert PROD auf eine tiefere Umgebung und deployt danach den passenden Branch
* **remote-source-diff:** vergleicht die Verbindungen zu den Quellsystemen zwischen den Umgebungen

Heikel sind Tabellen. Views kann man jederzeit neu erstellen, eine historisierte Dimension nicht. Darum entscheidet das Tool pro Objekt:

| Objekt | Änderung automatisch? |
| :--- | :--- |
| View, Prozedur, Library | ja, neu erstellen |
| Tabelle, voll neu ladbar | ja, drop & create |
| Tabelle mit Delta-Load | nein, Migrationsscript |
| Historisierte Dimension | nein, Migrationsscript |

Zusätzlich schreibt ein systemd-Timer den DEV-Stand **alle 30 Minuten** in ein separates Repo. So geht auf DEV kaum etwas verloren, auch wenn jemand das Committen vergisst.

## 3. Orchestrierung: Der Graph entsteht zur Laufzeit

[Prefect 3](https://docs.prefect.io/) läuft self-hosted, aber es gibt **keine hartcodierte Pipeline**. Ein Coordinator baut sie bei jedem Lauf neu:

1. Entitäten aus Metadaten und Namenskonvention ermitteln
2. Abhängigkeiten aus der DB lesen: `sys.object_dependencies` weiss bereits, welche View welche Tabelle braucht
3. topologisch sortieren, Zyklen melden
4. Tasks in Phasen starten: Extract → Transform & Load → Data Marts → Audit

Eine neue View wird damit beim nächsten Lauf automatisch geladen, am richtigen Ort.

Schema und Entitäten lassen sich beim Start frei wählen:

```
*                                      # alles
sales: *; core: dim_customer, dim_date # ein Schema ganz, eines teilweise
```

Ausnahmen stehen als TOML direkt in der Datenbank. Dank Override pro Umgebung kann überall dieselbe Konfiguration deployt werden:

```toml
[schedule]
start_after = "02:00"      # source system runs its own batch first

[_override.dev.schedule]
start_after = "04:00"
```

### Was sich im Alltag bewährt hat

* **Repair Run:** lädt nur, was im letzten Lauf fehlgeschlagen ist.
* **Limits pro Tag:** Prefect begrenzt parallele Tasks pro Quell-Agent. Der Coordinator reicht erst nach, wenn wieder Kapazität frei ist.
* **Readiness-Check:** Ein SQL prüft zuerst, ob die Quelle überhaupt frische Daten hat. Sonst lädt man fehlerfrei die Daten von gestern.
* **Maximales Alter:** Sind die Basisdaten zu alt, wird nicht darauf aufgebaut.
* **Dry Run:** der ganze Ablauf ohne Datenbewegung.

## 4. Quellen anbinden

Der Standardweg ist **SAP HANA Smart Data Integration**: Ein Agent (DPAgent) verbindet Oracle, SQL Server, PostgreSQL, MySQL/MariaDB und andere als virtuelle Tabellen. Der Import ist dann nur noch ein `insert into … select`, ohne Zwischenstation. Dazu kommen Importer für Dateien, LDAP und Quellen ohne brauchbaren Adapter, direkt in Python.

* **Delta-Load mit Delete Detection:** Gelöschte Datensätze findet kein Änderungsdatum, nur ein Abgleich der Primary Keys.
* **Initial Load in Batches:** Grosse Tabellen werden zum Beispiel in Jahresscheiben zerlegt und parallel geladen.
* **Schema-Änderungen:** Neue, fehlende oder geänderte Spalten der Quelle werden erkannt und angezeigt.
* **Hierarchien** werden generisch flachgeklopft, horizontal und vertikal. Reines SQL brauchte dabei deutlich weniger Memory als die eingebauten Hierarchie-Funktionen von HANA.

### Stolpersteine

* PostgreSQL über JDBC holt per Default das ganze Resultat ins Memory. `defaultRowFetchSize` setzen, sonst stirbt der Agent.
* Den Agent mit `-Duser.timezone=UTC` betreiben, sonst gibt es Überraschungen bei der Zeitumstellung.
* `NCLOB` früh in `NVARCHAR` casten. Joins und Sortierungen gehen damit nicht.
* Endbenutzer nie auf virtuelle Tabellen berechtigen, sonst laufen ihre Abfragen direkt auf dem Quellsystem.

## 5. Vertrauen: Audit statt Hoffnung

„Der Load ist grün“ heisst nicht „die Daten stimmen“. Nach jedem Lauf wird geprüft:

* **Anzahl:** erwartete gegen verarbeitete Zeilen
* **Historie:** keine Lücken, keine Überlappungen, genau eine aktuelle Version pro Business Key, die ganze Zeitachse abgedeckt
* **Verlauf:** neue, geänderte und gelöschte Objekte pro Lauf als Zeitreihe, damit Ausreisser auffallen

Und wenn doch etwas Falsches historisiert wurde: Ein Tool dreht einen einzelnen Lauf zurück. Es arbeitet auf einer **Kopie** der Dimension, repariert die Gültigkeiten, entfernt Duplikate und validiert nach jedem Schritt. Getauscht wird erst am Schluss, von Hand.

## 6. Betrieb: Sehen, was läuft

Ein Dashboard mit [Dash/Plotly](https://dash.plotly.com/) zeigt alles auf einen Blick:

* Status pro Schema und Umgebung, fehlgeschlagene Entitäten mit direktem **Repair-Link**
* Timeline jedes Laufs: Was blockiert, was dauert, was wartet?
* Auslastung und Memory der Agents
* teure Statements und Out-of-Memory-Events auf HANA, pro Team

Am Ende jedes Laufs geht eine **Status-Mail** mit Fehlern und Warnungen raus. Stürzt der Flow so früh ab, dass er selbst keine Mail mehr senden kann, übernimmt eine Prefect Automation. [Monit](https://mmonit.com/monit/) überwacht Services, Worker, Backups und Verbindungen.

## 7. Plattform: Alles in Containern

* **Prefect** mit PostgreSQL, Redis und nginx via Docker Compose
* **GitLab CI** lintet und baut das Image, jeder Lauf startet in einem eigenen Container
* **Work Pool pro Umgebung:** DEV, TEST und PROD sind sauber getrennt
* **[pixi](https://pixi.sh/)** mit Lockfile: gleiche Python-Umgebung auf Windows, Linux und im Image
* **systemd User-Services** mit Timern für alles Kleine, ohne root
* **Backup inkl. Restore-Test:** Das Script stellt das Backup in einem isolierten Container wieder her
* **HANA Express und DPAgent in Docker** zum gefahrlosen Ausprobieren von Adaptern, basierend auf [entmike/hana-dpagent](https://github.com/entmike/hana-dpagent)

## Learnings

1. **Konvention schlägt Konfiguration.** Ein guter Name ersetzt zehn Zeilen YAML.
2. **Die Datenbank kennt die Abhängigkeiten schon.** Wer sie nochmals von Hand pflegt, pflegt sie falsch.
3. **Generierter Code muss lesbar sein.** Im Fehlerfall debuggt man das SQL, nicht den Generator.
4. **Reparieren ist wichtiger als nie scheitern.** Quellen fallen aus. Entscheidend ist, wie schnell man wieder sauber ist.
5. **Der Orchestrator ist austauschbar, die Metadaten nicht.** Status und Logs liegen auch in der eigenen DB. Das macht einen Wechsel viel einfacher.
6. **Schutz vor sich selbst einbauen.** PROD lässt sich nicht überschreiben, leere Filter laden nichts, heikle Tabellen werden nie automatisch ersetzt.

## Würde ich es wieder so bauen?

Das Prinzip ja: eine View schreiben, den Rest ableiten. Die Datenbank darunter würde ich aber anders wählen.

Hier lief alles direkt auf der Zielplattform: Landing Zone, Transformation, Historisierung. Damit hängt die ganze Pipeline an deren SQL-Dialekt, Adaptern, Lizenzen und Berechtigungen. Heute würde ich das **komplette DWH in einer Open-Source-Datenbank bauen** (z. B. PostgreSQL) und erst das fertige Resultat in die Ziel-DB laden:

```
damals:  Quellen ──► [ Landing Zone ► Transformation ► DWH ► Data Marts ]
                                      Ziel-DB

heute:   Quellen ──► [ Landing Zone ► Transformation ► DWH ► Data Marts ] ──► Ziel-DB
                               Open-Source-DB                               (nur Ausgabe)
```

* **Die Technologie passt zur Pipeline**, nicht umgekehrt. Ich wähle, was für Laden und Historisieren am besten geeignet ist.
* **Unabhängig von der Umgebung:** Wechselt die Ziel-DB, ändert nur der letzte Schritt.
* **Überall lauffähig:** Das ganze DWH startet als Container, lokal, in der CI und auf dem Server.
* **Die Ziel-DB wird entlastet:** Sie liefert nur noch aus und muss nicht mehr rechnen.

Der Preis dafür ist eine zweite Datenbank im Betrieb und ein zusätzlicher Ladeschritt am Ende. Das nehme ich für die Unabhängigkeit gerne in Kauf.

> Dieser Beitrag wurde mit AI (Claude) erstellt und von mir geprüft.
