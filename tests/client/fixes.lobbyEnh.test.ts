/**
 * ts-client-fixes, lobbyEnhancements.js: resetEnhancementMarkersShip/Fighter never cleared GUNSIGHT, the MINE_ACC/ARM/DMG/
 * RANG/SIGN, AMMO_Z and MINE_AML/BML/CML markers (nor the flight's AMMO_DUM), so after the edit-confirm rebuild (systems and
 * signature back to the blueprint's, then apply()) those enhancements were lost; setEnhancementsFighter summed the bought
 * missiles over every magazine of every craft and added that sum to each magazine (a flight of N craft showed N times the
 * rounds, capped and taken out of the first ammo line); the three Chouka Vedas mines all wrote one "- Basic Mine:" line
 * (the server writes "- Vedas-A/B/C:", AmmoVedasA/B/C, and the blueprint already lists "- Vedas-A: 0"). As the other
 * fixes.* tests: the TS answers as intended, and as recorded (data/recorded/fixes.lobbyEnh.*.json, recorded while still
 * compared with the patched legacy, support/legacyFixes/lobbyEnh.ts, and with the UNPATCHED legacy where it worked).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { toPlain } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['lobbyEnhancements', 'officers', 'systemEnhancements'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

const FILE = 'client/lobbyEnhancements.js';

function worlds() {
    delete w.officers; delete w.systemEnhancements;
    loadPortedFiles([FILE], window);
    return { ts: w as Any };
}

const row = (id: string, count: number): Any[] => [id, `${id} name`, count, 10, 1, 0];

/* ------------------------------------------------------------- the edit: reset, then apply again */

function mineShipSystems(): Any[] {
    return [
        { id: 1, name: 'structure', armour: 2, data: {} },
        { id: 2, name: 'ProximityMine', minDamage: 10, maxDamage: 12, data: { Damage: '10-12' } },
        { id: 3, name: 'CaptorMine', minDamage: 8, maxDamage: 8, range: 3, data: { Damage: 8, Range: 3 } },
        { id: 4, name: 'ammoMagazine', output: 0, data: { Special: 'Technical system.<br>Total rounds: 0/32<br> - Vedas-A: 0' } }
    ];
}

function mineShip(): Any {
    return {
        id: 7, name: 'Mines', flight: false, signature: 5, detectedSignature: 5, mineType: 'DEW', systems: mineShipSystems(),
        enhancementOptions: [row('GUNSIGHT', 1), row('MINE_ACC', 1), row('MINE_ARM', 1), row('MINE_DMG', 2), row('MINE_RANG', 1),
            row('MINE_SIGN', 3), row('AMMO_Z', 2), row('MINE_AML', 3), row('MINE_BML', 2), row('MINE_CML', 1)]
    };
}

function ftrMagazine(id: number): Any {
    return { id, name: 'ammoMagazine', output: 0, data: { Special: 'Technical system.<br>Total rounds: 0/12<br> - Basic Missile: 0' } };
}

function flight(craft: number, options: Any[][]): Any {
    const systems = [];
    for (let i = 0; i < craft; i++) systems.push({ id: i + 1, name: 'craft', systems: [ftrMagazine(100 + i)] });
    return { id: 9, name: 'Flight', flight: true, systems, enhancementOptions: options };
}

/** Buy, then the gamelobby edit-confirm: systems and signature back to the blueprint's, the markers reset, apply() again. */
function editShip(W: Any): Any {
    const ship = mineShip();
    W.lobbyEnhancements.apply(ship);
    ship.systems = mineShipSystems();
    ship.signature = 5; ship.detectedSignature = 5;
    W.lobbyEnhancements.resetEnhancementMarkersShip(ship);
    W.lobbyEnhancements.apply(ship);
    return toPlain(ship) as Any;
}

function editFlight(W: Any): Any {
    const unit = flight(1, [row('AMMO_DUM', 2)]);
    W.lobbyEnhancements.apply(unit);
    unit.systems = flight(1, []).systems;
    W.lobbyEnhancements.resetEnhancementMarkersFighter(unit);
    W.lobbyEnhancements.apply(unit);
    return toPlain(unit) as Any;
}

describe('lobbyEnhancements.resetEnhancementMarkersShip / Fighter', () => {
    it('an edit re-applies the mine, AMMO_Z and Vedas enhancements (raw legacy lost them)', async () => {
        const { ts } = worlds();
        const got = editShip(ts);
        await expectRecorded(got, 'fixes.lobbyEnh.editShip');
        // as bought the first time
        const once = mineShip();
        ts.lobbyEnhancements.apply(once);
        expect(got).toEqual(toPlain(once));
        expect(got.signature).toBe(8);
        expect(got.detectedSignature).toBe(8);
        expect(got.systems[0].armour).toBe(3);
        expect(got.systems[1].data.Damage).toBe('12-14');
        expect(got.systems[2].range).toBe(4);
        expect(got.systems[3].data.Special).toContain('- Antimine Missile: 2');
        expect(got.systems[3].data.Special).toContain('Total rounds: 8/32');
        for (const m of ['gunsightEnh', 'mineAccEnh', 'mineArmEnh', 'mineDmgEnh', 'mineRangEnh', 'mineSignEnh', 'ammoZEnh', 'ammoAMLEnh', 'ammoBMLEnh', 'ammoCMLEnh']) {
            expect(got[m], m).toBe(true);
        }
    });

    it('an edit re-applies a flight\'s Dummy Missiles (raw legacy lost them)', async () => {
        const { ts } = worlds();
        const got = editFlight(ts);
        await expectRecorded(got, 'fixes.lobbyEnh.editFlight');
        const mag = got.systems[0].systems[0];
        expect(mag.data.Special).toContain('- Dummy Missile: 2');
        expect(mag.output).toBe(2);
        expect(got.fdumEnh).toBe(true);
    });

    it('clears every marker it was missing (raw legacy left them set)', () => {
        const { ts } = worlds();
        const SHIP: Record<string, string> = { GUNSIGHT: 'gunsightEnh', MINE_ACC: 'mineAccEnh', MINE_ARM: 'mineArmEnh', MINE_DMG: 'mineDmgEnh',
            MINE_RANG: 'mineRangEnh', MINE_SIGN: 'mineSignEnh', AMMO_Z: 'ammoZEnh', MINE_AML: 'ammoAMLEnh', MINE_BML: 'ammoBMLEnh', MINE_CML: 'ammoCMLEnh' };
        const run = (W: Any) => {
            const ship: Any = { flight: false, systems: mineShipSystems(), enhancementOptions: Object.keys(SHIP).map((id) => row(id, 1)) };
            for (const m of Object.values(SHIP)) ship[m] = true;
            W.lobbyEnhancements.resetEnhancementMarkersShip(ship);
            const unit: Any = flight(1, [row('AMMO_DUM', 1)]);
            unit.fdumEnh = true;
            W.lobbyEnhancements.resetEnhancementMarkersFighter(unit);
            return { ship: Object.fromEntries(Object.values(SHIP).map((m) => [m, ship[m]])), fdumEnh: unit.fdumEnh };
        };
        const got = run(ts);
        expect(got).toEqual({ ship: Object.fromEntries(Object.values(SHIP).map((m) => [m, false])), fdumEnh: false });
    });

    it('a ship with none of the newly reset ids resets as recorded (raw legacy\'s)', async () => {
        const { ts } = worlds();
        const run = (W: Any) => {
            const ship: Any = { flight: false, systems: [ftrMagazine(1)], enhancementOptions: [row('ELITE_CREW', 1), row('AMMO_L', 2), row('AMMO_X', 1)],
                eliteEnh: true, ammoLEnh: true, ammoXEnh: true, gunsightEnh: 'kept' };
            W.lobbyEnhancements.resetEnhancementMarkersShip(ship);
            return toPlain(ship) as Any;
        };
        const got = run(ts);
        await expectRecorded(got, 'fixes.lobbyEnh.resetOthers');
        expect(got.gunsightEnh).toBe('kept');
    });
});

/* ------------------------------------------------------------- fighter magazines: the round total */

describe('lobbyEnhancements.setEnhancementsFighter', () => {
    const buy = (W: Any, craft: number, options: Any[][]) => {
        const unit = flight(craft, options);
        W.lobbyEnhancements.apply(unit);
        return (toPlain(unit) as Any).systems.map((c: Any) => ({ special: c.systems[0].data.Special, output: c.systems[0].output }));
    };

    it('each magazine counts its own rounds once (raw legacy added the whole flight\'s)', async () => {
        const { ts } = worlds();
        const options = [row('AMMO_FB', 4), row('AMMO_FH', 1)];
        await expectRecorded([1, 3, 6].map((craft) => buy(ts, craft, options)), 'fixes.lobbyEnh.fighterRounds');
        for (const craft of [1, 3, 6]) {
            const got = buy(ts, craft, options);
            for (const mag of got) {
                expect(mag.output).toBe(5);
                expect(mag.special).toContain('Total rounds: 5/12');
                expect(mag.special).toContain('- Basic Missile: 4');
                expect(mag.special).toContain('- Heavy Missile: 1');
            }
        }
    });

    it('a full magazine still caps at its capacity as recorded (raw legacy\'s, one craft)', async () => {
        const { ts } = worlds();
        const options = [row('AMMO_FB', 9), row('AMMO_FL', 6)];
        const got = buy(ts, 1, options);
        await expectRecorded(got, 'fixes.lobbyEnh.fighterFull');
        expect(got[0].output).toBe(12);
    });
});

/* ------------------------------------------------------------- the Chouka Vedas mines */

describe('lobbyEnhancements.setEnhancementsShip: Vedas mines', () => {
    const buy = (W: Any, options: Any[][]) => {
        const ship: Any = { flight: false, systems: mineShipSystems(), enhancementOptions: options };
        W.lobbyEnhancements.apply(ship);
        return ship.systems[3].data.Special as string;
    };

    it('each Vedas mine has its own line, under the server\'s name (raw legacy wrote one "Basic Mine" line)', () => {
        const { ts } = worlds();
        const options = [row('MINE_AML', 3), row('MINE_BML', 2), row('MINE_CML', 1)];
        const got = buy(ts, options);
        expect(got).toBe('Technical system.<br>Total rounds: 6/32<br> - Vedas-A: 3<br>- Vedas-B: 2<br>- Vedas-C: 1');
    });

    it('the Ballistic and Abbai basic mines are unchanged (as recorded)', async () => {
        const { ts } = worlds();
        await expectRecorded([[row('MINE_BLB', 4)], [row('MINE_MLB', 2), row('MINE_MLW', 1)]].map((options) => buy(ts, options)), 'fixes.lobbyEnh.basicMines');
    });
});

/* ------------------------------------------------------------- Markab Religious Fervor */

describe('lobbyEnhancements.setEnhancementsShip: MARK_FERV', () => {
    it('adds +1 toHitBonus per level, as the server (raw legacy left it out); the rest as recorded', async () => {
        const { ts } = worlds();
        const run = (W: Any, count: number) => {
            const ship: Any = { flight: false, systems: [], toHitBonus: 1, iniativebonus: 20, forwardDefense: 13, sideDefense: 15,
                enhancementOptions: [row('MARK_FERV', count)] };
            W.lobbyEnhancements.apply(ship);
            return toPlain(ship) as Any;
        };
        await expectRecorded([0, 1, 2].map((count) => run(ts, count)), 'fixes.lobbyEnh.markFerv');
        for (const count of [0, 1, 2]) {
            const got = run(ts, count);
            expect(got.toHitBonus).toBe(1 + count);
            expect(got.iniativebonus).toBe(20 + count * 10);
        }
    });
});
