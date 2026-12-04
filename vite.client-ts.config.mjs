import { defineConfig } from 'vite';
import path from 'path';

// Build for the TypeScript client (.claude/skills/ts-port/SKILL.md). Separate from vite.config.mjs,
// which builds the legacy React UI bundle in UMD library mode.
//
// Output is plain ES modules, one per page, loaded with <script type="module"> by game.php and
// gamelobby.php. Module scripts run in document order with the page's other deferred scripts,
// so the TS entry can be placed before the legacy bundle. Code shared by both pages goes into
// chunks/ with hashed names, so the browser cache stays correct across deploys.
//
// The built files are committed, like the other bundles, because deploys copy source/ as-is.
const root = path.resolve(import.meta.dirname, 'source/public/client-ts');

export default defineConfig({
    // The React UI (Phase 4) is fully ported since React batch 12: the entries import
    // client-ts/UI/reactJs/UI.tsx, so no legacy React file (.js with JSX) is in this build, and the
    // fv:jsx-in-js / fv:legacy-react plugins (scripts/vite-react.mjs) are only used by the legacy
    // UI.bundle.js build and the tests. reactSwap.test.ts checks that every legacy React file has a twin.
    oxc: { jsx: { runtime: 'automatic' } },
    define: {
        'process.env.NODE_ENV': JSON.stringify('production'),
        // As in vite.config.mjs (the legacy UI.bundle.js build): some libraries read process.env.
        'process.env': {}
    },
    build: {
        outDir: path.join(root, 'dist'),
        emptyOutDir: true,
        target: 'es2022',
        sourcemap: true,
        modulePreload: false,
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
