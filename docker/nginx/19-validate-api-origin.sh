#!/bin/sh
# Runs on container start, before the nginx image renders the templates (20-envsubst-on-templates.sh).
# API_ORIGIN goes straight into the Content-Security-Policy header, so it must be a plain origin:
# a value with `;`, quotes, spaces or a path could add directives or loosen the policy.
# No default on purpose: a production container that forgot the variable must not start silently
# pointing at localhost.
set -eu

pattern='^https?://[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]{1,5})?$'

if ! printf '%s' "${API_ORIGIN:-}" | grep -Eq "$pattern"; then
  echo "API_ORIGIN must be a plain origin such as https://api.example.org or http://localhost:8000" \
       "(scheme, host and optional port; no path, spaces, quotes or ';'). Got: '${API_ORIGIN:-}'" >&2
  exit 1
fi
