// Guard for the 11 "calls one parent, inherits another" weapons (classes batch 13, 2026-12-02). In legacy,
// PairedLightBoltCannon calls Pulse but inherits Particle, FuserArray calls Plasma but inherits Weapon, SeekerTorp calls
// Torpedo but inherits Weapon, and so on. The TS classes `extends` the parent they INHERIT and `super()` into it, so
// they run that parent's constructor instead of the one legacy calls. That is only the same behaviour because every
// constructor involved does nothing but call its own parent, ending in Weapon's: Pulse, Particle, Plasma, Laser ->
// Weapon; Torpedo -> Ballistic -> Weapon. If upstream ever gives one of them a body (a default field, say), the 11
// classes would silently skip it. This test fails then, in the legacy file (upstream's change) or the TS twin.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const PUBLIC = join(__dirname, '../../source/public');
const WHY =
    'must only call its parent: the calls-other-parent weapons (PairedLightBoltCannon, PlasmaArray, PlasmaBolt, FusionBomb, ' +
    'SeekerTorp, HvySeekerTorp, LaserCannonLance, NexusParticleBolter, NexusLtEnhPlasmaFtr, NexusSmallXrayLaser, FuserArray) ' +
    'extend a different parent in TS and would silently skip anything else this constructor does. Port the change to those ' +
    'classes by hand (see .claude/skills/ts-port/SKILL.md, the classes batches decision table), then update this test.';

// [name, file (without extension, under client/ and client-ts/), the parent its constructor must call]
const PARENTS: [string, string, string][] = [
    ['Pulse', 'model/weapon/pulse', 'Weapon'],
    ['Particle', 'model/weapon/particle', 'Weapon'],
    ['Plasma', 'model/weapon/plasma', 'Weapon'],
    ['Laser', 'model/weapon/laser', 'Weapon'],
    ['Torpedo', 'model/weapon/torpedo', 'Ballistic'],
    ['Ballistic', 'model/shipSystem', 'Weapon'],
];

const squash = (s: string) => s.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, ' ').trim();

function legacyBodies(name: string, file: string): string[] {
    const code = readFileSync(join(PUBLIC, 'client', file + '.js'), 'utf8');
    const re = new RegExp(`var ${name} = function ${name}\\(json, ship\\) \\{([^}]*)\\};`, 'g');
    return [...code.matchAll(re)].map((m) => squash(m[1]!));
}

function tsBodies(name: string, file: string): string[] {
    const code = readFileSync(join(PUBLIC, 'client-ts', file + '.ts'), 'utf8');
    const asClass = new RegExp(`class ${name} extends [\\w.]+ \\{\\s*constructor\\(json: \\w+, ship: Ship\\) \\{([^}]*)\\}`, 'g');
    const asFunction = new RegExp(`const ${name} = function ${name}\\(this: \\w+, json: \\w+, ship: Ship\\) \\{([^}]*)\\}`, 'g');
    return [...code.matchAll(asClass), ...code.matchAll(asFunction)].map((m) => squash(m[1]!));
}

describe('constructors the calls-other-parent weapons rely on', () => {
    for (const [name, file, parent] of PARENTS) {
        it(`${name} (legacy ${file}.js) only calls ${parent}`, () => {
            const bodies = legacyBodies(name, file);
            expect(bodies.length, `legacy ${name} constructor not found in ${file}.js`).toBeGreaterThan(0);
            for (const body of bodies) expect(body, `legacy ${name} ${WHY}`).toBe(`${parent}.call(this, json, ship);`);
        });
        it(`${name} (TS ${file}.ts) only calls ${parent}`, () => {
            const bodies = tsBodies(name, file);
            expect(bodies, `TS ${name} constructor not found in ${file}.ts`).toHaveLength(1);
            expect([`super(json, ship);`, `window.${parent}.call(this, json, ship);`], `TS ${name} ${WHY}`).toContain(bodies[0]);
        });
    }
});
