// Vite plugins shared by the React builds and the client tests (TYPESCRIPT_CLIENT_PLAN.md, Phase 4).
//
// jsxInJs: FV's legacy React files are .js with JSX inside. Vite 8 reads .js as plain JavaScript,
// so this compiles their JSX first (it used to live in vite.config.mjs alone).
//
// legacyReact: how the TS client swaps ported React components in, one file at a time.
//   - `legacyReact/<path>` imports the legacy module `client/UI/reactJs/<path>.js`. Ported .tsx
//     files use it for siblings that are still legacy (types: legacyReact.d.ts).
//   - With `redirect` on (the TS build), any import that lands on a legacy React file that has a
//     TS twin (`client-ts/UI/reactJs/<same path>.tsx` / `.ts`, or `<dir>/index.tsx` / `.ts`) loads
//     the twin instead, so legacy components still in the bundle use the ported ones, and every
//     module exists once. The twin's existence is the switch: no list to keep.
//   - The tests leave `redirect` off: there the legacy side must stay all legacy.
import { transformWithOxc } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const LEGACY_REACT_DIR = path.join(ROOT, 'source/public/client/UI/reactJs');
export const TS_REACT_DIR = path.join(ROOT, 'source/public/client-ts/UI/reactJs');
const PREFIX = 'legacyReact/';

export function jsxInJs(filter = /source\/.*\.js$/) {
    return {
        name: 'fv:jsx-in-js',
        enforce: 'pre',
        transform: {
            filter: { id: filter },
            async handler(code, id) {
                const result = await transformWithOxc(code, id, { lang: 'jsx', jsx: { runtime: 'automatic' } });
                return { code: result.code, map: result.map };
            }
        }
    };
}

function firstExisting(candidates) {
    return candidates.find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
}

/** The legacy React file an import path (without extension) points at, or undefined. */
function legacyFile(base) {
    return firstExisting([base, base + '.js', path.join(base, 'index.js')]);
}

/** The ported twin of a legacy React file, or undefined. */
export function tsTwin(legacyPath) {
    const rel = path.relative(LEGACY_REACT_DIR, legacyPath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) return undefined;
    const stem = path.join(TS_REACT_DIR, rel.replace(/\.js$/, ''));
    return firstExisting([stem + '.tsx', stem + '.ts']);
}

export function legacyReact({ redirect }) {
    return {
        name: 'fv:legacy-react',
        enforce: 'pre',
        resolveId(source, importer) {
            let target;
            if (source.startsWith(PREFIX)) {
                target = legacyFile(path.join(LEGACY_REACT_DIR, source.slice(PREFIX.length)));
                if (!target) this.error(`legacyReact: no legacy React file for '${source}'`);
            } else if (redirect && source.startsWith('.') && importer && importer.startsWith(LEGACY_REACT_DIR)) {
                target = legacyFile(path.resolve(path.dirname(importer), source));
            }
            if (!target) return null;
            return (redirect && tsTwin(target)) || target;
        }
    };
}
