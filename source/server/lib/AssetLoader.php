<?php declare(strict_types=1);
class AssetLoader {
    /**
     * Appends a filemtime-based version string to the asset URL
     * to ensure immediate updates and enable long-term caching.
     * 
     * @param string $path The path relative to the 'public' directory
     * @return string The versioned URL
     */
    public static function getAssetUrl($path) {
        // Find the public directory relative to this file
        // This file: server/lib/AssetLoader.php
        // Root: server/lib/../../
        $publicDir = dirname(__DIR__, 2) . '/public/';
        $fullPath = $publicDir . $path;

        if (file_exists($fullPath)) {
            $version = filemtime($fullPath);
            return $path . '?v=' . $version;
        }

        return $path;
    }

    /**
     * <link rel="modulepreload"> tags for a client entry (e.g. 'game.js') and every chunk it imports,
     * read from client-ts/dist/manifest.json (written by the Vite build). Printed in the page's
     * <head>, so the browser fetches the chunks (2.5 MB for the game) while it is still reading the
     * page, not only once the entry has arrived and named them. The entry gets its ?v=mtime; the
     * chunks have hashed names. Empty if there is no manifest (the page still works, only later).
     *
     * @param string $entryFile The entry's file name in client-ts/dist ('game.js', 'lobby.js', 'shipEditor.js')
     * @return string
     */
    public static function modulePreloadTags($entryFile): string {
        $distDir = dirname(__DIR__, 2) . '/public/client-ts/dist/';
        $json = @file_get_contents($distDir . 'manifest.json');
        $manifest = $json === false ? null : json_decode($json, true);
        if (!is_array($manifest)) {
            return '';
        }

        $start = null;
        foreach ($manifest as $key => $chunk) {
            if (isset($chunk['file']) && $chunk['file'] === $entryFile && !empty($chunk['isEntry'])) {
                $start = $key;
                break;
            }
        }
        if ($start === null) {
            return '';
        }

        $tags = '<link rel="modulepreload" href="' . htmlspecialchars(self::getAssetUrl('client-ts/dist/' . $entryFile)) . '">' . "\n";
        $seen = array($start => true);
        $queue = isset($manifest[$start]['imports']) ? $manifest[$start]['imports'] : array();
        while ($queue) {
            $key = array_shift($queue);
            if (isset($seen[$key]) || !isset($manifest[$key]['file'])) {
                continue;
            }
            $seen[$key] = true;
            $tags .= '<link rel="modulepreload" href="client-ts/dist/' . htmlspecialchars($manifest[$key]['file']) . '">' . "\n";
            if (isset($manifest[$key]['imports'])) {
                $queue = array_merge($queue, $manifest[$key]['imports']);
            }
        }
        return $tags;
    }

    /**
     * A short token identifying the currently-deployed code version.
     *
     * Derived from the newest mtime of the TS client's entry files (client-ts/dist), which
     * change whenever any client code changes: they import the hashed chunk names. (Until the
     * legacy client was retired, 2026-12, this was the mtime of client/game.legacy.bundle.js.)
     * Use it to scope server-side caches (e.g. APCu gamedata JSON, the image cache) so a deploy
     * automatically orphans entries produced by the previous code — otherwise stale, old-shape
     * JSON can survive a patch and be served to clients running the new client (mismatched
     * system ids/counts, etc.), and players would need a hard reload after each patch.
     *
     * Cached in a static so repeated calls within a request don't re-stat.
     *
     * @return string e.g. "v1718900000" (or "v0" if no entry file is found)
     */
    public static function getDeployVersion(): string {
        static $deployVersion = null;
        if ($deployVersion !== null) {
            return $deployVersion;
        }

        $publicDir = dirname(__DIR__, 2) . '/public/';
        $candidates = [
            'client-ts/dist/game.js',
            'client-ts/dist/lobby.js',
            'client-ts/dist/shipEditor.js',
        ];

        $mtime = 0;
        foreach ($candidates as $rel) {
            $full = $publicDir . $rel;
            if (file_exists($full)) {
                $mtime = max($mtime, filemtime($full));
            }
        }
        // The CI deploy's stamp (source/BUILD_INFO.txt, written by .github/workflows/release.yml): that
        // deploy uploads only the files that changed, so a server-only patch leaves the entry files
        // above untouched - the stamp is new on every deploy, so the caches still turn over.
        $stamp = dirname(__DIR__, 2) . '/BUILD_INFO.txt';
        if (file_exists($stamp)) {
            $mtime = max($mtime, filemtime($stamp));
        }

        $deployVersion = 'v' . $mtime;
        return $deployVersion;
    }
}
