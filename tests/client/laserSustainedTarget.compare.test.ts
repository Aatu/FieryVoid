/**
 * The "Current Target" initializationUpdate that laser.js copies into HeavyLaser, NeutronLaser,
 * ImprovedNeutronLaser, PowerLaser, MedPowerLaser and SpinalLaser (one shared helper in the TS laser.ts).
 * classfiles.compare.test.ts reaches it with data that never holds a "Current Target" already, so the delete
 * branch went unchecked; this pins both branches over edge values: overloading flags of many shapes, sustained
 * targets as {} / [] / one / two keys, a target getShip can't find, data with and without an old entry. Against a
 * recording (data/recorded/laserSustainedTarget.log.json, recorded while still compared with the legacy client).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { tsClassWorld, type ClassWorld } from './support/classFiles';
import { outcome, toPlain } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const LASER = 'client/model/weapon/laser.js';
const CLASSES = ['HeavyLaser', 'NeutronLaser', 'ImprovedNeutronLaser', 'PowerLaser', 'MedPowerLaser', 'SpinalLaser'];
const OVERLOADING: Any[] = [true, false, 1, 0, undefined, 'yes'];
const SUSTAINED: Any[] = [{}, [], { 5: 1 }, { 6: 1, 5: 1 }, { 9: 1 }, { '': 1 }];
const DATA: Any[] = [{}, { 'Current Target': 'Old Ship' }, { 'Current Target': 'Old Ship', Other: 2 }];

const open: ClassWorld[] = [];
afterEach(() => { while (open.length) open.pop()!.restore(); });

function run(W: Any): unknown[] {
    const log: unknown[] = [];
    const ships: Any[] = [{ id: 5, name: 'Five' }, { id: 6, name: 'Six' }];
    let overloading: Any;
    W.shipManager = { power: { isOverloading: (ship: Any, weapon: Any) => { log.push(['isOverloading', ship?.id, weapon?.id]); return overloading; } } };
    W.gamedata = { getShip: (id: Any) => { log.push(['getShip', id]); return ships.find((s) => s.id == id); } };
    const ship: Any = { id: 1, name: 'Shooter', systems: [] };
    for (const cls of CLASSES) {
        for (const o of OVERLOADING) {
            for (const st of SUSTAINED) {
                for (const d of DATA) {
                    overloading = o;
                    const w = new W[cls]({ id: 3, name: cls, data: {} }, ship);
                    w.sustainedTarget = JSON.parse(JSON.stringify(st));
                    w.data = { ...d };
                    const r = outcome(() => w.initializationUpdate() === w);
                    log.push([cls, String(o), JSON.stringify(st), JSON.stringify(d), r, toPlain(w.data)]);
                }
            }
        }
    }
    return log;
}

describe('laser.js sustained-laser initializationUpdate', () => {
    it('answers as recorded for every class and edge value', async () => {
        const tsW = tsClassWorld(1, [LASER]);
        open.push(tsW);
        const ts = run(tsW.W as Any);
        await expectRecorded(ts, 'laserSustainedTarget.log');
        // guards: both branches ran, and a missing target threw
        const flat = JSON.stringify(ts);
        expect(flat).toContain('"Current Target":"Five"');
        expect(flat).toContain('"threw"');
        expect(ts.filter((e: Any) => Array.isArray(e) && e[3] !== '{}' && !('Current Target' in (e[5] ?? {}))).length).toBeGreaterThan(0);
    });
});
