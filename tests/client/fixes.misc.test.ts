/**
 * ts-client-fixes, misc: combatLog.logFireOrders switched the LIVE weapon into each printed order's mode and left it there,
 * so printing a past turn (or a replay line) re-armed the player's weapon in that turn's mode. It now puts every weapon
 * back once the header is written. As the other fixes.* tests: the TS leaves the weapon as it was (raw legacy did not),
 * and answers as recorded (data/recorded/fixes.misc.*.json, recorded while still compared with the patched legacy,
 * support/legacyFixes/misc.ts, and with the UNPATCHED legacy's printed lines).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { outcome, toPlain } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const jq = () => ({}); // the ready handlers (the log's control bar) are not under test: never run
const KEYS = ['gamedata', 'shipManager', 'weaponManager', 'mathlib', 'botPanel', 'combatLog', '$', 'jQuery'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

/** A three-mode weapon whose per-mode readout follows its mode, as updateFiringModeData does; `switches` counts the calls. */
function weapon(mode: number, modes: Record<number, string> = { 1: 'Raking', 2: 'Piercing', 3: 'Sustained' }) {
    const keys = Object.keys(modes).map(Number);
    return {
        id: 5, displayName: 'Laser', firingMode: mode, firingModes: modes, damageReadout: 'dmg-' + mode, switches: 0,
        changeFiringMode() {
            const next = keys[(keys.indexOf(this.firingMode) + 1) % keys.length]!;
            this.firingMode = next; this.damageReadout = 'dmg-' + next; this.switches++;
        }
    };
}

function globals(wpn: Any) {
    const shooter = { id: 1, name: 'Alpha', systems: [wpn] };
    const target = { id: 2, name: 'Beta', systems: [] };
    return {
        $: jq, jQuery: jq,
        gamedata: { turn: 4, getShip: (id: number) => (id === 1 ? shooter : id === 2 ? target : null), getShipLogColorCss: () => '' },
        shipManager: {
            systems: { getSystem: (_s: Any, id: number) => (id === wpn.id ? wpn : null), getDisplayName: () => 'Laser' },
            criticals: { hasCriticalOnTurn: () => false, sufferedCritThisTurn: () => false }
        },
        weaponManager: {
            isTerrainReturnDamage: () => false, getDamagesCausedBy: () => undefined,
            doShortLogText: (fire: Any) => fire.damageclass === 'TerrainCrash'
        },
        mathlib: { arrayIsEmpty: (a: Any) => !a || a.length === 0 },
        botPanel: undefined
    };
}

const order = (firingMode: number, extra: Record<string, unknown> = {}) => ({
    id: 10 + firingMode, shooterid: 1, targetid: 2, weaponid: 5, firingMode, turn: 3, shots: 1, shotshit: 1, intercepted: 0,
    needed: 50, notes: '', pubnotes: '', damageclass: 'Laser', type: 'normal', x: 'null', y: 'null', ...extra
});

function run(mode: number, orders: Any[]) {
    const wpn = weapon(mode);
    Object.assign(w, globals(wpn));
    loadPortedFiles(['client/combatLog.js'], window);
    const C: Any = w.combatLog;
    const result = outcome(() => C.logFireOrders(orders, true, null, null));
    return { result: toPlain(result), mode: wpn.firingMode, readout: wpn.damageReadout };
}

describe('combatLog.logFireOrders leaves the live weapon in the mode it was in', () => {
    const cases: [number, Any[]][] = [
        [1, [order(1)]], [1, [order(2)]], [1, [order(3), order(3)]], [2, [order(1), order(3)]], [3, [order(9)]],
        [2, [order(3, { damageclass: 'TerrainCrash' })]], // the early return
        [1, [order(2, { damageclass: 'TerrainCrash', notes: 'COLLISION!' })]]
    ];

    it('prints the same line as recorded (raw legacy\'s); the weapon goes back (raw legacy left it switched)', async () => {
        const rec: unknown[] = [];
        for (const [mode, orders] of cases) {
            const label = `${mode} ${JSON.stringify(orders.map((o: Any) => [o.firingMode, o.damageclass]))}`;
            const ts = run(mode, orders);
            rec.push([label, ts]);
            expect(ts.result, label).toHaveProperty('ok');
            expect(ts.mode, label).toBe(mode);
            expect(ts.readout, label).toBe('dmg-' + mode);
        }
        await expectRecorded(rec, 'fixes.misc.logFireOrders');
    });

    it('the printed header names the order\'s mode', () => {
        const ts = run(1, [order(2)]);
        expect(String((ts.result as Any).ok)).toContain('(Piercing)');
    });
});
