# The lab's PHP image (docker/lab/docker-compose.yml): the main instance's image plus PCOV (line coverage), off by default.
# A script turns it on per process with: php -d pcov.enabled=1 -d pcov.directory=/usr/src/current/source/server ...
FROM fieryvoid-php:latest
RUN pecl install pcov && docker-php-ext-enable pcov \
    && printf 'pcov.enabled=0\n' > /usr/local/etc/php/conf.d/zz-pcov-off.ini
