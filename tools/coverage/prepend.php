<?php
/**
 * auto_prepend_file of tools/coverage/ini/pcov.ini: at the very end of the process, adds what PCOV saw (source/server
 * lines: 1 ran, -1 executable and never ran) to a coverage file. Nothing happens unless the extension is on.
 *   FV_COV_FILE=<path>   merge into this one file (flock): many short processes (a suite's steps) share it
 *   FV_COV_DIR=<dir>     else one file per process, <dir>/<pid>.cov (a smoke game)
 * The file is serialize([file => [line => 1|-1]]); merging keeps 1 over -1. tools/coverage/merge.php reads both.
 */
if (function_exists('pcov\\collect') && (getenv('FV_COV_FILE') || getenv('FV_COV_DIR'))) {
    $GLOBALS['__fvCovStart'] = microtime(true);
    \pcov\start(); //pcov.enabled alone records nothing here (PCOV 1.0.12, PHP 8.4)
    register_shutdown_function(function () {
        //registered from inside a shutdown function, so it runs after every other one (Manager's, the smoke game's)
        register_shutdown_function(function () {
            \pcov\stop();
            $cov = \pcov\collect(\pcov\all);
            $file = getenv('FV_COV_FILE');
            if (!$file) {
                $dir = getenv('FV_COV_DIR');
                if (!is_dir($dir)) @mkdir($dir, 0777, true);
                $meta = ['argv' => $_SERVER['argv'] ?? [], 'seconds' => round(microtime(true) - $GLOBALS['__fvCovStart'], 2)];
                file_put_contents("$dir/" . getmypid() . '-' . substr(md5(uniqid('', true)), 0, 6) . '.cov', serialize(['meta' => $meta, 'lines' => $cov]));
                return;
            }
            $fh = fopen($file, 'c+');
            flock($fh, LOCK_EX);
            $old = stream_get_contents($fh);
            $acc = $old !== '' ? unserialize($old) : [];
            foreach ($cov as $f => $lines) {
                if (!isset($acc[$f])) { $acc[$f] = $lines; continue; }
                $a = &$acc[$f];
                foreach ($lines as $l => $v) if ($v > 0 || !isset($a[$l])) $a[$l] = $v;
                unset($a);
            }
            ftruncate($fh, 0);
            rewind($fh);
            fwrite($fh, serialize($acc));
            fflush($fh);
            flock($fh, LOCK_UN);
            fclose($fh);
        });
    });
}
