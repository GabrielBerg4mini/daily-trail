#!/usr/bin/env bash
# Checks that the CSP `connect-src` of the SPA follows the API_ORIGIN variable and that a malformed
# value makes the container refuse to start (fail closed). Needs Docker; does not need the stack up.
#   bash tools/check_spa_csp.sh
set -u
cd "$(dirname "$0")/.."

IMAGE="nginx:1.30.9-alpine"
fail=0

# Docker creates an (empty, root-owned) DIRECTORY for a bind-mount source that does not exist:
# check the files first so a missing one is an error here, not a mess in the repository.
for file in spa.conf spa-security-headers.conf.template 19-validate-api-origin.sh; do
  if [ ! -f "docker/nginx/$file" ]; then
    echo "FALHA  docker/nginx/$file does not exist"; exit 1
  fi
done

render() { # $1 = API_ORIGIN; prints the effective nginx config, or the error, and keeps the exit code
  # --tmpfs: the real image gets this directory from docker/spa/Dockerfile; the bare nginx image has none.
  docker run --rm -e "API_ORIGIN=$1" --tmpfs /etc/nginx/snippets \
    -v "$PWD/docker/nginx/spa.conf:/etc/nginx/conf.d/default.conf:ro" \
    -v "$PWD/docker/nginx/spa-security-headers.conf.template:/etc/nginx/templates/spa-security-headers.conf.template:ro" \
    -v "$PWD/docker/nginx/19-validate-api-origin.sh:/docker-entrypoint.d/19-validate-api-origin.sh:ro" \
    -e NGINX_ENVSUBST_FILTER='^API_ORIGIN$' \
    -e NGINX_ENVSUBST_OUTPUT_DIR=/etc/nginx/snippets \
    "$IMAGE" nginx -T 2>&1
}

expect_ok() {
  local value="$1" output
  if output=$(render "$value") && grep -q "connect-src 'self' ${value};" <<<"$output"; then
    echo "OK     connect-src follows API_ORIGIN=${value}"
  else
    echo "FALHA  API_ORIGIN=${value} should render connect-src 'self' ${value}"; fail=1
  fi
}

expect_refused() {
  local value="$1" output
  # It must be our validation that refuses (not any other nginx failure): look for its message.
  if output=$(render "$value"); then
    echo "FALHA  API_ORIGIN=${value} should be refused, but the container started"; fail=1
  elif grep -q "API_ORIGIN must be" <<<"$output"; then
    echo "OK     refused API_ORIGIN=${value}"
  else
    echo "FALHA  API_ORIGIN=${value} failed, but not through the API_ORIGIN validation"; fail=1
  fi
}

expect_ok 'http://localhost:8000'
expect_ok 'https://api.example.org'
expect_ok 'https://api.example.org:8443'

expect_refused ''                                   # missing: no silent default in production
expect_refused 'api.example.org'                    # no scheme
expect_refused 'ftp://api.example.org'              # not http(s)
expect_refused 'https://api.example.org/api'        # an origin has no path
expect_refused 'https://api.example.org; script-src *'   # would break out of the directive
expect_refused "https://api.example.org' 'unsafe-eval"   # quote injection
expect_refused 'https://a.example https://b.example'     # one origin only
expect_refused '*'                                  # wildcard would allow exfiltration anywhere

exit "$fail"
