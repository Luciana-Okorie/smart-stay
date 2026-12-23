#!/usr/bin/env bash
set -euo pipefail
npm run build
npm run preview:build
cp application/Smart-Stay-Demo.html out/demo.html
if [[ "${VERCEL_ENV:-}" == production && -n "${DATABASE_URL:-${POSTGRES_URL:-}}" && -n "${SECRET_KEY:-}" ]]; then
  python3 -m pip install --target /tmp/smart-stay-build -r requirements.txt
  export PYTHONPATH="/tmp/smart-stay-build:${PYTHONPATH:-}"
  python3 manage.py migrate --noinput
  python3 manage.py seed
fi
