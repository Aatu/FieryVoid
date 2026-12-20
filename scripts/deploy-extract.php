<?php
/* The deploy's unpacker (scripts/fv-server.sh deploy, run by the GitHub workflows). Never part of the site: the deploy
   uploads it with package.zip and token.php into a fresh, randomly named folder in the instance's source/public
   (e.g. testInstance/source/public/fv-deploy-<random>/: production serves nothing outside source/public), POSTs
   to it once and deletes the folder after.

   It unpacks package.zip over the instance (three folders up) and nothing else, and only when the instance's
   own config (varconfig.<instance folder>.php, next to the instance folder) exists:
     1. answers only a POST whose X-Deploy-Token header hashes (sha256) to the hash in token.php, which it
        deletes on that first use;
     2. checks every name in the zip (no absolute paths, no "..", no backslashes) and unpacks into
        staging/ next to it;
     3. moves each file over the instance's own (a rename replaces a file in one step, so the site is a mix
        of old and new files for a few seconds only, not for the whole upload). Like unzipping by hand it
        deletes nothing: the server's own files (logs, .webp images, its varconfig) stay;
     4. answers JSON: { ok, files, build } (build: the new source/BUILD_INFO.txt), or { ok: false, error }.
   Staging and the zip are removed whatever happens. */
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');

function answer(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

/** Fails with PHP's own last warning, if any (rename, mkdir and ZipArchive say why there). */
function fail(string $what): void
{
    $last = error_get_last();
    throw new RuntimeException($what . ($last ? ': ' . $last['message'] : ''));
}

function removeTree(string $dir): void
{
    if (!is_dir($dir)) return;
    $items = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($items as $item) {
        $item->isDir() && !$item->isLink() ? @rmdir($item->getPathname()) : @unlink($item->getPathname());
    }
    @rmdir($dir);
}

$here = __DIR__;
$instance = dirname(__DIR__, 3);
$tokenFile = $here . '/token.php';
$zipPath = $here . '/package.zip';
$staging = $here . '/staging';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !is_file($tokenFile)) answer(404, array('ok' => false));
if (basename(dirname(__DIR__)) !== 'public' || basename(dirname(__DIR__, 2)) !== 'source') {
    answer(500, array('ok' => false, 'error' => 'deploy.php must be in a folder in the instance\'s source/public'));
}
$config = require $tokenFile;
$token = $_SERVER['HTTP_X_DEPLOY_TOKEN'] ?? '';
if (!is_array($config) || !is_string($config['hash'] ?? null) || !is_string($token) || $token === ''
    || !hash_equals($config['hash'], hash('sha256', $token))) {
    answer(403, array('ok' => false, 'error' => 'wrong token'));
}
@unlink($tokenFile); // one use only

ignore_user_abort(true); // a dropped connection must not stop it halfway through the moves
set_time_limit(600);

$moved = 0;
try {
    // the deployed source/server/varconfig.php reads the instance's secrets from this file (its loader): without
    // it the site would run on the repo's local defaults, so change nothing
    $instanceConfig = dirname($instance) . '/varconfig.' . basename($instance) . '.php';
    if (!is_file($instanceConfig)) {
        throw new RuntimeException('varconfig.' . basename($instance) . '.php is not next to the instance folder: create it first'
            . ' (the instance\'s own varconfig.php lines), then deploy again');
    }
    if (!class_exists('ZipArchive')) throw new RuntimeException('this PHP has no ZipArchive (the zip extension)');
    $zip = new ZipArchive();
    if ($zip->open($zipPath) !== true) fail('cannot open package.zip');

    $files = array();
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $name = $zip->getNameIndex($i);
        if (!is_string($name) || $name === '' || $name[0] === '/' || strpos($name, '\\') !== false
            || preg_match('#(^|/)\.\.?(/|$)#', $name)) {
            throw new RuntimeException('a name the package must not have: ' . var_export($name, true));
        }
        if (substr($name, -1) !== '/') $files[] = $name;
    }
    if (!in_array('source/BUILD_INFO.txt', $files, true)) throw new RuntimeException('package.zip has no source/BUILD_INFO.txt');

    removeTree($staging);
    if (!$zip->extractTo($staging)) fail('unpacking package.zip failed');
    $zip->close();

    foreach ($files as $name) {
        $from = $staging . '/' . $name;
        $to = $instance . '/' . $name;
        $dir = dirname($to);
        if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) fail("cannot make the folder $dir");
        if (is_dir($to)) throw new RuntimeException("$name is a folder on the server");
        if (!@rename($from, $to)) fail("cannot move $name into place");
        $moved++;
    }
    if (function_exists('opcache_reset')) @opcache_reset();

    $result = array('ok' => true, 'files' => $moved, 'build' => (string)@file_get_contents($instance . '/source/BUILD_INFO.txt'));
} catch (Throwable $e) {
    $result = array('ok' => false, 'error' => $e->getMessage(), 'moved' => $moved);
} finally {
    removeTree($staging);
    @unlink($zipPath);
}
answer($result['ok'] ? 200 : 500, $result);
