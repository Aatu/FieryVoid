#!/usr/bin/env bash
# The server side of the GitHub workflows (.github/workflows/release.yml, promote-production.yml,
# revert-production.yml): one place for how an instance of fieryvoid.eu is read and deployed.
#
#   fv-server.sh commit SITE_URL
#       Prints the commit of the build an instance runs (its source/BUILD_INFO.txt, through
#       source/public/buildinfo.php), or nothing when it has no build stamp (deployed by hand). SITE_URL is the
#       instance's web address, ending in /.
#   fv-server.sh deploy PACKAGE_ZIP SERVER_DIR SITE_URL REPO_DIR
#       Deploys a package zip (the "package" job's artifact) over an instance: adds REPO_DIR's
#       source/server/varconfig.php (the loader of the server's own instance config), uploads the zip as one
#       file with scripts/deploy-extract.php and a one-time key's hash into a new, randomly named folder in the
#       instance's source/public/ (production serves nothing outside it over the web), POSTs the key to the script, which unpacks the zip over the instance (see that script),
#       and removes the folder, whatever happened. SERVER_DIR is the instance's folder on the FTP server,
#       relative to the FTP user's home and ending in /. Needs FTP_HOST, FTP_USERNAME and FTP_PASSWORD.
#
# fieryvoid.eu sends only its own certificate, not the intermediate that signed it (home.pl / Certum): browsers
# fetch that themselves, curl does not. So every https request here goes through ca_bundle, which fetches it
# from the address in the certificate, checks it against the system's roots (it comes over plain http: never
# trust it unchecked) and adds it to them.
set -euo pipefail

work=$(mktemp -d)
ftp_cfg="$work/ftp.cfg"
remote_dir=""

ca_bundle() { # SITE_URL -> path of a CA bundle that includes the site's intermediate
    local host issuer
    if [ -s "$work/ca.pem" ]; then echo "$work/ca.pem"; return; fi
    host=$(sed -E 's#^https://([^/]+)/.*#\1#' <<< "$1")
    echo | openssl s_client -connect "$host:443" -servername "$host" 2>/dev/null | openssl x509 > "$work/leaf.pem"
    issuer=$(openssl x509 -in "$work/leaf.pem" -noout -text | sed -nE 's/.*CA Issuers - URI:(http[^ ]+).*/\1/p' | head -1)
    curl -sS --max-time 30 "$issuer" -o "$work/issuer.cer"
    openssl x509 -inform DER -in "$work/issuer.cer" -out "$work/issuer.pem" 2>/dev/null \
        || openssl x509 -in "$work/issuer.cer" -out "$work/issuer.pem"
    openssl verify -CAfile /etc/ssl/certs/ca-certificates.crt "$work/issuer.pem" > /dev/null
    cat /etc/ssl/certs/ca-certificates.crt "$work/issuer.pem" > "$work/ca.pem"
    echo "$work/ca.pem"
}

site_commit() { # SITE_URL
    local ca
    ca=$(ca_bundle "$1")
    # an instance with no stamp answers with the host's error page, so take only a well-formed commit line
    curl -sS --cacert "$ca" --max-time 30 "${1}source/public/buildinfo.php" | sed -nE 's/^commit ([0-9a-f]{40})\r?$/\1/p' | head -1
}

cleanup() {
    if [ -n "$remote_dir" ] && [ -f "$ftp_cfg" ]; then
        # the * lets each go on when that file is already gone (the script removes the zip and the key itself)
        curl -sS --ssl-reqd -K "$ftp_cfg" -o /dev/null -Q "*DELE $remote_dir/deploy.php" -Q "*DELE $remote_dir/token.php" \
            -Q "*DELE $remote_dir/package.zip" -Q "*RMD $remote_dir" "ftp://$FTP_HOST/" || echo "::warning::could not remove $remote_dir"
    fi
    rm -rf "$work"
}
trap cleanup EXIT

deploy() { # PACKAGE_ZIP SERVER_DIR SITE_URL REPO_DIR
    local zip=$1 server_dir=$2 site_url=$3 repo=$4 dir key ca status
    : "${FTP_HOST:?}" "${FTP_USERNAME:?}" "${FTP_PASSWORD:?}"
    case "$server_dir" in */) ;; *) echo "SERVER_DIR must end in /" >&2; exit 2 ;; esac
    case "$site_url" in https://*/) ;; *) echo "SITE_URL must be https://... ending in /" >&2; exit 2 ;; esac

    cp "$zip" "$work/deploy.zip"
    (cd "$repo" && zip -q "$work/deploy.zip" source/server/varconfig.php)
    echo "Deploying:"; unzip -p "$work/deploy.zip" source/BUILD_INFO.txt
    ls -l "$work/deploy.zip"

    dir="fv-deploy-$(openssl rand -hex 12)"
    key=$(openssl rand -hex 32)
    echo "::add-mask::$key"
    printf "<?php return array('hash' => '%s');\n" "$(printf %s "$key" | sha256sum | cut -d' ' -f1)" > "$work/token.php"
    cp "$repo/scripts/deploy-extract.php" "$work/deploy.php"

    printf 'user = "%s:%s"\n' "$FTP_USERNAME" "$FTP_PASSWORD" > "$ftp_cfg"
    remote_dir="${server_dir}source/public/$dir"
    up() { curl -sS --ssl-reqd -K "$ftp_cfg" --ftp-create-dirs --retry 3 -T "$1" "ftp://$FTP_HOST/$remote_dir/$2"; }
    # the script last: it is only there once everything it needs is
    up "$work/deploy.zip" package.zip
    up "$work/token.php" token.php
    up "$work/deploy.php" deploy.php

    ca=$(ca_bundle "$site_url")
    status=$(curl -sS --cacert "$ca" --max-time 600 -o "$work/answer.json" -w '%{http_code}' -X POST \
        -H "X-Deploy-Token: $key" "${site_url}source/public/$dir/deploy.php")
    echo "HTTP $status"; cat "$work/answer.json"; echo
    test "$status" = 200 && jq -e '.ok == true' "$work/answer.json" > /dev/null
}

case "${1:-}" in
    commit) site_commit "$2" ;;
    deploy) deploy "$2" "$3" "$4" "$5" ;;
    *) echo "usage: $0 commit SITE_URL | deploy PACKAGE_ZIP SERVER_DIR SITE_URL REPO_DIR" >&2; exit 2 ;;
esac
