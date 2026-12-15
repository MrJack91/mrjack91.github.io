---
layout: post
title: "Tastatur: Handgelenk schonen mit einem CapsLock-Layer"
categories: keyboard, ergonomie, autohotkey, windows, vim, ai-generated
published: true
excerpt_separator: <!--end_excerpt-->
---

Schmerzen am rechten Handgelenk aussen (Seite des kleinen Fingers)? Ein CapsLock-Layer in AutoHotkey holt Backspace, Enter und die Pfeiltasten auf die Grundreihe.

<!--end_excerpt-->

## Problem

Der rechte kleine Finger macht auf der Tastatur viel Arbeit: Backspace, Enter, Pfeiltasten, Home/End, PgUp/PgDn und auf dem CH-Layout auch `[ ] { }` (AltGr + ü / ¨ / ä / $). Bei jedem dieser Griffe knickt das Handgelenk nach aussen ab.

## Idee

CapsLock wird zur Taste mit zwei Rollen:

* **Kurz tippen** (< 250 ms): Backspace
* **Halten**: Navigations-Layer im Vim-Stil

Der Layer hält keinen Zustand (kein Modus wie in Vim). So gibt es keine Konflikte mit Vim oder dem Terminal.

Die physischen Tasten (Pfeile, Home, End, PgUp, PgDn, Backspace, Enter) sind **deaktiviert**. Das ist anfangs mühsam, erzwingt aber das Umlernen.

## Belegung (Auszug)

| Taste | Wirkung |
|---|---|
| Caps (tippen) | Backspace |
| Caps + H / J / K / L | Pfeile ← ↓ ↑ → |
| Caps + Space / R | Enter |
| Caps + T / RAlt | Shift + Enter |
| Caps + V | Ctrl + Enter |
| Caps + W / E / B | Wort vor / Wortende / Wort zurück |
| Caps + U / I | Home / End |
| Caps + O / Z | PgUp / PgDn |
| Caps + G / GG | Dateiende / Dateianfang |
| Caps + X | Delete |
| Caps + A | Wort rückwärts löschen (Ctrl + Backspace) |
| Caps + DD | Ganze Zeile löschen |
| Caps + N / M / , | Fenster links / rechts / maximieren |
| Caps + Q | CapsLock ein/aus |

`Caps + LAlt` und `Ctrl + Caps` sind deaktiviert, um den linken Daumen zu entlasten.

## Hinweis: Win+L

Windows fängt `Win+L` (Bildschirm sperren) ab, bevor AutoHotkey es sieht. Soll `Win+L` für das Fenster-Snapping frei werden, die Sperre per Registry abschalten:

```
HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Policies\System
DisableLockWorkstation (DWORD 32-Bit) = 1
```

## Offene Ideen

* Symbol-Layer mit AltGr für Klammern: `u i` → `( )`, `j k` → `{ }`, `m ,` → `[ ]`
* Rechte Shift- und Ctrl-Taste ebenfalls deaktivieren
* `Caps + A` im Windows Terminal als `Ctrl + W` schicken (für tmux/byobu)

## Quellen

* AHK-Skript: [caps-vim-v7-not-layers.ahk](https://github.com/MrJack91/git-journal/blob/master/keyboard/caps-vim-v7-not-layers.ahk)
* Gleiches Layout für Linux (kanata) und Mac (Karabiner): [git-journal/keyboard](https://github.com/MrJack91/git-journal/tree/master/keyboard)

> Hinweis: Das Repo `git-journal` ist privat. Dieser Blog ist vor allem als Notiz für mich gedacht. Wer Zugriff möchte, meldet sich gerne via GitHub bei mir ([MrJack91](https://github.com/MrJack91)).

> Dieser Beitrag wurde mit AI (Claude) erstellt und von mir geprüft.
