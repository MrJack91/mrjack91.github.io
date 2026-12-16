---
layout: post
title: "Tastatur: Handgelenk schonen mit einem CapsLock-Layer"
categories: keyboard, ergonomie, autohotkey, kanata, karabiner, windows, linux, mac, vim, ai-generated
published: true
excerpt_separator: <!--end_excerpt-->
---

Schmerzen am rechten Handgelenk aussen (Seite des kleinen Fingers)? Ein CapsLock-Layer holt Backspace, Enter und die Pfeiltasten auf die Grundreihe. Gleich auf Windows (AutoHotkey oder Kanata), Linux (Kanata) und macOS (Karabiner).

<!--end_excerpt-->

↪ [Interaktive Tastaturbelegung öffnen]({{ '/assets/single_pages/posts/2026-12-14-keyboard-handgelenk/' | relative_url }})

Die interaktive Seite zeigt jede Taste pro Ebene und System, die Neuerungen in v8, einen Vergleich der Layer-Varianten und die Unterschiede zwischen Windows, Linux und macOS.

## Problem

Der rechte kleine Finger macht auf der Tastatur viel Arbeit: Backspace, Enter, Pfeiltasten, Home/End, PgUp/PgDn und auf dem CH-Layout auch `[ ] { }` (AltGr + ü / ¨ / ä / $). Bei jedem dieser Griffe knickt das Handgelenk nach aussen ab.

## Idee

CapsLock wird zur Taste mit zwei Rollen:

* **Kurz tippen** (< 250 ms): Backspace
* **Halten**: Navigations-Layer im Vim-Stil

Der Layer ist ein Hold-Layer und kein Modus wie in Vim. Jeder Zustand beendet sich von selbst, damit nichts mit Vim oder dem Terminal auseinanderläuft.

Die physischen Tasten (Pfeile, Home, End, PgUp, PgDn, Backspace, Enter) sind auf allen Systemen **deaktiviert**. Das ist anfangs mühsam, erzwingt aber das Umlernen.

## Neu in v8

* **Caps + F = Visual:** F antippen, danach markieren H J K L, W B, U I, O Z und G (senden zusätzlich Shift). Endet beim Loslassen von Caps.
* **Caps + C = Lock:** Der Layer bleibt aktiv, Caps darf los. Aus mit Caps-Tippen, Esc oder nach 5 s ohne Nav-Taste. AHK zeigt dazu den Tooltip „NAV LOCK“.
* **Caps + E = Shift + End:** E war doppelt mit W belegt und markiert jetzt bis Zeilenende. Gegenstück: Caps + S = Shift + Home.
* **Caps + Y = Undo:** Ctrl + Z mit einer Hand (Z liegt auf QWERTZ rechts oben).

Weniger gleichzeitig gehaltene Tasten, z. B.:

| Aktion | v7 | v8 |
|---|---|---|
| Bis Zeilenende markieren | Shift + Caps + I | Caps + E |
| Zeichen markieren | Shift + Caps + L | Caps + F (antippen), L |
| 20 Zeilen runter markieren | Shift + Caps + J ×20 | Caps + C, F, dann nur J ×20 |

## Belegung (Caps gehalten)

| Taste | Wirkung |
|---|---|
| Caps (tippen) | Backspace |
| Caps + H / J / K / L | Pfeile ← ↓ ↑ → |
| Caps + W / B | Wort vor / Wort zurück |
| Caps + U / I | Home / End |
| Caps + O / Z | PgUp / PgDn |
| Caps + G / GG | Dateiende / Dateianfang |
| Caps + S / E | Bis Zeilenanfang / -ende markieren |
| Caps + 7 / 8 | Wort rückwärts / vorwärts markieren |
| Caps + F | Visual (Markier-Modus) |
| Caps + C | Lock |
| Caps + Space / R | Enter |
| Caps + T / RAlt | Shift + Enter |
| Caps + V | Ctrl + Enter |
| Caps + X | Delete |
| Caps + A | Wort rückwärts löschen (Ctrl + Backspace) |
| Caps + D… | Operator: `dd` Zeile, `dw` Wort vorwärts, `de` bis Zeilenende löschen |
| Caps + Y | Undo |
| Caps + N / M / , | Fenster links / rechts / maximieren |
| Caps + Q | CapsLock ein/aus |

`Caps + LAlt` ist deaktiviert, um den linken Daumen zu entlasten.

Auf macOS werden die passenden Kombinationen gesendet (z. B. `Opt+→` statt `Ctrl+→`, `Cmd+Z` statt `Ctrl+Z`, Fenster-Snapping ab macOS 15). Die Details stehen auf der interaktiven Seite.

## Hinweis: Kanata unter Windows

Unter Windows die winIOv2-Version von Kanata nehmen und AutoHotkey nicht gleichzeitig laufen lassen.

## Offene Ideen

* Rechte Shift- und Ctrl-Taste deaktivieren (mit Visual ist rechtes Shift beim Markieren nicht mehr nötig)
* `Caps + A` im Terminal: im Windows Terminal `Ctrl + W` senden, unter Linux eine tmux-Bindung
* Maus-Layer: HJKL bewegt den Mauszeiger, Leertaste klickt
* Alt+Tab ohne eingeklappten Daumen (freie Tasten: P oder ö)
* Grundreihen-Layer (F halten statt Caps), falls der linke kleine Finger Probleme macht

## Quellen

* AHK-Skript: [caps-vim-v8.ahk](https://github.com/MrJack91/git-journal/blob/master/keyboard/caps-vim-v8.ahk)
* Kanata (Linux/Windows): [kanata/config.kbd](https://github.com/MrJack91/git-journal/blob/master/keyboard/kanata/config.kbd)
* Karabiner (macOS, erzeugt mit `generate.py`): [mac-karabiner/caps_nav.json](https://github.com/MrJack91/git-journal/blob/master/keyboard/mac-karabiner/caps_nav.json)
* Alles zusammen: [git-journal/keyboard](https://github.com/MrJack91/git-journal/tree/master/keyboard)

> Hinweis: Das Repo `git-journal` ist privat. Dieser Blog ist vor allem als Notiz für mich gedacht. Wer Zugriff möchte, meldet sich gerne via GitHub bei mir ([MrJack91](https://github.com/MrJack91)).

> Dieser Beitrag wurde mit AI (Claude) erstellt und von mir geprüft.
