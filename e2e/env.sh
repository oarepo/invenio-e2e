# Repository-specific commands and settings of the e2e setup, for InvenioRDM.
# Sourced from the repository root by invenio-e2e-run-server and by the CI workflow
# (.github/workflows/e2e.yml); change them for a repository with another setup.
#
# Variables to export if the defaults do not fit:
#   SSL_CERT, SSL_KEY   TLS certificate and key for invenio-e2e-run-server
#                       (default docker/nginx/test.crt, .key)
#   RECORDS_API_PATH    records REST API endpoint of a single-model repository
#                       (default /api/records; several models: e2e/models.ts)

# install the repository into .venv (INSTALL_FLAGS: e.g. --pre, set by CI)
# shellcheck disable=SC2086
e2e_install() { invenio-cli install all ${INSTALL_FLAGS:-}; }

# create the services and load the app_data fixtures, without demo records
e2e_setup() { invenio-cli services setup -N; }
