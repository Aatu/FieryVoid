#!/bin/sh
# Copies the main instance's database (fieryvoid-mariadb-1) into the lab's (fvlab-mariadb-1), replacing
# the lab's B5CGM. Reads the main DB only (a consistent dump: --single-transaction). ~300 MB, a few minutes.
set -e
DOCKER=${DOCKER:-docker}
command -v "$DOCKER" >/dev/null 2>&1 || DOCKER=/Applications/Docker.app/Contents/Resources/bin/docker
"$DOCKER" exec fieryvoid-mariadb-1 sh -c 'mariadb-dump -uroot -pfieryvoid --single-transaction --quick --routines --triggers B5CGM' \
  | "$DOCKER" exec -i fvlab-mariadb-1 sh -c 'mariadb -uroot -pfieryvoid B5CGM'
for c in fieryvoid-mariadb-1 fvlab-mariadb-1; do
  printf '%s games: ' "$c"; "$DOCKER" exec "$c" mariadb -uroot -pfieryvoid -N -e 'select count(*) from tac_game' B5CGM
done
