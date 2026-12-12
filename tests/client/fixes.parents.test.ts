/**
 * ts-client-fixes: 11 weapons called one parent's constructor and inherited another (PlasmaArray called Plasma and
 * inherited Laser, ...). Each now calls and inherits the parent its name, its PHP class or the server's weaponClass
 * names (PairedLightBoltCannon: Particle, NexusSmallXrayLaser: Laser). Every base involved (Plasma, Laser, Particle,
 * Pulse, Torpedo, Ballistic) only calls its own parent, and nothing tests instanceof against them, so the change is
 * to the prototype chain alone.
 *
 * Replaces classParents.test.ts, which guarded the TS for extending a different parent than legacy called. Each weapon's
 * own fields (names and types) are recorded (data/recorded/fixes.parents.own.<class>.json, recorded while they still
 * matched the raw legacy's).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { CLASS_FILE_ORDER, tsClassWorld, type ClassWorld } from './support/classFiles';
import { expectRecorded } from './support/recorded';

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

const open: ClassWorld[] = [];
afterEach(() => { while (open.length) open.pop()!.restore(); });

describe('weapons call and inherit one parent', () => {
    for (const [cls, file, parent] of FIXED) {
        it(`${cls} inherits ${parent} (raw legacy did not), and builds the same weapon as recorded`, async () => {
            const path = `client/model/weapon/${file}.js`;
            const extra = CLASS_FILE_ORDER.slice(0, CLASS_FILE_ORDER.indexOf(path));
            const ts = tsClassWorld(1, [path], extra);
            open.push(ts);
            const W = ts.W;
            expect(Object.getPrototypeOf(W[cls].prototype), cls).toBe(W[parent].prototype);
            expect(new W[cls]({ id: 3, name: cls, data: {}, fireOrders: [] }, { id: 1, systems: [] }) instanceof W[parent]).toBe(true);
            const own = (W: Any) => { const w = new W[cls]({ id: 3, name: cls, data: {}, fireOrders: [], firingMode: 1 }, { id: 1, systems: [] }); return JSON.stringify(Object.keys(w).sort().map((k) => [k, typeof w[k]])); };
            await expectRecorded(JSON.parse(own(ts.W)), `fixes.parents.own.${cls}`);
        });
    }
});
