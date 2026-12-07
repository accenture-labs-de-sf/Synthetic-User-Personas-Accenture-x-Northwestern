#!/bin/bash
# Start the demo and open it in a browser. Keep this window open while using it.
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 is needed to run the demo."
  read -r -p "Press Return to close."
  exit 1
fi
STUDIO_DEMO=1 python3 run_studio.py
