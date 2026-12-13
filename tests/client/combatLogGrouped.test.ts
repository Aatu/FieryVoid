/**
 * TS-only (the user, 2026-12-13): grouped replay effects in the combat log (plans/GROUPED_REPLAY_EFFECTS_PLAN.md).
 * Each grouped kind (EM Storm, Dust, Defensive Plasma Web) is ONE log entry - its label once, then a row per unit -
 * in the live replay stream (logGroupedEntry) and in the printed turn log (showLog), where it is pinned above the
 * ordinary fire and the filters act on its rows. No legacy twin, so nothing to compare with.
 *
 * combatLog.ts runs for real on the jsdom window with the real jQuery and mathlib; gamedata, shipManager and
 * weaponManager are small stubs answering from the fixture below.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { createCombatLog } from '../../source/public/client-ts/combatLog';
import { mathlib } from '../../source/public/client-ts/mathlib';
import { GROUPED_REPLAY_KINDS } from '../../source/public/client-ts/groupedReplayKinds';
import { loadJQuery } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

class RammingAttack { name = 'RammingAttack'; displayName = 'Ramming Attack'; firingMode = 1; firingModes = { 1: 'Ramming' }; missileArray = []; constructor(public id: number) {} changeFiringMode() {} }
class Laser { name = 'Laser'; displayName = 'Laser'; firingMode = 1; firingModes = { 1: 'Standard' }; missileArray = []; constructor(public id: number) {} changeFiringMode() {} }

const STORM = GROUPED_REPLAY_KINDS.find((k) => k.key === 'EMStorm')!;

const ships: Any[] = [
    { id: 1, name: 'Alpha', mine: true, systems: [new RammingAttack(10), new Laser(11)] },
    { id: 2, name: 'Beta', mine: false, systems: [new RammingAttack(20)] },
    { id: 3, name: 'Dust Zone', mine: false, terrain: true, systems: [new RammingAttack(30)] }
];
const order = (props: Record<string, unknown>): Any => ({ type: 'normal', firingMode: 1, needed: 0, rolled: 1, shots: 0, shotshit: 0, intercepted: 0, notes: '', pubnotes: '', turn: 3, ...props });
const storm1 = order({ id: 101, shooterid: 1, targetid: 1, weaponid: 10, damageclass: 'EMStorm', pubnotes: 'Alpha - turn 3: sensors -1.' });
const storm2 = order({ id: 102, shooterid: 2, targetid: 2, weaponid: 20, damageclass: 'EMStorm', pubnotes: 'Beta - turn 3: power -2.' });
const laser = order({ id: 103, shooterid: 1, targetid: 2, weaponid: 11, damageclass: 'Standard', shots: 1, shotshit: 1, needed: 50 });
// Dust from the hidden Dust Zone (neither side's unit) on one unit of each side.
const dustOnAlpha = order({ id: 104, type: 'prefiring', shooterid: 3, targetid: 1, weaponid: 30, damageclass: 'DustCollision', shots: 1, shotshit: 1, needed: 100, pubnotes: 'DUST! on Alpha' });
const dustOnBeta = order({ id: 105, type: 'prefiring', shooterid: 3, targetid: 2, weaponid: 30, damageclass: 'DustCollision', shots: 1, shotshit: 1, needed: 100, pubnotes: 'DUST! on Beta' });

let log: Any;

beforeEach(() => {
    loadJQuery();
    const w = window as Any;
    w.$ = w.jQuery;
    document.body.innerHTML = '<div id="log"><div id="logLive"></div><div id="LogActual"></div></div>';
    w.mathlib = mathlib;
    w.gamedata = {
        turn: 3,
        ships,
        getShip: (id: Any) => ships.find((s) => s.id == id) ?? null,
        getShipLogColorCss: (s: Any) => (s.mine ? 'color:#00ff00;' : 'color:#ff0000;'),
        isMyorMyTeamShip: (s: Any) => !!s.mine,
        isPlayerInGame: () => true
    };
    w.shipManager = {
        systems: { getSystem: (s: Any, id: Any) => (s ? s.systems.find((x: Any) => x.id == id) ?? null : null), getDisplayName: (x: Any) => x.displayName },
        criticals: { sufferedCritThisTurn: () => false, hasCriticalOnTurn: () => false }
    };
    w.weaponManager = {
        doShortLogText: (fire: Any) => fire.damageclass === 'EMStorm',
        isTerrainReturnDamage: () => false,
        buildDamageIndex: () => null,
        getDamagesCausedBy: (_fire: Any, list: Any) => list
    };
    log = createCombatLog();
    w.combatLog = log;
    log.sideFilter = 'all';
    log.findText = '';
    log.hitsOnly = false;
    log.sortMode = 'resolution';
});

const printed = () => document.getElementById('LogActual')!;

describe('printed log (showLog)', () => {
    it('prints a grouped kind as ONE entry, label once, a row per unit, above ordinary fire', () => {
        log.showLog([[storm1], [storm2], [laser]], ships);
        const grouped = printed().querySelectorAll('.logentry.loggrouped');
        expect(grouped.length).toBe(1);
        const text = grouped[0]!.textContent!;
        expect(text.match(/EM STORM:/g)!.length).toBe(1);
        expect(text).toContain('2 units');
        expect(grouped[0]!.querySelectorAll('.loggroupedrow').length).toBe(2);
        expect(text).toContain('Alpha - turn 3: sensors -1.');
        expect(text).toContain('Beta - turn 3: power -2.');
        const entries = Array.from(printed().querySelectorAll(':scope > .logentry'));
        expect(entries.length).toBe(2);
        expect(entries[0]!.classList.contains('loggrouped')).toBe(true);
        expect(entries[1]!.textContent).toContain('FIRE:');
    });

    it('lets the side filter hide rows inside the entry, and counts them as hidden', () => {
        log.sideFilter = 'mine';
        log.showLog([[storm1], [storm2], [laser]], ships);
        const grouped = printed().querySelector('.loggrouped')!;
        expect(grouped.textContent).toContain('Alpha - turn 3');
        expect(grouped.textContent).not.toContain('Beta - turn 3');
        expect(grouped.textContent).toContain('1 unit');
        expect(printed().querySelector('.logfiltered')!.textContent).toContain('1 fire group hidden');
    });

    it('drops the entry when the filters hide all of its rows', () => {
        log.sideFilter = 'mine';
        log.showLog([[storm2], [laser]], ships);
        expect(printed().querySelector('.loggrouped')).toBeNull();
        expect(printed().querySelector('.logfiltered')!.textContent).toContain('1 fire group hidden');
    });

    it('files a dust row under the unit it hit, so Mine shows dust on my units', () => {
        log.sideFilter = 'mine';
        log.showLog([[dustOnAlpha], [dustOnBeta], [laser]], ships);
        const grouped = printed().querySelector('.loggrouped')!;
        expect(grouped.textContent).toContain('DUST! on Alpha');
        expect(grouped.textContent).not.toContain('DUST! on Beta');
    });

    it('files a dust row under the unit it hit, so Enemy shows dust on enemy units', () => {
        log.sideFilter = 'enemy';
        log.showLog([[dustOnAlpha], [dustOnBeta], [laser]], ships);
        const grouped = printed().querySelector('.loggrouped')!;
        expect(grouped.textContent).toContain('DUST! on Beta');
        expect(grouped.textContent).not.toContain('DUST! on Alpha');
    });

    it('colours a dust row\'s rail as the unit it hit, not the dust', () => {
        log.showLog([[dustOnAlpha], [dustOnBeta]], ships);
        const rows = Array.from(printed().querySelectorAll('.loggroupedrow')) as HTMLElement[];
        expect(rows.map((r) => r.getAttribute('style'))).toEqual(['border-left-color:#00ff00;', 'border-left-color:#ff0000;']);
    });

    it('still files ordinary fire under its shooter', () => {
        log.sideFilter = 'mine';
        log.showLog([[laser]], ships);
        expect(printed().textContent).toContain('FIRE:');
    });

    it('adds nothing when a turn has no grouped orders', () => {
        log.showLog([[laser]], ships);
        expect(printed().innerHTML).not.toContain('loggrouped');
        expect(printed().querySelectorAll('.logentry').length).toBe(1);
    });
});

describe('live replay stream (logGroupedEntry)', () => {
    it('appends one entry to #logLive and hands back what removeFireOrders takes away', () => {
        const element = log.logGroupedEntry(STORM, [[storm1], [storm2]]);
        const live = document.getElementById('logLive')!;
        expect(live.querySelectorAll('.logentry.loggrouped').length).toBe(1);
        expect(live.querySelectorAll('.loggroupedrow').length).toBe(2);
        log.removeFireOrders(element);
        expect(live.querySelectorAll('.logentry').length).toBe(0);
    });

    it('prints a row without repeating the kind label', () => {
        const html = log.logGroupedEntry(STORM, [[storm1]], true, ships, null);
        expect(html.match(/EM STORM:/g).length).toBe(1);
        expect(html).toContain('1 unit');
    });
});
