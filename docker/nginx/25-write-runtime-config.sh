#!/bin/sh
# Writes /config.json with the API URL the SPA must call. It runs after 19-validate-api-origin.sh,
# so API_ORIGIN is already known to be a bare http(s) origin (no quotes or backslashes: safe in JSON).
set -eu

printf '{"apiUrl":"%s/api"}\n' "$API_ORIGIN" > /usr/share/nginx/html/config.json
echo "25-write-runtime-config: wrote /config.json for ${API_ORIGIN}"
