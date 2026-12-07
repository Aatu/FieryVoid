/**
 * Legacy vs TS: client/gamelobby.js, the tail of the file - window.gamedata's methods from editShip to the end
 * of the object (edit ship, the pristine-cost / blueprint lookups, Ready, Leave, saved fleets and the fleet
 * dropdown, loading a fleet, slot selection, the ship context menu, getShip / setShipsFromFaction / isTerrain),
 * window.animation, and the jQuery ready handler at the end (the lobby's React ship-window / system-info
 * bootstrap, driven through the uiEvents handler it installs and through clicks on the document).
 *
 * gamelobby.js is loaded for real in both worlds. Methods of the same object OUTSIDE this part (isBulkRow,
 * canAffordEdit, updateFleet, calculateFleet, the CPU-slot helpers, getMaxPoints / fleetCost, constructFleetList
 * ...) are replaced on the object under test by recorders with seeded answers - they are covered by the
 * gamelobby.checks / gamelobby.fleet tests - so every self-call still goes to the object, and the in-part
 * methods (getShipByType, populateFleetDropdown, doLoadFleet, ...) run for real when called from each other.
 * Still-legacy collaborators are recorders built per world from the same answers: playerManager, confirm,
 * ajaxInterface (its callbacks answered synchronously with seeded responses), lobbyEnhancements,
 * systemEnhancements, battleDamage, mathlib, Ship, savedFleets, scenarioCard, UIManager, ShipWindowManager,
 * uiEvents. officers and the ship-window manager are plain per-world objects with recorder methods (their
 * `picking` / `ships` fields are read). console.error is recorded; window.location is a plain value.
 *
 * gamelobby.php's inline-script lexicals (`let cachedFleets`, `const fleetDropdownList`, `const
 * fleetDropdownButton`) are real global lexicals in both worlds: declared by a script in the legacy vm context,
 * and by vm.runInThisContext in the test realm (where the TS module's bare reads resolve). Legacy's one
 * `window.cachedFleets` read (selectSlot) sees the window PROPERTY, which some seeds set although the real page
 * never does, so both branches run.
 *
 * Real jQuery and the jsdom DOM are shared; the page (slots, fleet rows, dropdown, a ship window with icons,
 * the #systemInfoReact root) is rebuilt from the fixture before each world runs. After every step: the result
 * or error, document.body.innerHTML, cachedFleets and location. The call logs compare entry by entry; the
 * final gamedata data fields too.
 */
import fs from 'node:fs';
import { legacySource } from './support/legacyFixes';
import path from 'node:path';
import vm from 'node:vm';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery, PUBLIC_DIR, runInWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';
import { ABSENT, captureListenerErrors, flush, legacyPageWorld, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const LEGACY_FILE = 'client/gamelobby.js';
const G = globalThis as Any;

/** Methods of window.gamedata outside this part: recorders on the object under test. */
const OUT_OF_PART = ['isBulkRow', 'doEditBulk', 'canAffordEdit', 'updateFleet', 'calculateFleet', 'isCpuSlot', 'offerAutoCompose',
    'readyReinforcementWarning', 'emptyCpuSlots', 'cpuComposeBlock', 'cpuSlotLabel', 'autoComposeCpuSlots', 'getMaxPoints', 'fleetCost',
    'cpuSlotSelected', 'cpuUnitBlock', 'reinforcementsAllowed', 'canEditSlot', 'constructFleetList', 'applyCpuSlotFilters'];

const THIS_PLAYER = 7;
const FACTIONS = ['Alpha', 'Beta', 'Gamma'];

/* ------------------------------------------------------------------ fixture */

function clone<T>(v: T): T {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) {
        const a: Any[] = new Array(v.length);
        for (const k of Object.keys(v)) a[k as Any] = clone((v as Any)[k]);
        return a as Any;
    }
    const o: Any = {};
    for (const k of Object.keys(v as Any)) o[k] = clone((v as Any)[k]);
    return o;
}

function fighter(R: Rand, id: number): Any {
    const modes = R.pick<Any>([{ 1: 'Basic', 2: 'Heavy' }, { 1: 'Basic' }, {}, { 1: 'Heavy' }]);
    const launcher: Any = { id: 1, name: 'launcher', firingModes: modes, missileArray: null };
    if (Object.keys(modes).length && R.chance(0.8)) {
        launcher.missileArray = {};
        for (const k of Object.keys(modes)) launcher.missileArray[k] = { amount: 0 };
    }
    const systems = [launcher, { id: 2, name: 'gun', firingModes: { 1: 'Standard' }, missileArray: null }];
    if (R.chance(0.3)) systems.push({ id: 3, name: 'launcher2', firingModes: { 1: 'Basic' }, missileArray: { 1: { amount: 7 } } } as Any);
    return { id, name: `Craft ${id}`, systems };
}

function blueprint(R: Rand, faction: string, k: number, flight: boolean): Any {
    const phpclass = `${faction}${flight ? 'Wing' : 'Hull'}${k}`;
    const systems = flight
        ? Array.from({ length: R.int(2, 4) }, (_, i) => fighter(R, i + 1))
        : Array.from({ length: R.int(2, 5) }, (_, i) => ({ id: i + 1, name: R.pick(['reactor', 'engine', 'laser', 'structure']), output: R.int(0, 6) }));
    return {
        id: 0, name: phpclass, phpclass, faction, flight, shipSizeClass: flight ? -1 : R.pick([1, 2, 3, 3, 5]),
        pointCost: R.pick([60, 90, 300, 450, 830]), systems, notes: R.pick(['', 'Agile']), forwardDefense: R.int(5, 16), sideDefense: R.int(5, 16),
        iniativebonus: R.pick([0, 30, 60]), critRollMod: 0, toHitBonus: 0, turncost: 0.5, turndelaycost: R.pick([0.5, 1]), pivotcost: R.pick([1, 2]),
        signature: R.int(1, 6), detectedSignature: R.int(1, 6), IFFSystem: R.chance(0.2), freethrust: flight ? R.int(6, 12) : undefined,
        hasNavigator: false, offensivebonus: flight ? R.int(2, 6) : undefined, enhancementOptions: []
    };
}

function enhRows(R: Rand): Any[] {
    const n = R.int(0, 4);
    return Array.from({ length: n }, (_, i) => {
        const row: Any[] = [`ENH_${i}`, `Enh ${i}`, R.pick([0, 0, 1, 2]), R.pick([1, 3]), R.pick([5, 10, 25]), 1];
        if (R.chance(0.25)) row.push(1); // an option row
        return row;
    });
}

function fleetShip(R: Rand, id: number, bp: Any): Any {
    const s = clone(bp);
    s.id = R.chance(0.1) ? String(id) : id;
    s.name = `Unit ${id}`;
    s.userid = THIS_PLAYER;
    s.slot = 1;
    s.flightSize = s.flight ? R.pick([0, 1, 3, 6, 6]) : 1;
    s.pointCostEnh = R.pick([0, 0, 20]);
    s.pointCostEnh2 = R.pick([0, 0, 5]);
    if (R.chance(0.5)) s.pointCostSysEnh = R.pick([0, 12]);
    s.pointCost = (s.flight ? Math.round((bp.pointCost / 6) * (s.flightSize || 6)) : bp.pointCost) + s.pointCostEnh + s.pointCostEnh2 + (s.pointCostSysEnh || 0);
    s.enhancementOptions = enhRows(R);
    if (R.chance(0.5)) s.systemEnhancements = { 1: 'REFIT' };
    if (R.chance(0.2)) s.reinforcement = true;
    return s;
}

function listShip(R: Rand, i: number, phpclasses: Any[]): Any {
    const bp = R.pick(phpclasses);
    const flight = bp.flight;
    const systems: Any[] = clone(bp.systems);
    if (R.chance(0.5)) systems.splice(1, 0, R.pick([null, undefined]));
    return {
        id: 900 + i, name: R.pick([`Saved <${i}>`, `Saved ${i}`, '']), shipClass: R.pick(['', `Class & ${i}`, `Saved ${i}`]), phpclass: bp.phpclass,
        faction: bp.faction, flight, flightSize: flight ? R.pick([1, 3, 6]) : 1, pointCost: R.pick([60, 300, 600]),
        pointCostEnh: R.pick([0, 0, 25]), pointCostSysEnh: R.pick<Any>([undefined, '12.5', 'x', 3]), systems, mine: R.chance(0.15),
        isd: R.pick<Any>([undefined, '2245', 2260, '2260', '2261', 'Ancient', 0, 2300]), reinforcement: R.chance(0.3),
        preBattleDamage: R.pick<Any>([undefined, [], { sys: { 1: 2 } }]),
        preBattleAvailable: R.pick<Any>([undefined, { damage: true }, { criticals: true }, { damage: true, criticals: true }])
    };
}

function savedFleet(R: Rand, phpclasses: Any[]): Any[] {
    const n = R.pick([0, 1, 2, 3, 4, 5]);
    const out: Any[] = [];
    for (let i = 0; i < n; i++) out.push(R.chance(0.1) ? null : listShip(R, i, phpclasses));
    return out;
}

function fleetsList(R: Rand): Any {
    if (R.chance(0.08)) return R.pick<Any>([null, []]);
    const n = R.int(1, 6);
    return Array.from({ length: n }, (_, i) => ({
        id: 500 + i, name: `Fleet <${i}>`, userid: R.pick([0, THIS_PLAYER, THIS_PLAYER]), isPublic: R.pick<Any>([0, 1, true, false]),
        points: R.pick([100, 600, 601, 2000]), hasDamage: R.chance(0.3), hasCrits: R.chance(0.3)
    }));
}

interface Fixture {
    seed: number; slots: Record<number, Any>; ships: Any[]; allShips: Record<string, Any[]>; classes: Any[]; rules: Any; inServiceDate: Any;
    cachedFleets: Any; windowCached: Any; bootstrap: 'full' | 'noUI' | 'noSWM' | 'noEvents'; sysEnh: boolean; battle: boolean;
    officers: 'absent' | 'fn' | 'nonfn'; slotPlayers: Any[];
}

function makeFixture(seed: number): Fixture {
    const R = createRandom(seed);
    const classes: Any[] = [];
    const allShips: Record<string, Any[]> = {};
    for (const faction of FACTIONS) {
        const list: Any[] = [];
        for (let k = 1; k <= R.int(2, 3); k++) list.push(blueprint(R, faction, k, R.chance(0.35)));
        classes.push(...list);
        if (R.chance(0.75)) allShips[faction] = clone(list); // a faction not expanded in the store: no blueprint
    }
    const ships: Any[] = [];
    const n = R.int(3, 6);
    for (let i = 0; i < n; i++) ships.push(fleetShip(R, i + 1, R.pick(classes)));
    const lastphase = () => R.pick<Any>([-3, -3, -3, '-3', -2, '-2', -1, '-1', 1]);
    const slots: Record<number, Any> = {
        1: { slot: 1, playerid: THIS_PLAYER, lastphase: lastphase(), points: 1000 },
        2: { slot: 2, playerid: R.pick<Any>([null, 12, THIS_PLAYER, String(THIS_PLAYER)]), lastphase: lastphase(), points: 1000 },
        3: { slot: 3, playerid: R.pick<Any>([null, 13, THIS_PLAYER]), lastphase: lastphase(), points: 1000 }
    };
    if (R.chance(0.3)) slots[4] = { slot: 4, playerid: THIS_PLAYER, lastphase: lastphase(), points: 500 };
    return {
        seed, slots, ships, allShips, classes,
        rules: R.pick<Any>([undefined, { allowMines: 0 }, { allowMines: 1 }, { fleetTest: 1 }, { allowMines: 0, fleetTest: 1 }]),
        inServiceDate: R.pick<Any>([null, 2260, 2260]),
        cachedFleets: fleetsList(R),
        windowCached: R.pick<Any>([ABSENT, ABSENT, ABSENT, [], 'list']) === 'list' ? fleetsList(R) : R.pick<Any>([ABSENT, []]),
        bootstrap: R.pick(['full', 'full', 'full', 'full', 'noUI', 'noSWM', 'noEvents'] as const),
        sysEnh: R.chance(0.75), battle: R.chance(0.75),
        officers: R.pick(['absent', 'fn', 'fn', 'nonfn'] as const),
        slotPlayers: [null, 12, THIS_PLAYER, String(THIS_PLAYER), 13]
    };
}

/* ------------------------------------------------------------------ the page */

let lexList: HTMLElement;
let lexButton: HTMLElement;

/** gamelobby.php's inline-script lexicals in the test realm, where the TS module's bare reads resolve. Declared once. */
function declareTsLexicals() {
    G.__restLexList = document.createElement('div');
    G.__restLexList.id = 'fleetDropdownList';
    G.__restLexButton = document.createElement('button');
    G.__restLexButton.id = 'fleetDropdownButton';
    try {
        vm.runInThisContext('let cachedFleets = []; const fleetDropdownButton = globalThis.__restLexButton; const fleetDropdownList = globalThis.__restLexList;');
    } catch (e) {
        if (!(e instanceof SyntaxError) && (e as Any)?.name !== 'SyntaxError') throw e; // already declared by another file in this realm
    }
    lexList = vm.runInThisContext('fleetDropdownList');
    lexButton = vm.runInThisContext('fleetDropdownButton');
}

const RECTS: Record<string, Any> = { sw: { top: 10, left: 20, right: 300, bottom: 400 }, ic1: { top: 50, left: 30, right: 46, bottom: 66 },
    ic2: { top: 80, left: 60, right: 76, bottom: 96 }, loose: { top: 500, left: 500, right: 520, bottom: 520 } };

function buildPage(fx: Fixture) {
    document.body.innerHTML = '';
    const slots = Object.values(fx.slots).map((s: Any) =>
        `<div class="slot slotid_${s.slot}${s.slot === 1 ? ' selected' : ''}" data-slotid="${s.slot}"><span class="selectslot" style="${s.slot === 1 ? 'display: none;' : ''}">Select</span></div>`).join('');
    const rows = fx.ships.map((s) => `<div class="ship bought shipid_${s.id}">${s.name}</div>`).join('');
    document.body.innerHTML = `<div id="slots">${slots}</div><div id="fleet">${rows}</div>`
        + '<div data-ship-window="1" id="sw"><span id="ic1"></span><span id="ic2"></span></div>'
        + '<div id="systemInfoReact"><button id="sirBtn"></button></div><span id="loose"></span>';
    lexList.innerHTML = '';
    lexList.style.display = 'block';
    lexButton.textContent = 'Fleet <x>';
    document.body.appendChild(lexButton);
    document.body.appendChild(lexList);
    for (const id of Object.keys(RECTS)) (document.getElementById(id) as Any).getBoundingClientRect = () => ({ ...RECTS[id] });
}

/* ------------------------------------------------------------------ collaborators */

function makeCollaborators(log: unknown[], fx: Fixture, R: Rand) {
    let handler: Any = null;
    const answers: Record<string, unknown> = {
        'playerManager.getSlotById()': (id: Any) => fx.slots[id],
        'confirm.confirm()': (_msg: Any, cb: Any) => { if (R.chance(0.75)) cb(); },
        'confirm.showLoadFleet()': (_name: Any, _flags: Any, cb: Any) => {
            if (R.chance(0.8)) cb(R.pick<Any>([{ includeDamage: true, includeCriticals: false }, { includeDamage: false, includeCriticals: true }]));
        },
        'confirm.enhRowCost()': (t: Any, n: Any) => (Number(t.data('enhCost')) || 0) * (n === undefined ? 1000 : Number(n)),
        'ajaxInterface.getSavedFleets()': (cb: Any) => cb(fleetsList(R)),
        'ajaxInterface.loadSavedFleet()': (_id: Any, _choices: Any, cb: Any) => cb({
            ships: R.pick<Any>([savedFleet(R, fx.classes), savedFleet(R, fx.classes), [], 'nope', undefined]),
            critDesc: R.pick<Any>([undefined, { Crit: 'A crit' }]), critTransient: R.pick<Any>([undefined, { Crit: true }]),
            systemEnhancementNotice: R.pick<Any>([undefined, [], ['Refit repriced.', 'Officer dropped.'], 'text']),
            list: R.pick<Any>([undefined, { isPublic: 1, userid: 12, points: 600 }, { isPublic: 0, userid: THIS_PLAYER, points: 601 },
                { isPublic: 0, userid: 12, points: 100 }, { isPublic: true, userid: 12, points: 2000 }])
        }),
        'ajaxInterface.changeFleetPublic()': (id: Any, cb: Any) => cb(R.pick<Any>([{ success: true, newStatus: 1, id }, { success: true, newStatus: 0, id: String(id) },
            { success: true, newStatus: 1, id: 12345 }, { success: false }, null])),
        'ajaxInterface.deleteSavedFleet()': (_id: Any, cb: Any) => cb(R.pick<Any>([{ success: true }, { success: true }, { success: false }, null])),
        'systemEnhancements.clone()': (x: Any) => clone(x),
        'systemEnhancements.dropDestroyed()': () => (R.chance(0.3) ? ['Refit A'] : []),
        'systemEnhancements.describeRemoved()': (a: Any) => `Removed: ${a.join(', ')}`,
        'systemEnhancements.totalCost()': (ship: Any) => { if (R.chance(0.5)) ship.pointCostSysEnh = R.pick([0, 5, 12]); },
        'battleDamage.ordinalCount()': (s: Any) => (s ? s.flightSize || 1 : 0),
        'battleDamage.onShipRebuilt()': () => R.chance(0.3),
        'battleDamage.toPlainObject()': (x: Any) => (x && !Array.isArray(x) ? { ...x } : {}),
        'battleDamage.contents()': () => ({ damage: R.chance(0.5), criticals: R.chance(0.5) }),
        'battleDamage.fleetHasDamage()': () => R.chance(0.4),
        'battleDamage.applyToShip()': (ship: Any) => { if (R.chance(0.3)) ship.pointCostSysEnh = 0; },
        'officers.dropDestroyedPosts()': () => (R.chance(0.3) ? ['Officer gone'] : []),
        'mathlib.arrayIsEmpty()': (a: Any) => !a || Object.keys(a).length === 0,
        'new Ship': (json: Any) => clone(json),
        'scenarioCard.escapeHtml()': (s: Any) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
        'uiEvents.setHandler()': (fn: Any) => { handler = fn; },
        'new ShipWindowManager': () => swm,
        'UIManager#1.canShowSystemInfoMenu()': () => R.chance(0.5),
        // gamedata outside this part
        'gamedata.isBulkRow()': () => R.chance(0.3),
        'gamedata.canAffordEdit()': () => R.chance(0.8),
        'gamedata.calculateFleet()': () => R.pick([0, 120, 500, 500]),
        'gamedata.isCpuSlot()': () => R.chance(0.25),
        'gamedata.readyReinforcementWarning()': () => R.pick(['', '<b>RW</b>']),
        'gamedata.emptyCpuSlots()': () => R.pick<Any>([[], [fx.slots[3]], [fx.slots[3]], [fx.slots[2], fx.slots[3]]]),
        'gamedata.cpuComposeBlock()': () => R.pick<Any>([null, 'Unlimited']),
        'gamedata.cpuSlotLabel()': (slot: Any) => `CPU ${slot.slot}`,
        'gamedata.getMaxPoints()': () => R.pick([-1, 1000, 1000]),
        'gamedata.fleetCost()': () => R.pick([400, 400, 0]),
        'gamedata.cpuSlotSelected()': () => R.chance(0.2),
        'gamedata.cpuUnitBlock()': () => (R.chance(0.2) ? 'not on the readiness list' : null),
        'gamedata.reinforcementsAllowed()': () => R.chance(0.5),
        'gamedata.canEditSlot()': () => R.chance(0.7)
    };
    const make = createRecorder(log, answers);
    const swm: Any = { ships: [], open: make('shipWindowManagerReact.open'), close: make('shipWindowManagerReact.close'), update: make('shipWindowManagerReact.update') };
    const officers: Any = fx.officers === 'absent' ? ABSENT : {
        picking: false, cancelPick: make('officers.cancelPick'), dropDestroyedPosts: fx.officers === 'fn' ? make('officers.dropDestroyedPosts') : 7
    };
    const globals: Record<string, unknown> = {
        playerManager: make('playerManager'), confirm: make('confirm'), ajaxInterface: make('ajaxInterface'), lobbyEnhancements: make('lobbyEnhancements'),
        systemEnhancements: fx.sysEnh ? make('systemEnhancements') : ABSENT, battleDamage: fx.battle ? make('battleDamage') : ABSENT, officers,
        mathlib: make('mathlib'), Ship: make('Ship'), savedFleets: make('savedFleets'), scenarioCard: make('scenarioCard'),
        shipWindowManagerReact: swm,
        UIManager: fx.bootstrap === 'noUI' ? ABSENT : make('UIManager'),
        ShipWindowManager: fx.bootstrap === 'noSWM' ? ABSENT : make('ShipWindowManager'),
        uiEvents: fx.bootstrap === 'noEvents' ? ABSENT : make('uiEvents'),
        location: 'gamelobby.php?gameid=3'
    };
    const stubs = make('gamedata');
    return { globals, swm, officers, stubs, handler: () => handler };
}

/* ------------------------------------------------------------------ steps */

interface Ctx {
    world: PageWorld; fx: Fixture; log: unknown[]; R: Rand; collab: ReturnType<typeof makeCollaborators>;
    readLex(): Any; setLex(v: Any): void;
}

/* Port differences folded before comparing: none. (doEditShip's bare `systemEnhancements` reads were once
   `window.systemEnhancements` in the port - a TypeError where legacy throws a ReferenceError; now legacyBareGlobal.) */
const KNOWN_DIFFS: Array<[RegExp, string]> = [];
let rawErrors = false;
const norm = (o: Any) => {
    if (!('threw' in o)) return o;
    let threw = String(o.threw).replace(/window\./g, '');
    if (!rawErrors) for (const [re, to] of KNOWN_DIFFS) if (re.test(threw)) threw = to;
    return { threw };
};

const EVENTS = ['SystemMouseOver', 'SystemMouseOver', 'StructureMouseOver', 'StructureMouseOut', 'SystemClicked', 'SystemClicked', 'SystemClicked', 'FighterDamageClicked',
    'MineDamageClicked', 'SystemMouseOut', 'SystemMouseOut', 'CloseSystemInfo', 'CloseShipWindow', 'WeaponClicked'];

function buildEditDialog(c: Ctx, ship: Any) {
    const { R } = c;
    const $ = G.jQuery;
    const parts: string[] = ['<div class="confirm" id="dlg">'];
    const total = R.chance(0.8);
    if (total) parts.push('<span class="totalUnitCostAmount"></span>');
    if (R.chance(0.9)) parts.push(`<input name="shipname" value="${R.pick(['Renamed', 'Unit &lt;x&gt;', ''])}">`);
    const opts = (ship.enhancementOptions || []).length;
    const rowCount = R.chance(0.08) ? opts + 1 : R.chance(0.15) ? Math.max(0, opts - 1) : opts;
    for (let i = 0; i < rowCount; i++) parts.push(`<span class="selectAmount shpenh${i}"></span>`);
    const missiles = ship.flight && R.chance(0.7) ? R.pick([['Basic'], ['Basic', 'Heavy'], ['Heavy']]) : [];
    for (const m of missiles) parts.push(`<span class="selectAmount ${m}"></span>`);
    parts.push('</div>');
    if (ship.flight && R.chance(0.85)) parts.push(`<span class="fighterAmount">${R.pick(['', '3', '4', '6', '2.7'])}</span>`);
    document.body.insertAdjacentHTML('beforeend', parts.join(''));
    const dlg = document.getElementById('dlg')!;
    const original = clone(ship);
    if (R.chance(0.2)) { original.enhancementOptions = undefined; original.name = 'Original'; }
    $(dlg).data('ship', ship).data('originalShipData', R.chance(0.95) ? original : undefined);
    if (total) $('.totalUnitCostAmount').data('value', R.pick([100, 450, 999]));
    for (let i = 0; i < rowCount; i++) {
        $(`.shpenh${i}`).data('enhPrice', R.pick([5, 10])).data('count', R.pick([0, 1, 2, '1'])).data('enhCost', R.pick([5, 10, 30]));
    }
    for (const m of missiles) $(`.selectAmount.${m}`).data('firingMode', m).data('value', R.pick([0, 2, 4]));
    return dlg;
}

function runSteps(c: Ctx) {
    const { world, fx, log, R } = c;
    const gd = () => world.g.gamedata;
    const $ = G.jQuery;
    const step = (label: unknown[], fn: () => unknown) => {
        log.push(['step', label, norm(outcome(fn)), document.body.innerHTML, toPlain(c.readLex()), world.g.location]);
    };
    const shipsNow = () => (gd().ships as Any[]).filter(Boolean);
    const anyShip = () => {
        const list = shipsNow();
        return list.length && R.chance(0.9) ? R.pick(list) : fleetShip(R, 77, R.pick(fx.classes));
    };
    const anyFleetId = () => {
        const list = c.readLex();
        return Array.isArray(list) && list.length && R.chance(0.85) ? R.pick(list).id : R.pick<Any>([999, '500', 500]);
    };
    const choices = () => R.pick<Any>([undefined, { includeDamage: true, includeCriticals: true }, null]);

    const n = R.int(45, 70);
    for (let k = 0; k < n; k++) {
        const what = R.pick(['edit', 'edit', 'ready', 'ready', 'ready', 'doEdit', 'doEdit', 'doEdit', 'pristine', 'byType', 'ready', 'ready', 'leave', 'save', 'refresh', 'populate', 'populate',
            'clickFleet', 'clickFleet', 'clickFleet', 'setCached', 'checkCost', 'loadSaved', 'loadById', 'doLoadById', 'doLoadById', 'doLoadFleet', 'doLoadFleet',
            'leftOut', 'public', 'delete', 'mySlots', 'selectClick', 'selectSlot', 'context', 'fleetById', 'getShip', 'setFaction', 'terrain', 'terrain', 'animate',
            'uiEvent', 'uiEvent', 'uiEvent', 'uiEvent', 'uiEvent', 'uiEvent', 'docClick', 'docClick', 'slotState', 'rules']);
        if (what === 'edit') {
            const s = anyShip();
            step(['editShip', s.id], () => gd().editShip(s));
        } else if (what === 'doEdit') {
            const s = anyShip();
            const dlg = buildEditDialog(c, s);
            c.collab.swm.ships = R.chance(0.4) ? [s] : [];
            step(['doEditShip', s.id], () => gd().doEditShip.call(dlg));
            step(['doEditShip ship', s.id], () => s);
            $('.confirm, .fighterAmount').remove();
        } else if (what === 'pristine') {
            const s = R.chance(0.7) ? anyShip() : { ...anyShip(), phpclass: 'Nothing', flight: R.chance(0.5), flightSize: R.pick<Any>([0, 3, '3', undefined]) };
            step(['getPristinePointCost', s.id], () => gd().getPristinePointCost(s));
        } else if (what === 'byType') {
            const type = R.chance(0.8) ? R.pick(fx.classes).phpclass : 'NoSuchClass';
            step(['getShipByType', type], () => gd().getShipByType(type));
        } else if (what === 'ready') {
            step(['onReadyClicked'], () => gd().onReadyClicked());
        } else if (what === 'leave') {
            step(['onLeaveClicked'], () => gd().onLeaveClicked());
        } else if (what === 'save') {
            step(['save'], () => [gd().onSaveClicked(), gd().doSaveFleet()]);
        } else if (what === 'refresh') {
            step(['refreshSavedFleets'], () => gd().refreshSavedFleets());
        } else if (what === 'populate') {
            step(['populateFleetDropdown'], () => gd().populateFleetDropdown());
        } else if (what === 'clickFleet') {
            const els = lexList.querySelectorAll('.lb-fleetmenu-item, .lb-fleetmenu-lock, .lb-fleetmenu-delete, .lb-fleetmenu-name');
            if (!els.length) { step(['clickFleet none'], () => gd().populateFleetDropdown()); continue; }
            const i = R.int(0, els.length - 1);
            step(['clickFleet', i, els[i]!.className], () => els[i]!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        } else if (what === 'setCached') {
            const v = fleetsList(R);
            step(['setCached'], () => c.setLex(v));
        } else if (what === 'checkCost') {
            // savedFleetFits (upstream 2026-12-04, replacing checkFleetCost): the reloaded list's points against the cap
            const list = R.chance(0.1) ? null : { points: R.pick([0, 5, 300, 5000]) };
            if (R.chance(0.15)) gd().selectedSlot = R.pick([99, 1]);
            step(['savedFleetFits', list, gd().selectedSlot], () => gd().savedFleetFits(list));
        } else if (what === 'loadSaved') {
            const id = anyFleetId();
            step(['loadSavedFleet', id], () => gd().loadSavedFleet(id, choices()));
        } else if (what === 'loadById') {
            const id = R.pick([12, 900, 501]);
            step(['loadSavedFleetById', id], () => gd().loadSavedFleetById(id));
        } else if (what === 'doLoadById') {
            const id = R.pick([12, 900, 501]);
            step(['doLoadSavedFleetById', id], () => gd().doLoadSavedFleetById(id, choices()));
        } else if (what === 'doLoadFleet') {
            const fleet = R.chance(0.08) ? R.pick<Any>([null, { 0: 'x' }, 'fleet']) : savedFleet(R, fx.classes);
            const notice = R.pick<Any>([undefined, [], ['Refit repriced.'], 'text']);
            step(['doLoadFleet'], () => gd().doLoadFleet(fleet, R.pick<Any>([undefined, { C: 'x' }]), R.pick<Any>([undefined, { C: true }]), notice));
        } else if (what === 'leftOut') {
            const tooLate = R.chance(0.6) ? savedFleet(R, fx.classes).filter(Boolean) : [];
            const cpu = R.chance(0.5) ? savedFleet(R, fx.classes).filter(Boolean).map((s) => ({ ship: s, reason: R.pick(['a <base>', 'not listed']) })) : R.pick<Any>([[], undefined]);
            const mines = R.chance(0.5), nothing = R.chance(0.4);
            step(['showLeftOutNotice', mines, nothing], () => gd().showLeftOutNotice(mines, tooLate, nothing, cpu));
        } else if (what === 'public') {
            const id = anyFleetId();
            step(['changeFleetPublic', id], () => gd().changeFleetPublic(id));
        } else if (what === 'delete') {
            const id = anyFleetId();
            step(['deleteSavedFleet', id], () => gd().deleteSavedFleet(id, `Name ${id}`));
        } else if (what === 'mySlots') {
            step(['getMySlots'], () => gd().getMySlots());
        } else if (what === 'selectClick') {
            const els = document.querySelectorAll('.selectslot');
            const el = els[R.int(0, els.length - 1)]!;
            step(['onSelectSlotClicked'], () => gd().onSelectSlotClicked.call(el, {}));
        } else if (what === 'selectSlot') {
            const slot = R.chance(0.9) ? R.pick(Object.values(fx.slots)) : { slot: 42 };
            step(['selectSlot', slot.slot], () => gd().selectSlot(slot));
        } else if (what === 'context') {
            const fleetList = R.chance(0.6);
            const s = anyShip();
            const bp = R.pick(fx.classes);
            const faction = R.pick<Any>([bp.faction, bp.faction, null, 'Nowhere']);
            step(['onShipContextMenu', bp.phpclass, faction, s.id, fleetList], () => gd().onShipContextMenu(bp.phpclass, faction, R.chance(0.8) ? s.id : 4242, fleetList));
        } else if (what === 'fleetById') {
            const s = anyShip();
            const id = R.pick<Any>([s.id, String(s.id), 4242]);
            step(['getFleetShipById', id], () => gd().getFleetShipById(id));
        } else if (what === 'getShip') {
            const bp = R.pick(fx.classes);
            const faction = R.pick<Any>([bp.faction, bp.faction, null, undefined, 'Nowhere']);
            step(['getShip', bp.phpclass, faction], () => gd().getShip(R.chance(0.9) ? bp.phpclass : 'NoSuch', faction));
        } else if (what === 'setFaction') {
            const faction = R.pick(FACTIONS);
            const list = fx.classes.filter((b) => b.faction === faction).map(clone);
            const asObject = R.chance(0.4);
            const json = asObject ? Object.fromEntries(list.map((b) => [b.phpclass, b])) : list;
            step(['setShipsFromFaction', faction, asObject], () => { gd().setShipsFromFaction(faction, json); return gd().allShips[faction]; });
        } else if (what === 'terrain') {
            const a = R.pick<Any>([5, '5', 4, -1, undefined]), b = R.pick<Any>([-5, '-5', '-5', 7, -4, undefined]);
            step(['isTerrain', a, b], () => gd().isTerrain(a, b));
        } else if (what === 'animate') {
            step(['animateWaiting'], () => world.g.animation.animateWaiting());
        } else if (what === 'uiEvent') {
            const h = c.collab.handler();
            const name = R.pick(EVENTS);
            const s = anyShip();
            const elKey = R.pick(['ic1', 'ic1', 'ic2', 'loose', 'wrapped', 'none', 'undef']);
            const payload: Any = { ship: s, system: { id: R.int(1, 4), name: 'laser' } };
            if (elKey === 'wrapped') payload.element = $('#ic2');
            else if (elKey === 'none') payload.element = null;
            else if (elKey !== 'undef') payload.element = document.getElementById(elKey);
            if (R.chance(0.3)) payload.showInfo = R.pick([false, true]);
            if (R.chance(0.7)) payload.structure = { id: 9, name: 'structure' };
            if (R.chance(0.3)) payload.structureBar = true;
            if (name === 'FighterDamageClicked') payload.fighter = R.int(1, 6);
            if (!h) { step(['uiEvent none', name], () => null); continue; }
            step(['uiEvent', name, elKey], () => h(name, payload));
        } else if (what === 'docClick') {
            const id = R.pick(['loose', 'sirBtn', 'ic1', 'fleet']);
            if (c.collab.officers !== ABSENT && R.chance(0.6)) c.collab.officers.picking = R.pick<Any>([true, false, 1]);
            step(['docClick', id, c.collab.officers !== ABSENT && c.collab.officers.picking], () => document.getElementById(id)!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        } else if (what === 'slotState') {
            const slot = R.pick(Object.values(fx.slots));
            slot.lastphase = R.pick<Any>([-3, -3, -3, -3, -2, '-2', '-3', -1]);
            if (slot.slot !== 1) slot.playerid = R.pick(fx.slotPlayers);
            step(['slotState', slot.slot, slot.lastphase, slot.playerid], () => null);
        } else if (what === 'rules') {
            gd().rules = R.pick<Any>([undefined, { allowMines: 0 }, { allowMines: 1 }, { fleetTest: 1 }, { allowMines: 0, fleetTest: 1 }]);
            gd().inServiceDate = R.pick<Any>([null, 2260]);
            step(['rules', toPlain(gd().rules), gd().inServiceDate], () => null);
        }
    }
}

/* ------------------------------------------------------------------ one world */

interface Run { log: unknown[]; shape: unknown; final: unknown }

let legacyCode = '';

async function run(kind: 'legacy' | 'ts', seed: number, code = legacyCode, extra: Record<string, unknown> = {}): Promise<Run> {
    const fx = makeFixture(seed);
    const log: unknown[] = [];
    const R = createRandom(seed * 7 + 3);
    const steps = createRandom(seed * 13 + 5);
    let world: PageWorld | undefined;
    let W: LegacyWorld | undefined;
    const collab = makeCollaborators(log, fx, R);
    const noteConsole = (level: string) => (...a: unknown[]) => { log.push([`console.${level}`, summarise(a)]); };
    const origError = console.error;
    buildPage(fx);
    const stopCapture = captureListenerErrors((name, args) => log.push([name, args]));
    try {
        let readLex: () => Any, setLex: (v: Any) => void;
        if (kind === 'legacy') {
            W = createLegacyWorld([], {
                $: G.jQuery, jQuery: G.jQuery, document, console: { error: noteConsole('error'), log: noteConsole('log'), warn: noteConsole('warn') },
                __restLexInit: fx.cachedFleets, __restLexList: lexList, __restLexButton: lexButton, ...extra
            });
            world = legacyPageWorld(W);
            runInWorld(W, 'let cachedFleets = __restLexInit; const fleetDropdownButton = __restLexButton; const fleetDropdownList = __restLexList;');
            for (const [k, v] of Object.entries(collab.globals)) world.set(k, v);
            vm.runInContext(code, W, { filename: LEGACY_FILE });
            const w = W;
            readLex = () => runInWorld(w, 'cachedFleets');
            setLex = (v) => { w.__restLexSet = v; runInWorld(w, 'cachedFleets = __restLexSet'); };
        } else {
            world = tsPageWorld();
            for (const k of ['gamedata', 'animation', 'shipWindowManagerReact', 'cachedFleets']) world.set(k, ABSENT);
            for (const [k, v] of Object.entries(collab.globals)) world.set(k, v);
            readLex = () => vm.runInThisContext('cachedFleets');
            setLex = (v) => { G.__restLexSet = v; vm.runInThisContext('cachedFleets = globalThis.__restLexSet'); };
            setLex(fx.cachedFleets);
            console.error = noteConsole('error');
            loadPortedFiles([LEGACY_FILE], window);
        }
        if (fx.windowCached !== ABSENT) world.set('cachedFleets', fx.windowCached);
        const gd = world.g.gamedata;
        const shape = { keys: forInKeys(gd), plain: toPlain(gd), animation: toPlain(world.g.animation) };
        for (const name of OUT_OF_PART) {
            if (typeof gd[name] !== 'function') throw new Error(`gamedata.${name} is not a method`);
            gd[name] = collab.stubs[name];
        }
        Object.assign(gd, {
            thisplayer: THIS_PLAYER, gameid: 3, slots: fx.slots, ships: fx.ships, allShips: fx.allShips, selectedSlot: 1, rules: fx.rules,
            inServiceDate: fx.inServiceDate
        });
        await flush(); // the ready handler (the React bootstrap)
        log.push(['bootstrap', !!collab.handler()]);
        runSteps({ world, fx, log, R: steps, collab, readLex, setLex });
        const data: Record<string, unknown> = {};
        for (const k of Object.keys(gd)) if (typeof gd[k] !== 'function') data[k] = toPlain(gd[k]);
        const final = { data, cached: toPlain(readLex()), location: world.g.location, swm: world.g.shipWindowManagerReact === collab.swm, dom: document.body.innerHTML };
        return { log, shape, final };
    } finally {
        console.error = origError;
        stopCapture();
        G.jQuery(document).off('.preBattleDamageMenu').off('.officerLobbyMove');
        world?.restore();
    }
}

/* ------------------------------------------------------------------ guards: markers in the legacy logs */

const MARKERS: Array<[string, number]> = [
    ['You have already readied your fleet!', 5], ['You cannot afford those edits!', 5], ['confirm.showBuyBulk', 5], ['confirm.showShipEdit', 10],
    ['lobbyEnhancements.resetEnhancementMarkersFighter', 10], ['lobbyEnhancements.resetEnhancementMarkersShip', 20], ['confirm.enhRowCost', 20],
    ['mathlib.arrayIsEmpty', 20], ['"new","Ship"', 30], ['shipWindowManagerReact.update', 5], ['has been discarded', 3], ['Removed: ', 10],
    ['officers.dropDestroyedPosts', 10],
    ['already confirmed your fleet for this game', 5], ["This CPU player's fleet is already confirmed", 2], ['gamedata.offerAutoCompose', 2],
    ['You have to buy at least one ship', 5], ['You cannot Ready up in a Fleet test game', 3], ['ajaxInterface.submitGamedata', 5],
    ['gamedata.autoComposeCpuSlots', 2], ['(CPU players) have', 1], ['(a CPU player) has', 2], ['auto-compose is not available', 2], ['pre-battle damage and/or', 3],
    ['you cannot now leave', 3], ['savedFleets.saveCurrentFleet', 3], ['savedFleets.doSaveCurrentFleet', 3],
    ['No saved fleets available', 5], ['lb-fleetmenu-head', 10], ['lb-fleetmenu-id', 10], ['lb-fleetmenu-damage', 10], ['Carries battle damage and critical effects', 3],
    ["change this fleet's availability", 5], ['delete this saved fleet', 5], ['confirm.showLoadFleet', 10],
    ['That fleet could not be loaded', 3], ['not shared by its owner', 3], ['Not enough points available', 3],
    ['No fleet found with that ID', 3], ['Fleet loaded. Saved', 5], ['Enhancements changed since', 5], ['Fleet Not Loaded', 3], ['Units Not Loaded', 5],
    ['A CPU player cannot use these units', 5], ['Mines were not loaded', 5], ['entered service after', 5], ['fleetNoticeClass', 5],
    ['Fleet availability changed to shared', 2], ['Fleet availability changed to private', 2], ['Failed to change fleet availability', 2],
    [' deleted.', 3], ['Failed to delete', 3], ['Availability change failed', 2], ['Delete failed', 2], ['Load failed', 2],
    ['gamedata.constructFleetList', 10], ['gamedata.applyCpuSlotFilters', 10], ['shipWindowManagerReact.open', 10], ['lobbyEnhancements.apply', 20],
    ['showSystemInfo"', 10], ['showSystemInfoMenu', 10], ['hideSystemInfo', 10], ['showFighterDamageMenu', 3], ['showMineDamageMenu', 3],
    ['shipWindowManagerReact.close', 3], ['officers.cancelPick', 3], ['Lobby React bootstrap', 2], ['"uncaught"', 0]
];

function count(hay: string, needle: string): number {
    let n = 0, i = 0;
    while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
    return n;
}

const SEEDS = Array.from({ length: 40 }, (_, i) => 2207 + i * 41);

describe('client/gamelobby.js, editShip to the end (window.gamedata, window.animation, the React bootstrap)', () => {
    beforeAll(() => {
        loadJQuery();
        declareTsLexicals();
        legacyCode = legacySource(LEGACY_FILE);
    });

    it('publishes the same members', async () => {
        const legacy = await run('legacy', SEEDS[0]!);
        const ts = await run('ts', SEEDS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys).toContain('isTerrain');
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, DOM, call logs and final state', async () => {
            const legacy = await run('legacy', seed);
            const ts = await run('ts', seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.final).toEqual(legacy.final);
        });
    });

    it('doEditShip with no systemEnhancements throws legacy\'s ReferenceError in both worlds (legacyBareGlobal)', async () => {
        rawErrors = true;
        try {
            const threw = async (kind: 'legacy' | 'ts', seed: number) => (await run(kind, seed)).log
                .filter((e: Any) => e[0] === 'step' && e[1][0] === 'doEditShip' && 'threw' in e[2]).map((e: Any) => e[2].threw);
            let seed: number | undefined;
            for (const s of SEEDS) if ((await threw('legacy', s)).includes('ReferenceError: systemEnhancements is not defined')) { seed = s; break; }
            expect(seed).toBeDefined();
            expect(await threw('ts', seed!)).toEqual(await threw('legacy', seed!));
        } finally {
            rawErrors = false;
        }
    });

    it('guards: every branch marker is reached, the scenarios do real work, few throws', async () => {
        const totals: Record<string, number> = {};
        let steps = 0, throws = 0, calls = 0, bootstrapped = 0, locations = 0, missileWrites = 0, terrainText = 0, emptyWindowCached = 0;
        for (const seed of SEEDS) {
            const r = await run('legacy', seed);
            const fx = makeFixture(seed);
            if (Array.isArray(fx.windowCached) && !fx.windowCached.length && (r.log as Any[]).some((e) => e[0] === 'step' && e[1][0] === 'selectSlot')) emptyWindowCached++;
            const text = r.log.map((e) => JSON.stringify(e)).join('\n');
            for (const [m] of MARKERS) totals[m] = (totals[m] || 0) + count(text, m);
            let prevLocation: unknown = '';
            for (const e of r.log as Any[]) {
                if (e[0] === 'step') {
                    steps++;
                    if ('threw' in e[2]) throws++;
                    if (String(e[5]).includes('leave=true') && !String(prevLocation).includes('leave=true')) locations++; // the first Leave of a run
                    prevLocation = e[5];
                    if (e[1][0] === 'isTerrain' && e[1][2] === '-5' && e[2].ok === true) terrainText++;
                    if (e[1][0] === 'doEditShip ship' && JSON.stringify(e[2]).match(/"amount":[24]/)) missileWrites++;
                }
                if (e[0] === 'call') calls++;
                if (e[0] === 'bootstrap' && e[1]) bootstrapped++;
            }
        }
        const c = { steps, throws, calls, bootstrapped, locations, missileWrites, terrainText, emptyWindowCached, uncaught: totals['"uncaught"'] };
        const low = MARKERS.filter(([m, min]) => totals[m]! < min).map(([m, min]) => `${m}: ${totals[m]} < ${min}`);
        expect(low).toEqual([]);
        expect(c.steps).toBeGreaterThanOrEqual(2000);
        expect(c.calls).toBeGreaterThanOrEqual(3000);
        expect(c.bootstrapped).toBeGreaterThanOrEqual(20);
        expect(c.bootstrapped).toBeLessThan(SEEDS.length);
        expect(c.locations).toBeGreaterThanOrEqual(5);
        expect(c.missileWrites).toBeGreaterThanOrEqual(5);
        expect(c.terrainText).toBeGreaterThanOrEqual(3);
        expect(c.emptyWindowCached).toBeGreaterThanOrEqual(3);
        expect(c.throws).toBeLessThanOrEqual(c.steps * 0.08);
    });
});
