#!/usr/bin/env bash
# Prelight macOS installer
#
# Downloads the latest release and installs it to /Applications, bypassing
# the Gatekeeper "app is damaged" false alarm that macOS shows for
# browser-downloaded unsigned apps (terminal downloads aren't quarantined).
#
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/wassermanproductions/prelight/main/install.sh | bash
set -euo pipefail

REPO="wassermanproductions/prelight"
ASSET="Prelight-macOS-universal.zip"

DEST="/Applications"
if [ ! -w "$DEST" ]; then
  DEST="$HOME/Applications"
  mkdir -p "$DEST"
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Downloading the latest Prelight (universal — Apple Silicon & Intel)..."
curl -fL --progress-bar "https://github.com/$REPO/releases/latest/download/$ASSET" -o "$TMP/$ASSET"

echo "Installing to $DEST..."
rm -rf "$DEST/Prelight.app"
ditto -x -k "$TMP/$ASSET" "$DEST"
xattr -cr "$DEST/Prelight.app" 2>/dev/null || true

echo "✓ Prelight installed — launching."
open "$DEST/Prelight.app"
