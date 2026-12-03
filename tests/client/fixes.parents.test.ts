/**
 * ts-client-fixes: 11 weapons called one parent's constructor and inherited another (PlasmaArray called Plasma and
 * inherited Laser, ...). Each now calls and inherits the parent its name, its PHP class or the server's weaponClass
 * names (PairedLightBoltCannon: Particle, NexusSmallXrayLaser: Laser). Every base involved (Plasma, Laser, Particle,
 * Pulse, Torpedo, Ballistic) only calls its own parent, and nothing tests instanceof against them, so the change is
 * to the prototype chain alone.
 *
 * Replaces classParents.test.ts, which guarded the TS for extending a different parent than legacy called.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { globSync } from 'node:fs';
import { CLASS_FILE_ORDER, legacyClassWorld, tsClassWorld, type ClassWorld } from './support/classFiles';
import { legacySource, rawLegacySource } from './support/legacyFixes';
import { PUBLIC_DIR } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FIXED: Array<[string, string, string]> = [
    // class, file, parent
    ['PlasmaArray', 'customDevelopment', 'Plasma'], ['PlasmaBolt', 'customDevelopment', 'Plasma'],
    ['FusionBomb', 'customDevelopment', 'Torpedo'], ['SeekerTorp', 'customDevelopment', 'Torpedo'], ['HvySeekerTorp', 'customDevelopment', 'Torpedo'],
    ['LaserCannonLance', 'customDevelopment', 'Laser'],
    ['NexusParticleBolter', 'customNexus', 'Particle'], ['NexusLtEnhPlasmaFtr', 'customNexus', 'Plasma'], ['NexusSmallXrayLaser', 'customNexus', 'Laser'],
    ['FuserArray', 'plasma', 'Plasma'], ['PairedLightBoltCannon', 'pulse', 'Particle']
];

/** Every legacy class whose constructor calls one parent and whose prototype inherits another. */
function mismatches(read: (file: string) => string): string[] {
    const out: string[] = [];
    const files = globSync('client/model/**/*.js', { cwd: PUBLIC_DIR });
    for (const file of files.sort()) {
        const code = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
        for (const m of code.matchAll(/var (\w+)\s*=\s*function\s*\w*\s*\([^)]*\)\s*\{/g)) {
            const name = m[1]!;
            const called = /(\w+)\.call\(\s*this/.exec(code.slice(m.index! + m[0].length, m.index! + m[0].length + 600))?.[1];
            // the prototype assignment that follows this definition (NexusHeavyMaser is defined twice)
            const after = code.slice(m.index!);
            const inherits = new RegExp(`\\b${name}\\.prototype\\s*=\\s*Object\\.create\\(\\s*(\\w+)\\.prototype`).exec(after)?.[1];
            if (called && inherits && called !== inherits) out.push(name);
        }
    }
    return out;
}

const open: ClassWorld[] = [];
afterEach(() => { while (open.length) open.pop()!.restore(); });

describe('weapons call and inherit one parent', () => {
    it('legacy had exactly these 11 mismatches; with the fixes, none', () => {
        expect(mismatches(rawLegacySource).sort()).toEqual(FIXED.map((f) => f[0]).sort());
        expect(mismatches(legacySource)).toEqual([]);
    });

    for (const [cls, file, parent] of FIXED) {
        it(`${cls} inherits ${parent} in the TS and the patched legacy (raw legacy did not), and builds the same weapon`, () => {
            const path = `client/model/weapon/${file}.js`;
            const extra = CLASS_FILE_ORDER.slice(0, CLASS_FILE_ORDER.indexOf(path));
            const ts = tsClassWorld(1, [path], extra);
            open.push(ts);
            const patched = legacyClassWorld(1, [path], extra);
            const raw = legacyClassWorld(1, [path], extra, true);
            for (const W of [ts.W, patched.W]) {
                expect(Object.getPrototypeOf(W[cls].prototype), cls).toBe(W[parent].prototype);
                expect(new W[cls]({ id: 3, name: cls, data: {}, fireOrders: [] }, { id: 1, systems: [] }) instanceof W[parent]).toBe(true);
            }
            // raw legacy inherited another parent (PairedLightBoltCannon already inherited Particle: it called Pulse)
            if (cls !== 'PairedLightBoltCannon') expect(Object.getPrototypeOf(raw.W[cls].prototype)).not.toBe(raw.W[parent].prototype);
            const own = (W: Any) => { const w = new W[cls]({ id: 3, name: cls, data: {}, fireOrders: [], firingMode: 1 }, { id: 1, systems: [] }); return JSON.stringify(Object.keys(w).sort().map((k) => [k, typeof w[k]])); };
            expect(own(ts.W)).toBe(own(raw.W));
        });
    }
});
