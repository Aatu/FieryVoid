/**
 * Legacy vs TS: client/UI/confirm.js, PART A (legacy lines 3-2105) - the lobby's buy dialogs.
 *
 * Covered: missile options / launchers / magazine fit and the missile +/-, the totals (ship and bulk), every
 * enhancement-row rule (row cost, limits, officer counts and mixes, free experts, Expert Ballistic Officer and
 * Quartermaster savings, granted and fleet-ruled officers, Ramming Prows and their ordnance note, clamping to the
 * flight size), flight size +/-, choice widgets (free and priced), stepped rows (Extra Tendrils), the price notes,
 * the typing / wheel / keydown / focus handlers (buy and edit), snapshotShip, the dialog shell and its sections,
 * rows, "?" help windows, name / flight-size / quantity / base rows, officer notes, missile rows, chips, the
 * (dormant) filter box, the summary and badges, open / anchor, and showShipBuy / showShipEdit / showBuyBulk.
 *
 * Each world publishes its OWN confirm object (the sandbox global in legacy, window.confirm for the port); the
 * page's real jQuery (fx off) and the jsdom DOM are shared. Collaborators are the same code in both worlds:
 * the real ported officers.ts, systemEnhancements.ts and mathlib.ts, and the real legacy lobbyEnhancements.js and
 * buyHelp.js (loaded into a helper sandbox per run). Each is wrapped so every call confirm makes on it is logged.
 * gamedata (getShipByType, getPristinePointCost, getMaxPoints, fleetCost, bulkCount, the fleet, selected slot,
 * lastShipNumber, rules) and playerManager.getSlotById are per-world logging stubs over each world's own copy of
 * the same seeded fixture. Each collaborator is absent in some specs.
 *
 * A seeded sequence opens dialogs (buy, edit, copy, bulk buy / edit / copy) on varied units - ships with every
 * kind of enhancement, flights with variable and fixed sizes, missiles and magazines, mines and OSATs, officers
 * with fleet rules and grants, Ramming Prows, a destroyed C&C - and drives real events on the built DOM: clicks on
 * every button, typing, wheel, keydown, focus, choice changes, chips, section heads, "?" windows, Escape, resize,
 * the filter box (injected - it is commented out of the shell), OK and Cancel, plus direct calls of the helpers.
 * After every step: the result or thrown error, the body HTML, every element's jQuery data, the selection, the
 * focused element, confirm's own fields and a digest of the fixture. The callbacks' arguments and a read-back of
 * the dialog are logged when OK is clicked.
 */
import { describe, expect, it } from 'vitest';
import { createConfirm } from '../../source/public/client-ts/UI/confirm';
import { createOfficers } from '../../source/public/client-ts/officers';
import { createSystemEnhancements } from '../../source/public/client-ts/systemEnhancements';
import { mathlib } from '../../source/public/client-ts/mathlib';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

loadJQuery();
const $: Any = (window as Any).jQuery;
$.fx.off = true;

interface Env { log: unknown[]; cb: number }
let active: Env = { log: [], cb: 0 };

/** A summary that names lobby units by class and id (blueprints have no id), jQuery sets by size and first tag. */
function sum(v: unknown, depth = 0): unknown {
    if (v && typeof v === 'object') {
        const o = v as Any;
        if ('phpclass' in o && 'enhancementOptions' in o) return `ship:${o.phpclass}#${o.id}`;
        if (o.jquery) return `$[${o.length}]${o.length ? String(o[0].nodeName).toLowerCase() + '.' + (o[0].className || '') : ''}`;
        if (typeof o.nodeType === 'number') return summarise(o);
        if (depth > 3) return '…';
        if (Array.isArray(o)) return o.map((x) => sum(x, depth + 1));
        const out: Record<string, unknown> = {};
        for (const k of Object.keys(o)) out[k] = sum(o[k], depth + 1);
        return out;
    }
    return summarise(v);
}
const note = (name: string, args: unknown[]) => { active.log.push([name, sum(args)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;
/** Logs every method call made through it; the method runs on the real object. */
const logged = (name: string, obj: Any) => new Proxy(obj, {
    get(t, k) {
        const v = t[k];
        if (typeof v !== 'function' || typeof k === 'symbol') return v;
        return function (...a: Any[]) { note(`${name}.${String(k)}`, a); return v.apply(t, a); };
    }
});

// An exception in an event handler is reported by jsdom on window, not thrown to dispatchEvent / click(): it is logged
// (and kept from failing the run) so the comparison sees it. Messages lose the port's `window.` prefixes.
const norm = (m: unknown) => String(m).replace(/window\./g, '');
window.addEventListener('error', (ev) => { active.log.push(['uncaught', norm(ev.message)]); ev.preventDefault(); });
const result = (body: () => unknown) => { const o: Any = outcome(body); if ('threw' in o) o.threw = norm(o.threw); return o; };

// jsdom has no scrollIntoView (positionBuyHelp); the same stub for both worlds.
(Element.prototype as Any).scrollIntoView = function scrollIntoView(opts: Any) { note('scrollIntoView', [this, opts]); };

// ---------------------------------------------------------------------------------------------- fixture

const offRow = (R: Rand, id: string, name: string, limit = 1): Any[] => [id, name, 0, limit, R.pick([0, 5, 12, 20, 35]), 0, false];

const SHIP_ROWS: ((R: Rand) => Any[])[] = [
    (R) => ['AMMO_B', '(AMMO) Basic Missile', 0, R.pick([20, 40]), R.pick([0, 0, 2]), 0, false],
    (R) => ['AMMO_H', '(AMMO) Heavy Missile', 0, R.pick([10, 20]), 8, 0, false],
    (R) => ['AMMO_K', '(AMMO) Starburst Missile', 0, 10, R.pick([10, 12]), 0, false],
    () => ['AMMO_M', '(AMMO) Multiwarhead Missile', 0, 10, 15, 0, false],
    (R) => ['AMMO_K', '(AMMO) Starburst Missile', 0, 10, R.pick([10, 12]), 0, false],
    () => ['SHELL_HFLH', '(HEAVY AMMO) Flash Shell', 0, 12, 1, 0, false],
    (R) => ['AMMO_L', '(AMMO) Long Range Missile', 0, 20, R.pick([4, 6]), 0, false],
    () => ['MINE_BLB', '(AMMO) Ballistic Mine', 0, 6, 5, 0, false],
    (R) => ['SHELL_HBSC', '(HEAVY AMMO) Basic Shell', 0, R.pick([30, 60]), 0, 0, false],
    () => ['SHELL_LFLH', '(LIGHT AMMO) Flash Shell', 0, 30, 2, 0, false],
    () => ['SHELL_MSCT', '(Medium Ammo) Scatter Shell', 0, 30, 3, 0, false],
    (R) => ['ELT_MAR', 'Elite Marines', 0, R.pick([1, 2, 3]), 5, R.pick([0, 2]), false],
    (R) => ['IMPR_REA', 'Improved Reactor', 0, 1, R.pick([10, 25]), 0, false],
    () => ['JUMP_ACC', 'Jump Accelerator', 0, 1, 15, 0, false],
    () => ['SHAD_TEND', 'Extra Tendrils', 0, 3, 10, 5, false],
    () => ['IPSH_EETH', 'Ipsha Eethan Barrier', 0, 1, 20, 0, true],
    () => ['SPARK_CURT', 'Spark Curtain <b>', 0, 2, 8, 4, true],
    () => ['SHAD_CHAM', 'Chameleon Disguise', 0, 1, 0, 0, true, [[0, 'None'], [1, 'Freighter'], [2, 'Liner']]],
    (R) => ['STEALTH', 'Stealth Coating', 0, 1, 0, 0, R.chance(0.7), [[0, 'None'], [1, 'Front'], [2, 'Front & Sides']], [0, 30, 47.5]],
    () => ['IMPR_ENG', "K'Lan Long-Range Engine", 0, 2, 6, 3, false],
    () => ['BAD_CHOICE', 'One Choice', 0, 1, 4, 0, true, [[0, 'None']]],
    (R) => offRow(R, 'OFF_HELM', 'Expert Helmsman'), (R) => offRow(R, 'OFF_SCAN', 'Expert Scanner'),
    (R) => offRow(R, 'OFF_ENG', 'Expert Engineer'), (R) => offRow(R, 'OFF_NAV', 'Expert Navigator'),
    (R) => offRow(R, 'OFF_POL', 'Expert Political Officer'), (R) => offRow(R, 'OFF_BALL', 'Expert Ballistic Officer'),
    (R) => offRow(R, 'OFF_QM', 'Expert Quartermaster'), (R) => offRow(R, 'OFF_MWE', 'Matter Weapons Expert'),
    (R) => offRow(R, 'OFF_EVAN', 'Expert Evangelist'), (R) => offRow(R, 'OFF_LUCK', 'Expert Gambler'),
    (R) => offRow(R, 'OFF_POL', 'Expert Political Officer'), (R) => offRow(R, 'OFF_BALL', 'Expert Ballistic Officer')
];
const FLIGHT_ROWS: ((R: Rand) => Any[])[] = [
    () => ['EXT_AMMO', 'Extra Ammunition', 0, 3, 2, 0, true],
    () => ['EXT_HAMMO', 'Extra Heavy Ammunition', 0, 2, 3, 1, true],
    (R) => ['AMMO_FB', '(AMMO) Basic Fighter Missile', 0, R.pick([6, 12]), 1, 0, false],
    (R) => ['AMMO_FY', '(AMMO) Dogfight Missile', 0, R.pick([4, 6]), 2, 0, false],
    (R) => ['RAM_PROW', 'Ramming Prow', 0, R.pick([6, 12, 3]), 4, 0, false],
    (R) => ['RAM_PROW', 'Ramming Prow', 0, R.pick([6, 12]), 4, 0, false],
    () => ['ELT_PIL', 'Elite Pilot', 0, 1, 5, 0, false],
    () => ['NAV_FTR', 'Navigator', 0, 1, 3, 0, true],
    (R) => offRow(R, 'OFF_DOG', 'Dogfighter'), (R) => offRow(R, 'OFF_MSL', 'Missileer'),
    (R) => offRow(R, 'OFF_PILOT', 'Expert Pilot', 6), (R) => offRow(R, 'OFF_BRCH', 'Breaching Expert', 6),
    (R) => offRow(R, 'OFF_TRPOD', 'Expert Troop Leader', 6), (R) => offRow(R, 'OFF_EVAD', 'Evader'),
    (R) => offRow(R, 'OFF_PILOT', 'Expert Pilot', 6), (R) => offRow(R, 'OFF_BRCH', 'Breaching Expert', 6)
];
const MINE_ROWS: ((R: Rand) => Any[])[] = [
    () => ['MINE_DMG', 'Mine Damage', 0, 4, 0.5, 0.5, false],
    () => ['MINE_RNG', 'Mine Range', 0, 3, 1, 1, false],
    (R) => ['MINE_BLB', '(AMMO) Proximity Charge', 0, R.pick([3, 5]), 2, 0, false],
    () => ['STEALTH', 'Stealth Coating', 0, 1, 0, 0, true, [[0, 'None'], [1, 'Front'], [2, 'Front & Sides']], [0, 3, 4.25]],
    () => ['ELT_MAR', 'Hardened Casing', 0, 2, 1.5, 0.5, true],
    () => ['SHAD_TEND', 'Extra Tendrils', 0, 3, 1, 0, false]
];

const CLASSES = ["G'Quan Heavy Cruiser", 'Sentri', 'Thunderbolt <Mk II>', 'Breaching Pod', 'Gravitic Mine', 'Sentry OSAT', 'Nial', 'Vorchan'];
const FACTIONS = ['Centauri', 'Narn', 'Torvalus', 'Grome', 'Drazi'];
const MISSILES: Any[] = [
    { missileClass: 'FB', displayName: 'Basic', cost: 8 }, { missileClass: 'FY', displayName: 'Dogfight', cost: 5 },
    { missileClass: 'FH', displayName: 'Heavy', cost: 10 }, { missileClass: 'LBT', displayName: 'Long Bolt', cost: 6 }
];

function rowsFrom(R: Rand, pool: ((R: Rand) => Any[])[], n: number): Any[] {
    const rows: Any[] = [];
    for (let i = 0; i < n; i++) rows.push(R.pick(pool)(R));
    return rows;
}

function makeBlueprint(R: Rand, index: number, kind: 'ship' | 'flight' | 'mine') {
    let sysId = 1;
    const bp: Any = {
        phpclass: `Bp${index}`, shipClass: kind === 'mine' ? R.pick(['Gravitic Mine', 'Sentry OSAT']) : R.pick(CLASSES),
        faction: R.pick(FACTIONS), isd: R.pick<Any>([0, 2245, '2260', undefined]), flight: kind === 'flight', mine: kind === 'mine',
        pointCost: R.pick([30, 60, 90, 450, 625, 1000, 33.5]), maxFlightSize: 0, jinkinglimit: R.pick([0, 6, 10])
    };
    if (kind === 'flight') {
        bp.maxFlightSize = R.pick([0, 0, 0, 1, 2, 3, 9, 12]);
        const missiles = R.chance(0.6);
        const magazine = R.chance(missiles ? 0.5 : 0.6);
        const craft = R.int(1, 3);
        bp.systems = {};
        for (let c = 0; c < craft; c++) {
            const fighter: Any = { id: sysId++, name: 'fighter', systems: {} };
            const launchers = missiles ? R.pick([1, 1, 2]) : 0;
            for (let l = 0; l < launchers; l++) {
                const picked = [R.pick(MISSILES), R.pick(MISSILES)];
                const missileArray: Any = {};
                for (const m of picked) missileArray[m.missileClass] = { ...m, amount: R.pick([0, 2, 3]) };
                const firingModes: Any = {};
                Object.keys(missileArray).forEach((k, i) => { firingModes[i + 1] = R.chance(0.85) ? k : R.pick(MISSILES).missileClass; });
                fighter.systems[sysId] = { id: sysId++, name: 'FighterMissileRack', missileArray, firingModes, maxAmount: R.pick([6, 12, 3]) };
            }
            if (R.chance(0.3)) fighter.systems[sysId] = { id: sysId++, name: 'lightLaser', missileArray: null };
            if (magazine) fighter.systems[sysId] = { id: sysId++, name: 'ammoMagazine', capacity: R.pick([1, 1, 2, 3, 4, 6, 10]) };
            bp.systems[fighter.id] = fighter;
        }
        bp.enhancementOptions = rowsFrom(R, FLIGHT_ROWS, R.int(1, 9));
    } else {
        bp.systems = [{ id: sysId++, name: 'cnC', destroyed: false }, { id: sysId++, name: 'railgun', displayName: 'Heavy Railgun' }];
        if (R.chance(0.6)) bp.systems.push({ id: sysId++, name: 'ammoMagazine', capacity: R.pick([4, 6, 10, 20, 40, 80]) });
        if (R.chance(0.15)) bp.systems = { 1: bp.systems[0], 2: bp.systems[1], 3: bp.systems[2] };
        bp.enhancementOptions = rowsFrom(R, kind === 'mine' ? MINE_ROWS : SHIP_ROWS, kind === 'mine' ? R.int(1, 7) : R.int(2, 16));
        if (R.chance(0.5)) bp.ballisticSlots = R.pick([2, 4, '6']);
        if (R.chance(0.5)) bp.ballisticPicks = R.pick([1, 2, 3]);
        if (R.chance(0.4)) bp.quartermasterPicks = R.pick([1, 2]);
        if (R.chance(0.3)) bp.officerFleet = R.pick<Any>([{ OFF_HELM: { max: 1 } }, { OFF_SCAN: { notWith: ['OFF_NAV'] } }, { OFF_EVAN: { max: 1 }, OFF_POL: { max: 1 } }]);
        if (R.chance(0.3)) bp.officerGrants = { OFF_LUCK: [{ ids: ['OFF_HELM', 'OFF_SCAN', 'OFF_ENG', 'OFF_NAV'], count: R.pick([1, 2]) }] };
    }
    return bp;
}

function makeUnit(R: Rand, bp: Any, id: number) {
    const u: Any = JSON.parse(JSON.stringify(bp));
    u.id = id;
    u.name = `${bp.shipClass} #${R.int(1, 4)}`;
    u.slot = R.pick<Any>([1, 1, '1', 2]);
    if (R.chance(0.1)) u.phpclass = 'Unknown' + id;
    u.flightSize = u.flight ? R.pick<Any>([1, 3, 6, 6, 9, '12']) : undefined;
    if (u.mine) u.bulkBuy = R.pick<Any>([1, 3, 10, '5', 0]);
    for (const row of u.enhancementOptions) {
        if (R.chance(0.45)) row[2] = R.pick<Any>([1, 1, 2, row[3], String(Math.min(2, row[3])), row[3] + 1, 0]);
    }
    if (!u.flight && R.chance(0.25)) u.systemEnhancements = [['OFF_MWEW', 'Matter Weapons Expert', 1, 1, 10, 0, 2, 'Heavy Railgun']];
    else if (R.chance(0.3)) u.systemEnhancements = [['SYS_GSGT', 'Gunsights', R.pick([0, 1]), 1, 4, 0, 2]];
    if (!u.flight && R.chance(0.15)) { const cnc = (Array.isArray(u.systems) ? u.systems : Object.values(u.systems))[0]; cnc.destroyed = true; }
    u.pointCostEnh = R.pick([0, 10, 25]);
    u.pointCostEnh2 = R.pick([0, 5]);
    u.pointCostSysEnh = R.pick([0, 4]);
    u.fxPristine = R.pick<Any>([bp.pointCost, bp.pointCost, 0, undefined]);
    return u;
}

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const blueprints: Any[] = [];
    const kinds: ('ship' | 'flight' | 'mine')[] = ['ship', 'flight', 'mine', 'ship', 'flight'];
    const nb = R.int(4, 7);
    for (let i = 0; i < nb; i++) blueprints.push(makeBlueprint(R, i, i < kinds.length ? kinds[i]! : R.pick(kinds)));
    const fleet: Any[] = [];
    const nf = R.int(2, 6);
    for (let i = 0; i < nf; i++) fleet.push(makeUnit(R, R.pick(blueprints), 100 + i));
    const game = {
        selectedSlot: R.pick<Any>([1, 1, 2, null]), lastShipNumber: R.int(0, 4),
        rules: R.pick<Any>([{}, { desperate: -1 }, { desperate: 1 }, { desperate: '2' }, { desperate: null }]),
        maxPoints: R.pick([-1, 3000, 'x']), fleetCost: R.pick([0, 1200, 2500])
    };
    return { blueprints, fleet, game };
}
type Fixture = ReturnType<typeof makeFixture>;

// ---------------------------------------------------------------------------------------------- collaborators

interface Spec { seed: number; officers: boolean; lobbyEnhancements: boolean; buyHelp: boolean; playerManager: boolean; systemEnhancements: boolean }

function makeGlobals(fx: Fixture, spec: Spec) {
    const g = fx.game;
    const gamedata: Any = {
        ships: fx.fleet, selectedSlot: g.selectedSlot, lastShipNumber: g.lastShipNumber, rules: g.rules, allShips: {},
        getShipByType: fn('gamedata.getShipByType', (cls: Any) => fx.blueprints.find((b) => b.phpclass === cls) ?? null),
        getPristinePointCost: fn('gamedata.getPristinePointCost', (s: Any) => s.fxPristine),
        getMaxPoints: fn('gamedata.getMaxPoints', () => g.maxPoints),
        fleetCost: fn('gamedata.fleetCost', () => g.fleetCost),
        bulkCount: fn('gamedata.bulkCount', (u: Any) => u.bulkBuy)
    };
    const globals: Record<string, unknown> = { gamedata, mathlib };
    if (spec.playerManager) {
        globals.playerManager = { getSlotById: fn('playerManager.getSlotById', (id: Any) => (id == 1 ? { team: 1 } : id == 2 ? { team: 2 } : null)) };
    }
    if (spec.systemEnhancements) globals.systemEnhancements = logged('systemEnhancements', createSystemEnhancements());
    if (spec.officers) globals.officers = logged('officers', createOfficers());
    if (spec.lobbyEnhancements || spec.buyHelp) {
        const H = createLegacyWorld(['client/lobbyEnhancements.js', 'client/buyHelp.js'], { ...globals });
        if (spec.lobbyEnhancements) globals.lobbyEnhancements = logged('lobbyEnhancements', H.lobbyEnhancements);
        if (spec.buyHelp) globals.buyHelp = logged('buyHelp', H.buyHelp);
    }
    return globals;
}

const GLOBAL_KEYS = ['gamedata', 'mathlib', 'playerManager', 'systemEnhancements', 'officers', 'lobbyEnhancements', 'buyHelp', 'confirm'];

function withGlobals<T>(globals: Record<string, unknown>, run: () => T): T {
    const w = window as Any;
    const gt = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(gt, k)); }
    try {
        for (const k of GLOBAL_KEYS) {
            for (const obj of [w, gt]) {
                if (k in globals) Object.defineProperty(obj, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        return run();
    } finally {
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [gt, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

// ---------------------------------------------------------------------------------------------- snapshots

function hash(s: string): string {
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return `${s.length}:${h}`;
}

function dataSnap(): unknown[] {
    const out: unknown[] = [];
    document.body.querySelectorAll('*').forEach((el, i) => {
        if (!$.hasData(el)) return;
        const d = $.data(el);
        const keys = Object.keys(d);
        if (keys.length) out.push([i, el.nodeName, el.className, keys.map((k) => [k, sum(d[k])])]);
    });
    return out;
}

function selectionSnap(): unknown {
    const sel = window.getSelection();
    if (!sel) return null;
    const a = sel.anchorNode as Any;
    return [sel.rangeCount, sel.toString(), sel.anchorOffset, sel.focusOffset, a ? (a.nodeName + '.' + (a.className || a.parentNode?.className || '')) : null];
}

const readBack = () => ({
    amounts: $('.confirm .selectAmount').map(function (this: Any) {
        const t = $(this);
        return [[this.className, t.data('count'), t.data('value'), t.data('enhCost'), t.data('enhOptionCost'), t.data('firingMode'), t.text()]];
    }).get(),
    flight: $('.fighterAmount').html(), total: $('.confirm .totalUnitCostAmount').data('value'), perUnit: $('.confirm .costPerUnitSpan').data('value'),
    name: $('input[name=shipname]').val(), qty: $('#bulkQuantity').val(), shipclass: $('.confirmok').data('shipclass'),
    ship: sum($('.confirmok').data('ship')), original: sum($('.confirmok').data('originalShipData'))
});

// ---------------------------------------------------------------------------------------------- steps

const TYPED = ['0', '1', '2', '3', '5', '10', '99', '', 'abc', '-1', '4x', '15', ' 2'];
const KEYS = ['1', '9', 'a', 'Backspace', 'Delete', 'ArrowLeft', 'Enter', 'Tab', 'Escape', '-', 'ArrowUp', ' '];
const FILTERS = ['basic', 'tendrils', 'pilot', 'stealth', 'reactor', 'type', 'dogfight', '', 'ammo', 'expert', 'heavy shell', "k lan", 'MISSILE', 'zzz', 'e', 'long range', '  ', 'Ramming', 'Médium'];

function runSteps(C: Any, fx: Fixture, spec: Spec, env: Env, win: Any) {
    const R = createRandom(spec.seed * 13 + 5);
    const snap = () => [
        document.body.innerHTML, dataSnap(), selectionSnap(),
        document.activeElement ? `${document.activeElement.nodeName}.${document.activeElement.className}` : null,
        C.buyHelpCount, (win.gamedata ?? (window as Any).gamedata).lastShipNumber,
        hash(JSON.stringify(toPlain([fx.blueprints, fx.fleet])))
    ];
    const record = (what: unknown, out: unknown) => env.log.push(['step', what, out, snap()]);
    const step = (what: unknown, body: () => unknown) => record(sum(what), result(body));
    const dialog = () => $('.confirm.buyDialog');
    const pickEl = (sel: string): Any => { const els = $(sel).get(); return els.length ? R.pick(els) : null; };
    const fire = (el: Any, ev: Event) => { if (!el) return 'none'; const r = el.dispatchEvent(ev); return [r, ev.defaultPrevented]; };

    const cb = function (this: Any, ev: Any) {
        env.cb++;
        note('callback', [this, ev && ev.type, readBack()]);
        if (env.cb % 2 === 0) $('.confirm').remove();
    };
    const cbBulk = function (this: Any, ...args: Any[]) {
        env.cb++;
        note('bulkCallback', [this, args, readBack()]);
        if (env.cb % 2 === 1) $('.confirm').remove();
    };

    const open = () => {
        const roll = R.next();
        const ships = fx.blueprints.filter((b) => !b.mine);
        const mines = fx.blueprints.filter((b) => b.mine);
        if (roll < 0.35) {
            const bp = R.pick(ships);
            step(['showShipBuy', bp], () => C.showShipBuy(bp, cb));
        } else if (roll < 0.65) {
            const u = R.pick(fx.fleet.filter((x) => !x.mine).concat(ships.slice(0, 1)));
            const mode = R.pick<Any>(['edit', 'copy', undefined]);
            step(['showShipEdit', u, mode], () => C.showShipEdit(u, cb, mode));
        } else {
            const pool = mines.length ? mines : fx.blueprints;
            const fleetMines = fx.fleet.filter((x) => x.mine);
            const existing = fleetMines.length > 0 && R.chance(0.5);
            const u = existing ? R.pick(fleetMines) : R.pick(pool);
            const mode = R.pick<Any>([undefined, 'copy']);
            step(['showBuyBulk', u, existing, mode], () => C.showBuyBulk(u, cbBulk, existing ? R.pick<Any>([true, 1]) : R.pick<Any>([false, 0, undefined]), mode));
        }
    };

    const injectFilter = () => {
        const e = dialog().first();
        if (!e.length) return 'none';
        if (!$('.buyFilterInput', e).length) {
            $('<div class="buyDialogFilter" hidden><input type="search" class="buyFilterInput"></div>').insertBefore($('.buyDialogSections', e));
        }
        const used = $('.buySection', e).filter(function (this: Any) { return !this.hidden; });
        return C.addBuyFilter(e, used);
    };
    const injectBase = () => {
        const e = dialog().first();
        if (!e.length) return 'none';
        if (!$('.buyDialogBase', e).length) {
            $('<div class="buyDialogBase"><span class="buyDialogBaseLabel"></span><span class="buyDialogBaseCost"></span></div>').prependTo($('.buyDialogBody', e));
        }
        const u = R.pick(fx.blueprints);
        return C.setBuyBase(e, u, R.pick<Any>([u.pointCost, 0, 12.5, undefined]), R.pick([true, false, undefined]));
    };

    const direct = () => {
        const target = () => $(pickEl('.confirm .selectAmount') || []);
        const anyShip = () => R.pick<Any>([...fx.blueprints, ...fx.fleet]);
        const calls: [string, () => unknown][] = [
            ['enhancementPriceNote', () => C.enhancementPriceNote(R.pick([0, 1, 3, 40]), R.pick([0, 5, 0.5]), R.pick([0, 0, 2, '0']), R.pick([1, 1, 5]), R.chance(0.5))],
            ['buyRowTitle', () => C.buyRowTitle(R.pick(['(HEAVY AMMO) Basic Shell', '(AMMO) Basic Missile', '(light ammo) x', 'Plain', 'A (MEDIUM AMMO)', 5, null]))],
            ['buyRowSortKey', () => C.buyRowSortKey(R.pick(['(HEAVY AMMO) Basic Shell', 'Zeta', '(AMMO) a']))],
            ['compareBuyRowNames', () => C.compareBuyRowNames(R.pick(['Item 10', 'item 9', '(LIGHT AMMO) B', 'Élan']), R.pick(['Item 2', 'ITEM 10', '(HEAVY AMMO) A', 'elan']))],
            ['buyRowOrder', () => C.buyRowOrder(anyShip().enhancementOptions)],
            ['formatBuyPts', () => C.formatBuyPts(R.pick<Any>([0, 25, -15, 0.5, 1.005, 'x', null, '12.345', -0.004]))],
            ['escapeBuyText', () => C.escapeBuyText(R.pick<Any>(['<a href="x">\'&', null, undefined, 0, 'plain']))],
            ['buySearchText', () => C.buySearchText(R.pick<Any>(["K'Lan Long-Range", 'Héavy Ammo — Basic', '', null, '  A__b  ']))],
            ['maxFlightSizeOf', () => C.maxFlightSizeOf(R.pick<Any>([{ maxFlightSize: 0, jinkinglimit: 10 }, { maxFlightSize: 0, jinkinglimit: 9 }, { maxFlightSize: '0' }, { maxFlightSize: 3 }]))],
            ['getVariableSize', () => C.getVariableSize(R.pick<Any>([{ flight: true, maxFlightSize: 1 }, { flight: true, maxFlightSize: '1' }, { flight: true, maxFlightSize: 0 }, { flight: false }]))],
            ['snapshotShip', () => C.snapshotShip(anyShip())],
            ['getMissileOptions', () => C.getMissileOptions(anyShip())],
            ['getLaunchersPerFighter', () => C.getLaunchersPerFighter(anyShip())],
            ['getMaxAmmoFit', () => C.getMaxAmmoFit(anyShip(), R.pick(['AMMO_K', 'AMMO_B', 'FB', 'MINE_BLB', undefined]))],
            ['defaultShipName', () => C.defaultShipName(anyShip())],
            ['ordnanceSize', () => C.ordnanceSize(R.pick([0, 1, 6, 9]))],
            ['dialogProws', () => C.dialogProws()],
            ['dialogTeam', () => C.dialogTeam(R.pick<Any>([anyShip(), null, { slot: 2 }]))],
            ['dialogRows', () => C.dialogRows(target())],
            ['enhRowCost', () => C.enhRowCost(target(), R.pick([1, 3, 6]))],
            ['enhRowMax', () => C.enhRowMax(target(), R.pick<Any>([undefined, 0, 2]))],
            ['officerBlocked', () => C.officerBlocked(target())],
            ['isFreeExpert', () => C.isFreeExpert(target())],
            ['ballisticSaved', () => C.ballisticSaved(target())],
            ['quartermasterSaved', () => C.quartermasterSaved(target())],
            ['isFreeQuartermasterRow', () => C.isFreeQuartermasterRow(target())],
            ['enhLevelShown', () => C.enhLevelShown(target())],
            ['getTotalCost', () => C.getTotalCost()],
            ['getTotalCostBulk', () => C.getTotalCostBulk()],
            ['paintBuySummary', () => C.paintBuySummary(R.pick([0, 100, 33.5]), R.pick([1, 6]))],
            ['clampEnhRowsToSize', () => C.clampEnhRowsToSize()],
            ['applyRamProwOrdnance', () => C.applyRamProwOrdnance()],
            ['refreshOfficerRows', () => C.refreshOfficerRows(R.chance(0.5) ? dialog() : undefined)],
            ['openBuySections', () => C.openBuySections(dialog())],
            ['pickBuyChip', () => C.pickBuyChip(dialog(), $('.buySection', dialog()), R.pick<Any>([null, 'ammo', 'officers', 'options']))],
            ['filterBuyRows', () => C.filterBuyRows(dialog())],
            ['setBuySectionOpen', () => C.setBuySectionOpen($(pickEl('.confirm .buySection') || []), R.chance(0.5))],
            ['closeBuyHelp', () => C.closeBuyHelp(dialog())],
            ['anchorBuyDialog', () => C.anchorBuyDialog(dialog())],
            ['addOfficerLimitNote', () => C.addOfficerLimitNote(dialog(), R.pick<Any>([anyShip(), null]))],
            ['setBuyBase', injectBase],
            ['ramProwOrdnanceNote', () => C.ramProwOrdnanceNote(R.int(0, 9))]
        ];
        const [name, call] = R.pick(calls);
        step(['call', name], call);
    };

    for (let round = 0; round < 90; round++) {
        const open1 = dialog().length > 0;
        const roll = R.next();
        if (!open1 || roll < 0.04) { open(); continue; }
        if (roll < 0.34) {
            const el = pickEl('.confirm .plusButton, .confirm .minusButton');
            step(['click', el], () => el && el.click());
        } else if (roll < 0.44) {
            const el = pickEl('.confirm .selectAmount[contenteditable="true"]');
            const text = R.pick(TYPED);
            step(['type', el, text], () => { if (!el) return 'none'; el.textContent = text; return fire(el, new Event('input', { bubbles: true })); });
        } else if (roll < 0.52) {
            const el = pickEl('.confirm .selectAmount, .confirm .fighterAmount, #bulkQuantity');
            const dy = R.pick([-100, 100, -3, 0]);
            step(['wheel', el, dy], () => fire(el, new WheelEvent('wheel', { deltaY: dy, bubbles: true, cancelable: true })));
        } else if (roll < 0.55) {
            const el = pickEl('.confirm .selectAmount');
            const key = R.pick(KEYS);
            step(['keydown', el, key], () => fire(el, new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
        } else if (roll < 0.57) {
            const el = pickEl('.confirm .selectAmount');
            step(['focus', el], () => fire(el, new FocusEvent('focus')));
        } else if (roll < 0.6) {
            const el = pickEl('.confirm select.enhChoiceSelect');
            const v = R.pick(['0', '1', '2']);
            step(['choose', el, v], () => { if (!el) return 'none'; el.value = v; return fire(el, new Event('change', { bubbles: true })); });
        } else if (roll < 0.63) {
            const el = pickEl('#bulkQuantity');
            const v = R.pick(['3', '0', '', '12a', '-2', '7', '1']);
            const ev = R.pick(['input', 'change']);
            step(['quantity', v, ev], () => { if (!el) return 'none'; el.value = v; return fire(el, new Event(ev, { bubbles: true })); });
        } else if (roll < 0.66) {
            const el = pickEl('.confirm .buyChip');
            step(['chip', el && el.outerHTML], () => el && el.click());
        } else if (roll < 0.68) {
            const el = pickEl('.confirm .buySectionHead');
            step(['head', el && el.outerHTML], () => el && el.click());
        } else if (roll < 0.73) {
            const what = R.pick(['help', 'help', 'elsewhere', 'escape', 'escapeIn', 'resize', 'bubble']);
            if (what === 'help') { const el = pickEl('.confirm .buyHelp'); step(['help', el && el.outerHTML], () => el && el.click()); }
            else if (what === 'bubble') { const el = pickEl('.confirm .buyHelpBubble'); step(['bubble'], () => el && el.click()); }
            else if (what === 'elsewhere') { const el = pickEl('.confirm .buyDialogTitle, .confirm .buyRowName, .confirm .buyDialogFoot'); step(['elsewhere'], () => el && el.click()); }
            else if (what === 'escape') step(['escape'], () => fire(dialog()[0], new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
            else if (what === 'escapeIn') { const el = pickEl('.confirm .selectAmount'); step(['escapeIn'], () => fire(el, new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))); }
            else step(['resize'], () => { $(win).trigger('resize'); });
        } else if (roll < 0.79) {
            const what = R.pick(['inject', 'type', 'type', 'escape', 'enter']);
            if (what === 'inject') step(['filter.inject'], injectFilter);
            else {
                const el = pickEl('.confirm .buyFilterInput');
                if (what === 'type') { const v = R.pick(FILTERS); step(['filter.type', v], () => {
                    const input = el || (injectFilter(), $('.confirm .buyFilterInput').get(0));
                    if (!input) return 'none';
                    input.value = v;
                    return fire(input, new Event('input', { bubbles: true }));
                }); }
                else step(['filter.key', what], () => fire(el, new KeyboardEvent('keydown', { key: what === 'escape' ? 'Escape' : 'Enter', bubbles: true, cancelable: true })));
            }
        } else if (roll < 0.81) {
            const el = pickEl('.confirm .confirmcancel, .confirm .buyDialogClose');
            step(['cancel'], () => el && el.click());
        } else if (roll < 0.85) {
            const el = $('.confirm .confirmok').get(0);
            step(['ok'], () => el && el.click());
        } else if (roll < 0.97) {
            direct();
        } else {
            const what = R.pick(['desperate', 'slot', 'destroy']);
            const gd = win.gamedata ?? (window as Any).gamedata;
            step(['fixture', what], () => {
                if (what === 'desperate') gd.rules = { desperate: R.pick<Any>([-1, 1, 2, undefined]) };
                else if (what === 'slot') gd.selectedSlot = R.pick<Any>([1, 2, null]);
                else { const u = R.pick(fx.fleet); const s = Array.isArray(u.systems) ? u.systems[0] : Object.values(u.systems)[0]; if (s) (s as Any).destroyed = !(s as Any).destroyed; }
            });
        }
    }
    // Every dialog kind once more on every unit, driven a little.
    for (const u of [...fx.blueprints, ...fx.fleet]) {
        $('.confirm').remove();
        if (u.mine) step(['showBuyBulk.all', u], () => C.showBuyBulk(u, cbBulk, u.id !== undefined, undefined));
        else if (u.id === undefined) step(['showShipBuy.all', u], () => C.showShipBuy(u, cb));
        else step(['showShipEdit.all', u], () => C.showShipEdit(u, cb, undefined));
        for (let k = 0; k < 4; k++) {
            const el = pickEl('.confirm .plusButton');
            step(['click.all', el], () => el && el.click());
        }
        const ok = $('.confirm .confirmok').get(0);
        step(['ok.all'], () => ok && ok.click());
    }
    $('.confirm').remove();
}

// ---------------------------------------------------------------------------------------------- worlds

interface Result { log: unknown[]; state: unknown; shape: unknown }

function runLegacy(spec: Spec): Result {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [], cb: 0 };
    active = env;
    document.body.innerHTML = '';
    const globals = makeGlobals(fx, spec);
    return withGlobals(globals, () => {
        const W = createLegacyWorld(['client/UI/confirm.js'], {
            ...globals, $, jQuery: $, document,
            getSelection: () => window.getSelection(),
            getComputedStyle: (el: Any) => window.getComputedStyle(el)
        });
        const C = W.confirm;
        const shape = { keys: forInKeys(C), plain: toPlain(C) };
        runSteps(C, fx, spec, env, W);
        return { log: env.log, state: toPlain([fx.blueprints, fx.fleet, (globals.gamedata as Any).lastShipNumber]), shape };
    });
}

function runTs(spec: Spec): Result {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [], cb: 0 };
    active = env;
    document.body.innerHTML = '';
    $(window).off('resize.buyHelp');
    const globals = makeGlobals(fx, spec);
    const C = createConfirm();
    return withGlobals({ ...globals, confirm: C }, () => {
        const shape = { keys: forInKeys(C), plain: toPlain(C) };
        runSteps(C, fx, spec, env, window);
        $(window).off('resize.buyHelp');
        return { log: env.log, state: toPlain([fx.blueprints, fx.fleet, (globals.gamedata as Any).lastShipNumber]), shape };
    });
}

const N = Number(process.env.CFA_N || 36);
const SPECS: Spec[] = Array.from({ length: N }, (_, i) => ({
    seed: 9101 + i * 37,
    officers: i % 5 !== 4, lobbyEnhancements: i % 6 !== 5, buyHelp: i % 7 !== 6, playerManager: i % 4 !== 3, systemEnhancements: i % 8 !== 7
}));
const labelOf = (s: Spec) => `seed ${s.seed}` + (['officers', 'lobbyEnhancements', 'buyHelp', 'playerManager', 'systemEnhancements'] as const)
    .filter((k) => !s[k]).map((k) => ' no ' + k).join('');

const allLegacy: Any[] = [];

describe('client/UI/confirm.js part A (the lobby buy dialogs)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBeGreaterThan(130);
    });

    describe.each(SPECS.map((s) => [labelOf(s), s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, DOM, data and fixture after every step', () => {
            const legacy = runLegacy(spec);
            allLegacy.push(...legacy.log);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
        });
    });

    it('guards: every dialog, row kind and branch is reached, and steps mostly do not throw', () => {
        const all = allLegacy;
        const steps = all.filter((e) => e[0] === 'step');
        expect.soft(steps.length, 'steps').toBeGreaterThan(N * 100);
        const kind = (k: string) => steps.filter((e) => e[1][0] === k);
        const threw = (es: Any[]) => es.filter((e) => 'threw' in e[2]).length;
        for (const k of ['showShipBuy', 'showShipEdit', 'showBuyBulk', 'click', 'type', 'wheel', 'keydown', 'focus', 'choose', 'quantity', 'chip', 'head', 'help', 'ok', 'cancel', 'filter.type', 'call']) {
            expect.soft(kind(k).length, k).toBeGreaterThanOrEqual(N);
        }
        if (process.env.CFA_STATS) console.log('CFA_STATS', JSON.stringify({ steps: steps.length, opens: steps.filter((e) => String(e[1][0]).startsWith('show')).length,
            throws: threw(steps), uncaught: [...new Set(all.filter((e) => e[0] === 'uncaught').map((e) => e[1]))], callbacks: all.filter((e) => e[0] === 'callback' || e[0] === 'bulkCallback').length, officerCalls: all.filter((e) => String(e[0]).startsWith('officers.')).length }));
        expect.soft(all.filter((e) => e[0] === 'uncaught').length / steps.length, 'uncaught handler errors per step').toBeLessThan(0.03);
        const interactions = steps.filter((e) => ['click', 'type', 'wheel', 'choose', 'quantity', 'chip', 'head', 'help', 'ok', 'cancel'].includes(e[1][0]));
        expect.soft(threw(interactions) / interactions.length, 'interaction throw rate').toBeLessThan(0.05);
        const opens = steps.filter((e) => String(e[1][0]).startsWith('show'));
        expect.soft(threw(opens) / opens.length, 'open throw rate').toBeLessThan(0.05);
        const htmls = steps.map((e) => e[3][0] as string);
        const datas = steps.map((e) => JSON.stringify(e[3][1]));
        const PATTERNS = ['is-taken', '>free<', 'is-unavailable', 'buyProwNote', 'Every craft has a Ramming Prow', 'Ramming Prows fitted', 'buyOfficerNote', 'buyOfficerLive',
            'is-flash', 'enhChoiceSelect', '(47.5 pts)', 'buyHelpBubble', 'buyHelp" aria-expanded="true"', 'is-filtering', 'is-filtered', 'buyMissileRow',
            'Heavy Ammo —', 'capacity, ', 'pts each', ' plus ', 'pts per level', 'bulkQuantity', 'costPerUnitSpan', ' selected · ', 'buyChip', 'Missiles are bought',
            'up to ', ' available', ' match', 'no match', 'is-lastShown', 'is-anchored', 'fighterAmount', 'only one officer type', 'except Breaching Experts', 'is placed in',
            'Buy Copy', 'Save Changes', 'Bulk Buy', 'Edit Purchase', 'Copy Purchase', 'Buy Flight', 'Buy Ship', 'per 6 craft', ' matches<', 'buyDialogBaseLabel">', '× ', ', each', 'Nothing here matches'];
        for (const pat of PATTERNS) expect.soft(htmls.filter((h) => h.includes(pat)).length, pat).toBeGreaterThanOrEqual(5);
        for (const pat of ['"prowHidden"', '"openBeforeFilter"', '"displayStep"', '"dialogRules","ship:', '"officerBlock","The ', '"noteArgs"', '"enhOptionCost"', '"perCraftExtra",6', '"ready",true']) {
            expect.soft(datas.filter((d) => d.includes(pat)).length, pat).toBeGreaterThanOrEqual(3);
        }
        // collaborators confirm talks to
        for (const ev of ['officers.freeExpertId', 'officers.ballisticFreeRounds', 'officers.quartermasterRefit', 'officers.quartermasterFreeRounds', 'officers.rowMax', 'officers.mixes',
            'officers.dialogBlock', 'officers.offerUnavailable', 'officers.priceNote', 'officers.flightCost', 'officers.ballisticRowLimit', 'officers.grantOf', 'officers.shipLevelBlock',
            'officers.fleetBlock', 'officers.priceBlueprint', 'officers.lobbyFleet', 'lobbyEnhancements.ordnanceCraft', 'lobbyEnhancements.ramProwAllowed', 'lobbyEnhancements.isCraftCounted',
            'buyHelp.textOf', 'playerManager.getSlotById', 'gamedata.getShipByType', 'gamedata.getPristinePointCost', 'systemEnhancements.clone', 'callback', 'bulkCallback', 'scrollIntoView']) {
            expect.soft(all.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(10);
        }
        const keydowns = kind('keydown');
        expect.soft(keydowns.filter((e) => e[2].ok && e[2].ok[1] === true).length, 'keydown prevented').toBeGreaterThanOrEqual(5);
        expect.soft(keydowns.filter((e) => e[2].ok && e[2].ok[1] === false).length, 'keydown allowed').toBeGreaterThanOrEqual(5);
    });
});
