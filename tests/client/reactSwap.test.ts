/**
 * Keeps the React swap honest (scripts/vite-react.mjs, TYPESCRIPT_CLIENT_PLAN.md Phase 4): in the TS
 * build a legacy React file is replaced by its twin in client-ts/UI/reactJs/, found by path alone.
 * - every TS file there twins a legacy file at the same path (a typo would silently never swap in);
 * - no ported file still imports a sibling through `legacyReact/...` once that sibling is ported.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error -- plain .mjs build helper without types
import { LEGACY_REACT_DIR, TS_REACT_DIR, tsTwin } from '../../scripts/vite-react.mjs';

function filesUnder(dir: string): string[] {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? filesUnder(full) : [full];
    });
}

const tsFiles = filesUnder(TS_REACT_DIR).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'));

describe('React swap', () => {
    it('every ported React file twins a legacy one, and is what the build swaps in', () => {
        expect(tsFiles.length).toBeGreaterThan(0);
        for (const file of tsFiles) {
            const legacy = path.join(LEGACY_REACT_DIR, path.relative(TS_REACT_DIR, file).replace(/\.tsx?$/, '.js'));
            expect(fs.existsSync(legacy), `${file} has no legacy twin`).toBe(true);
            expect(tsTwin(legacy)).toBe(file);
        }
    });

    it('no ported file imports an already-ported sibling through legacyReact/', () => {
        for (const file of tsFiles) {
            for (const match of fs.readFileSync(file, 'utf8').matchAll(/from\s+['"]legacyReact\/([^'"]+)['"]|import\s+['"]legacyReact\/([^'"]+)['"]/g)) {
                const target = match[1] ?? match[2] ?? '';
                const base = path.join(LEGACY_REACT_DIR, target);
                const legacy = [base + '.js', path.join(base, 'index.js')].find((f) => fs.existsSync(f));
                expect(legacy, `${file}: legacyReact/${target} not found`).toBeDefined();
                expect(tsTwin(legacy as string), `${file}: legacyReact/${target} is ported, import the twin`).toBeUndefined();
            }
        }
    });
});
