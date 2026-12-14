#!/usr/bin/env bash
# Instalador para usuario de TOLO CALLEJERO 3D en Linux (sin root)
set -euo pipefail

SRC="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
DATA_HOME="${XDG_DATA_HOME:-$HOME/.local/share}"
DEST="$DATA_HOME/tolo-callejero-3d"
BIN_DIR="$HOME/.local/bin"
APPS_DIR="$DATA_HOME/applications"
ICON_DIR="$DATA_HOME/icons/hicolor/512x512/apps"

if [ ! -d "$SRC/app" ]; then
  echo "No se encontró la carpeta app/ junto al instalador." >&2
  exit 1
fi

mkdir -p "$DEST" "$BIN_DIR" "$APPS_DIR" "$ICON_DIR"
rm -rf "$DEST/app"
cp -a "$SRC/app" "$DEST/app"
cp "$SRC/LEEME.txt" "$DEST/LEEME.txt"
cp "$SRC/LICENSE" "$DEST/LICENSE"
cp "$SRC/THIRD_PARTY_NOTICES.md" "$DEST/THIRD_PARTY_NOTICES.md"
cp "$SRC/uninstall.sh" "$DEST/uninstall.sh"
chmod +x "$DEST/uninstall.sh"
cp "$SRC/icon.png" "$ICON_DIR/tolo-callejero-3d.png"
chmod +x "$DEST/app/tolo-callejero-3d"

cat > "$BIN_DIR/tolo-callejero-3d" <<SH
#!/usr/bin/env bash
exec "$DEST/app/tolo-callejero-3d" "\$@"
SH
chmod +x "$BIN_DIR/tolo-callejero-3d"

cat > "$APPS_DIR/tolo-callejero-3d.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=TOLO CALLEJERO 3D
Comment=Fútbol callejero 3D sin reglas — DevPaul
Exec="$DEST/app/tolo-callejero-3d" %U
Icon=tolo-callejero-3d
Terminal=false
Categories=Game;SportsGame;
StartupNotify=true
DESKTOP
chmod +x "$APPS_DIR/tolo-callejero-3d.desktop"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q "$DATA_HOME/icons/hicolor" >/dev/null 2>&1 || true
fi

echo "TOLO CALLEJERO 3D instalado en: $DEST"
echo "Launcher: $BIN_DIR/tolo-callejero-3d"
echo "También aparece en el menú de aplicaciones como 'TOLO CALLEJERO 3D'."
case ":$PATH:" in
  *":$BIN_DIR:"*) echo "Ejecutalo desde terminal con: tolo-callejero-3d" ;;
  *) echo "Agregá ~/.local/bin al PATH o ejecutá: $BIN_DIR/tolo-callejero-3d" ;;
esac
