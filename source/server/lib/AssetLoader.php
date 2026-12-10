<?php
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
    public static function getDeployVersion() {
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

        $deployVersion = 'v' . $mtime;
        return $deployVersion;
    }
}
