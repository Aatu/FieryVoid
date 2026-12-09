/**
 * Legacy vs TS: client/UI/SelectFromShips.js (window.SelectFromShips, the hex stack picker; its constructor is
 * named HexPicker).
 *
 * Only SelectFromShips.js is loaded for real. Its collaborators are still legacy and are recorders built per world
 * from the same seeded fixture (support/recorder), whose answers are functions of the ships' own fields, so identical
 * units describe identically and collapse into runs: gamedata (gamephase, turn, isTerrain, isMyShip,
 * isMyorMyTeamShip, isPlayerInGame, getDistinctTeamCount, getTeamColorRGB, the optional getMidTeamColorRGB,
 * getShip), shipManager (getTurnDeployed, systems.getSystemByName -> a mineStealth system, getActiveFighterCount,
 * shouldBeHidden, getShipPosition, getShipsInSameHex, isArrivingReinforcement), SimultaneousMovementRule, ew and
 * weaponManager (optional; OEW and fire orders), DeploymentDock (optional; every eligibility question, some optional
 * members missing), confirm's three *DockCarrierPicker dialogs, AssetManager, coordinateConverter (at a per-step
 * zoom), validateDeploymentPositionForShip / refreshDeploymentUIForDeployStart / selectShipInDeploymentPhase
 * (optional). Hand-written and logged: the phase strategy (its selected ship, its ship tooltip: none, docked to this
 * picker in or out of the sheet, docked elsewhere, free and overlapping or not, dragged; optional members missing),
 * matchMedia (coarse or not, or missing), navigator.vibrate (or missing), the viewport size and a layout stub
 * (jsdom has none: the picker's and the tooltip's sizes and rectangles follow their content and inline position).
 * hexagon.Offset is one real class shared by both worlds, so `instanceof` works.
 *
 * The page's real jQuery and jsdom DOM are shared. A seeded driver builds pickers for seeded stacks (ships, flights,
 * mines incl. stealthy ones, terrain, clones that collapse into runs, own/ally/enemy, several teams) and payloads
 * (deployment hexes with deploy and dock actions, Firing-phase stacks), then dispatches real DOM events on the rows,
 * run rows, group heads, details buttons, actions, close/back buttons and the header (click, contextmenu,
 * mouseover/out, pointer down/move/up/leave by mouse/touch/pen with the long-press clock stepped), keys on the document
 * (Escape, arrows, Home/End, Tab, Enter, Space) with focus seeded, and calls every prototype method directly, between
 * changes to the selection, phase, turn, viewport, zoom and tooltip. After every step: the result or thrown error,
 * the DOM, the picker's fields (its model as row keys), the focus and the phase strategy's selection.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const jq: Any = (window as Any).jQuery;
jq.fx.off = true;

const FILES = ['client/UI/SelectFromShips.js'];
type Rand = ReturnType<typeof createRandom>;

interface Env { log: unknown[]; stats: Record<string, number> }
let active: Env = newEnv();
function newEnv(): Env { return { log: [], stats: {} }; }
const bump = (k: string) => { active.stats[k] = (active.stats[k] ?? 0) + 1; };
const logFn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (...args: Any[]) { active.log.push([name, summarise(args)]); return impl(...args); } })[name]!;

/** One hexagon.Offset class for both worlds. */
class Offset {
    q: number; r: number;
    constructor(q: Any, r?: Any) {
        if (q && typeof q === 'object') { this.q = q.q; this.r = q.r; } else { this.q = q; this.r = r; }
    }
}

// ---- A layout stub: jsdom has none. Sizes follow content; rectangles follow the inline position. ----
const descriptors: [string, PropertyDescriptor | undefined][] = [];
let viewportWidth = 1600; // the world's innerWidth, which the legacy sandbox keeps on its own window
let pickerWidth = 260; // the desktop card's width, per run
let hexWidth: number | null = null; // getHexWidthViewport's answer when an edge step pins it
function boxOf(el: HTMLElement): { w: number; h: number } {
    if (el.classList.contains('fv-hexpicker')) {
        const rows = el.querySelectorAll('.fv-hexpicker__row, .fv-hexpicker__grouphead, .fv-hexpicker__action').length;
        const w = el.classList.contains('fv-hexpicker--sheet') ? Math.max(0, viewportWidth - 16) : pickerWidth + (el.classList.contains('fv-hexpicker--dense') ? -20 : 0);
        return { w, h: 46 + 30 * rows };
    }
    if (el.dataset && el.dataset.w) return { w: Number(el.dataset.w), h: Number(el.dataset.h) };
    return { w: 0, h: 0 };
}
beforeAll(() => {
    const proto = HTMLElement.prototype as Any;
    for (const k of ['offsetWidth', 'offsetHeight', 'getBoundingClientRect']) descriptors.push([k, Object.getOwnPropertyDescriptor(proto, k) ?? Object.getOwnPropertyDescriptor(Element.prototype, k)]);
    Object.defineProperty(proto, 'offsetWidth', { configurable: true, get(this: HTMLElement) { return boxOf(this).w; } });
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return boxOf(this).h; } });
    Object.defineProperty(proto, 'getBoundingClientRect', {
        configurable: true, writable: true,
        value: function (this: HTMLElement) {
            const { w, h } = boxOf(this);
            const left = parseFloat(this.style.left) || 0;
            const top = parseFloat(this.style.top) || 0;
            return { left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top };
        }
    });
});
afterAll(() => {
    const proto = HTMLElement.prototype as Any;
    for (const [k, d] of descriptors) { if (d && Object.getOwnPropertyDescriptor(proto, k)) delete proto[k]; }
});

// ---- The fixture: a pool of units, and stacks drawn from it. ----
function makeFixture(seed: number) {
    const R = createRandom(seed);
    const pool: Any[] = [];
    let nextId = 100;
    const names = ['Avenger', 'Hyperion', 'Omega', 'Sentri', 'Thunderbolt', 'Mine', 'Asteroid', 'Nial'];
    const make = (kind: string): Any => {
        const id = nextId++;
        const ship: Any = {
            id: R.chance(0.15) ? String(id) : id, name: `${R.pick(names)} ${R.int(1, 3)}`, kind,
            shipClass: R.pick(['Heavy Cruiser', 'Light Fighter', '', undefined, 'same']),
            imagePath: R.pick(['img/ships/a.png', 'img/ships/b.png', '', undefined]),
            iniative: R.pick([10, 20, 20, 30, 40]), iniativebonus: R.pick([0, 0, 5, 10]),
            userid: R.pick([1, 1, 1, 2, 3]), team: R.pick([1, 1, 2, 3]), slot: R.pick([1, 1, 1, '1', 2]),
            shipSizeClass: 3, flight: false, mine: false, Huge: 0, hangarRequired: '', deployTurn: R.pick([1, 1, 2, 4]),
            group: R.pick([null, 1, 2, 3]), hidden: R.chance(0.15), pos: { q: R.int(-1, 1), r: R.int(-1, 1) },
            fires: [], dockable: R.chance(0.6), arrivesSame: R.chance(0.8), hangars: R.pick([[], [], [{ hangar: 'H1', capacity: 6 }]]),
            plan: R.pick([[], [{ hangar: 'H1', count: 3 }], [{ hangar: 'H1', count: 2 }, { hangar: 'H2', count: 4 }]]),
            lcvRails: R.pick([0, 0, 1, 1, 2]), lcvFree: R.pick([0, 1, 1, 2]), bay: R.chance(0.3), arriving: R.chance(0.15), ewThrows: R.chance(0.1)
        };
        if (ship.shipClass === 'same') ship.shipClass = ship.name;
        if (kind === 'flight') { ship.flight = true; ship.shipSizeClass = -1; ship.fighters = R.pick([0, 1, 3, 6]); }
        if (kind === 'mine') { ship.mine = true; ship.shipSizeClass = 0; ship.stealth = R.chance(0.6); ship.revealed = R.chance(0.4); }
        if (kind === 'terrain') { ship.shipSizeClass = 5; ship.userid = -5; ship.Huge = R.pick([0, 2]); }
        if (kind === 'lcv') { ship.hangarRequired = R.pick(['LCVs', 'lcvs']); }
        if (kind === 'huge') { ship.Huge = R.pick([1, 3, 4]); }
        return ship;
    };
    const kinds = ['ship', 'ship', 'flight', 'flight', 'mine', 'terrain', 'lcv', 'lcv', 'huge'];
    const n = R.int(10, 16);
    for (let i = 0; i < n; i++) pool.push(make(R.pick(kinds)));
    // Clones (identical but for the id), so runs collapse.
    for (let c = 0; c < 2; c++) {
        const src = R.pick(pool);
        for (let k = R.int(1, 4); k > 0; k--) pool.push({ ...JSON.parse(JSON.stringify(src)), id: nextId++ });
    }
    for (const ship of pool) {
        const nf = R.pick([0, 0, 1, 2, 3]);
        for (let f = 0; f < nf; f++) ship.fires.push({ turn: R.pick([3, 3, '3', 2]), type: R.pick(['normal', 'Intercept', 'ballistic', undefined]), targetid: R.pick<Any>([R.pick(pool).id, -1, null, 999]) });
    }
    return { pool, turn: 3 };
}
type Fixture = ReturnType<typeof makeFixture>;

interface Spec {
    seed: number; matchMedia: 'none' | 'fine' | 'coarse'; dock: 'full' | 'partial' | 'none'; ew: boolean; weaponManager: boolean; confirm: boolean;
    assets: boolean; midTeam: boolean; validate: boolean; deployFns: boolean; vibrate: boolean; inGame: boolean; teams: number; rounds: number
}

function makeCollaborators(fx: Fixture, spec: Spec, env: Env) {
    const byId = (id: Any) => fx.pool.find((s) => String(s.id) === String(id)) ?? null;
    const A = createRandom(spec.seed * 3 + 1);
    const answers: Record<string, unknown> = {
        'gamedata.gamephase': 3,
        'gamedata.turn': fx.turn,
        'gamedata.isTerrain()': (size: Any, userid: Any) => size === 5 || userid === -5,
        'gamedata.isMyShip()': (s: Any) => { const v = !!s && s.userid === 1; bump(`isMyShip:${v}`); return v; },
        'gamedata.isMyorMyTeamShip()': (s: Any) => !!s && (s.userid === 1 || s.team === 1),
        'gamedata.isPlayerInGame()': () => spec.inGame,
        'gamedata.getDistinctTeamCount()': () => spec.teams,
        'gamedata.getTeamColorRGB()': (t: Any) => [Number(t) * 40.4, 200 - Number(t) * 10.6, 99.5],
        'gamedata.getShip()': (id: Any) => byId(id),
        'shipManager.getTurnDeployed()': (s: Any) => s.deployTurn,
        'shipManager.systems.getSystemByName()': (s: Any) => (s.stealth ? { isMineRevealed: logFn('isMineRevealed', () => !!s.revealed) } : null),
        'shipManager.systems.getActiveFighterCount()': (s: Any) => s.fighters,
        'shipManager.shouldBeHidden()': (s: Any) => !!s.hidden,
        'shipManager.getShipPosition()': (s: Any) => s.pos,
        // Lists the unit itself when it stands there, as the real one does (master sync 2026-11-30: the new block rule skips it).
        'shipManager.getShipsInSameHex()': (_s: Any, hex: Any) => fx.pool.filter((o) => o.pos.q === hex.q && o.pos.r === hex.r),
        'shipManager.isArrivingReinforcement()': (s: Any) => !!s.arriving,
        'SimultaneousMovementRule.getMovementGroup()': (s: Any) => s.group,
        'ew.getOffensiveEW()': (sel: Any, s: Any) => { if (s.ewThrows) throw new Error('ew'); return (Number(s.id) + Number(sel.id)) % 3; },
        'weaponManager.getAllFireOrders()': (s: Any) => s.fires,
        'coordinateConverter.fromHexToViewport()': (h: Any) => ({ x: h.q * 60 + 500, y: h.r * 52 + 300 }),
        'coordinateConverter.fromGameToViewPort()': (p: Any) => ({ x: p.x, y: p.y }),
        'coordinateConverter.getHexWidthViewport()': () => hexWidth ?? A.pick([10, 40, 60, 120, 260]),
        'AssetManager.getSmartImagePath()': (p: Any) => `smart/${p}`,
        'DeploymentDock.shipHasOpenableDockDialog()': (s: Any) => !!s.dockable,
        'DeploymentDock.arrivesOnSameTurn()': (s: Any) => !!s.arrivesSame,
        'DeploymentDock.eligibleHangarsForFlight()': (s: Any) => s.hangars,
        'DeploymentDock.distributeFlightAcrossHangars()': (s: Any) => s.plan,
        'DeploymentDock.hangarFreeBoxes()': (h: Any) => (h === 'H1' ? 5 : 1),
        'DeploymentDock.autoQueueDockOnCarrier()': () => { const v = A.chance(0.6); bump(`autoQueue:${v}`); return v; },
        'DeploymentDock.carrierAcceptsLcvDeployDock()': (s: Any, lcv: Any) => s !== lcv && s.lcvRails > 0,
        'DeploymentDock.freeLcvDeployRailCount()': (s: Any) => s.lcvFree,
        'DeploymentDock.queueLcvDeployDock()': () => { const v = A.chance(0.6); bump(`queueLcv:${v}`); return v; },
        'DeploymentDock.carrierAcceptsBayShipDeployDock()': (s: Any, b: Any) => s !== b && !!s.bay,
        'DeploymentDock.queueBayShipDeployDock()': () => { const v = A.chance(0.6); bump(`queueBay:${v}`); return v; },
        'validateDeploymentPositionForShip()': (s: Any, hex: Any) => (Number(s.id) + Number(hex.q)) % 4 !== 0
    };
    if (!spec.midTeam) answers['gamedata.getMidTeamColorRGB'] = undefined;
    else answers['gamedata.getMidTeamColorRGB()'] = (t: Any) => [Number(t) * 20.5, 100, 50.5];
    if (spec.dock === 'partial') {
        for (const k of ['arrivesOnSameTurn', 'hangarFreeBoxes', 'carrierAcceptsLcvDeployDock', 'carrierAcceptsBayShipDeployDock']) answers[`DeploymentDock.${k}`] = undefined;
    }
    const make = createRecorder(env.log, answers);
    const globals: Record<string, unknown> = {
        gamedata: make('gamedata'), shipManager: make('shipManager'), SimultaneousMovementRule: make('SimultaneousMovementRule'),
        coordinateConverter: make('coordinateConverter'), hexagon: { Offset }
    };
    if (spec.ew) globals.ew = make('ew');
    if (spec.weaponManager) globals.weaponManager = make('weaponManager');
    if (spec.dock !== 'none') globals.DeploymentDock = make('DeploymentDock');
    if (spec.confirm) globals.confirm = make('confirm');
    if (spec.assets) globals.AssetManager = make('AssetManager');
    if (spec.validate) {
        const v = make('validateDeploymentPositionForShip');
        globals.validateDeploymentPositionForShip = (...a: Any[]) => v(...a);
    }
    if (spec.deployFns) {
        globals.refreshDeploymentUIForDeployStart = logFn('refreshDeploymentUIForDeployStart');
        globals.selectShipInDeploymentPhase = logFn('selectShipInDeploymentPhase');
    }
    return { globals, answers };
}

const VIEWPORTS: [number, number][] = [[1600, 900], [1024, 768], [700, 900], [1280, 300], [380, 640], [900, 200], [765, 900], [766, 700]];

interface World { SFS: Any; set: (k: string, v: unknown) => void }

function pickerFields(p: Any) {
    if (!p) return null;
    return Object.fromEntries(Object.keys(p).filter((k) => typeof p[k] !== 'function').map((k) => {
        const v = p[k];
        if (v && v.jquery) return [k, `$(${v.length}:${v[0] ? v[0].className : ''})`];
        if (k === 'longPressTimer') return [k, v ? 'timer' : v];
        if (k === 'model') return [k, v && { showHeaders: v.showHeaders, groups: v.groups.map((g: Any) => [g.category, g.label, g.count, g.items.map((i: Any) => (i.type === 'row' ? [i.descriptor.key, summarise(i.descriptor.badges), i.descriptor.selected] : [i.id, i.members.length]))]) }];
        if (k === 'actions') return [k, v.map((a: Any) => [a.kind, a.label, a.note])];
        if (k === 'phaseStrategy') return [k, !!v];
        if (k === 'ships') return [k, v.map((s: Any) => s.id)];
        if (k === 'dockedCard' || k === 'clearedTooltip') return [k, v ? v.tag : v];
        return [k, summarise(v)];
    }));
}

function runSteps(world: World, fx: Fixture, spec: Spec, C: ReturnType<typeof makeCollaborators>, env: Env) {
    const R = createRandom(spec.seed);
    const pickers: Any[] = [];
    let current: Any = null;
    let tipCount = 0;
    const ps: Any = {
        selectedShip: null, shipTooltip: null,
        onHexClicked: logFn('ps.onHexClicked'),
        deselectShip: logFn('ps.deselectShip', () => { ps.selectedShip = null; }),
        selectShip: logFn('ps.selectShip', (s: Any) => { ps.selectedShip = s; }),
        onShipClicked: logFn('ps.onShipClicked', (s: Any) => { if (R.chance(0.6)) ps.selectedShip = s; }),
        onShipRightClicked: logFn('ps.onShipRightClicked'),
        onMouseOverShip: logFn('ps.onMouseOverShip'),
        onMouseOutShips: logFn('ps.onMouseOutShips')
    };
    const options = () => {
        const keep = R.pick(['none', 'true', 'false', 'true']);
        if (keep === 'none') delete ps.keepsSelectFromShipsOpen; else ps.keepsSelectFromShipsOpen = logFn('ps.keepsSelectFromShipsOpen', () => keep === 'true');
        if (R.chance(0.8)) ps.hideSelectFromShips = logFn('ps.hideSelectFromShips'); else delete ps.hideSelectFromShips;
        if (R.chance(0.8)) ps.hideShipTooltip = logFn('ps.hideShipTooltip', (t: Any) => { if (ps.shipTooltip === t) ps.shipTooltip = null; }); else delete ps.hideShipTooltip;
    };
    const setPhase = () => { C.answers['gamedata.gamephase'] = R.pick<Any>([-1, -1, -1, '-1', 1, 2, 3, 3, '3', 5, 4]); };
    const viewport = () => {
        const [w, h] = R.pick(VIEWPORTS);
        viewportWidth = w;
        world.set('innerWidth', w);
        world.set('innerHeight', h);
        world.set('__coarse', R.chance(0.3));
    };
    const stack = () => {
        const n = R.pick([1, 1, 2, 3, 5, 8, 9, 12, 20]);
        const out: Any[] = [];
        // Mostly a contiguous slice, so the clones (at the end of the pool) sit together.
        const start = R.int(0, Math.max(0, fx.pool.length - n));
        for (let i = 0; i < n && start + i < fx.pool.length; i++) out.push(fx.pool[start + i]);
        if (R.chance(0.3)) out.reverse();
        return out;
    };
    const snap = () => {
        const a = document.activeElement as HTMLElement | null;
        return [document.body.innerHTML, pickerFields(current), a ? `${a.tagName}.${a.className}#${a.getAttribute('data-ship-id') ?? ''}` : null,
            ps.selectedShip ? ps.selectedShip.id : null, ps.shipTooltip ? ps.shipTooltip.tag : null, pickers.length];
    };
    const fix = (o: Any) => ('threw' in o ? { threw: String(o.threw).replace(/window\./g, '') } : o);
    const record = (what: unknown, f: () => unknown) => {
        const o = fix(outcome(() => { const r: Any = f(); return r && r.jquery ? `$${r.length}` : Array.isArray(r) ? r.map((x: Any) => (x && x.nodeType ? `${x.tagName}.${x.className}` : x)) : r === current && r ? '<picker>' : summarise(r); }));
        if ('threw' in o) bump('throws');
        env.log.push(['step', what, o, snap()]);
        return o;
    };
    const dispatch = (el: Element | Document | null, ev: Event, what: unknown) => {
        const errors: string[] = [];
        const onError = (err: ErrorEvent) => { errors.push(String(err.error && err.error.message).replace(/window\./g, '')); err.preventDefault(); };
        window.addEventListener('error', onError);
        try {
            record(['dispatch', what, ev.type], () => { if (el) el.dispatchEvent(ev); return [!!el, ev.defaultPrevented, errors]; });
        } finally { window.removeEventListener('error', onError); }
        if (errors.length) bump('dispatch errors');
    };
    const pointer = (type: string, pointerType: string, x: number, y: number) => {
        const ev = new Event(type, { bubbles: !/enter|leave/.test(type), cancelable: true });
        Object.defineProperties(ev, { pointerType: { value: pointerType }, clientX: { value: x }, clientY: { value: y }, pointerId: { value: 1 } });
        return ev;
    };
    const within = (sel: string) => (current ? [...current.element[0].querySelectorAll(sel)] : []) as HTMLElement[];
    const someRow = () => R.pick(within('.fv-hexpicker__row:not(.fv-hexpicker__run)').concat([null as Any]));
    const shipOf = () => R.pick<Any>([...fx.pool, null, undefined, { id: 'x', name: 'Ghost' }]);
    const tooltip = () => {
        const kind = R.pick(['none', 'empty', 'docked', 'docked', 'dockedSheet', 'dockedSheet', 'other', 'free', 'free', 'free', 'dragged']);
        bump(`tooltip:${kind}`);
        jq('.tt').remove();
        if (kind === 'none') { ps.shipTooltip = R.pick([null, undefined]); return kind; }
        const el = kind === 'empty' ? jq() : jq(`<div class="tt" data-w="${R.pick([0, 180, 300, 900])}" data-h="${R.pick([0, 120, 400])}"></div>`)
            .css({ left: R.pick([0, 100, 300, 500, 700, 1400]) + 'px', top: R.pick([0, 50, 300, 600]) + 'px' }).appendTo('body');
        const t: Any = { tag: `tt${++tipCount}`, element: el, dragged: kind === 'dragged' };
        if (kind.startsWith('docked')) t.dock = { picker: current, container: kind === 'dockedSheet' ? R.pick([current && current.cardSlot, undefined]) : undefined };
        if (kind === 'other') t.dock = { picker: {} };
        if (R.chance(0.8)) t.place = logFn(`${t.tag}.place`);
        if (R.chance(0.8)) t.undock = logFn(`${t.tag}.undock`);
        t.destroy = logFn(`${t.tag}.destroy`);
        ps.shipTooltip = t;
        return kind;
    };
    const construct = (forced?: { phase: Any; sel: string }) => {
        setPhase();
        if (forced) C.answers['gamedata.gamephase'] = forced.phase;
        options();
        viewport();
        let ships = stack();
        const selKind = forced ? forced.sel : R.pick(['none', 'inStack', 'pool', 'pool', 'flight', 'flight', 'lcv', 'ship']);
        const pick = (k: string) => {
            const own = fx.pool.filter((s) => s.kind === k && (!forced || s.userid === 1));
            return own.length ? R.pick(own) : R.pick(fx.pool);
        };
        ps.selectedShip = selKind === 'none' ? null : selKind === 'inStack' ? R.pick(ships) : selKind === 'pool' ? R.pick(fx.pool) : pick(selKind);
        // A deployment stack for a flight / LCV / bay ship holds some of my carriers, or exactly one.
        const mine = fx.pool.filter((s) => s.userid === 1 && !s.flight);
        if (forced && R.chance(forced.sel === 'lcv' ? 0.85 : 0.5)) {
            const sel = ps.selectedShip;
            const fit = sel && sel.flight ? mine.filter((s) => s.dockable && s.arrivesSame && Number(s.slot) === Number(sel.slot)) : mine.filter((s) => s.lcvRails > 0 && s.lcvFree === (R.chance(0.7) ? 1 : 0)); // mostly one free rail: the auto-queue path (widened at the 2026-11-30 master sync)
            const one = R.pick(fit.length && R.chance(0.8) ? fit : mine);
            const lcvSel = !!sel && String(sel.hangarRequired).toLowerCase() === 'lcvs';
            ships = ships.filter((s) => !(!s.flight && (s.userid === 1 || (lcvSel && s.lcvRails > 0)))); // an LCV's stack: no other rail carriers either
            if (one) ships.push(one);
        } else if (forced) for (const s of mine) if (!ships.includes(s) && R.chance(0.3)) ships.push(s);
        const hex = R.chance(forced ? 0.6 : 0.8) ? new Offset(R.int(-1, 1), R.int(-1, 1)) : new Offset((ps.selectedShip && ps.selectedShip.pos && R.chance(0.7) ? ps.selectedShip : R.pick(fx.pool)).pos); // sometimes the selected unit's own hex
        const payload: Any = { hex, entity: R.pick([null, 'e']) };
        const selectedArg = R.pick([ps.selectedShip, null]);
        const noStrategy = !forced && R.chance(0.04);
        if (noStrategy) bump('noStrategy');
        if (R.chance(0.3)) tooltip();
        bump(`construct:${C.answers['gamedata.gamephase']}`);
        const o = record(['construct', ships.map((s) => s.id), C.answers['gamedata.gamephase'], ps.selectedShip && ps.selectedShip.id, summarise(payload)], () => {
            const p = new world.SFS(selectedArg, ships, payload, noStrategy ? null : ps);
            pickers.push(p);
            current = p;
            return p.constructor === world.SFS && p instanceof world.SFS;
        });
        if ('ok' in o && R.chance(0.3)) tooltip();
        if ('ok' in o && current.actions.length && R.chance(forced ? 0.9 : 0.6)) {
            const all = within('.fv-hexpicker__action');
            const docks = within('.fv-hexpicker__action--dock');
            const el = forced && docks.length && R.chance(0.8) ? R.pick(docks) : R.pick(all);
            bump('click:action');
            dispatch(el, new MouseEvent('click', { bubbles: true, cancelable: true }), ['action now', el.className]);
        }
        if ('ok' in o) {
            bump(`actions:${current.actions.map((a: Any) => a.kind + a.note).join(',')}`);
            if (current.sheet) bump('sheet');
            if (current.model.groups.some((g: Any) => g.items.some((i: Any) => i.type === 'run'))) bump('runs');
            if (current.model.showHeaders) bump('headers');
        }
    };

    const methodArgs: Record<string, () => unknown[]> = {
        reposition: () => [R.pick<Any>([undefined, new Offset(R.int(-2, 2), R.int(-2, 2)), { x: R.int(-50, 1700), y: R.int(-50, 950) }, { x: 400, y: 300 }])],
        rowPayload: () => [R.pick(current.ships), R.chance(0.5)],
        onCardDocked: () => [R.pick([ps.shipTooltip, { tag: 'card', dock: { container: 1 }, destroy: logFn('card.destroy') }, { tag: 'nodock' }]) ?? { tag: 'nil' }],
        onCardGone: () => [R.pick([current.dockedCard, ps.shipTooltip, null])],
        addEntryElement: () => ['x', R.pick([false, 0, null, true, undefined])],
        update: () => [R.pick(fx.pool), null],
        reflow: () => [R.pick([null, { top: R.pick([-100, 0, 50, 400, 2000]) }, current.captureBox()])],
        activateShip: () => [R.pick(current.ships)],
        endTouchPreview: () => [shipOf()]
    };
    const protoMethods = Object.keys(world.SFS.prototype);

    viewportWidth = 1600;
    pickerWidth = R.pick([260, 400, 400]);
    construct();
    for (let round = 0; round < spec.rounds; round++) {
        if (!current) { construct(); continue; }
        const roll = R.next();
        if (roll < 0.08) {
            if (R.chance(0.6)) record(['destroy old'], () => current.destroy());
            construct();
        } else if (roll < 0.3) {
            // Rows, run rows, group heads, details, actions, close/back.
            const SEL: Record<string, string> = { row: '.fv-hexpicker__row:not(.fv-hexpicker__run)', run: '.fv-hexpicker__run', grouphead: '.fv-hexpicker__grouphead', details: '.fv-hexpicker__details', action: '.fv-hexpicker__action', close: '.fv-hexpicker__close', back: '.fv-hexpicker__back', list: '.fv-hexpicker__list' };
            // Mostly something that is there (a run row when there is one); now and then a miss.
            const present = ['row', 'row', 'row', 'run', 'run', 'grouphead', 'details', 'action', 'close', 'back', 'list'].filter((k) => within(SEL[k]!).length);
            const what = present.length && R.chance(0.9) ? R.pick(present) : R.pick(Object.keys(SEL));
            const sel = SEL[what]!;
            const el = R.pick(within(sel).concat([null as Any])) ?? within(sel)[0] ?? null;
            if (el) bump(`click:${what}`);
            if (what === 'row' && R.chance(0.3)) setPhase();
            dispatch(el, new MouseEvent(R.chance(0.9) ? 'click' : 'contextmenu', { bubbles: true, cancelable: true }), [what, el && el.getAttribute('data-ship-id')]);
        } else if (roll < 0.42) {
            // Hover: pointerenter (mouse/touch), mouseover/mouseout with a related target outside.
            const el = someRow();
            const kind = R.pick(['enter', 'enter', 'leave', 'pointerenter']);
            if (el) bump(`hover:${kind}`);
            if (kind === 'pointerenter') dispatch(el, pointer('pointerenter', R.pick(['mouse', 'mouse', 'touch', 'pen', '']), 1, 1), 'pe');
            else dispatch(el, new MouseEvent(kind === 'enter' ? 'mouseover' : 'mouseout', { bubbles: true, cancelable: true, relatedTarget: document.body }), kind);
        } else if (roll < 0.56) {
            // Touch / pen / mouse presses, long press, slop, release.
            const el = someRow();
            const pt = R.pick(['touch', 'touch', 'pen', 'mouse']);
            const x = R.int(0, 30);
            const y = R.int(0, 30);
            dispatch(el, pointer('pointerdown', pt, x, y), ['down', pt]);
            const n = R.int(0, 3);
            for (let i = 0; i < n; i++) {
                const d = R.pick([0, 5, 10, 11, -11, 30]);
                dispatch(el, pointer('pointermove', pt, x + d, y + R.pick([0, 10, 11])), ['move', d]);
            }
            const wait = R.pick([0, 200, 499, 500, 501, 900]);
            record(['wait', wait], () => { vi.advanceTimersByTime(wait); });
            if (current && current.longPressFired) bump('longPressFired');
            const end = R.pick(['pointerup', 'pointercancel', 'pointerleave', 'none']);
            if (end !== 'none') dispatch(el, pointer(end, pt, x, y), ['end', pt]);
            if (R.chance(0.6)) dispatch(el, new MouseEvent('click', { bubbles: true, cancelable: true }), 'click after press');
        } else if (roll < 0.62) {
            // Header drag.
            const handles = within('.fv-hexpicker__header, .fv-hexpicker__grab, .fv-hexpicker__close, .fv-hexpicker__title');
            const el = R.pick(handles.concat([null as Any]));
            const x = R.int(0, 400);
            const y = R.int(0, 300);
            dispatch(el, pointer('pointerdown', 'mouse', x, y), 'drag down');
            for (let i = R.int(0, 3); i > 0; i--) dispatch(el, pointer('pointermove', 'mouse', x + R.pick([0, 2, 3, -3, 40, -500, 2000]), y + R.pick([0, 2, 3, 60, -400])), 'drag move');
            if (R.chance(0.8)) dispatch(el, pointer(R.pick(['pointerup', 'pointercancel']), 'mouse', x, y), 'drag end');
            bump('drag');
        } else if (roll < 0.72) {
            // Keys, with focus seeded.
            const f = R.pick(['row', 'element', 'body', 'keep', 'keep', 'action', 'details']);
            const target = f === 'row' ? someRow() : f === 'element' ? current.element[0] : f === 'action' ? within('.fv-hexpicker__action')[0] : f === 'details' ? within('.fv-hexpicker__details')[0] : f === 'body' ? document.body : null;
            if (target && target.focus) target.focus();
            const key = R.pick(['ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Tab', 'Tab', 'Enter', ' ', 'Spacebar', 'Escape', 'Esc', 'x']);
            bump(`key:${key}`);
            dispatch(document, new KeyboardEvent('keydown', { key, shiftKey: R.chance(0.4), bubbles: true, cancelable: true }), [f, key]);
        } else if (roll < 0.74) {
            // The desktop card at its exact placement boundaries: fits right, and the flip slack from either side.
            const mode = R.pick(['fit', 'flipRight', 'flipLeft']);
            const d = R.pick([-1, 0, 1]);
            const w = current.element[0].offsetWidth;
            hexWidth = 40; // xOffset 20
            let x = 100;
            let W = 100 + 28 + w + d;
            if (mode !== 'fit') { x = mode === 'flipRight' ? w + 52 + d : w + 27; W = 2 * w + 79 + d; }
            world.set('innerWidth', W);
            viewportWidth = W;
            current.placement = mode === 'fit' ? null : mode === 'flipRight' ? 'right' : 'left';
            bump(`edge:${mode}`);
            record(['edge', mode, d, current.sheet], () => current.reposition({ x, y: 300 }));
            hexWidth = null;
        } else if (roll < 0.8) {
            // The world changes under the picker: selection, phase, turn, viewport, tooltip; then refresh / reposition.
            const k = R.pick(['select', 'phase', 'turn', 'viewport', 'tooltip', 'tooltip', 'options', 'hidefire']);
            if (k === 'select') ps.selectedShip = R.pick([null, ...current.ships, R.pick(fx.pool)]);
            else if (k === 'phase') setPhase();
            else if (k === 'turn') C.answers['gamedata.turn'] = R.pick([2, 3, 4]);
            else if (k === 'viewport') viewport();
            else if (k === 'tooltip') tooltip();
            else if (k === 'options') options();
            else { const s = R.pick(fx.pool); s.hidden = !s.hidden; s.revealed = !s.revealed; }
            const then = R.pick(['refresh', 'refresh', 'reposition', 'placeTooltipClear']);
            bump(`world:${k}:${then}`);
            record(['world', k, then], () => (then === 'reposition' ? current.reposition(methodArgs.reposition!()[0]) : current[then]()));
        } else {
            const name = R.pick(protoMethods);
            const args = methodArgs[name] ? methodArgs[name]!() : [];
            bump(`m:${name}`);
            record(['method', name, summarise(args)], () => current[name](...args));
        }
    }
    // Deployment stacks with dock and deploy actions, each action pressed.
    for (let i = 0; i < 20; i++) construct({ phase: -1, sel: ['flight', 'lcv', 'ship', 'lcv'][i % 4]! });
    // A sweep: every method on a fresh picker in each phase, then tear everything down.
    for (const phase of [-1, 3]) {
        construct();
        C.answers['gamedata.gamephase'] = phase;
        for (const name of protoMethods) {
            if (!current) break;
            const args = methodArgs[name] ? methodArgs[name]!() : [];
            bump(`m:${name}`);
            record(['sweep', name, summarise(args)], () => current[name](...args));
        }
    }
    for (const p of pickers) record(['teardown'], () => p.destroy());
    jq(document).off('keydown');
}

const GLOBAL_KEYS = ['SelectFromShips', 'gamedata', 'shipManager', 'SimultaneousMovementRule', 'coordinateConverter', 'hexagon', 'ew', 'weaponManager', 'DeploymentDock',
    'confirm', 'AssetManager', 'validateDeploymentPositionForShip', 'refreshDeploymentUIForDeployStart', 'selectShipInDeploymentPhase', 'matchMedia', 'innerWidth', 'innerHeight'];

interface Result { log: unknown[]; stats: Record<string, number>; shape: unknown }

const shapeOf = (SFS: Any) => ({ name: SFS.name, length: SFS.length, keys: forInKeys(SFS.prototype), plain: toPlain(SFS.prototype), own: Object.keys(SFS) });

/** matchMedia per world, answering from the coarse flag the driver sets. */
function makeMatchMedia(spec: Spec, state: { coarse: boolean }) {
    if (spec.matchMedia === 'none') return undefined;
    return logFn('matchMedia', () => ({ matches: spec.matchMedia === 'coarse' || state.coarse }));
}

function withVibrate<T>(spec: Spec, f: () => T): T {
    const nav = navigator as Any;
    if (spec.vibrate) Object.defineProperty(nav, 'vibrate', { value: logFn('navigator.vibrate'), configurable: true, writable: true });
    try { return f(); } finally { delete nav.vibrate; }
}

function prepare() {
    document.body.innerHTML = '<div id="pagecontainer"></div>';
    (document.activeElement as HTMLElement | null)?.blur?.();
}

function runLegacy(spec: Spec): Result {
    const env = newEnv();
    active = env;
    const fx = makeFixture(spec.seed);
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: 1_700_000_000_000 });
    try {
        prepare();
        const C = makeCollaborators(fx, spec, env);
        const state = { coarse: false };
        const globals: Record<string, unknown> = {
            ...C.globals, $: jq, jQuery: jq, document, navigator, innerWidth: 1600, innerHeight: 900,
            setTimeout: (...a: Any[]) => (globalThis.setTimeout as Any)(...a), clearTimeout: (t: Any) => globalThis.clearTimeout(t)
        };
        const mm = makeMatchMedia(spec, state);
        if (mm) globals.matchMedia = mm;
        const W = createLegacyWorld(FILES, globals);
        const shape = shapeOf(W.SelectFromShips);
        withVibrate(spec, () => runSteps({ SFS: W.SelectFromShips, set: (k, v) => { if (k === '__coarse') state.coarse = v as boolean; else W[k] = v; } }, fx, spec, C, env));
        return { log: env.log, stats: env.stats, shape };
    } finally { vi.useRealTimers(); }
}

function runTs(spec: Spec): Result {
    const env = newEnv();
    active = env;
    const fx = makeFixture(spec.seed);
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    const set = (k: string, v: unknown) => { Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: 1_700_000_000_000 });
    try {
        prepare();
        const C = makeCollaborators(fx, spec, env);
        const state = { coarse: false };
        const mm = makeMatchMedia(spec, state);
        for (const k of GLOBAL_KEYS) {
            if (k in C.globals) set(k, C.globals[k]);
            else delete w[k];
        }
        if (mm) set('matchMedia', mm); else set('matchMedia', undefined);
        set('innerWidth', 1600); set('innerHeight', 900);
        loadPortedFiles(FILES, window);
        const shape = shapeOf(w.SelectFromShips);
        withVibrate(spec, () => runSteps({ SFS: w.SelectFromShips, set: (k, v) => { if (k === '__coarse') state.coarse = v as boolean; else set(k, v); } }, fx, spec, C, env));
        return { log: env.log, stats: env.stats, shape };
    } finally {
        vi.useRealTimers();
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

const MM = ['fine', 'coarse', 'none', 'fine'] as const;
const DOCK = ['full', 'full', 'partial', 'none'] as const;
const SPECS: Spec[] = Array.from({ length: Number(process.env.SFS_N || 24) }, (_, i) => ({
    seed: 5303 + i * 71, matchMedia: MM[i % 4]!, dock: DOCK[(i >> 1) % 4]!, ew: i % 5 !== 4, weaponManager: i % 6 !== 5, confirm: i % 3 !== 2,
    assets: i % 4 !== 1, midTeam: i % 2 === 0, validate: i % 3 !== 1, deployFns: i % 5 !== 2, vibrate: i % 2 === 1, inGame: i % 3 !== 0, teams: [2, 3, 2, 4][i % 4]!, rounds: 110
}));

afterEach(() => { vi.useRealTimers(); });

describe('client/UI/SelectFromShips.js', () => {
    it('publishes the same constructor, prototype and members', () => {
        const legacy = runLegacy({ ...SPECS[0]!, rounds: 0 });
        const ts = runTs({ ...SPECS[0]!, rounds: 0 });
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).name).toBe('HexPicker');
        expect((legacy.shape as Any).keys.length).toBeGreaterThan(18);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (mm ${s.matchMedia}, dock ${s.dock}, ew ${s.ew}, wm ${s.weaponManager}, confirm ${s.confirm}, teams ${s.teams})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, DOM, focus and picker state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.log.length).toBe(legacy.log.length);
        });
    });

    it('guards: every method, every gesture, deploy and dock actions, runs, sheet, badges, few throws', () => {
        const total: Record<string, number> = {};
        const steps: Any[] = [];
        const calls: Record<string, number> = {};
        for (const spec of SPECS.slice(0, 16)) {
            const r = runLegacy(spec);
            for (const [k, v] of Object.entries(r.stats)) total[k] = (total[k] ?? 0) + v;
            for (const e of r.log as Any[]) {
                if (e[0] === 'step') steps.push(e);
                else { const k = e[0] === 'call' ? e[1] : e[0]; calls[k] = (calls[k] ?? 0) + 1; }
            }
        }
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        const sum = (prefix: string) => Object.entries(total).filter(([k]) => k.startsWith(prefix)).reduce((a, [, v]) => a + v, 0);
        const shape = runLegacy({ ...SPECS[0]!, rounds: 0 }).shape as Any;
        for (const k of shape.keys) soft(`m:${k}`, total[`m:${k}`] ?? 0, 30);
        for (const k of ['row', 'run', 'grouphead', 'details', 'action', 'close', 'back']) soft(`click:${k}`, total[`click:${k}`] ?? 0, 10);
        for (const k of ['enter', 'leave', 'pointerenter']) soft(`hover:${k}`, total[`hover:${k}`] ?? 0, 20);
        for (const k of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Tab', 'Enter', ' ', 'Escape']) soft(`key:${k}`, total[`key:${k}`] ?? 0, 5);
        for (const k of ['none', 'empty', 'docked', 'dockedSheet', 'other', 'free', 'dragged']) soft(`tooltip:${k}`, total[`tooltip:${k}`] ?? 0, 10);
        soft('constructs in deployment', sum('construct:-1'), 40);
        soft('constructs in firing', total['construct:3'] ?? 0, 20);
        soft('deploy actions', Object.entries(total).filter(([k]) => k.startsWith('actions:') && k.includes('deploy')).reduce((a, [, v]) => a + v, 0), 15);
        soft('dock actions', Object.entries(total).filter(([k]) => k.startsWith('actions:') && k.includes('dock')).reduce((a, [, v]) => a + v, 0), 15);
        soft('dock (n carriers)', Object.entries(total).filter(([k]) => k.startsWith('actions:') && k.includes('carriers')).reduce((a, [, v]) => a + v, 0), 5);
        soft('sheet', total.sheet ?? 0, 30);
        soft('runs', total.runs ?? 0, 30);
        soft('headers', total.headers ?? 0, 50);
        soft('longPressFired', total.longPressFired ?? 0, 8);
        soft('drag', total.drag ?? 0, 40);
        for (const k of ['fit', 'flipRight', 'flipLeft']) soft(`edge:${k}`, total[`edge:${k}`] ?? 0, 10);
        for (const k of ['autoQueue:true', 'autoQueue:false', 'queueLcv:true', 'queueBay:true', 'isMyShip:true', 'isMyShip:false']) soft(k, total[k] ?? 0, 2);
        for (const k of ['ps.onShipClicked', 'ps.selectShip', 'ps.deselectShip', 'ps.onHexClicked', 'ps.onShipRightClicked', 'ps.onMouseOverShip', 'ps.onMouseOutShips', 'ps.hideSelectFromShips', 'ps.hideShipTooltip',
            'confirm.hangarDeployDockCarrierPicker', 'confirm.lcvDeployDockCarrierPicker', 'confirm.bayShipDeployDockCarrierPicker', 'selectShipInDeploymentPhase', 'navigator.vibrate', 'isMineRevealed']) soft(k, calls[k] ?? 0, 3);
        soft('tooltip moved', calls['tt'] ?? Object.entries(calls).filter(([k]) => /^tt\d+\.place$/.test(k)).reduce((a, [, v]) => a + v, 0), 10);
        const html = steps.map((e) => e[3][0] as string);
        soft('OEW badge', html.filter((h) => h.includes('fv-hexpicker__chip--oew')).length, 50);
        soft('target badge', html.filter((h) => /chip--target[^>]*>⌖ \d+ targets/.test(h)).length, 20);
        soft('Unrevealed', html.filter((h) => h.includes('>Unrevealed<')).length, 50);
        soft('team colours', html.filter((h) => h.includes('--row-bar:rgb(')).length, 50);
        soft('folded', html.filter((h) => h.includes('fv-hexpicker__group--folded')).length, 20);
        soft('caret hidden', html.filter((h) => /fv-hexpicker__caret" style="display: none/.test(h)).length, 20);
        soft('caret shown', html.filter((h) => /fv-hexpicker__caret" style="top: /.test(h)).length, 20);
        soft('left placement', html.filter((h) => h.includes('fv-hexpicker--left')).length, 30);
        soft('tooltip slid', html.filter((h) => /class="tt"[^>]*style="left: \d+px; top: \d+px;"/.test(h)).length, 20);
        const throws = steps.filter((e) => 'threw' in e[2]);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.12);
        const why: Record<string, number> = {};
        for (const e of throws) { const k = `${JSON.stringify(e[1]).slice(0, 40)}: ${e[2].threw}`.slice(0, 120); why[k] = (why[k] ?? 0) + 1; }
        console.log(JSON.stringify(counts), throws.length, steps.length, JSON.stringify(why));
    });
});
