<?php
/* Which build this instance runs: source/BUILD_INFO.txt (commit, branch, build time), which the release
   package writes. Read by the deploy workflows (scripts/fv-server.sh commit); on production only source/public
   is served, so the file itself cannot be fetched. 404 when the instance was deployed without one. */
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
$info = dirname(__DIR__) . '/BUILD_INFO.txt';
if (!is_file($info)) {
    http_response_code(404);
    echo "no build stamp\n";
    exit;
}
readfile($info);
