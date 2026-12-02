// Field rules for the system/weapon ES classes (user, 2026-12-02). tsconfig targets ES2022 with standard class
// fields, so a non-`declare` field would be (re)defined after the parent constructor ran and reset what it copied
// from the server JSON. So: server/parent fields are `declare` only, and there are no field initialisers (defaults
// are assigned in the constructor, after the parent call, in legacy's order). This test fails on any class field
// (static or not) in model/shipSystem.ts, model/system/ or model/weapon/ that isn't `declare`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'rolldown/parseAst';
import { describe, expect, it } from 'vitest';

const MODEL = join(__dirname, '../../source/public/client-ts/model');
const FILES = [
    join(MODEL, 'shipSystem.ts'),
    ...['system', 'weapon'].flatMap((dir) =>
        readdirSync(join(MODEL, dir)).filter((f) => f.endsWith('.ts')).map((f) => join(MODEL, dir, f))
    ),
];

// The installed TypeScript (7, native) has no JS API, so the files are parsed with rolldown's TS parser (oxc).
function undeclaredFields(code: string, label: string): string[] {
    const found: string[] = [];
    const visit = (node: unknown): void => {
        if (Array.isArray(node)) { node.forEach(visit); return; }
        if (!node || typeof node !== 'object') return;
        const n = node as { type?: string; declare?: boolean; key?: { name?: string }; start?: number };
        if ((n.type === 'PropertyDefinition' || n.type === 'AccessorProperty') && !n.declare) {
            const line = code.slice(0, n.start).split('\n').length;
            found.push(`${label}:${line} ${n.key?.name}`);
        }
        Object.values(n).forEach(visit);
    };
    visit(parseAst(code, { lang: 'ts' }));
    return found;
}

describe('system/weapon class fields', () => {
    it('scans the class files', () => {
        expect(FILES.length).toBeGreaterThan(20);
    });

    it('has no class field that is not `declare`', () => {
        expect(FILES.flatMap((f) => undeclaredFields(readFileSync(f, 'utf8'), f.slice(MODEL.length + 1)))).toEqual([]);
    });

    it('would catch one (self-check)', () => {
        const probe = 'function f() { class A extends B { x = 1; declare y: number; static z: number; declare static w: number; m() {} } }';
        expect(undeclaredFields(probe, 'probe')).toEqual(['probe:1 x', 'probe:1 z']);
    });
});
