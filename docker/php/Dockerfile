FROM php:8.4.29-fpm-bookworm

# UID/GID of your Linux user, passed in from docker-compose.yml.
ARG HOST_UID=1000
ARG HOST_GID=1000

# System packages: git/unzip for Composer; development libraries to
# compile the extensions below (zip, intl, mbstring).
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev libicu-dev libonig-dev \
    && rm -rf /var/lib/apt/lists/*

# PHP extensions used by Laravel and the project.
RUN docker-php-ext-install -j"$(nproc)" pdo_mysql mbstring intl bcmath zip pcntl

# pcov: measures test coverage (RNF-06). Installed but disabled (see conf.d).
RUN pecl install pcov && docker-php-ext-enable pcov

# Composer comes ready-made from an official image, with a pinned version.
COPY --from=composer:2.9.8 /usr/bin/composer /usr/bin/composer

COPY conf.d/app.ini /usr/local/etc/php/conf.d/zz-app.ini

# Unprivileged user with the same UID as the host: files that Composer and
# artisan create in ./backend will be owned by you, not by root.
RUN groupadd -g "${HOST_GID}" app \
    && useradd -m -u "${HOST_UID}" -g app -s /bin/bash app

USER app
WORKDIR /var/www/html
