#!/bin/sh
# The endpoint suite (tests/server/endpoints/endpoints.php) in the LAB instance: drives the real source/public/*.php
# entry points over HTTP against the lab site the lab container serves (FV_LAB_SRC = this tree). ~1 minute.
# FV_PHP_CONTAINER: the PHP container (default fvlab-php-1; never the main fieryvoid-php-1). FV_EP_TURNS: whole turns of
# the CPU game (default 1). Exit 0 = green.
DOCKER=${DOCKER:-$(command -v docker || echo /Applications/Docker.app/Contents/Resources/bin/docker)}
C=${FV_PHP_CONTAINER:-fvlab-php-1}
# it sometimes exits 1 and restarts itself: wait until it answers
for i in $(seq 1 20); do "$DOCKER" exec "$C" true >/dev/null 2>&1 && break; sleep 3; done
exec "$DOCKER" exec -e FV_EP_TURNS -e FV_EP_BASE -w /usr/src/current "$C" php -d apc.enable_cli=1 tests/server/endpoints/endpoints.php "$@"
