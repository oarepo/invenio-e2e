#!/usr/bin/env bash
# Runs an InvenioRDM repository for development and e2e tests:
#   - the web app on Granian (several processes, TLS) instead of the single-process
#     Flask dev server of `invenio-cli run`, which hangs now and then under parallel tests;
#   - the Celery worker with beat, and the invenio-jobs scheduler.
# Installs Granian into the repository's .venv on first use. Ctrl-C stops everything.
#
# Usage: run-server.sh [REPOSITORY_DIR]
#   REPOSITORY_DIR defaults to the current directory, or to its parent when run
#   from the repository's e2e/ folder (e.g. `npx invenio-e2e-run-server`).
# Environment: HOST (127.0.0.1), PORT (5000), WORKERS (4), THREADS (4, per worker).
# The Docker services (db, search, cache, mq) must be running: `invenio-cli services start`.
set -euo pipefail

repo=${1:-}
if [ -z "$repo" ]; then
  if [ -f invenio.cfg ]; then repo=.; elif [ -f ../invenio.cfg ]; then repo=..; fi
fi
if [ -z "$repo" ] || [ ! -f "$repo/invenio.cfg" ]; then
  echo "No invenio.cfg found: run this in the repository (or its e2e/ folder), or pass the repository directory." >&2
  exit 1
fi
cd "$repo"

venv=.venv
if [ ! -x "$venv/bin/python" ]; then
  echo "No $venv in $(pwd): install the repository first (invenio-cli install)." >&2
  exit 1
fi
if [ ! -x "$venv/bin/granian" ]; then
  echo "Installing granian into $venv ..."
  if command -v uv >/dev/null; then
    uv pip install --python "$venv/bin/python" granian
  else
    "$venv/bin/python" -m pip install granian
  fi
fi

# stop the worker and scheduler together with the web server
trap 'kill 0' EXIT

# the same processes as `invenio-cli run worker` (called directly: its jobs
# scheduler passes `--pool` to `celery beat`, which Celery rejects)
"$venv/bin/celery" --app invenio_app.celery worker --beat --events \
  --loglevel INFO --queues celery,low &
"$venv/bin/celery" --app invenio_app.celery beat \
  --scheduler invenio_jobs.services.scheduler:RunScheduler --loglevel INFO &

"$venv/bin/granian" --interface wsgi invenio_app.wsgi:application \
  --host "${HOST:-127.0.0.1}" --port "${PORT:-5000}" \
  --workers "${WORKERS:-4}" --blocking-threads "${THREADS:-4}" \
  --ssl-certificate docker/nginx/test.crt --ssl-keyfile docker/nginx/test.key \
  --access-log
