/**
 * ts-client-fixes, gamedata.js: hasSlotSurrendered threw on an unknown slot (the initiative panel's filter);
 * setPhaseClass never removed phase5/phase0, so the body kept them next to the next phase's class;
 * hasShipIdentityChanged threw on a null ship entry (which ensureBlueprintsFor already skips); shipNameSpan printed
 * "[object Object]" for a ship object without an id;
 * the Pre-Firing and Firing commit checks skipped the ammo magazines of fighter flights (Initial Orders checked them). As
 * the other fixes.* tests: the TS answers as intended where legacy was wrong, and as recorded everywhere
 * (data/recorded/fixes.gamedata.*.json, recorded while still compared with the patched legacy, support/legacyFixes, and
 * with the UNPATCHED legacy where it worked).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/legacyWorld';
import { outcome } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const KEYS = ['gamedata', 'playerManager', 'shipManager', '$', 'jQuery', 'UI', 'confirm', 'ajaxInterface'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } document.body.className = ''; });

const SLOTS: Record<number, Any> = { 1: { id: 1, surrendered: null }, 2: { id: 2, surrendered: 3 }, 3: { id: 3, surrendered: 5 } };
const globals = () => ({
    $: jq, jQuery: jq,
    playerManager: { getSlotById: (id: number) => SLOTS[id] },
    shipManager: { shouldBeHidden: (ship: Any) => !!ship.hidden }
});

function worlds() {
    Object.assign(w, globals());
    loadPortedFiles(['client/gamedata.js'], window);
    return { ts: w as Any };
}

describe('gamedata.hasSlotSurrendered', () => {
    it('an unknown slot has not surrendered (raw legacy threw); known slots as raw legacy', async () => {
        const { ts } = worlds();
        const rec: unknown[] = [];
        const run = (W: Any, slot: number) => { W.gamedata.turn = 4; return outcome(() => W.gamedata.hasSlotSurrendered(slot)); };
        for (const slot of [1, 2, 3, 9]) {
            const got = run(ts, slot);
            rec.push([slot, got]);
            if (slot === 9) expect(got).toEqual(outcome(() => false));
        }
        await expectRecorded(rec, 'fixes.gamedata.hasSlotSurrendered');
        expect(run(ts, 2)).toEqual(outcome(() => true));
        expect(run(ts, 3)).toEqual(outcome(() => false));
    });
});

describe('gamedata.setPhaseClass', () => {
    it('the body has only the current phase class (raw legacy kept phase5/phase0)', async () => {
        const { ts } = worlds();
        const rec: unknown[] = [];
        const run = (W: Any, phases: number[]) => {
            document.body.className = 'other';
            for (const p of phases) { W.gamedata.gamephase = p; W.gamedata.setPhaseClass(); }
            return document.body.className;
        };
        const sequences = [[-1, 1, 2, 3, 4], [1, 2, 5, 3, 4, 1], [0, 1], [5, 3], [2, 1]];
        for (const seq of sequences) {
            const got = run(ts, seq);
            expect(got, seq.join()).toBe('other phase' + seq[seq.length - 1]);
            rec.push([seq, got]);
        }
        await expectRecorded(rec, 'fixes.gamedata.setPhaseClass');
    });
});

describe('gamedata.hasShipIdentityChanged', () => {
    it('skips a null ship entry (raw legacy threw); the rest as raw legacy', async () => {
        const { ts } = worlds();
        const rec: unknown[] = [];
        const run = (W: Any, json: Any[]) => {
            W.gamedata.identityReloadPending = false;
            W.gamedata.ships = [{ id: 1, phpclass: 'Hyperion', faction: 'EA' }, { id: 2, phpclass: 'Primus', faction: 'Centauri' }];
            W.gamedata.getShip = (id: number) => W.gamedata.ships.find((s: Any) => s.id == id) ?? null;
            return outcome(() => W.gamedata.hasShipIdentityChanged(json));
        };
        const same = [{ id: 1, phpclass: 'Hyperion', faction: 'EA' }, { id: 2, phpclass: 'Primus', faction: 'Centauri' }];
        for (const json of [same, [null, ...same], [same[0], null, same[1]], [same[1], same[0]], [{ id: 3, phpclass: 'X', faction: 'Y' }]]) {
            const label = JSON.stringify(json);
            const got = run(ts, json);
            expect(got, label).toEqual(outcome(() => false));
            rec.push([json, got]);
        }
        await expectRecorded(rec, 'fixes.gamedata.hasShipIdentityChanged');
    });
});

describe('gamedata.shipNameSpan', () => {
    it('a ship object without an id prints its name (raw legacy: [object Object]); the rest as raw legacy', async () => {
        const { ts } = worlds();
        const rec: unknown[] = [];
        const cases: Array<[Any, Any]> = [
            [{ id: 4, name: 'Bin\'Tak', shipClass: 'Bin\'Tak' }, undefined],
            [{ id: 4, name: 'Bin\'Tak', shipClass: 'Bin\'Tak' }, '- Bin\'Tak'],
            [{ id: 5, name: 'Shade', shipClass: 'Primus', hidden: true }, undefined],
            ['Just a name', undefined],
            [null, 'label'],
            [null, undefined],
            [{ name: 'No id', shipClass: 'X' }, undefined],
            [{ name: 'No id', shipClass: 'X' }, 'given']
        ];
        for (const [ship, label] of cases) {
            const tag = JSON.stringify([ship, label]);
            const got = outcome(() => ts.gamedata.shipNameSpan(ship, label));
            rec.push([ship, label, got]);
            if (ship && typeof ship === 'object' && !ship.id && !label) {
                expect(got).toEqual(outcome(() => '<span class="ship-name">No id</span>'));
            }
        }
        await expectRecorded(rec, 'fixes.gamedata.shipNameSpan');
    });
});

describe('gamedata.doCommit ammo magazines, Pre-Firing and Firing', () => {
    it('a flight whose fighter overdraws its magazine is refused, as a ship (raw legacy let the flight through)', async () => {
        const { ts } = worlds();
        const rec: unknown[] = [];
        const magazine = (ok: boolean) => ({ name: 'ammoMagazine', doVerifyAmmoUsage: () => ok, doVerifyAmmoUsageFighter: () => ok });
        const unit = (id: number, flight: boolean, ok: boolean[]) => ({
            id, name: `U${id}`, shipClass: 'C', userid: 1, shipSizeClass: flight ? -1 : 3, flight,
            systems: flight ? ok.map((o, k) => ({ id: k + 1, systems: [{ name: 'gun' }, magazine(o)] })) : [{ name: 'gun' }, ...ok.map(magazine)]
        });
        const run = (W: Any, phase: number, ships: Any[]) => {
            const log: string[] = [];
            Object.assign(W, {
                UI: { shipMovement: { hide: () => undefined } },
                confirm: { error: (m: string) => log.push(`error ${m}`) },
                ajaxInterface: { submitGamedata: () => log.push('submit') },
                shipManager: {
                    shouldBeHidden: () => false, isDestroyed: () => false, getTurnDeployed: () => 1,
                    power: { getCapacitorShipsNegativePower: () => [], getPlasmaBatteryShipsNegativePower: () => [] },
                    movement: { hasAnticipated: () => false }
                }
            });
            Object.assign(W.gamedata, { gamephase: phase, turn: 4, thisplayer: 1, ships });
            const result = outcome(() => W.gamedata.doCommit());
            return { result, log };
        };
        const fleets: Array<[string, Any[], boolean]> = [
            ['all fine', [unit(1, false, [true]), unit(2, true, [true, true])], true],
            ['ship overdraws', [unit(1, false, [true, false]), unit(2, true, [true, true])], true],
            ['flight overdraws', [unit(1, false, [true]), unit(2, true, [true, false, true])], false],
            ['no magazines', [unit(1, false, []), unit(2, true, [])], true]
        ];
        for (const phase of [5, 3]) {
            for (const [label, ships, legacySame] of fleets) {
                const tag = `phase ${phase}, ${label}`;
                const got = run(ts, phase, ships);
                rec.push([tag, got]);
                if (!legacySame) {
                    expect(got.log, tag).toEqual([expect.stringContaining('data-shipid="2">U2 (C)</span>')]);
                    expect(got.log[0]).not.toContain('U1');
                }
            }
            expect(run(ts, phase, fleets[0]![1]).log).toEqual(['submit']);
            expect(run(ts, phase, fleets[1]![1]).log[0]).toContain('>U1 (C)</span>');
        }
        await expectRecorded(rec, 'fixes.gamedata.doCommitAmmo');
    });
});
