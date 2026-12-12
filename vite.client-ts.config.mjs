import { defineConfig } from 'vite';
import path from 'path';

// Build for the client (.claude/skills/ts-port/SKILL.md): `yarn build` / `yarn watch`. The legacy JS
// client and its builds (bundle-legacy.js, the UI.bundle.js React build, the three shim) were retired
// in 2026-12.
//
// Output is plain ES modules, one per page, loaded with <script type="module"> by game.php,
// gamelobby.php and shipEditor.php. Code shared by the pages goes into chunks/ with hashed names, so
// the browser cache stays correct across deploys.
//
// The built .js files are committed, because deploys copy source/ as-is; the source maps are not
// (.gitignore).
const root = path.resolve(import.meta.dirname, 'source/public/client-ts');

export default defineConfig({
    // URLs of emitted files (the sky's removeStars worker) relative to the script that loads them (dist/...), not
    // the site root: the pages are served from source/public (and on the test server from a sub-folder)
    base: './',
    // The React UI (Phase 4) is fully ported since React batch 12: the entries import
    // client-ts/UI/reactJs/UI.tsx, so no legacy React file (.js with JSX) is in this build, and the
    // fv:jsx-in-js / fv:legacy-react plugins (scripts/vite-react.mjs) are only used by the legacy
    // UI.bundle.js build and the tests. reactSwap.test.ts checks that every legacy React file has a twin.
    oxc: { jsx: { runtime: 'automatic' } },
    define: {
        'process.env.NODE_ENV': JSON.stringify('production'),
        // Some libraries read process.env.
        'process.env': {}
    },
    build: {
        outDir: path.join(root, 'dist'),
        emptyOutDir: true,
        target: 'es2022',
        sourcemap: true,
        modulePreload: false,
        // dist/manifest.json: which chunks each entry imports. AssetLoader::modulePreloadTags() reads it so the
        // pages can start downloading the big chunks with the entry, instead of a round trip later.
        manifest: 'manifest.json',
        rolldownOptions: {
            input: {
                game: path.join(root, 'entry/game.ts'),
                lobby: path.join(root, 'entry/lobby.ts'),
                shipEditor: path.join(root, 'entry/shipEditor.ts')
            },
            output: {
                // Keep function and class `name`s through minification. Legacy code reads them
                // (e.g. combatLog keys on weapon.constructor.name), and the legacy bundle never
                // renames identifiers - without this a ported class would be called "i".
                keepNames: true,
                entryFileNames: '[name].js',
                chunkFileNames: 'chunks/[name]-[hash].js',
                assetFileNames: 'assets/[name]-[hash][extname]'
            }
        }
    }
});
