---
layout: post
# title: "Some articles are just so short that we have to make the footer stick"
tags: linux, permissions, service account, systemd
# meta: "Springfield"
# modified_date: 2016-05-27
published: true
# excerpt_separator: <!--end_excerpt-->
---

So kann man Systemd User Services mit minimalem User laufen lassen.

## Intro

Service Accounts können ganz divers aufgesetzt werden:
- `adduser --system`: wirklich minimaler User
- `adduser --disabled-login`: keine shell
- `adduser --disabled-password`: kein PW (`passwd -l`)

Sobald man Systemd User Service verwalten will und die Logs einfach sehen können, ist es am einfachsten wenn man `systemctl` und `journalctl` direkt als Service ausführender User aufrufen kann.

Darum erlaube ich eine Shell, will aber kein SSH-Access erlauben und muss daher die XDG_RUNTIME_DIR setzen.


```bash
sudo adduser --disabled-password --comment "" [service-name]

# optional: only if the service needs docker (see note below)
sudo usermod -aG docker [service-name]

sudo chsh -s /usr/bin/fish [service-name]

sudo loginctl enable-linger [service-name]

# use to get <service-name> shell
sudo -i -u [service-name]


vi .config/fish/config.fish
  set -x XDG_RUNTIME_DIR /run/user/(id -u)
vi .bashrc
  export XDG_RUNTIME_DIR=/run/user/$UID

# if the service needs python / pixi -> install it per service, it's much easier than a shared setup
curl -fsSL https://pixi.sh/install.sh | bash

systemctl --user daemon-reload
systemctl --user list-unit-files | grep [service-name]
systemctl --user enable --now [service-name]
```

## Rechte
- Der Service User bekommt bewusst **kein** `sudo`. Was Root braucht, macht der Admin mit seinem eigenen User.
- Vorsicht mit der Gruppe `docker`: Wer den Docker Daemon steuern darf, hat praktisch Root-Rechte auf dem Host. Nur hinzufügen, wenn der Service das wirklich braucht. Eine Alternative ist [Rootless Docker](https://docs.docker.com/engine/security/rootless/).

