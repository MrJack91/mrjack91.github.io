---
layout: post
title: "cld: Claude Code im Projekt-Container mit tmux"
tags: ai, claude, docker, tmux, cli, ai-generated, linux
published: true
excerpt_separator: <!--end_excerpt-->
---

`cld` startet pro Projektordner einen Debian-Container, in dem Claude Code läuft. Claude sieht nur den Projektordner, nicht den ganzen Host.

<!--end_excerpt-->

Repo: [MrJack91/claude-container](https://github.com/MrJack91/claude-container)

> Hinweis: Das Repo ist privat. Dieser Blog ist vor allem als Notiz für mich gedacht. Wer Zugriff möchte, meldet sich gerne via GitHub bei mir ([MrJack91](https://github.com/MrJack91)).

## Warum

* Claude soll Befehle frei ausführen können, ohne Zugriff auf den restlichen Host.
* Pro Projekt eine eigene, wegwerfbare Umgebung (`sudo apt install …` geht, ohne den Host zu verändern).
* Sessions laufen in tmux weiter, auch wenn das Terminal geschlossen wird.

## Installation

```bash
cd ~/projects/claude-container
./install.sh            # verlinkt cld nach ~/.local/bin, baut Image cld:latest
sudo apt install tmux   # für den Host-Modus
```

Das Image wird mit der eigenen UID/GID gebaut, Dateien im Projekt gehören also weiterhin dem eigenen User.

## Nutzung

| Befehl | Wirkung |
|---|---|
| `cld` | Container starten, Claude in einem tmux-Fenster öffnen |
| `cld -- -c` | Claude-Argumente nach `--` (hier: letzte Konversation fortsetzen) |
| `cld -i` | tmux im Container statt auf dem Host |
| `cld -b` | byobu statt tmux |
| `cld -d` | eigener Docker-Daemon im Container (Docker-in-Docker) |
| `cld -p 3000` | Port auf dem Host veröffentlichen |
| `cld shell` | Bash im Projekt-Container |
| `cld stop` / `cld purge` | Container entfernen / zusätzlich Docker-Volume löschen |
| `cld ls` | alle cld-Container anzeigen |
| `cld build` | Image neu bauen (= Claude-Update) |

## Was drin ist

* Debian 13 (trixie), Node.js 24, uv (Python)
* Playwright mit Headless-Chromium und Playwright-MCP: Claude kann Web-Apps öffnen, klicken und JS-Fehler lesen
* Gemountet werden nur: Projektordner (gleicher Pfad wie auf dem Host), `~/.claude`, `~/.claude.json`, `~/.gitconfig` (read-only)

## Lebensdauer

* Detach (`Ctrl-b d`) beendet nichts, ein erneutes `cld` im selben Ordner hängt sich wieder an.
* Wird die letzte Session des Projekts beendet, entfernt `cld` den Container. Was ausserhalb des Projektordners installiert wurde, ist dann weg; Dauerhaftes gehört ins `Dockerfile`.

## Ports

Dev-Server im Container müssen auf `0.0.0.0` lauschen, sonst kommt vom Host nichts an (z. B. `vite --host`).

```bash
cld -p 3000 -p 8080:80
cld -p 127.0.0.1:5173:5173   # nur lokal erreichbar
```

> Dieser Beitrag wurde mit AI (Claude) erstellt und von mir geprüft.
