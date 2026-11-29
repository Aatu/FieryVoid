/**
 * Legacy vs TS: client/declarations.js (window.declarations and its jQuery ready handler).
 *
 * Only declarations.js is loaded for real; it calls itself as `declarations.X`, so each world publishes its
 * own object (the sandbox global in legacy, window.declarations for the port). Its collaborators are still
 * legacy: gamedata (ships, turn, slots, rules, name, description, isTerrain, isMyShip, getShip,
 * getShipLogColorCss), shipManager (shouldBeHidden, isDestroyed, getTurnDestroyed, movement.getJinking),
 * ew.getDefensiveEW, weaponManager (setModeForFireOrder, calculateHitChange, restoreFiringMode),
 * scenarioCard (ruleChips, escapeHtml) and the optional botPanel (absent, without setMeta, or with it).
 * Each world gets the SAME logging stubs answering from its own copy of the seeded fixture, so the call
 * logs compare entry by entry; set/restoreFiringMode really switch the weapon's mode, and the fixture
 * state is compared at the end.
 *
 * The page's real jQuery and the jsdom DOM are shared: each run rebuilds the panel's markup (chip groups,
 * Briefing button, #declarationsActual), loads its world (which registers the ready handler), waits for
 * jQuery's ready callbacks, and then drives a seeded sequence of chip clicks, `onshow` events, direct calls
 * and mode changes, snapshotting the panel's HTML and the object's mode fields after every step.
 */
import { describe, expect, it } from 'vitest';
import { createDeclarations, registerDeclarationsBootstrap } from '../../source/public/client-ts/declarations';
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

const PANEL = `<div id="declarations">
<div id="declSide"><button class="fv-log-chip" data-side="Own">Own</button><button class="fv-log-chip" data-side="Enemy">Enemy</button></div>
<div id="declContent"><button class="fv-log-chip" data-content="EW">EW</button><button class="fv-log-chip" data-content="Fire">Fire</button></div>
<div id="declDisplay"><button class="fv-log-chip" data-display="Source">Source</button><button class="fv-log-chip" data-display="Target">Target</button></div>
<button id="declBriefing">Briefing</button>
<div id="declarationsActual" style="display:none"></div>
</div>`;

const EW_TYPES = ['DEW', 'OEW', 'OEW', 'CCEW', 'DIST', 'SOEW', 'SDEW', 'BDEW'];
const ORDER_TYPES = ['normal', 'normal', 'normal', 'ballistic', 'ballistic', 'intercept', 'selfIntercept', 'meteorDefence'];

interface Spec { seed: number; botPanel: 'none' | 'bare' | 'meta' }

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(1, 6);
    const n = R.int(3, 10);
    const ids = Array.from({ length: n }, (_, i) => (R.chance(0.08) ? String(300 + i) : 300 + i));
    const ships: Any[] = [];
    let sysId = 1;
    const makeWeapon = () => {
        const w: Any = {
            id: sysId++, name: 'weapon', displayName: R.pick(['Laser', 'Pulse Cannon', 'Missile Rack', 'Ion Bolt']),
            firingMode: R.pick([1, 1, 2]), firingModes: { 1: R.pick(['Standard', 'Raking']), 2: R.pick(['Piercing', 'Sustained']) },
            fireOrders: [] as Any[]
        };
        return w;
    };
    const addOrders = (w: Any) => {
        const k = R.pick([0, 0, 1, 1, 2, 3, 4]);
        for (let i = 0; i < k; i++) {
            const order: Any = {
                turn: R.pick<Any>([turn, turn, turn, turn - 1, String(turn)]),
                type: R.pick(ORDER_TYPES),
                firingMode: R.pick<Any>([1, 1, 2, '2', 3]),
                targetid: R.pick<Any>([R.pick(ids), R.pick(ids), R.pick(ids), String(R.pick(ids)), -1]),
                calledid: R.pick<Any>([-1, -1, -1, R.int(1, 30)]),
                fxBonus: R.pick([0, 0, 5, 12])
            };
            if (R.chance(0.08)) order.damageclass = R.pick(['EMStorm', 'GravityWellPull', 'Standard']);
            w.fireOrders.push(order);
        }
    };
    for (let i = 0; i < n; i++) {
        const flight = R.chance(0.35);
        const ship: Any = {
            id: ids[i], name: `Unit ${i}`, shipClass: R.pick(['Hyperion', 'Omega', 'Sentri', 'Thunderbolt']), team: R.pick<Any>([1, 1, 2, 2, '2']),
            flight, pointCost: R.pick<Any>([undefined, 0, 50, 300, 300, 450, 900, '300']), shipSizeClass: R.pick([-1, 1, 3, 3]), userid: R.pick([1, 2, 2, -5]),
            fxMine: R.chance(0.5), fxHidden: R.chance(0.08), fxDestroyed: R.chance(0.15), fxTurnDestroyed: R.pick<Any>([turn, turn - 1, null, turn + 1]),
            fxTerrain: R.chance(0.08), fxJink: R.pick<Any>([0, 1, 2, '3']), fxDew: R.pick<Any>([0, 1, 2, 3, 4]),
            fxColor: R.pick<Any>(['color: #ff0000;', 'color:#123456', 'font-weight:bold;color : rgb(1, 2, 3) ; x', '', undefined, 'background:red'])
        };
        if (!flight && R.chance(0.15)) ship.jinkinglimit = R.pick([0, 1, 4]);
        ship.EW = Array.from({ length: R.pick([0, 1, 2, 3, 4]) }, () => ({
            type: R.pick(EW_TYPES), amount: R.pick<Any>([0, 1, 2, 3, '2', 1.5]),
            turn: R.pick<Any>([turn, turn, turn - 1, String(turn)]),
            targetid: R.pick<Any>([-1, 0, R.pick(ids), R.pick(ids)])
        }));
        if (flight) {
            ship.systems = Array.from({ length: R.int(1, 6) }, () => {
                if (R.chance(0.25)) return null;
                return { id: sysId++, systems: Array.from({ length: R.int(0, 3) }, () => { if (R.chance(0.2)) return null; const w = makeWeapon(); addOrders(w); return w; }) };
            });
        } else {
            ship.systems = Array.from({ length: R.int(1, 5) }, () => { const w = makeWeapon(); if (R.chance(0.7)) addOrders(w); return w; });
        }
        ships.push(ship);
    }
    const RULES = ['initiativeCategories', 'desperate', 'asteroids', 'moons', 'terrainMap', 'simultaneousMovement'];
    const game: Any = {
        turn, ships,
        name: R.pick<Any>(['Battle of Sector 7', '', undefined, 'A & B <test>']),
        description: R.pick<Any>(['Line one\nLine two', '', undefined, 'Hold the gate.\n\nThen run.']),
        rules: Object.fromEntries(RULES.filter(() => R.chance(0.3)).map((r) => [r, R.pick([1, 'x', { name: '<Map>' }])])),
        slots: Object.fromEntries(Array.from({ length: R.pick([0, 1, 2, 3]) }, (_, i) => [String(i + 1), { points: R.pick<Any>([-1, -1, 3000, '-1']) }]))
    };
    return { game };
}
type Fixture = ReturnType<typeof makeFixture>;

function makeGlobals(fx: Fixture, spec: Spec) {
    const g = fx.game;
    const gamedata: Any = g;
    gamedata.getShip = fn('gamedata.getShip', (id: Any) => g.ships.find((s: Any) => s.id == id) ?? null);
    gamedata.isMyShip = fn('gamedata.isMyShip', (s: Any) => s.fxMine);
    gamedata.isTerrain = fn('gamedata.isTerrain', (size: Any, uid: Any) => size === -1 && uid === -5);
    gamedata.getShipLogColorCss = fn('gamedata.getShipLogColorCss', (s: Any) => s.fxColor);
    const shipManager = {
        shouldBeHidden: fn('shipManager.shouldBeHidden', (s: Any) => s.fxHidden),
        isDestroyed: fn('shipManager.isDestroyed', (s: Any) => s.fxDestroyed),
        getTurnDestroyed: fn('shipManager.getTurnDestroyed', (s: Any) => s.fxTurnDestroyed),
        movement: { getJinking: fn('movement.getJinking', (s: Any) => s.fxJink) }
    };
    const ew = { getDefensiveEW: fn('ew.getDefensiveEW', (s: Any) => s.fxDew) };
    const weaponManager = {
        setModeForFireOrder: fn('weaponManager.setModeForFireOrder', (w: Any, o: Any) => { const was = w.firingMode; w.firingMode = o.firingMode; return was; }),
        restoreFiringMode: fn('weaponManager.restoreFiringMode', (w: Any, m: Any) => { w.firingMode = m; }),
        calculateHitChange: fn('weaponManager.calculateHitChange', (s: Any, t: Any, w: Any, called: Any, o: Any) =>
            ({ hitChance: ((Number(s.id) * 7 + Number(t.id) * 3 + w.id * 11 + Number(w.firingMode) * 13 + (called > 0 ? 5 : 0) + o.fxBonus) % 130) - 15 }))
    };
    const scenarioCard = {
        ruleChips: fn('scenarioCard.ruleChips', (rules: Any, opts: Any) => {
            const out = Object.keys(rules).map((k) => ({ kind: k.length % 2 ? 'warn' : 'info', text: typeof rules[k] === 'object' ? rules[k].name : k }));
            if (opts.unlimitedPoints) out.push({ kind: 'points', text: 'Unlimited points' });
            return out;
        }),
        escapeHtml: fn('scenarioCard.escapeHtml', (s: Any) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))
    };
    const globals: Record<string, unknown> = { gamedata, shipManager, ew, weaponManager, scenarioCard };
    if (spec.botPanel === 'bare') globals.botPanel = {};
    if (spec.botPanel === 'meta') globals.botPanel = { setMeta: fn('botPanel.setMeta', () => undefined) };
    return globals;
}

const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0)); };

const CLICKS = ['#declSide [data-side=Own]', '#declSide [data-side=Enemy]', '#declContent [data-content=EW]', '#declContent [data-content=Fire]',
    '#declDisplay [data-display=Source]', '#declDisplay [data-display=Target]', '#declBriefing', '#declBriefing'];
const CALLS = ['callOwn', 'callEnemy', 'callEW', 'callFire', 'callBriefing', 'callSource', 'callTarget', 'fillDeclarationsActual', 'syncControls', 'callGameDescriptionActual'];

function randomDispShips(R: ReturnType<typeof createRandom>, fire: boolean) {
    return Array.from({ length: R.pick([0, 1, 2, 3]) }, (_, i) => {
        const d: Any = { id: i, name: R.pick(['Alpha', 'Beta <b>']), class: R.pick(['Omega', 'Nial']), value: R.int(0, 900), flight: R.chance(0.3), rail: R.pick<Any>(['color:red', undefined, '']) };
        if (fire) {
            d.fire = Array.from({ length: R.int(0, 5) }, () => ({
                wpnName: R.pick(['Laser (Raking)', 'Ion (Standard) CALLED']), oppName: R.pick(['', 'Gamma', 'Gamma', 'Delta']), oppClass: R.pick(['Sentri', 'Hyperion']),
                count: R.pick<Any>([1, 2, '3', 'x']), chanceMin: R.pick<Any>([-20, 0, 35, 35, 99, 150, '40', 'x']), chanceMax: R.pick<Any>([-20, 35, 60, 150, '70'])
            }));
        } else {
            d.EW = Array.from({ length: R.int(0, 4) }, () => ({ name: R.pick(['DEW', 'OEW', 'jinking', 'CCEW']), targetName: R.pick(['', '', 'Gamma']), targetClass: 'Sentri', value: R.pick<Any>([0, 2, '3', 1.5, 'x']) }));
        }
        return d;
    });
}

async function runSteps(D: Any, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 11 + 1);
    const g = fx.game;
    const panel = () => document.getElementById('declarationsActual')!;
    const snap = () => [D.GlobalSide, D.GlobalContent, D.GlobalDisplay, D.lastDataContent, document.getElementById('declarations')!.outerHTML];
    const record = (what: unknown, out: unknown) => env.log.push(['step', what, out, snap()]);
    const call = (name: string, args: unknown[] = []) => record([name, summarise(args)], outcome(() => D[name](...args)));
    const click = (sel: string) => record(['click', sel], outcome(() => { $(sel).trigger('click'); }));
    const show = () => record(['onshow'], outcome(() => { $('#declarations').trigger('onshow'); }));

    // The ready handler registered in this world: the first show draws the defaults.
    show();
    for (let round = 0; round < 70; round++) {
        const roll = R.next();
        if (roll < 0.5) click(R.pick(CLICKS));
        else if (roll < 0.58) show();
        else if (roll < 0.78) call(R.pick(CALLS));
        else if (roll < 0.86) call(R.pick(['readDeclarationsEW', 'readDeclarationsFire']));
        else if (roll < 0.9) { D[R.pick(['GlobalSide', 'GlobalContent', 'GlobalDisplay', 'lastDataContent'])] = R.pick(['', 'Own', 'EW', 'Fire', 'Target', 'Briefing', 'foo']); record(['mode'], null); }
        else if (roll < 0.94) { g.turn = R.pick([g.turn, g.turn - 1, g.turn + 1]); record(['turn', g.turn], null); }
        else if (roll < 0.97) { panel().innerHTML = 'stale'; record(['stale'], null); }
        else { $('#declSide').toggleClass('is-disabled'); record(['toggleDisabled'], null); }
    }
    // Every combination, both readers.
    for (const side of ['Own', 'Enemy']) for (const disp of ['Source', 'Target']) {
        D.GlobalSide = side; D.GlobalDisplay = disp;
        call('readDeclarationsEW'); call('readDeclarationsFire');
    }
    // The renderers and helpers, directly.
    for (let i = 0; i < 6; i++) {
        D.GlobalDisplay = R.pick(['Source', 'Target']);
        call('renderEWCards', [randomDispShips(R, false)]);
        call('renderFireCards', [randomDispShips(R, true)]);
    }
    for (const css of ['color: red;', 'color:#fff', 'xcolor : blue ; y', '', null, undefined, 'border:1px']) call('railStyle', [css]);
    call('cardHead', [{ name: 'N', class: 'C' }, 'R']);
    for (const m of Object.keys(D).filter((k) => typeof D[k] === 'function')) { call(m, []); call(m, [null]); }
}

const stateOf = (fx: Fixture) => toPlain(fx.game.ships.map((s: Any) => s.systems.map((x: Any) => x && (x.systems ? x.systems.map((y: Any) => y && y.firingMode) : x.firingMode))));

interface Result { log: unknown[]; state: unknown; shape: unknown }

async function runLegacy(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [] };
    active = env;
    document.body.innerHTML = PANEL;
    const W = createLegacyWorld(['client/declarations.js'], { ...makeGlobals(fx, spec), $, jQuery: $, document });
    await flush();
    const shape = { keys: forInKeys(W.declarations), plain: toPlain(W.declarations) };
    await runSteps(W.declarations, fx, spec, env);
    return { log: env.log, state: stateOf(fx), shape };
}

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'ew', 'weaponManager', 'scenarioCard', 'botPanel', 'declarations'];

async function runTs(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [] };
    active = env;
    document.body.innerHTML = PANEL;
    const w = window as Any;
    const saved: Record<string, unknown> = {};
    for (const k of GLOBAL_KEYS) { saved[k] = w[k]; delete w[k]; }
    try {
        Object.assign(w, makeGlobals(fx, spec));
        w.declarations = createDeclarations();
        registerDeclarationsBootstrap();
        await flush();
        const D = w.declarations;
        const shape = { keys: forInKeys(D), plain: toPlain(D) };
        await runSteps(D, fx, spec, env);
        return { log: env.log, state: stateOf(fx), shape };
    } finally {
        for (const k of GLOBAL_KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
    }
}

const SPECS: Spec[] = Array.from({ length: 45 }, (_, i) => ({ seed: 7 + i * 23, botPanel: (['meta', 'meta', 'none', 'bare'] as const)[i % 4]! }));

describe('client/declarations.js (window.declarations and the ready handler)', () => {
    it('publishes the same members, in the same order, with the same names', async () => {
        const legacy = await runLegacy(SPECS[0]!);
        const ts = await runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(20);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (botPanel ${s.botPanel})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, panel HTML and final fixture state', async () => {
            const legacy = await runLegacy(spec);
            const ts = await runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
        });
    });

    it('guards: clicks and calls reach every mode, both sides of each check, and mostly do not throw', async () => {
        const all: Any[] = [];
        for (const spec of SPECS) all.push(...(await runLegacy(spec)).log);
        const steps = all.filter((e) => e[0] === 'step');
        expect.soft(steps.length).toBeGreaterThan(3000);
        const clicks = steps.filter((e) => e[1][0] === 'click');
        expect.soft(clicks.length, 'clicks').toBeGreaterThan(1000);
        expect.soft(clicks.filter((e) => 'threw' in e[2]).length / clicks.length, 'click throw rate').toBeLessThan(0.05);
        const htmls = steps.map((e) => e[3][4] as string);
        for (const pat of ['decl-card', 'decl-empty', 'decl-briefing', 'decl-group-count', 'at hex', 'decl-meter', 'EMITTED', 'RECEIVED', 'JINKING', 'DEW ',
            'CALLED', '–', 'fv-tag--', '>Standard<', 'decl-briefing-text', 'is-disabled', 'aria-pressed="true"', 'border-left-color', ' salvo<', ' salvos<', '&lt;Map&gt;']) {
            expect.soft(htmls.filter((h) => h.includes(pat)).length, pat).toBeGreaterThanOrEqual(20);
        }
        // Modes seen after clicks, and the Briefing toggle both ways.
        const modes = new Set(steps.map((e) => `${e[3][0]}/${e[3][1]}/${e[3][2]}`));
        expect.soft(modes.size, 'modes').toBeGreaterThanOrEqual(12);
        const briefingClicks = clicks.filter((e) => e[1][1] === '#declBriefing');
        expect.soft(briefingClicks.filter((e) => e[3][1] === 'Briefing').length, 'into briefing').toBeGreaterThanOrEqual(50);
        expect.soft(briefingClicks.filter((e) => e[3][1] !== 'Briefing').length, 'out of briefing').toBeGreaterThanOrEqual(50);
        for (const ev of ['botPanel.setMeta', 'weaponManager.calculateHitChange', 'weaponManager.restoreFiringMode', 'scenarioCard.ruleChips', 'scenarioCard.escapeHtml',
            'ew.getDefensiveEW', 'movement.getJinking', 'gamedata.getShipLogColorCss', 'shipManager.shouldBeHidden']) {
            expect.soft(all.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(100);
        }
        const readers = steps.filter((e) => e[1][0] === 'readDeclarationsEW' || e[1][0] === 'readDeclarationsFire').filter((e) => e[1][1].length === 0);
        expect.soft(readers.filter((e) => 'threw' in e[2]).length / readers.length, 'reader throw rate').toBeLessThan(0.1);
    });
});
