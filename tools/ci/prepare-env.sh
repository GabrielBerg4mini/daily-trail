#!/usr/bin/env bash
# Creates the two git-ignored env files (.env and backend/.env) from the committed examples, with
# throwaway random database passwords. Used by the CI; also handy on a clean checkout.
# It REFUSES to overwrite an existing file (your real .env), unless you pass --force.
# Nothing secret is printed.
set -euo pipefail
cd "$(dirname "$0")/../.."

force=0
[ "${1:-}" = "--force" ] && force=1

for file in .env backend/.env; do
  if [ -e "$file" ] && [ "$force" -eq 0 ]; then
    echo "$file already exists; refusing to overwrite it (use --force if you really want to)." >&2
    exit 1
  fi
done

db_password=$(openssl rand -hex 16)
root_password=$(openssl rand -hex 16)

sed -e "s/^HOST_UID=.*/HOST_UID=$(id -u)/" \
    -e "s/^HOST_GID=.*/HOST_GID=$(id -g)/" \
    -e "s/^DB_PASSWORD=.*/DB_PASSWORD=${db_password}/" \
    -e "s/^DB_ROOT_PASSWORD=.*/DB_ROOT_PASSWORD=${root_password}/" \
    .env.example > .env

# The back end runs against the MySQL of docker-compose (the example is a bare Laravel, sqlite).
sed -e 's/^DB_CONNECTION=.*/DB_CONNECTION=mysql/' \
    -e 's/^# DB_HOST=.*/DB_HOST=db/' \
    -e 's/^# DB_PORT=.*/DB_PORT=3306/' \
    -e 's/^# DB_DATABASE=.*/DB_DATABASE=trilha/' \
    -e 's/^# DB_USERNAME=.*/DB_USERNAME=trilha/' \
    -e "s/^# DB_PASSWORD=.*/DB_PASSWORD=${db_password}/" \
    backend/.env.example > backend/.env

chmod 600 .env backend/.env
echo "Created .env and backend/.env (random database passwords, not shown)."
