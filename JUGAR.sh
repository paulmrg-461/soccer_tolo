#!/usr/bin/env bash
# TOLO CALLEJERO 3D — lanzador para Linux
# Creado por DevPaul
set -e
cd "$(dirname "$0")"

URL="file://$(pwd)/index.html"

for BIN in google-chrome google-chrome-stable chromium chromium-browser; do
  if command -v "$BIN" >/dev/null 2>&1; then
    exec "$BIN" --app="$URL" --start-fullscreen --disable-features=Translate --autoplay-policy=no-user-gesture-required --enable-speech-dispatcher "$@"
  fi
done

# Último recurso: navegador predeterminado
xdg-open "$URL"
