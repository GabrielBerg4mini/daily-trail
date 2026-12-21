FROM php:8.4.29-fpm-bookworm

# UID/GID do seu usuário do Linux, vindos do docker-compose.yml.
ARG HOST_UID=1000
ARG HOST_GID=1000

# Pacotes do sistema: git/unzip para o Composer; libs de desenvolvimento para
# compilar as extensões abaixo (zip, intl, mbstring).
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev libicu-dev libonig-dev \
    && rm -rf /var/lib/apt/lists/*

# Extensões PHP que o Laravel e o projeto usam.
RUN docker-php-ext-install -j"$(nproc)" pdo_mysql mbstring intl bcmath zip pcntl

# pcov: mede cobertura de testes (RNF-06). Fica instalada, mas desligada (ver conf.d).
RUN pecl install pcov && docker-php-ext-enable pcov

# Composer vem pronto de uma imagem oficial, com versão fixa.
COPY --from=composer:2.9.8 /usr/bin/composer /usr/bin/composer

COPY conf.d/app.ini /usr/local/etc/php/conf.d/zz-app.ini

# Usuário sem privilégios, com o mesmo UID do host: os arquivos que o Composer e o
# artisan criarem em ./backend serão seus, e não do root.
RUN groupadd -g "${HOST_GID}" app \
    && useradd -m -u "${HOST_UID}" -g app -s /bin/bash app

USER app
WORKDIR /var/www/html
