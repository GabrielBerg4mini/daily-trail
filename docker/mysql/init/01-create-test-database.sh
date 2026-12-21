#!/bin/sh
# Runs only once, when the MySQL volume is created.
# Creates the test database (<database>_test) and grants the application user access to it.
# The back-end tests run against a real MySQL, not SQLite (doc 05, section 6), and this
# separate database prevents a test from wiping development data.
set -e

mysql -uroot -p"$MYSQL_ROOT_PASSWORD" <<SQL
CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}_test\`;
GRANT ALL PRIVILEGES ON \`${MYSQL_DATABASE}_test\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
SQL
