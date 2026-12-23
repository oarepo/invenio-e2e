#!/usr/bin/env bash
# Runs an InvenioRDM repository for development and e2e tests:
#   - the web app on Granian (several processes, TLS) instead of the single-process
#     Flask dev server of `invenio-cli run`, which hangs now and then under parallel tests;
#   - the Celery worker with beat, and the invenio-jobs scheduler.
# Installs Granian into the repository's .venv on first use. Ctrl-C stops everything.
#
# Usage: run-server.sh [REPOSITORY_DIR]
#   REPOSITORY_DIR defaults to the current directory, or to its parent when run
#   from the repository's e2e/ folder (e.g. `pnpm exec invenio-e2e-run-server`).
# Environment: HOST (127.0.0.1), PORT (5000), WORKERS (4), THREADS (4, per worker),
#   SSL_CERT, SSL_KEY (docker/nginx/test.crt, .key; paths relative to the repository),
#   RELOAD=1 restarts the web app when site/, templates/ or invenio.cfg change
#   (installs granian[reload]; the Celery worker is not restarted),
#   MAILPIT=0 sends no emails: by default the server sends them to Mailpit
#   (docker/mailpit.yml, started here; the tests read them, README "Emails").
# The Docker services (db, search, cache, mq) must be running: `invenio-cli services start`.
# The repository's e2e/env.sh, if there is one, is sourced first (e.g. to set SSL_CERT).
set -euo pipefail
# resolve our own location before the cd below: pnpm 10 runs bin scripts with a relative $0
lib=$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)

repo=${1:-}
if [ -z "$repo" ]; then
  if [ -f invenio.cfg ]; then repo=.; elif [ -f ../invenio.cfg ]; then repo=..; fi
fi
if [ -z "$repo" ] || [ ! -f "$repo/invenio.cfg" ]; then
  echo "No invenio.cfg found: run this in the repository (or its e2e/ folder), or pass the repository directory." >&2
  exit 1
fi
cd "$repo"
# shellcheck source=/dev/null
if [ -f e2e/env.sh ]; then source e2e/env.sh; fi

venv=.venv
if [ ! -x "$venv/bin/python" ]; then
  echo "No $venv in $(pwd): install the repository first (invenio-cli install)." >&2
  exit 1
fi
install() {
  echo "Installing $1 into $venv ..."
  if command -v uv >/dev/null; then
    uv pip install --python "$venv/bin/python" "$1"
  else
    "$venv/bin/python" -m pip install "$1"
  fi
}
[ -x "$venv/bin/granian" ] || install granian

reload=()
if [ "${RELOAD:-}" = 1 ]; then
  "$venv/bin/python" -c "import watchfiles" 2>/dev/null || install "granian[reload]"
  reload=(--reload)
  for p in site templates invenio.cfg; do
    if [ -e "$p" ]; then reload+=(--reload-paths "$p"); fi
  done
fi

# test-only settings (environment variables override invenio.cfg); export another
# value to change one. The features the tests need (membership requests, collections)
# are enabled in the repository's invenio.cfg (README). Never disable the rate limit
# on a production instance: the tests run in parallel from one IP and would hit it
# (e.g. 10 logins a minute).
export INVENIO_RATELIMIT_ENABLED=${INVENIO_RATELIMIT_ENABLED:-False}
# invenio-accounts < 10 hits the (uninitialised) limiter for per-account limits even with
# RATELIMIT_ENABLED=False -> 500 on login; None disables them
export INVENIO_ACCOUNTS_LOGIN_RATELIMIT=${INVENIO_ACCOUNTS_LOGIN_RATELIMIT:-None}
export INVENIO_ACCOUNTS_FORGOT_PASSWORD_EMAIL_RATELIMIT=${INVENIO_ACCOUNTS_FORGOT_PASSWORD_EMAIL_RATELIMIT:-None}
export INVENIO_ACCOUNTS_SEND_CONFIRMATION_RATELIMIT=${INVENIO_ACCOUNTS_SEND_CONFIRMATION_RATELIMIT:-None}
# the FETCH file transfer test downloads from this domain
export INVENIO_RECORDS_RESOURCES_FILES_ALLOWED_DOMAINS=${INVENIO_RECORDS_RESOURCES_FILES_ALLOWED_DOMAINS:-'["inveniordm.docs.cern.ch"]'}

# emails go to Mailpit, where the tests read them (e.g. a guest's access request link)
if [ "${MAILPIT:-1}" = 1 ]; then
  docker compose -f "$lib/docker/mailpit.yml" up -d --wait
  export INVENIO_MAIL_SERVER=${INVENIO_MAIL_SERVER:-127.0.0.1}
  export INVENIO_MAIL_PORT=${INVENIO_MAIL_PORT:-1025}
  export INVENIO_MAIL_USE_TLS=False INVENIO_MAIL_USE_SSL=False
  export INVENIO_MAIL_SUPPRESS_SEND=False
fi

# stop the worker and scheduler together with the web server
trap 'kill 0' EXIT

# the processes of `invenio-cli run worker` (called directly: its jobs scheduler
# passes `--pool` to `celery beat`, which Celery rejects), with the periodic tasks'
# beat as its own process instead of the worker's `--beat`: on macOS that one never
# sends a task, so e.g. the bulk-indexed vocabularies and users are never indexed
"$venv/bin/celery" --app invenio_app.celery worker --events \
  --loglevel INFO --queues celery,low &
"$venv/bin/celery" --app invenio_app.celery beat --loglevel INFO &
"$venv/bin/celery" --app invenio_app.celery beat \
  --scheduler invenio_jobs.services.scheduler:RunScheduler --loglevel INFO &

"$venv/bin/granian" --interface wsgi invenio_app.wsgi:application \
  --host "${HOST:-127.0.0.1}" --port "${PORT:-5000}" \
  --workers "${WORKERS:-4}" --blocking-threads "${THREADS:-4}" \
  --ssl-certificate "${SSL_CERT:-docker/nginx/test.crt}" \
  --ssl-keyfile "${SSL_KEY:-docker/nginx/test.key}" \
  --access-log ${reload[@]+"${reload[@]}"}
