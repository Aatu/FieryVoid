// Vite plugins shared by the React builds and the client tests (.claude/skills/ts-port/SKILL.md, Phase 4).
//
// jsxInJs: FV's legacy React files are .js with JSX inside. Vite 8 reads .js as plain JavaScript,
// so this compiles their JSX first (it used to live in vite.config.mjs alone).
//
// legacyReact: `legacyReact/<path>` imports the legacy module `client/UI/reactJs/<path>.js`
// (types: legacyReact.d.ts). The comparison tests use it for the legacy side.
//   Until React batch 12 it also swapped each legacy React file that had a TS twin
//   (`client-ts/UI/reactJs/<same path>.tsx` / `.ts`) for the twin inside the TS build, which then
//   compiled the legacy UI.js; with UI.js ported the TS build has no legacy React file, and that
//   `redirect` mode and both plugins left vite.client-ts.config.mjs. tsTwin stays for reactSwap.test.ts.
import { transformWithOxc } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const LEGACY_REACT_DIR = path.join(ROOT, 'tests/client/legacy/client/UI/reactJs'); // the frozen legacy client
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

export function legacyReact() {
    return {
        name: 'fv:legacy-react',
        enforce: 'pre',
        resolveId(source) {
            if (!source.startsWith(PREFIX)) return null;
            const target = legacyFile(path.join(LEGACY_REACT_DIR, source.slice(PREFIX.length)));
            if (!target) this.error(`legacyReact: no legacy React file for '${source}'`);
            return target;
        }
    };
}
