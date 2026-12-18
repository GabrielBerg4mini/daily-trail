#!/bin/sh
# Roda uma única vez, quando o volume do MySQL é criado.
# Cria o banco de testes (<banco>_test) e dá ao usuário da aplicação acesso a ele.
# Os testes do back rodam num MySQL real, e não em SQLite (doc 05, seção 6), e este
# banco separado impede que um teste apague dados de desenvolvimento.
set -e

mysql -uroot -p"$MYSQL_ROOT_PASSWORD" <<SQL
CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}_test\`;
GRANT ALL PRIVILEGES ON \`${MYSQL_DATABASE}_test\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
SQL
