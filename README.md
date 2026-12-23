Persönlicher Blog mit Jekyll, veröffentlicht über GitHub Pages.

Lokale Vorschau mit Docker (WSL), danach http://localhost:4000 öffnen:
```bash
# einmalig, und nach Änderungen an Gemfile, Gemfile.lock oder Dockerfile
docker build -t mrjack91 .

docker run --rm -it --init --name jekyll -v "$PWD:/site:ro" -p 127.0.0.1:4000:4000 -p 127.0.0.1:35729:35729 mrjack91
```
