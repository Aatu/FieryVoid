/**
 * Legacy vs TS: client/combatLog.js (window.combatLog and its two jQuery ready handlers: the log panel's
 * control bar, and the .intercept-tooltip hover tooltip).
 *
 * combatLog.js is loaded for real, plus the real mathlib (arrayIsEmpty) on each side. The object calls itself
 * as `combatLog.X`, so each world publishes its own (the sandbox global in legacy, window.combatLog for the
 * port). Its still-legacy collaborators are logging stubs answering from each world's own copy of the same
 * seeded fixture: gamedata (getShip, getShipLogColorCss, isMyorMyTeamShip, isPlayerInGame, slots, turn,
 * gamephase), shipManager (systems.getSystem / getDisplayName, criticals.sufferedCritThisTurn /
 * hasCriticalOnTurn, movement.getFirstMoveOfTurn / getLastCommitedMove), weaponManager (doShortLogText,
 * isTerrainReturnDamage, getDamagesCausedBy, buildDamageIndex, getAllFireOrdersForLogPrint), ajaxInterface
 * (ajaxWithRetry queues the request; the steps answer it, or fail it, at seeded points), the optional botPanel
 * and a per-world fake localStorage seeded with the same prefs. Weapons are class instances whose
 * changeFiringMode() really cycles the mode, so the mode-search loop and its guard run for real.
 *
 * The page's real jQuery and the jsdom DOM are shared: each run rebuilds the panel (game.php's #logcontainer
 * around combatLog.php's markup), loads its world (registering both ready handlers), waits for them, then drives
 * a seeded sequence: chip clicks, the sort select, the find box, `onshow`, turn stepping (direct and by arrow
 * keys with focus in/out of the panel), ajax replies, tooltip hovers, collapsible clicks, direct calls of every
 * member and changes to gamedata / botPanel / storage. After every step: the result (or thrown error), the
 * body's HTML, the object's state, the weapons' modes, the storage and the active element.
 */
import { describe, expect, it } from 'vitest';
import { createCombatLog, registerCombatLogBootstrap } from '../../source/public/client-ts/combatLog';
import { mathlib as tsMathlib } from '../../source/public/client-ts/mathlib';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

// Weapon classes: groupByShipAndWeapon keys on weapon.constructor.name.
class WeaponBase {
    [k: string]: Any;
    changeFiringMode() {
        note('weapon.changeFiringMode', [this.id, this.firingMode]);
        const keys = Object.keys(this.firingModes || { 1: 'x' });
        const i = keys.indexOf(String(this.firingMode));
        this.firingMode = Number(keys[(i + 1) % keys.length]);
    }
}
class Laser extends WeaponBase {}
class PulseCannon extends WeaponBase {}
class MissileRack extends WeaponBase {}
class RammingAttack extends WeaponBase {}
const WEAPON_CLASSES = [Laser, Laser, PulseCannon, MissileRack, RammingAttack];

const PANEL = `<div id="logcontainer">
<div id="logTab" class="logUiEntry selected" tabindex="0">Log</div><div id="chatTab" class="logUiEntry" tabindex="0">Chat</div>
<textarea id="logNote"></textarea>
<div id="log" class="logPanelEntry">
<div id="combatLogContainer" class="chatcontainer">
<div id="combatLogButtons" class="fv-log-bar no-print">
<span class="fv-log-stepper"><button type="button" id="previousTurnButton">&#9664;</button><span id="combatLogTurnLabel">TURN &ndash;</span><button type="button" id="nextTurnButton">&#9654;</button></span>
<button type="button" id="currentTurnButton" class="fv-log-chip" style="display:none;">CURRENT</button>
<span class="fv-log-seg" id="combatLogSortSeg"><button type="button" class="fv-log-chip" data-sort="resolution" aria-pressed="true">Resolution</button><button type="button" class="fv-log-chip" data-sort="attacker" aria-pressed="false">Attacker</button><button type="button" class="fv-log-chip" data-sort="target" aria-pressed="false">Target</button><span class="fv-gap">|</span></span>
<select id="combatLogSort"><option value="resolution">Resolution</option><option value="attacker">Attacker</option><option value="target">Target</option></select>
<button type="button" id="combatLogHitsOnly" class="fv-log-chip" aria-pressed="false">Hits</button>
<button type="button" id="combatLogMineOnly" class="fv-log-chip" aria-pressed="false">Mine</button>
<button type="button" id="combatLogEnemyOnly" class="fv-log-chip" aria-pressed="false">Enemy</button>
<input type="search" id="combatLogFind">
</div>
<div id="logLive"></div>
<div id="LogActual" class="LogActual" style="display:none;"></div>
</div></div></div>
<button id="outside">outside</button>`;

const HYPER = ['HyperspaceJump', 'JumpVortex', 'JumpVortexExit', 'JumpFailure'];
const SPEECH = ['PoliticalSpeech', 'WarLeader', 'AnalystScan', 'LuckyCaptain', 'EMStorm', 'GravityWellPull', 'GravityWellCollision', 'HangarEscape'];
const SHORT_KINDS = new Set([...HYPER, ...SPEECH, 'TerrainCrash', 'EdfExposure', 'ReactorOverload']);
const DAMAGE_CLASSES = [undefined, undefined, undefined, undefined, undefined, undefined, undefined, 'Standard', 'Standard',
    ...HYPER, ...SPEECH, 'TerrainCrash', 'TerrainCrash', 'TerrainReturn', 'EdfExposure', 'EdfExposure', 'ReactorOverload'];
const ROW_CLASSES = [undefined, undefined, undefined, undefined, undefined, 'Standard', 'ThirdspaceShield', 'ThoughtShield', 'TrekShieldProjection', 'TrekShieldFtr', 'Tendril', 'TendrilFtr'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(2, 6);
    const n = R.int(3, 7);
    let sysId = 1;
    const ships: Any[] = [];
    const makeWeapon = (shipRef: Any) => {
        const Cls = R.pick(WEAPON_CLASSES);
        const w = new Cls();
        Object.assign(w, {
            id: sysId++, name: 'weapon', displayName: R.pick(['Laser', 'Pulse Cannon', 'Missile Rack', 'Ion Bolt', 'Ram']),
            priority: R.pick([1, 3, 3, 5, 9]), firingMode: R.pick([1, 1, 2]),
            firingModes: R.chance(0.015) ? undefined : (R.chance(0.6) ? { 1: 'Standard', 2: 'Piercing' } : (R.chance(0.5) ? { 1: 'Raking' } : { 1: 'Standard', 2: 'Sustained', 3: 'Burst' })),
            criticals: [], damage: []
        });
        if (Cls === MissileRack && R.chance(0.7)) w.missileArray = { 1: { displayName: 'Basic Missile' }, 2: { displayName: 'Long Range' }, 3: { displayName: 'Heavy' } };
        else if (R.chance(0.2)) w.missileArray = R.pick([[], {}]);
        if (shipRef) w.ship = shipRef;
        return w;
    };
    const makeSystem = (shipRef: Any) => {
        const s: Any = { id: sysId++, name: R.pick(['structure', 'reactor', 'engine', 'sensor']), displayName: R.pick(['Structure', 'Reactor', 'Engine', 'Sensors']), criticals: [], damage: [] };
        if (shipRef) s.ship = shipRef;
        return s;
    };
    for (let i = 0; i < n; i++) {
        const id = 10 + i;
        const flight = R.chance(0.3);
        const ship: Any = {
            id, name: R.chance(0.06) ? 4000 + i : R.pick(['Alpha', 'Beta', 'gamma', 'Delta', 'Omega', 'Sentri']) + ' ' + i,
            flight, team: R.pick([1, 2]),
            fxMine: R.chance(0.5), fxColor: R.pick<Any>(['color: #00ff00;', 'color:#ff0000;', 'font-weight:bold;color : rgb(1, 2, 3) ;', '', 'background:red;'])
        };
        if (flight) {
            ship.flightSize = R.int(1, 6);
            ship.systems = Array.from({ length: R.int(1, 4) }, (_, k) => {
                const craft: Any = { id: sysId++, name: 'fighter', displayName: `Fighter ${k + 1}`, damage: [],
                    criticals: Array.from({ length: R.int(0, 2) }, () => ({ phpclass: R.pick(['DisengagedFighter', 'DisengagedFighter', 'OutputReduced']), turn: R.pick<Any>([turn, turn - 1, String(turn - 1), 1]) })),
                    fxCrit: R.chance(0.5), fxDropped: R.chance(0.5) };
                craft.systems = Array.from({ length: R.int(1, 2) }, () => makeWeapon(null));
                return craft;
            });
        } else {
            const ref = { id };
            ship.systems = [...Array.from({ length: R.int(1, 4) }, () => makeWeapon(ref)), ...Array.from({ length: R.int(1, 4) }, () => makeSystem(ref))];
            for (const s of ship.systems) { s.fxCrit = R.chance(0.35); s.fxDropped = R.chance(0.3); }
            for (const s of ship.systems) {
                s.damage = Array.from({ length: R.int(0, 3) }, () => ({ destroyed: R.pick([0, 0, 1]), fireorderid: R.pick([-1, -1, 5]), turn: R.pick([turn, turn - 1]) }));
            }
        }
        ships.push(ship);
    }
    const weaponsOf = (s: Any): Any[] => s.flight ? s.systems.flatMap((c: Any) => c.systems) : s.systems.filter((x: Any) => x instanceof WeaponBase);
    const systemsOf = (s: Any): Any[] => s.flight ? s.systems : s.systems;

    const orders: Record<number, Any[]> = {};
    const damages: Record<number, Any[]> = {};
    let fireId = 100;
    for (let t = 1; t <= turn; t++) {
        const list: Any[] = [];
        const k = R.chance(0.12) ? 0 : R.int(2, 14);
        let prev: Any = null;
        for (let j = 0; j < k; j++) {
            let o: Any;
            if (prev && R.chance(0.45)) {
                o = { ...prev, id: fireId++ };
            } else {
                const shooter = R.chance(0.01) ? { id: 999 } : R.pick(ships);
                const weapons = shooter.systems ? weaponsOf(shooter) : [];
                const weapon = weapons.length && !R.chance(0.012) ? R.pick(weapons) : { id: 8888 };
                const target = R.chance(0.12) ? R.pick([-1, 777]) : R.pick(ships).id;
                o = {
                    id: fireId++, turn: t, shooterid: shooter.id, targetid: target, weaponid: weapon.id,
                    firingMode: R.pick<Any>([1, 1, 2, '2', 3, 5]),
                    type: R.pick(['normal', 'normal', 'normal', 'normal', 'ballistic', 'intercept', 'selfIntercept', 'meteorDefence']),
                    damageclass: R.pick(DAMAGE_CLASSES)
                };
            }
            o.shots = R.pick([0, 1, 1, 2, 3, 4]);
            o.shotshit = R.int(0, o.shots);
            o.intercepted = R.chance(0.3) ? R.int(0, o.shots) : 0;
            o.needed = R.int(-20, 110);
            let notes: Any = R.pick<Any>(['', '', 'hit check', undefined, null]);
            if (R.chance(0.4)) notes = (notes || '') + ` Interception: ${R.int(0, 60)} sources:${R.pick([0, 1, 1, 2, 3])}`;
            if (R.chance(0.6)) for (let s = 0; s < o.shots; s++) notes = (notes || '') + ` rolled: ${R.int(1, 100)}, needed: ${R.int(1, 100)}`;
            o.notes = notes;
            o.pubnotes = R.pick<Any>([undefined, undefined, undefined, '', 'COLLISION!', `Hit <span class="shiplink" data-id="${R.pick(ships).id}">X</span> twice.`,
                'Unknown <span class="shiplink" data-id="4242">Ghost</span>.', '<span class="shiplink" data-id="7a">bad</span>']);
            list.push(o);
            prev = o;
            // Damage this order caused.
            if (R.chance(0.55)) {
                damages[o.id] = Array.from({ length: R.int(1, 3) }, () => {
                    const victim = R.pick(ships);
                    const syss = systemsOf(victim);
                    return {
                        victim: victim.id,
                        rows: Array.from({ length: R.int(1, 9) }, () => ({
                            shipid: R.chance(0.04) ? 9999 : victim.id,
                            systemid: R.chance(0.05) ? 31337 : R.pick(syss).id,
                            damage: R.pick<Any>([0, 3, 7, 12, '5', 20]), armour: R.pick<Any>([0, 1, 2, 4, '2']),
                            shields: R.pick<Any>([undefined, 0, 3, '4', 'x']),
                            turn: R.pick([t, t, t - 1]), destroyed: R.chance(0.25),
                            damageclass: R.pick(ROW_CLASSES)
                        }))
                    };
                });
            }
        }
        // Shuffle a little: replay order is not id order.
        if (R.chance(0.5) && list.length > 2) list.reverse();
        orders[t] = list;
    }
    const game: Any = {
        turn, gameid: 4242, gamephase: R.pick<Any>([-1, 1, 2, 3, 4, 5, 6, '3']), ships,
        slots: R.chance(0.15) ? {} : { 1: { playerid: 1 }, 2: { playerid: 2 } },
        fxPlayer: R.chance(0.8)
    };
    return { game, orders, damages };
}
type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; prefs: string | null; botPanel: 'none' | 'bare' | 'meta' }

const PREFS: (string | null)[] = [null, null, '{"sortMode":"attacker","sideFilter":"mine","hitsOnly":true}', '{"sortMode":"target","sideFilter":"enemy","hitsOnly":0}',
    '{"sideFilter":"foo","hitsOnly":"yes"}', '{', 'null', '{"sortMode":"resolution","sideFilter":"all"}'];

interface World { pending: Any[]; storage: Any }

function findSystem(ship: Any, id: Any): Any {
    if (!ship || !ship.systems) return null;
    for (const s of ship.systems) {
        if (s.id == id) return s;
        if (s.systems) for (const w of s.systems) if (w.id == id) return w;
    }
    return null;
}

function makeGlobals(fx: Fixture, spec: Spec, world: World) {
    const g = fx.game;
    const gamedata: Any = g;
    gamedata.getShip = fn('gamedata.getShip', (id: Any) => g.ships.find((s: Any) => s.id == id) ?? null);
    gamedata.getShipLogColorCss = fn('gamedata.getShipLogColorCss', (s: Any) => s.fxColor);
    gamedata.isMyorMyTeamShip = fn('gamedata.isMyorMyTeamShip', (s: Any) => s.fxMine);
    gamedata.isPlayerInGame = fn('gamedata.isPlayerInGame', () => g.fxPlayer);
    const shipManager = {
        systems: {
            getSystem: fn('systems.getSystem', (s: Any, id: Any) => findSystem(s, id)),
            getDisplayName: fn('systems.getDisplayName', (s: Any) => `${s.displayName}#${s.id}`)
        },
        criticals: {
            sufferedCritThisTurn: fn('criticals.sufferedCritThisTurn', (s: Any) => s.fxCrit),
            hasCriticalOnTurn: fn('criticals.hasCriticalOnTurn', (s: Any) => s.fxDropped)
        },
        movement: {
            getFirstMoveOfTurn: fn('movement.getFirstMoveOfTurn', (s: Any) => (s.id % 3 === 0 ? null : { x: s.id, y: -s.id })),
            getLastCommitedMove: fn('movement.getLastCommitedMove', (s: Any) => (s.id % 5 === 0 ? null : { x: s.id + 2, y: 1 }))
        }
    };
    const weaponManager = {
        doShortLogText: fn('weaponManager.doShortLogText', (fire: Any) => SHORT_KINDS.has(fire.damageclass)),
        isTerrainReturnDamage: fn('weaponManager.isTerrainReturnDamage', (fire: Any) => fire.damageclass === 'TerrainReturn'),
        buildDamageIndex: fn('weaponManager.buildDamageIndex', (ships: Any) => ({ index: ships ? ships.length : null })),
        getDamagesCausedBy: fn('weaponManager.getDamagesCausedBy', (fire: Any, list: Any) => {
            for (const d of fx.damages[fire.id] ?? []) {
                list.push({ ship: g.ships.find((s: Any) => s.id === d.victim), damages: d.rows });
            }
            return list;
        }),
        getAllFireOrdersForLogPrint: fn('weaponManager.getAllFireOrdersForLogPrint', (_ships: Any, turn: Any) => fx.orders[turn] ?? [])
    };
    const ajaxInterface = {
        ajaxWithRetry: function ajaxWithRetry(opts: Any) {
            // The request's `time` is wall-clock; log its type only.
            note('ajaxInterface.ajaxWithRetry', [{ ...opts, data: { ...opts.data, time: typeof opts.data.time } }]);
            world.pending.push(opts);
        },
        errorAjax: fn('ajaxInterface.errorAjax', () => undefined)
    };
    const globals: Record<string, unknown> = { gamedata, shipManager, weaponManager, ajaxInterface, localStorage: world.storage };
    if (spec.botPanel === 'bare') globals.botPanel = {};
    if (spec.botPanel === 'meta') globals.botPanel = { setMeta: fn('botPanel.setMeta', () => undefined) };
    return globals;
}

function makeStorage(spec: Spec) {
    const data = new Map<string, string>();
    if (spec.prefs !== null) data.set('fv.combatLog.view', spec.prefs);
    const st: Any = {
        fxThrow: false,
        getItem: (k: string) => { note('localStorage.getItem', [k]); if (st.fxThrow) throw new Error('denied'); return data.has(k) ? data.get(k) : null; },
        setItem: (k: string, v: string) => { note('localStorage.setItem', [k, v]); if (st.fxThrow) throw new Error('denied'); data.set(k, String(v)); },
        dump: () => [...data.entries()]
    };
    return st;
}

const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0)); };

/** A result made comparable: a jQuery set as its elements' HTML, anything else as plain data. */
const conv = (v: Any): unknown => (v && v.jquery ? { jq: Array.from(v as ArrayLike<Element>).map((e) => e.outerHTML) } : v);

const CLICKS = ['#combatLogSortSeg [data-sort=resolution]', '#combatLogSortSeg [data-sort=attacker]', '#combatLogSortSeg [data-sort=target]', '#combatLogSortSeg .fv-gap',
    '#combatLogMineOnly', '#combatLogMineOnly', '#combatLogEnemyOnly', '#combatLogEnemyOnly', '#combatLogHitsOnly', '#combatLogHitsOnly'];
const NAV = ['showPrevious', 'showPrevious', 'showPrevious', 'showNext', 'showNext', 'showCurrent', 'fetchAndShowCombatLog', 'rerender'];
const FOCUS = ['#previousTurnButton', '#previousTurnButton', '#logTab', '#combatLogMineOnly', '#combatLogFind', '#combatLogSort', '#logNote', '#outside', 'blur'];

const STATE_KEYS = ['displayedTurn', 'critsShown', 'critAnimations', 'sortMode', 'sideFilter', 'hitsOnly', 'findText', 'hiddenCount'];

async function runSteps(D: Any, G: Any, fx: Fixture, spec: Spec, world: World, env: Env) {
    const R = createRandom(spec.seed * 13 + 5);
    const g = fx.game;
    const allWeapons: Any[] = g.ships.flatMap((s: Any) => (s.flight ? s.systems.flatMap((c: Any) => c.systems) : s.systems.filter((x: Any) => x instanceof WeaponBase)));
    const snap = () => [
        toPlain(Object.fromEntries(STATE_KEYS.map((k) => [k, D[k]]))),
        Object.keys(D.logCache).map((k) => [k, D.logCache[k] && D.logCache[k].allFireOrders.map((gr: Any) => gr.map((f: Any) => f.id))]),
        allWeapons.map((w) => w.firingMode),
        world.storage.dump(), world.pending.length,
        document.activeElement ? document.activeElement.id || document.activeElement.tagName : null,
        document.body.innerHTML
    ];
    const record = (what: unknown, out: unknown) => env.log.push(['step', what, out, snap()]);
    const call = (name: string, args: unknown[] = []) => record([name, summarise(args)], outcome(() => conv(D[name](...args))));
    const act = (what: unknown, f: () => unknown) => record(what, outcome(() => conv(f())));

    const ordersOfSomeTurn = () => fx.orders[R.int(1, g.turn)] ?? [];
    const someGroup = (): Any => {
        const list = ordersOfSomeTurn();
        if (!list.length) return [{ id: 1, shooterid: R.pick<Any>(g.ships).id, targetid: -1, weaponid: 8888, shots: 0 }];
        const first = R.pick(list);
        const same = list.filter((o: Any) => o.shooterid === first.shooterid && o.weaponid === first.weaponid && o.targetid === first.targetid);
        return R.chance(0.15) ? first : same;
    };

    act(['onshow'], () => { $('#log').trigger('onshow'); });
    for (let round = 0; round < 110; round++) {
        const roll = R.next();
        if (roll < 0.2) {
            const sel = R.pick(CLICKS);
            act(['click', sel], () => { $(sel).trigger('click'); });
        } else if (roll < 0.25) {
            const v = R.pick(['resolution', 'attacker', 'target', 'bogus']);
            act(['select', v], () => { $('#combatLogSort').val(v).trigger('change'); });
        } else if (roll < 0.31) {
            const v = R.pick(['', '', 'laser', '  ALPHA ', 'zzz', 'beta 1', 'missile', 'ion']);
            const ev = R.pick(['input', 'search']);
            act(['find', v, ev], () => { $('#combatLogFind').val(v).trigger(ev); });
        } else if (roll < 0.34) {
            act(['onshow'], () => { $('#log').trigger('onshow'); });
        } else if (roll < 0.48) {
            call(R.pick(NAV));
        } else if (roll < 0.6) {
            if (!world.pending.length) { record(['deliver', 'none'], null); continue; }
            const i = R.int(0, world.pending.length - 1);
            const opts = world.pending.splice(i, 1)[0];
            const ok = R.chance(0.88);
            act(['deliver', i, ok], () => {
                if (ok) opts.success({ ships: g.ships, turn: opts.data.turn });
                else opts.error({ status: 500 }, 'error');
            });
        } else if (roll < 0.7) {
            const target = R.pick(FOCUS);
            const key = R.pick(['ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'Enter', 'a']);
            if (R.chance(0.15)) $('#logTab').toggleClass('selected');
            act(['key', target, key, $('#logTab').hasClass('selected')], () => {
                if (target === 'blur') (document.activeElement as Any)?.blur?.();
                else (document.querySelector(target) as Any).focus();
                const ev = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
                (document.activeElement || document.body).dispatchEvent(ev);
                return ev.defaultPrevented;
            });
        } else if (roll < 0.76) {
            const tips = document.querySelectorAll('.intercept-tooltip');
            if (!tips.length) { record(['hover', 'none'], null); continue; }
            const el: Any = tips[R.int(0, tips.length - 1)];
            const rect = { top: R.pick([0, 3, 200]), bottom: R.pick([20, 220]), left: R.pick([-50, 0, 300, 2000]), width: R.pick([0, 40, 120]) };
            el.getBoundingClientRect = () => rect;
            const how = R.pick(['mouseover', 'touchstart', 'touchstart']);
            act(['hover', how, el.getAttribute('data-tooltip')], () => {
                if (how === 'mouseover') el.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }));
                else $(el).trigger('touchstart');
            });
            const leave = R.pick(['mouseout', 'touchend', 'touchmove', 'none']);
            act(['leave', leave], () => {
                if (leave === 'mouseout') el.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
                else if (leave !== 'none') $(el).trigger(leave);
            });
        } else if (roll < 0.79) {
            // The collapse markup is commented out in logFireOrders; give an entry the class to drive the handler.
            const entries = document.querySelectorAll('#combatLogContainer .logentry');
            if (!entries.length) { record(['collapse', 'none'], null); continue; }
            const el = entries[R.int(0, entries.length - 1)]!;
            el.classList.add('collapsible');
            const inner = R.pick(['.shiplink', 'span', '']);
            const clickOn = (inner && el.querySelector(inner)) || el;
            act(['collapse', inner], () => { $(clickOn).trigger('click'); });
        } else if (roll < 0.93) {
            const which = R.next();
            if (which < 0.3) call('logFireOrders', [someGroup(), R.pick([false, true, undefined]), R.pick([null, g.ships]), R.pick([null, { index: 1 }])]);
            else if (which < 0.38) call('groupByShipAndWeapon', [ordersOfSomeTurn()]);
            else if (which < 0.44) {
                D.sideFilter = R.pick(['all', 'mine', 'enemy']); D.hitsOnly = R.chance(0.4); D.findText = R.pick(['', 'a', 'Laser', null]);
                const groups = ordersOfSomeTurn().map((o: Any) => [o]);
                call(R.pick(['filterGroups', 'filterGroups']), [groups]);
                call('sortGroups', [groups, R.pick(['attacker', 'target', 'resolution', undefined])]);
            } else if (which < 0.5) call('logDestroyedShip', [R.pick(g.ships), R.chance(0.4)]);
            else if (which < 0.55) {
                const ship = R.pick(g.ships);
                call('logAmmoExplosion', [ship, { displayName: R.pick(['Bomb Rack', 'Reload Rack', 'Missile Rack']) }]);
            } else if (which < 0.58) call('logSubReactorExplosion', [R.pick(g.ships)]);
            else if (which < 0.63) call('logMoves', [R.chance(0.5) ? R.pick(g.ships) : { id: R.pick(['x7', 'y9', 'x10']), name: 'Named' }]);
            else if (which < 0.68) call('logKindKey', [R.pick(ordersOfSomeTurn().concat([null])), R.pick(g.ships)]);
            else if (which < 0.72) call('colourShipLinksInNotes', [R.pick<Any>([null, '', 'plain', `<span class="shiplink" data-id="${R.pick<Any>(g.ships).id}">a</span> and <span class="shiplink" data-id="5">b</span>`])]);
            else if (which < 0.75) call('logRailStyle', [R.pick([null, ...g.ships])]);
            else if (which < 0.8) {
                const tgt = R.pick<Any>([null, {}, ...g.ships]);
                call('getEdfDropoutNames', [R.pick<Any>([null, { damageclass: 'EdfExposure', turn: R.pick([g.turn, g.turn - 1, String(g.turn)]) }, { damageclass: 'Other', turn: g.turn }]), tgt]);
            } else if (which < 0.84) call(R.pick(['onTurnStart', 'updateTurnControls', 'syncSideControl', 'phaseLabel', 'getDisplayTurn', 'scrollLiveToBottom']));
            else if (which < 0.88) call(R.pick(['loadPrefs', 'savePrefs']));
            else if (which < 0.92) call('removeFireOrders', [R.pick(['#logLive .logentry:first', '#nothing', '#LogActual .logentry'])]);
            else call('showLog', [D.groupByShipAndWeapon(ordersOfSomeTurn().filter((o: Any) => o.shooterid !== 999 && o.weaponid !== 8888)), R.pick([null, g.ships])]);
        } else {
            const which = R.int(0, 7);
            if (which === 0) g.turn = R.pick([g.turn, g.turn + 1, g.turn - 1, 1]);
            else if (which === 1) g.gamephase = R.pick([-1, 1, 2, 3, 4, 5, 7]);
            else if (which === 2) g.slots = R.pick([{}, { 1: {} }, undefined]);
            else if (which === 3) g.fxPlayer = !g.fxPlayer;
            else if (which === 4) { if ('fxSaved' in g) { g.isPlayerInGame = g.fxSaved; delete g.fxSaved; } else { g.fxSaved = g.isPlayerInGame; g.isPlayerInGame = 'no'; } }
            else if (which === 5) world.storage.fxThrow = !world.storage.fxThrow;
            else if (which === 6) { if (G.botPanel) { G.fxBot = G.botPanel; delete G.botPanel; } else if (G.fxBot) { G.botPanel = G.fxBot; } }
            else D.displayedTurn = R.pick([null, 1, g.turn, g.turn - 1]);
            record(['world', which], null);
        }
    }
    // Every turn, every sort and filter, printed and answered.
    for (const mode of ['resolution', 'attacker', 'target']) {
        for (const side of ['all', 'mine', 'enemy']) {
            D.sortMode = mode; D.sideFilter = side; D.hitsOnly = side === 'enemy'; D.findText = side === 'mine' ? 'a' : '';
            for (let t = 1; t <= g.turn; t++) {
                D.displayedTurn = t;
                call('fetchAndShowCombatLog');
                while (world.pending.length) {
                    const opts = world.pending.shift();
                    act(['deliver', 0, true], () => opts.success({ ships: g.ships, turn: opts.data.turn }));
                }
            }
        }
    }
    // Live entries for every group of every turn.
    for (let t = 1; t <= g.turn; t++) {
        const list = (fx.orders[t] ?? []).filter((o: Any) => o.type !== 'intercept');
        for (const o of list) call('logFireOrders', [[o], false]);
    }
}

interface Result { log: unknown[]; shape: unknown; final: unknown }

const finalState = (D: Any, fx: Fixture, world: World) => toPlain({
    D: Object.fromEntries(STATE_KEYS.map((k) => [k, D[k]])),
    cache: Object.keys(D.logCache),
    storage: world.storage.dump(),
    modes: fx.game.ships.map((s: Any) => s.systems.map((x: Any) => (x.systems ? x.systems.map((y: Any) => y.firingMode) : x.firingMode)))
});

async function runLegacy(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [] };
    active = env;
    $(document).off();
    document.body.innerHTML = PANEL;
    const world: World = { pending: [], storage: makeStorage(spec) };
    const W = createLegacyWorld(['client/mathlib.js', 'client/combatLog.js'],
        { ...makeGlobals(fx, spec, world), $, jQuery: $, document, innerWidth: window.innerWidth });
    const shape = { keys: forInKeys(W.combatLog), plain: toPlain(W.combatLog) };
    await flush();
    await runSteps(W.combatLog, W, fx, spec, world, env);
    return { log: env.log, shape, final: finalState(W.combatLog, fx, world) };
}

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'weaponManager', 'ajaxInterface', 'botPanel', 'combatLog', 'mathlib', 'fxBot'];

async function runTs(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [] };
    active = env;
    $(document).off();
    document.body.innerHTML = PANEL;
    const world: World = { pending: [], storage: makeStorage(spec) };
    const w = window as Any;
    const saved: Record<string, unknown> = {};
    for (const k of GLOBAL_KEYS) { saved[k] = w[k]; delete w[k]; }
    const storageDesc = Object.getOwnPropertyDescriptor(w, 'localStorage');
    try {
        const { localStorage: storage, ...rest } = makeGlobals(fx, spec, world);
        Object.assign(w, rest);
        Object.defineProperty(w, 'localStorage', { configurable: true, value: storage });
        w.mathlib = tsMathlib;
        w.combatLog = createCombatLog();
        const shape = { keys: forInKeys(w.combatLog), plain: toPlain(w.combatLog) };
        registerCombatLogBootstrap();
        await flush();
        await runSteps(w.combatLog, w, fx, spec, world, env);
        return { log: env.log, shape, final: finalState(w.combatLog, fx, world) };
    } finally {
        for (const k of GLOBAL_KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
        if (storageDesc) Object.defineProperty(w, 'localStorage', storageDesc); else delete w.localStorage;
    }
}

const SPECS: Spec[] = Array.from({ length: 32 }, (_, i) => ({
    seed: 11 + i * 37, prefs: PREFS[i % PREFS.length]!, botPanel: (['meta', 'meta', 'none', 'bare'] as const)[i % 4]!
}));

describe('client/combatLog.js (window.combatLog and its ready handlers)', () => {
    it('publishes the same members, in the same order, with the same names', async () => {
        const legacy = await runLegacy(SPECS[0]!);
        const ts = await runTs(SPECS[0]!);
        // TS-only members (features added after the legacy client was frozen): present in the TS, left out of the comparison
        const TS_ONLY = ['logHangarLaunch'];
        const { keys, plain } = ts.shape as { keys: string[]; plain: Record<string, unknown> };
        for (const key of TS_ONLY) expect(keys).toContain(key);
        expect({ keys: keys.filter((k) => !TS_ONLY.includes(k)), plain: Object.fromEntries(Object.entries(plain).filter(([k]) => !TS_ONLY.includes(k))) }).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBeGreaterThanOrEqual(40);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (prefs ${s.prefs}, botPanel ${s.botPanel})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, DOM, object state and storage', async () => {
            const legacy = await runLegacy(spec);
            const ts = await runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.final).toEqual(legacy.final);
        });
    });

    it('ts-client-fixes: a victim\'s damage row links the victim (legacy linked the shooter)', async () => {
        let rows = 0;
        for (const spec of SPECS.slice(0, 8)) {
            const names = new Map(makeFixture(spec.seed).game.ships.map((sh: Any) => [String(sh.id), String(sh.name)]));
            const steps = (await runTs(spec)).log.filter((e: Any) => e[0] === 'step');
            for (const e of steps as Any[]) {
                for (const m of String(e[3][6]).matchAll(/<span class="shiplink victim" data-id="([^"]*)"[^>]*>([^<]*)<\/span>/g)) {
                    expect(names.get(m[1]!), `seed ${spec.seed}: ${m[0]}`).toBe(m[2]);
                    rows++;
                }
            }
        }
        expect(rows).toBeGreaterThan(20);
    });

    it('ts-client-fixes: a missing note prints nothing (legacy printed "undefined" / "null")', async () => {
        let empty = 0;
        for (const spec of SPECS.slice(0, 8)) {
            const steps = (await runTs(spec)).log.filter((e: Any) => e[0] === 'step');
            const html = (steps as Any[]).map((e) => String(e[3][6])).join('');
            expect(html, `seed ${spec.seed}`).not.toMatch(/<span class="notes"> (undefined|null)<\/span>/);
            empty += (html.match(/<span class="notes"> <\/span>/g) ?? []).length;
        }
        expect(empty).toBeGreaterThan(5); // the fixture leaves notes undefined or null on some orders
    });

    it('guards: the scenarios reach the branches that matter and mostly do not throw', async () => {
        const all: Any[] = [];
        for (const spec of SPECS) all.push(...(await runLegacy(spec)).log);
        const steps = all.filter((e) => e[0] === 'step');
        const counts: Record<string, number> = {};
        const htmlHas = (pat: string) => steps.filter((e) => (e[3][6] as string).includes(pat)).length;
        expect.soft(steps.length, 'steps').toBeGreaterThan(5000);
        const throws = steps.filter((e) => e[2] && 'threw' in e[2]);
        counts.throws = throws.length;
        if (process.env.CL_GUARDS) { const h: Record<string, number> = {}; for (const e of throws) { const k = e[1][0] + " " + e[2].threw.slice(0, 70); h[k] = (h[k] || 0) + 1; } console.log(JSON.stringify(h), steps.length); }
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.08);
        for (const pat of ['FIRE: ', 'HYPERSPACE: ', 'logheader hyperspace leaving', 'logheader hyperspace arriving', 'SPEECH!: ', 'WAR LEADER!: ', 'CARGO SCAN: ', 'LUCKY CAPTAIN: ',
            'EM STORM: ', 'GRAVITY WELL: ', 'Chance to hit: ', '% - ', 'intercept-tooltip', 'Dice Rolls', 'limegreen', 'Interception: ', ' intercepted</span>', ') intercepted',
            'Systems destroyed:', 'System criticals:', 'Fighters disengaged / destroyed:', 'Shields absorbed', 'Tendrils absorbed', ' shots hit', ')/', 'firing 2x', 'firing 3x',
            'Basic Missile', '(Piercing)', 'class="pubotes"', 'style="color', 'border-left-color', 'noCombatLog', 'is hidden by the current filters', 'hidden by the current filters.</div>',
            ' fire group hidden', 'IS DESTROYED', 'HAS JUMPED', 'exploding ammunition', 'chain reaction', 'MOVE: ', 'hctt-row', 'hctt-header', 'aria-pressed="true"',
            'no-print', 'collapsible collapsed', 'disabled=""', 'display: none', 'TURN 1<']) {
            counts[pat] = htmlHas(pat);
            expect.soft(counts[pat], pat).toBeGreaterThanOrEqual(20);
        }
        // custom tooltip shown and hidden
        expect.soft(htmlHas('custom-intercept-tooltip" style="top'), 'tooltip positioned').toBeGreaterThanOrEqual(20);
        for (const ev of ['ajaxInterface.ajaxWithRetry', 'ajaxInterface.errorAjax', 'botPanel.setMeta', 'weapon.changeFiringMode', 'weaponManager.getDamagesCausedBy',
            'criticals.sufferedCritThisTurn', 'criticals.hasCriticalOnTurn', 'localStorage.setItem', 'localStorage.getItem', 'gamedata.isMyorMyTeamShip', 'gamedata.isPlayerInGame']) {
            counts[ev] = all.filter((e) => e[0] === ev).length;
            expect.soft(counts[ev], ev).toBeGreaterThanOrEqual(20);
        }
        const keys = steps.filter((e) => e[1][0] === 'key' && e[2] && 'ok' in e[2]);
        counts.keyPrevented = keys.filter((e) => e[2].ok === true).length;
        counts.keyIgnored = keys.filter((e) => e[2].ok === false).length;
        expect.soft(counts.keyPrevented, 'arrow keys stepping turns').toBeGreaterThanOrEqual(50);
        expect.soft(counts.keyIgnored, 'keys ignored').toBeGreaterThanOrEqual(50);
        const hovers = steps.filter((e) => e[1][0] === 'hover');
        counts.hovers = hovers.length;
        expect.soft(hovers.length, 'hovers').toBeGreaterThanOrEqual(50);
        // The mode guard gave up on an undeclared mode at least sometimes.
        counts.modeSearches = all.filter((e) => e[0] === 'weapon.changeFiringMode').length;
        // eslint-disable-next-line no-console
        if (process.env.CL_GUARDS) console.log(JSON.stringify(counts));
    });
});
