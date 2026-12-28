#!/bin/bash
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin"
if ! command -v node >/dev/null; then echo "Prelight needs Node 22: https://nodejs.org"; read -r -p "Press Return to close."; exit 1; fi
if curl -s -m 2 http://localhost:4646/ | grep -q Prelight; then open http://localhost:4646; exit 0; fi
(sleep 1; open http://localhost:4646) &
node server.mjs || read -r -p "Press Return to close."
