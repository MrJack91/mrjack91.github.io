---
layout: post
title: "systemd: Telegram-Nachricht, wenn ein Service fehlschlägt"
categories: linux, systemd, telegram, monitoring, ai-generated
published: true
excerpt_separator: <!--end_excerpt-->
---

Mit `OnFailure=` schickt systemd bei einem fehlgeschlagenen Service eine Telegram-Nachricht, inklusive Log als Anhang.

<!--end_excerpt-->

Repo: [MrJack91/systemd-telegram](https://github.com/MrJack91/systemd-telegram) (Fork von [lukasdietrich/systemd-telegram](https://github.com/lukasdietrich/systemd-telegram))

## Funktionsweise

* Es gibt einen Template-Service `systemd-telegram@.service`.
* Im zu überwachenden Service wird `OnFailure=systemd-telegram@%n.service` gesetzt. `%n` ist der Name des fehlgeschlagenen Service, er wird zum Instanznamen.
* Der Notifier schickt das Journal **nur dieses einen Laufs** (per `InvocationID`) als `.txt`-Anhang.
* Funktioniert als System- und als `--user`-Service.

## Installation

```bash
git clone git@github.com:MrJack91/systemd-telegram.git
cd systemd-telegram/
sudo make install     # später: sudo make update
```

Bot-Token und `chat_id` (siehe [BotFather](https://core.telegram.org/bots#6-botfather)) eintragen in:

* System: `/usr/local/etc/systemd-telegram/telegram.env`
* User: `~/.config/systemd-telegram/telegram.env`

Die `chat_id` steht in der Antwort von:

```bash
curl "https://api.telegram.org/bot<TOKEN>/getUpdates"
```

## Service überwachen

```bash
systemctl edit my-service.service
```

```ini
[Unit]
OnFailure=systemd-telegram@%n.service
```

Optional zusätzlich `OnSuccess=` (dann ohne Log).

## Test

```ini
# ~/.config/systemd/user/tg-test.service
[Unit]
Description=Telegram test
OnFailure=systemd-telegram@%n.service

[Service]
ExecStart=/bin/sh -c 'echo "hello from tg-test"; exit 1'
```

```bash
systemctl --user daemon-reload
systemctl --user start tg-test.service
```

Kommt nichts an:

```bash
journalctl --user -u systemd-telegram@tg-test.service.service -n 20
```

## Stolperstein: User-Units und Journal

Schreibt journald keine eigenen Journal-Dateien pro User (`Storage=volatile` oder `SplitMode=none`), landen die Logs der User-Units im System-Journal. Der User braucht dann die Gruppe `systemd-journal`, sonst ist der Anhang leer (`No journal entries found ...`):

```bash
sudo usermod -aG systemd-journal "$USER"   # danach neu anmelden
```

## Welche Services werden überwacht?

```bash
sudo systemctl list-dependencies --all --reverse systemd-telegram@<unit>.service.service
```

## Ergänzung: Fehler als Desktop-Benachrichtigung

Für den eigenen Desktop-Rechner gibt es den [journalctl-notifier](https://github.com/MrJack91/shell-scripts/tree/main/journalctl-notifier). Er überwacht nicht einen bestimmten Service, sondern das ganze Journal. Jede neue Meldung ab einer bestimmten Priorität erscheint per `notify-send` als Popup.

> Hinweis: Das Repo `shell-scripts` ist privat. Dieser Blog ist vor allem als Notiz für mich gedacht. Wer Zugriff möchte, meldet sich gerne via GitHub bei mir ([MrJack91](https://github.com/MrJack91)).

* Kern ist `journalctl -p ${ERROR_LEVEL} -f -n 0 -o json`. Mit `jq` werden Absender (`SYSLOG_IDENTIFIER`), Zeit und Meldung ausgelesen.
* Er läuft als User-Service mit Template `journalctl-notifier@.service`. Die Instanz wählt die Config `~/.config/journalctl-notifier/<instanz>.conf`:

```bash
# ~/.config/journalctl-notifier/local.conf
ICON="face-monkey"
URGENCY="normal"
CATEGORY="system"
EXPIRE_TIME=5000
ERROR_LEVEL=3      # 3 = err und schlimmer
```

```bash
systemctl --user enable --now journalctl-notifier@local.service
```

Kurz gesagt: **systemd-telegram** meldet einzelne Services aufs Handy, auch auf Servern. Der **journalctl-notifier** zeigt alle Fehler direkt auf dem Desktop.

> Dieser Beitrag wurde mit AI (Claude) erstellt und von mir geprüft.
