#!/bin/bash
# Double-click to run Backseat on this Mac. Starts the dev server and opens it in your browser.
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then echo "Node.js is not installed. Install it from https://nodejs.org or with: brew install node"; read -r -p "Press Return to close"; exit 1; fi
[ -d node_modules ] || npm install
(sleep 3 && open "http://127.0.0.1:5173") &
npm run dev -- --host 127.0.0.1 --port 5173
