#!/bin/zsh
# Double-click in Finder for a loopback-only preview of the static release.
set -e
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v npm >/dev/null; then
  echo "Install Node.js 24 to preview CityAtlas locally."
  exit 1
fi
if [[ ! -x node_modules/.bin/vite ]]; then npm ci; fi
if [[ ! -f dist/index.html ]]; then npm run build; fi
echo "CityAtlas is opening in your browser. Leave this window open during play. Control-C stops the preview."
exec npm run preview -- --port 4173 --strictPort --open
