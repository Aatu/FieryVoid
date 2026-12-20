#!/bin/sh
# Fetches nikic/php-parser (pinned) into tools/strict-types/vendor (gitignored). The repo's composer.phar is 1.6 and
# can no longer reach Packagist, so the release tarball is taken straight from the project's GitHub.
set -e
cd "$(dirname "$0")"
V=v5.6.2
[ -d vendor/php-parser/lib ] && exit 0
mkdir -p vendor
curl -sL "https://github.com/nikic/PHP-Parser/archive/refs/tags/$V.tar.gz" | tar xz -C vendor
mv "vendor/PHP-Parser-${V#v}" vendor/php-parser
