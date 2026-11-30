/**
 * Legacy vs TS: client/UI/fleetList.js (its five value helpers, window.fleetListManager, the ready handler
 * that binds the INFO tab's control bar, and the delegated `.confirm .ship-name.clickable` click).
 *
 * Only fleetList.js is loaded for real. Its collaborators are still legacy and are stubbed per world from the
 * same seeded fixture, logging every call so the logs compare entry by entry: gamedata (slots, ships, turn,
 * gamephase, getFleetHeaderColorRGB, isTerrain, getShip, isMyorMyTeamShip), shipManager (isDestroyed,
 * hasJumpedNotDestroyed, getIniativeOrder, carrierHolding, shouldBeHidden, criticals.hasCritical,
 * systems.getSystemByName -> a mineStealth system, movement.hasCommittedJumpOut), damageManager.getDamage,
 * window.staticShips, webglScene.customEvent, the optional botPanel, a fake localStorage (seeded prefs,
 * sometimes throwing), fake timers (fired only by the driver) and a fake navigator.vibrate.
 *
 * The page's real jQuery and the jsdom DOM are shared: each run rebuilds the game page's INFO tab markup
 * (or the lobby's, which has none of it), loads its world, waits for the ready callbacks, then drives a
 * seeded sequence of manager calls, control-bar clicks/changes/onshow, row clicks, right-clicks, touch long
 * presses, header sort clicks, fleet collapse clicks, confirm-dialog ship links and fixture changes,
 * snapshotting the page HTML, the manager's fields, storage and pending timers after every step.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

// jsdom has no layout, so jQuery's :visible is always false; let the fixture decide, so revealShipRow's
// scrollIntoView arm is reachable. Same jQuery for both worlds.
let gameinfoVisible = false;
$.expr.pseudos.visible = () => gameinfoVisible;
(Element.prototype as Any).scrollIntoView = function scrollIntoView(opts: Any) { note('scrollIntoView', [this, opts]); };

// game.php's INFO tab (with the Order of Battle table written BEFORE it, whose rows reuse raw ship ids)
// and the hidden row templates.
const GAME_PAGE = (filter: boolean, oob: string) => `<div id="iniGui"><table>${oob}</table></div>
<div id="gameinfo" class="logPanelEntry" style="display:none;">
<div class="fv-log-bar" id="fleetListControls">
${filter ? `<span class="fv-log-field" id="fleetTeamFilterWrap"><select id="fleetTeamFilter" class="fv-log-select" title="Show one team only"></select></span>` : ''}
<button type="button" id="fleetOnMapOnly" class="fv-log-chip fv-log-chip--toggle" aria-pressed="false" title="Hide destroyed, jumped, docked and hyperspace units">On map only</button>
<span class="fv-log-bar-spacer"></span>
</div>
<div id="fleetListBody"></div>
</div>
<div id="logtemplates" style="display:none;"><div class="fleetlistentry"><div class="fleetheader"></div><div class="fleetlist"><div class="fleetlistline"></div></div></div></div>
<div id="dialogs"></div>`;
const LOBBY_PAGE = '<div id="lobby"><div id="dialogs"></div></div>';

type Page = 'game' | 'nofilter' | 'lobby';
interface Spec { seed: number; page: Page; botPanel: 'none' | 'bare' | 'meta'; prefs: string | null; staticShips: boolean; vibrate: 'none' | 'ok' | 'throws' }

const CRITS = ['DockedFighter', 'DisengagedFighter', 'SplitLaunchedFighter', 'CutOff'];
const PHPCLASSES = ['ClassA', 'ClassB', 'ClassC', 'Missing', null, 'ShadowMediumFighterFlight', 'ShadowMediumFighterFlight'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(1, 6);
    const nSlots = R.pick([0, 1, 2, 2, 3, 4, 4, 5]);
    const slots: Any = {};
    for (let i = 1; i <= nSlots; i++) {
        slots[String(i)] = {
            slot: R.chance(0.1) ? String(i) : i, team: R.pick<Any>([1, 2, 2, 3, '2', 1, 4, 0]), playerid: R.int(1, 4),
            playername: R.pick(['Ann', 'Bob', 'Cy <b>', 'Dee']),
            reinforcementCount: R.pick<Any>([undefined, 0, 0, 1, 3, '2']), reinforcementPoints: R.pick<Any>([undefined, 0, 450, '300', 'x']),
            fleetValueAdjust: R.pick<Any>([undefined, 0, 0, 120, '80.5', 99999]),
            depavailable: R.pick<Any>([undefined, 1, turn, turn + 1, turn + 3]),
            surrendered: R.pick<Any>([null, null, null, turn, turn + 1, turn - 1]),
            waiting: R.chance(0.4)
        };
    }
    const slotList: Any[] = Object.values(slots);
    const n = R.int(0, 16);
    const ids = Array.from({ length: n }, (_, i) => (R.chance(0.1) ? String(200 + i) : 200 + i));
    const flightIds: Any[] = [];
    const ships: Any[] = [];
    let sysId = 1;
    for (let i = 0; i < n; i++) {
        const owner = slotList.length && R.chance(0.92) ? R.pick(slotList) : { playerid: 9, slot: 9 };
        const kind = R.pick(['ship', 'ship', 'ship', 'flight', 'flight', 'mine', 'terrain']);
        const s: Any = {
            id: ids[i], name: R.pick([`Unit ${i}`, `Zed ${i}`, `alpha ${i}`, `Beta ${i}`]), shipClass: R.pick(['Hyperion', 'Omega', 'Sentri', 'Thunderbolt', 'MineA']),
            userid: R.chance(0.9) ? owner.playerid : R.int(1, 4), slot: R.chance(0.9) ? owner.slot : R.int(1, 5),
            shipSizeClass: R.pick<Any>([-1, 0, 1, 2, 3, 3, 4, '3']), pointCost: R.pick<Any>([undefined, 0, 50, 300, 300, 450, 900]),
            pointCostEnh: R.pick<Any>([undefined, 0, 0, 25, 40]), pointCostEnh2: R.pick<Any>([undefined, 0, 0, 10]),
            combatValue: R.pick<Any>([undefined, undefined, 100, 75, 50, 0, 33.3, '80']),
            fxDestroyed: R.chance(0.15), fxJumped: R.chance(0.3), fxCommitted: R.chance(0.1), fxHidden: R.chance(0.2), fxMyTeam: R.chance(0.6),
            fxIni: R.pick<Any>([1, 2, 3, 4, 5, 6, 7, 2.5, '3', 'x', null]), fxCarrier: null, fxColor: R.pick(['#0f0', 'rgb(1,2,3)', 'red'])
        };
        if (kind === 'terrain') { s.shipSizeClass = -1; s.userid = -5; }
        if (kind === 'flight') {
            s.flight = R.chance(0.94) ? true : 1;
            s.flightSize = R.int(1, 6);
            s.shipSizeClass = R.pick([-1, -1, 0]);
            if (R.chance(0.35)) s.phpclass = 'ShadowMediumFighterFlight';
            s.systems = R.chance(0.05) ? undefined : Array.from({ length: s.flightSize + R.int(0, 1) }, () => {
                if (R.chance(0.06)) return null;
                return {
                    id: sysId++, name: 'ftr', fighter: R.chance(0.94), destroyed: R.chance(0.15), maxhealth: R.pick([8, 10, 12]),
                    fxDmg: R.pick([0, 0, 2, 5, 6, 7, 9, 12]), fxCrits: CRITS.filter(() => R.chance(0.18))
                };
            });
            // Integrated flights whose every craft has landed (or died): folded back into the carrier.
            if (s.phpclass && Array.isArray(s.systems) && R.chance(0.5)) {
                for (const f of s.systems) if (f) { if (R.chance(0.3)) f.destroyed = true; else f.fxCrits = [R.pick(['DockedFighter', 'DisengagedFighter', 'SplitLaunchedFighter'])]; }
            }
            if (R.chance(0.2)) s.removed = true;
            if (R.chance(0.15)) s.jumpedWithCarrier = true;
            flightIds.push(s.id);
        } else if (kind === 'mine') {
            s.mine = true;
            s.shipClass = R.pick(['MineA', 'MineA', 'MineB', 'MineC']);
            s.spawned = R.pick<Any>([-1, -1, -1, 3]);
            s.bulkBuy = R.pick<Any>([undefined, 1, 2, 4]);
            s.fxStealth = R.pick<Any>([null, null, { revealed: true }, { revealed: false }]);
            s.systems = [];
        } else {
            s.systems = R.chance(0.05) ? 'none' : Array.from({ length: R.int(0, 4) }, () => {
                if (R.chance(0.1)) return null;
                const sys: Any = { id: sysId++, name: 'sys' };
                if (R.chance(0.5)) {
                    sys.isShadowHangar = R.chance(0.35);
                    sys.hangarUsage = R.chance(0.08) ? 'x' : Array.from({ length: R.int(0, 4) }, () => (R.chance(0.08) ? null : {
                        phpclass: R.pick(PHPCLASSES), flightSize: R.pick<Any>([undefined, 1, 2, 3, 6, '2']),
                        cannotLaunch: R.chance(0.15), dockedFlightId: R.chance(0.3) ? 'pending' : undefined
                    }));
                }
                return sys;
            });
            if (R.chance(0.35)) {
                s.integratedFighterCount = R.pick<Any>([0, 2, 4, 6, '3']);
                s.integratedFighterPerCraft = R.pick<Any>([0, 50, 75, '60']);
            }
        }
        if (R.chance(0.12)) { s.reinforcement = true; s.arrivalTurn = R.pick<Any>([null, undefined, turn]); }
        ships.push(s);
    }
    // Docked-flight links and carrier answers point at real flights / ships.
    for (const s of ships) {
        if (Array.isArray(s.systems)) for (const sys of s.systems) if (sys && Array.isArray(sys.hangarUsage)) for (const e of sys.hangarUsage) {
            if (e && e.dockedFlightId === 'pending') e.dockedFlightId = flightIds.length && R.chance(0.85) ? R.pick(flightIds) : R.pick([0, 999]);
        }
        if (s.removed || R.chance(0.08)) s.fxCarrier = ships.length ? R.pick(ships).id : null;
    }
    const game: Any = { turn, gamephase: R.pick([-1, 1, 2, 3, 5, 4]), slots, ships };
    return { game };
}
type Fixture = ReturnType<typeof makeFixture>;

const STATIC_SHIPS = () => ({
    Earth: { ClassA: { pointCost: 60 }, ClassB: { pointCost: '90' } },
    Empty: null,
    Shadows: { ClassC: { pointCost: 0 }, ShadowMediumFighterFlight: { pointCost: 300 }, Missing: undefined },
    Late: { ClassA: { pointCost: 999 }, ClassD: {} }
});

interface World { storage: Any; timers: { id: number; delay: number; f: () => void }[]; nextTimer: number; navigator: Any }

function makeStorage(spec: Spec) {
    const data = new Map<string, string>();
    if (spec.prefs !== null) data.set('fv.fleetList.view', spec.prefs);
    const st: Any = {
        fxThrow: false,
        getItem: (k: string) => { note('localStorage.getItem', [k]); if (st.fxThrow) throw new Error('denied'); return data.has(k) ? data.get(k) : null; },
        setItem: (k: string, v: string) => { note('localStorage.setItem', [k, v]); if (st.fxThrow) throw new Error('denied'); data.set(k, String(v)); },
        dump: () => [...data.entries()]
    };
    return st;
}

function makeWorld(spec: Spec): World {
    const world: World = { storage: makeStorage(spec), timers: [], nextTimer: 1, navigator: {} };
    if (spec.vibrate === 'ok') world.navigator.vibrate = fn('navigator.vibrate', () => true);
    if (spec.vibrate === 'throws') world.navigator.vibrate = fn('navigator.vibrate', () => { throw new Error('no vibrate'); });
    return world;
}

function makeTimers(world: World) {
    const setTimeoutFake = function setTimeout(f: Any, delay: Any) {
        note('setTimeout', [delay]);
        const id = world.nextTimer++;
        world.timers.push({ id, delay: Number(delay), f });
        return id;
    };
    const clearTimeoutFake = function clearTimeout(id: Any) {
        note('clearTimeout', [id]);
        world.timers = world.timers.filter((t) => t.id !== id);
    };
    return { setTimeoutFake, clearTimeoutFake };
}

function makeGlobals(fx: Fixture, spec: Spec) {
    const g = fx.game;
    const gamedata: Any = g;
    gamedata.getShip = fn('gamedata.getShip', (id: Any) => g.ships.find((s: Any) => s.id == id) ?? null);
    gamedata.isTerrain = fn('gamedata.isTerrain', (size: Any, uid: Any) => size === -1 && uid === -5);
    gamedata.getFleetHeaderColorRGB = fn('gamedata.getFleetHeaderColorRGB', (slot: Any) => ['#e33', '#3e3', '#33e', 'rgb(200, 150, 0)'][Number(slot.team) % 4]);
    gamedata.isMyorMyTeamShip = fn('gamedata.isMyorMyTeamShip', (s: Any) => s.fxMyTeam);
    const shipManager: Any = {
        isDestroyed: fn('shipManager.isDestroyed', (s: Any) => s.fxDestroyed),
        hasJumpedNotDestroyed: fn('shipManager.hasJumpedNotDestroyed', (s: Any) => s.fxJumped),
        getIniativeOrder: fn('shipManager.getIniativeOrder', (s: Any) => s.fxIni),
        carrierHolding: fn('shipManager.carrierHolding', (s: Any) => (s.fxCarrier === null ? null : g.ships.find((x: Any) => x.id === s.fxCarrier) ?? null)),
        shouldBeHidden: fn('shipManager.shouldBeHidden', (s: Any) => s.fxHidden),
        criticals: { hasCritical: fn('criticals.hasCritical', (sys: Any, name: Any) => (sys.fxCrits || []).includes(name)) },
        systems: {
            getSystemByName: fn('systems.getSystemByName', (s: Any) => (s.fxStealth
                ? { id: 77, name: 'mineStealth', isMineRevealed: fn('mineStealth.isMineRevealed', () => s.fxStealth.revealed) } : null))
        },
        movement: { hasCommittedJumpOut: fn('movement.hasCommittedJumpOut', (s: Any) => s.fxCommitted) }
    };
    const damageManager = { getDamage: fn('damageManager.getDamage', (_s: Any, f: Any) => f.fxDmg) };
    const webglScene = { customEvent: fn('webglScene.customEvent', () => undefined) };
    const globals: Record<string, unknown> = { gamedata, shipManager, damageManager, webglScene };
    if (spec.staticShips) globals.staticShips = STATIC_SHIPS();
    if (spec.botPanel === 'bare') globals.botPanel = {};
    if (spec.botPanel === 'meta') globals.botPanel = { setMeta: fn('botPanel.setMeta', () => undefined) };
    return globals;
}

const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => realSetTimeout(r, 0)); };

/** A result made comparable: a jQuery set as its elements' HTML, anything else as plain data. */
const conv = (v: Any): unknown => (v && v.jquery ? { jq: Array.from(v as ArrayLike<Element>).map((e) => e.outerHTML) } : v);

const MGR_KEYS = ['initialized', 'refreshed', 'teamFilter', 'onMapOnly', 'sortKey', 'sortDir', 'longPressFired', 'PREF_KEY'];
const HELPERS = ['pointCostForPhpclass', 'dockedCraftStashValue', 'integratedFighterCarrierAdjust', 'isFullyReabsorbedIntegratedFlight', 'activeFlightValue'];
const STATES = ['jumped', 'docked', 'destroyed', 'hyperspace', 'bogus'];

function confirmMarkup(R: ReturnType<typeof createRandom>, ids: Any[]) {
    const id = ids.length && R.chance(0.85) ? R.pick(ids) : 12345;
    const cls = R.chance(0.85) ? 'ship-name clickable' : 'ship-name';
    const buttons = R.pick([
        '<div class="confirmok">OK</div><div class="confirmcancel">Cancel</div>',
        '<div class="confirmokoption">OK</div><div class="confirmcanceloption">No</div>',
        '<div class="confirmok">OK</div>', '<div class="confirmokoption">Ack</div>', '',
        '<div class="confirmcancel">C1</div><div class="confirmcanceloption">C2</div>'
    ]);
    const inner = `<span class="${cls}" data-shipid="${id}">Ship ${id}</span>${buttons}`;
    return R.chance(0.9) ? `<div class="confirm">${inner}</div>` : `<div class="notconfirm">${inner}</div>`;
}

function runSteps(M: Any, H: Any, fx: Fixture, spec: Spec, world: World, env: Env) {
    const R = createRandom(spec.seed * 17 + 3);
    const g = fx.game;
    const ids = g.ships.map((s: Any) => s.id);
    const snap = () => [
        toPlain(Object.fromEntries(MGR_KEYS.map((k) => [k, M[k]]))),
        world.storage.dump(), world.timers.map((t) => t.delay), document.body.innerHTML
    ];
    const record = (what: unknown, out: unknown) => env.log.push(['step', what, out, snap()]);
    const call = (name: string, args: unknown[] = []) => record([name, summarise(args)], outcome(() => conv(M[name](...args))));
    const act = (what: unknown[], f: () => unknown) => record(what, outcome(f));
    const all = (sel: string) => Array.from(document.querySelectorAll(sel));
    const pickEl = (sel: string) => { const els = all(sel); return els.length ? R.pick(els) : null; };
    const pickShip = () => (g.ships.length && R.chance(0.9) ? R.pick(g.ships) : R.pick<Any>([null, undefined, { id: 4242, name: 'ghost' }]));
    const slotList: Any[] = Object.values(g.slots);
    const trigger = (sel: string, ev: Any) => {
        const el = pickEl(sel);
        act(['trigger', sel, typeof ev === 'string' ? ev : ev.type, el && (el as Element).outerHTML.slice(0, 60)], () => { if (el) $(el).trigger(ev); });
    };
    const fireTimers = () => act(['tick'], () => { const due = world.timers; world.timers = []; for (const t of due) t.f(); });

    // The ready handler already ran (loadPrefs, initRowInteractions, the control bindings). First build.
    call('displayFleetLists');
    for (let round = 0; round < 90; round++) {
        const roll = R.next();
        if (roll < 0.1) call(R.pick(['displayFleetLists', 'displayFleetLists', 'updateFleetList', 'applyView', 'applySort', 'reset', 'prepare', 'initRowInteractions', 'loadPrefs', 'savePrefs']));
        else if (roll < 0.14) { M.refreshed = R.chance(0.5); call('displayFleetLists'); }
        else if (roll < 0.17) call('updateFleetReadiness', [R.pick<Any>([1, 2, 3, 4, '2'])]);
        else if (roll < 0.21) trigger('#fleetOnMapOnly', 'click');
        else if (roll < 0.25) {
            const v = R.pick(['0', '1', '2', '3', '4', 'x', '']);
            act(['teamFilter', v], () => { const sel = document.getElementById('fleetTeamFilter') as Any; if (sel) { sel.value = v; $(sel).trigger('change'); } });
        } else if (roll < 0.27) act(['onshow'], () => { $('#gameinfo').trigger('onshow'); });
        else if (roll < 0.34) trigger('#fleetListBody .fleetlisthead .header', 'click');
        else if (roll < 0.41) trigger('#fleetListBody .shipname', 'click');
        else if (roll < 0.44) trigger('#fleetListBody .rowinfo', 'click');
        else if (roll < 0.47) trigger('#fleetListBody .fleetlistline', 'contextmenu');
        else if (roll < 0.49) trigger('#fleetListBody .fleetheader', 'click');
        else if (roll < 0.53) {
            const type = R.pick(['pointerdown', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave']);
            trigger('#fleetListBody .fleetlistline', $.Event(type, { pointerType: R.pick(['touch', 'touch', 'mouse']), clientX: R.pick([10, 12, 30]), clientY: R.pick([10, 15, 19]) }));
        } else if (roll < 0.56) {
            // A touch long press: down, then maybe a move, a lift, or the 450 ms timer.
            const el = pickEl('#fleetListBody .unitrow');
            const ev = (type: string, x: number, y: number) => act(['touch', type, x, y, el && (el as Element).outerHTML.slice(0, 60)],
                () => { if (el) $(el).trigger($.Event(type, { pointerType: 'touch', clientX: x, clientY: y })); });
            ev('pointerdown', 100, 100);
            const next = R.pick(['tick', 'tick', 'near', 'far', 'up', 'none']);
            if (next === 'near') ev('pointermove', 106, 92);
            if (next === 'far') ev('pointermove', R.pick([109, 100]), R.pick([100, 91]));
            if (next === 'up') ev(R.pick(['pointerup', 'pointercancel', 'pointerleave']), 100, 100);
            if (next !== 'none') fireTimers();
            if (R.chance(0.3)) ev('pointerdown', 50, 50);
            if (R.chance(0.5)) trigger('#fleetListBody .shipname', 'click');
        }
        else if (roll < 0.575) fireTimers();
        else if (roll < 0.58) trigger('#fleetListBody .fleetlistline', 'animationend');
        else if (roll < 0.63) {
            // A confirm dialog with a ship link; its buttons close it as confirm.js's would.
            const html = confirmMarkup(R, ids);
            act(['dialog', html], () => {
                $('#dialogs').append(html);
                $('#dialogs .confirmok, #dialogs .confirmokoption, #dialogs .confirmcancel, #dialogs .confirmcanceloption').off('click').on('click', function (this: Element) {
                    note('dialog.button', [this.className]); $(this).closest('.confirm').remove();
                });
            });
            trigger('#dialogs .ship-name', 'click');
            if (R.chance(0.3)) act(['clearDialogs'], () => { $('#dialogs').empty(); });
        } else if (roll < 0.67) {
            const el = document.createElement('span');
            if (R.chance(0.7)) el.className = 'shipname clickable';
            el.setAttribute('data-shipid', String(ids.length && R.chance(0.9) ? R.pick(ids) : 777));
            const e = { stopPropagation: fn('e.stopPropagation', () => undefined), currentTarget: el };
            if (R.chance(0.2)) M.longPressFired = true;
            call('doScrollToShip', [e, R.pick<Any>([undefined, { select: true }, { select: 0 }])]);
        } else if (roll < 0.73) call(R.pick(['openShipWindowFor', 'isOffBoardButOurs', 'carrierHolding', 'revealShipRow', 'revealShipRow', 'revealShipRow', 'fleetRow']), [pickShip()]);
        else if (roll < 0.745) call('openRowShipWindow', [R.pick<Any>([pickEl('#fleetListBody .fleetlistline'), null, document.createElement('div')])]);
        else if (roll < 0.76) { const s = pickShip(); if (s) call('setRowState', [s, R.pick(STATES), R.pick(['Docked', 'Jumped', 'Hyperspace', 'Destroyed', '4'])]); }
        else if (roll < 0.78) call(R.pick(['turnTakenHtml', 'updateTurnTakenInFleetHeader']), [slotList.length ? R.pick(slotList) : { slot: 1, surrendered: null }]);
        else if (roll < 0.79) call('buildTeamFilter', [R.pick<Any>([[], [1, 2], [2, 4], [3]])]);
        else if (roll < 0.8) call('getJumpedDockedFlightIds');
        else if (roll < 0.81) call('markLongPressFired');
        else if (roll < 0.82) { world.storage.fxThrow = !world.storage.fxThrow; record(['storageThrow', world.storage.fxThrow], null); }
        else if (roll < 0.84) {
            gameinfoVisible = !gameinfoVisible;
            const row = pickEl('#fleetListBody .unitrow');
            if (row) call('revealShipRow', [g.ships.find((s: Any) => String(s.id) === row.getAttribute('data-shipid'))]); record(['visible', gameinfoVisible], null);
        }
        else if (roll < 0.86) { g.gamephase = R.pick([-1, 1, 2, 3, 5]); g.turn = R.pick([g.turn, g.turn + 1]); record(['phase', g.gamephase, g.turn], null); }
        else if (roll < 0.88 && slotList.length) {
            const sl = R.pick(slotList); sl.waiting = !sl.waiting; sl.surrendered = R.pick([null, g.turn, g.turn + 2]);
            record(['slot', sl.slot], null);
        } else if (roll < 0.93 && g.ships.length) {
            const s: Any = R.pick(g.ships);
            const k = R.pick(['fxDestroyed', 'fxJumped', 'fxCommitted', 'fxHidden', 'fxMyTeam', 'removed', 'jumpedWithCarrier']);
            s[k] = !s[k];
            record(['flip', s.id, k], null);
        } else if (roll < 0.95) { M.sortKey = R.pick([null, 'name', 'class', 'type', 'ini', 'value', 'bogus']); M.sortDir = R.pick([1, -1]); call('applySort'); }
        else if (roll < 0.97) { M.teamFilter = R.pick([0, 1, 2, 4, 7]); M.onMapOnly = R.chance(0.5); call('applyView'); }
        else call('createFleetList', [slotList.length ? R.pick(slotList) : { slot: 1, team: 1 }, $('#logtemplates .fleetlistentry')]);
    }
    // Every sort key and direction, against the final rows.
    for (const key of [null, 'name', 'class', 'type', 'ini', 'value']) for (const dir of [1, -1]) { M.sortKey = key; M.sortDir = dir; call('applySort'); }
    // The helpers, directly, on every ship and a few odd objects.
    const odd = [{}, { flight: true, systems: [] }, { flight: true, systems: [{ fighter: true, maxhealth: 10, fxDmg: 0, fxCrits: ['DockedFighter'] }] },
        { systems: [{ hangarUsage: [{ phpclass: 'ClassA', flightSize: 3 }] }], fxDestroyed: true, fxJumped: false }, null];
    for (const s of [...g.ships, ...odd]) for (const h of HELPERS) {
        record([h, summarise([s])], outcome(() => H[h](s)));
    }
    for (const p of [...PHPCLASSES, '', 'ClassD', 0]) record(['pointCostForPhpclass', p], outcome(() => H.pointCostForPhpclass(p)));
    // Every method once with no arguments.
    for (const m of Object.keys(M).filter((k) => typeof M[k] === 'function')) record(['noargs', m], outcome(() => conv(M[m]())));
}

interface Result { log: unknown[]; shape: unknown; final: unknown }

const finalState = (M: Any, fx: Fixture, world: World) => toPlain({
    M: Object.fromEntries(MGR_KEYS.map((k) => [k, M[k]])),
    storage: world.storage.dump(),
    slots: fx.game.slots
});

function pageFor(spec: Spec, fx: Fixture) {
    if (spec.page === 'lobby') return LOBBY_PAGE;
    const oob = fx.game.ships.filter((_: Any, i: number) => i % 2 === 0).map((s: Any) => `<tr id="${s.id}"><td class="iniOrder">1</td></tr>`).join('');
    return GAME_PAGE(spec.page === 'game', oob);
}

async function runLegacy(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [] };
    active = env;
    gameinfoVisible = spec.seed % 3 === 0;
    $(document).off();
    document.body.innerHTML = pageFor(spec, fx);
    const world = makeWorld(spec);
    const { setTimeoutFake, clearTimeoutFake } = makeTimers(world);
    const W = createLegacyWorld(['client/UI/fleetList.js'], {
        ...makeGlobals(fx, spec), $, jQuery: $, document, localStorage: world.storage, navigator: world.navigator,
        setTimeout: setTimeoutFake, clearTimeout: clearTimeoutFake
    });
    const shape = { keys: forInKeys(W.fleetListManager), plain: toPlain(W.fleetListManager), helpers: HELPERS.map((h) => toPlain(W[h])) };
    await flush();
    runSteps(W.fleetListManager, W, fx, spec, world, env);
    $(document).off();
    return { log: env.log, shape, final: finalState(W.fleetListManager, fx, world) };
}

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'damageManager', 'webglScene', 'staticShips', 'botPanel', 'fleetListManager', ...HELPERS];

async function runTs(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [] };
    active = env;
    gameinfoVisible = spec.seed % 3 === 0;
    $(document).off();
    document.body.innerHTML = pageFor(spec, fx);
    const world = makeWorld(spec);
    const { setTimeoutFake, clearTimeoutFake } = makeTimers(world);
    const w = window as Any;
    const G = globalThis as Any;
    const saved: Record<string, unknown> = {};
    for (const k of GLOBAL_KEYS) { saved[k] = w[k]; delete w[k]; }
    const storageDesc = Object.getOwnPropertyDescriptor(w, 'localStorage');
    const navDesc = Object.getOwnPropertyDescriptor(G, 'navigator');
    try {
        Object.assign(w, makeGlobals(fx, spec));
        Object.defineProperty(w, 'localStorage', { configurable: true, value: world.storage });
        loadPortedFiles(['client/UI/fleetList.js'], w);
        const shape = { keys: forInKeys(w.fleetListManager), plain: toPlain(w.fleetListManager), helpers: HELPERS.map((h) => toPlain(w[h])) };
        await flush();
        // Bare setTimeout / clearTimeout / navigator in the port resolve to these while the (synchronous) steps run.
        G.setTimeout = setTimeoutFake; G.clearTimeout = clearTimeoutFake;
        Object.defineProperty(G, 'navigator', { configurable: true, value: world.navigator });
        try {
            runSteps(w.fleetListManager, w, fx, spec, world, env);
        } finally {
            G.setTimeout = realSetTimeout; G.clearTimeout = realClearTimeout;
            if (navDesc) Object.defineProperty(G, 'navigator', navDesc); else delete G.navigator;
        }
        $(document).off();
        return { log: env.log, shape, final: finalState(w.fleetListManager, fx, world) };
    } finally {
        for (const k of GLOBAL_KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
        if (storageDesc) Object.defineProperty(w, 'localStorage', storageDesc); else delete w.localStorage;
    }
}

const PREFS: (string | null)[] = [
    null, '{"teamFilter":2,"onMapOnly":true,"sortKey":"ini","sortDir":-1}', '{"teamFilter":"7","onMapOnly":0,"sortKey":"value","sortDir":1}',
    'not json', '', '{"teamFilter":1,"sortKey":"name","sortDir":"-1"}', '{"onMapOnly":true}', '{"teamFilter":4,"sortKey":"class","sortDir":-1}'
];
const PAGES: Page[] = ['game', 'game', 'game', 'nofilter', 'game', 'lobby'];
const SPECS: Spec[] = Array.from({ length: 36 }, (_, i) => ({
    seed: 5 + i * 41, page: PAGES[i % PAGES.length]!, botPanel: (['meta', 'meta', 'none', 'bare'] as const)[i % 4]!,
    prefs: PREFS[i % PREFS.length]!, staticShips: i % 5 !== 2, vibrate: (['ok', 'none', 'throws'] as const)[i % 3]!
}));

describe('client/UI/fleetList.js (helpers, window.fleetListManager, ready handler, confirm ship links)', () => {
    it('publishes the same members, in the same order, with the same names', async () => {
        const legacy = await runLegacy(SPECS[0]!);
        const ts = await runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBeGreaterThan(25);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (${s.page}, botPanel ${s.botPanel}, staticShips ${s.staticShips})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, DOM, manager fields, storage and timers', async () => {
            const legacy = await runLegacy(spec);
            const ts = await runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.final).toEqual(legacy.final);
        });
    });

    it('guards: steps reach every branch, both sides of each check, and mostly do not throw', async () => {
        const all: Any[] = [];
        for (const spec of SPECS) all.push(...(await runLegacy(spec)).log);
        const steps = all.filter((e) => e[0] === 'step');
        expect.soft(steps.length).toBeGreaterThan(3000);
        // Not the helpers, not the argument-less sweep, and not the lobby (no templates: every build throws there).
        const nonHelper = steps.filter((e) => !HELPERS.includes(e[1][0]) && e[1][0] !== 'noargs' && !e[3][3].startsWith('<div id="lobby"'));
        const throws = nonHelper.filter((e) => e[2] && 'threw' in e[2]);
        expect.soft(throws.length / nonHelper.length, 'throw rate').toBeLessThan(0.05);
        const htmls = steps.map((e) => e[3][3] as string);
        for (const pat of ['>Squadron<', '>MCV<', '>HCV<', '>Capital<', '>unknown<', '>Mine<', 'minerow', 'reinfrow', ' unit<', ' units<', 'Deploys T', 'Surrendered T',
            'Orders committed', 'Waiting for Pre-Turn', 'Waiting for Movement', 'Waiting for Pre-Firing', 'Waiting for Firing', 'Waiting for Initial',
            'class="jumped', 'class="docked', 'class="destroyed', 'class="hyperspace', '>Jumped<', '>Docked<', '>Destroyed<', '>Hyperspace<',
            'sorted-asc', 'sorted-desc', 'collapsed', 'is-selected', 'rowflash', 'No fleet data yet.', 'Nothing on the map matches',
            'display: none', 'data-ord', 'Team 4', 'Mine (', 'aria-pressed="true"', '--fv-fleet-rail']) {
            expect.soft(htmls.filter((h) => h.includes(pat)).length, pat).toBeGreaterThanOrEqual(20);
        }
        const events = (name: string) => all.filter((e) => e[0] === name);
        for (const ev of ['botPanel.setMeta', 'localStorage.setItem', 'localStorage.getItem', 'damageManager.getDamage', 'criticals.hasCritical', 'systems.getSystemByName',
            'mineStealth.isMineRevealed', 'shipManager.carrierHolding', 'shipManager.shouldBeHidden', 'movement.hasCommittedJumpOut', 'gamedata.isMyorMyTeamShip',
            'gamedata.getShip', 'setTimeout', 'clearTimeout', 'navigator.vibrate', 'dialog.button', 'scrollIntoView', 'e.stopPropagation', 'shipManager.hasJumpedNotDestroyed']) {
            expect.soft(events(ev).length, ev).toBeGreaterThanOrEqual(15);
        }
        const custom = events('webglScene.customEvent');
        expect.soft(custom.filter((e) => e[1][0] === 'ScrollToShip' && e[1][1].select === true).length, 'scroll select').toBeGreaterThanOrEqual(30);
        expect.soft(custom.filter((e) => e[1][0] === 'ScrollToShip' && e[1][1].select === false).length, 'scroll no select').toBeGreaterThanOrEqual(5);
        expect.soft(custom.filter((e) => e[1][0] === 'OpenShipWindowFor').length, 'open window').toBeGreaterThanOrEqual(30);
        // Helpers: non-trivial answers on both sides.
        const helper = (h: string) => steps.filter((e) => e[1][0] === h).map((e) => e[2]);
        const nums = (h: string) => helper(h).filter((o: Any) => 'ok' in o).map((o: Any) => o.ok);
        expect.soft(nums('dockedCraftStashValue').filter((v: Any) => v > 0).length, 'stash > 0').toBeGreaterThanOrEqual(15);
        expect.soft(nums('integratedFighterCarrierAdjust').filter((v: Any) => v > 0).length, 'adjust > 0').toBeGreaterThanOrEqual(15);
        expect.soft(nums('isFullyReabsorbedIntegratedFlight').filter((v: Any) => v === true).length, 'reabsorbed').toBeGreaterThanOrEqual(10);
        expect.soft(nums('isFullyReabsorbedIntegratedFlight').filter((v: Any) => v === false).length, 'not reabsorbed').toBeGreaterThanOrEqual(10);
        const afv = nums('activeFlightValue');
        expect.soft(afv.filter((v: Any) => v && v.combatValue % 1 !== 0).length, 'fractional CV').toBeGreaterThanOrEqual(10);
        expect.soft(afv.filter((v: Any) => v === null).length, 'null AFV').toBeGreaterThanOrEqual(10);
        expect.soft(nums('pointCostForPhpclass').filter((v: Any) => v > 0).length, 'class cost').toBeGreaterThanOrEqual(20);
        // Sort clicks cycle through all three states.
        const sortClicks = steps.filter((e) => e[1][0] === 'trigger' && e[1][1].includes('.header'));
        for (const st of [null, 1, -1]) {
            expect.soft(sortClicks.filter((e) => (st === null ? e[3][0].sortKey === null : e[3][0].sortKey !== null && e[3][0].sortDir === st)).length, `sort state ${st}`).toBeGreaterThanOrEqual(10);
        }
    });
});
