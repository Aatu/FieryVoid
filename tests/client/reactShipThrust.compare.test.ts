/**
 * React UI (Phase 4): ShipThrust (the Apply Thrust ring + info panel, .tsx) through the component harness
 * (support/reactHarness.ts), against recorded results (data/recorded/reactShipThrust.*.json, recorded while still
 * compared with the legacy .js).
 *
 * Every collaborator is a seeded stand-in, built from the seed: shipManager.movement (mode,
 * toggle, extended-turn payment, engine thrust, isTurn / calculateTurndelay, wouldAcceptThrust,
 * getAmountChanneled and the actions), shipManager.systems (getThrusters, isDestroyed, getOutput),
 * shipManager.criticals.hasCritical, coordinateConverter.zoom (present / absent / 0) and
 * UI.shipMovement.extendedTurnColour (present / absent). The answers depend on their arguments (a thruster's
 * own critical map, the speed passed to calculateTurndelay...), so a call with the wrong arguments shows in the
 * DOM. Props: the ship (canvasSize present / absent, a movement list for the speedchange title), position,
 * rotation (negative too), totalRequired / remainginRequired (null slots, overpaid slot 0, non-arrays) and the
 * movement (every getTitle case).
 *
 * jsdom has no layout, so the geometry is a model: the anchor sits at its inline
 * left/top, each ring group is a column / row of 40px tiles stood --fv-ring-x / --fv-ring-y out from the centre
 * (read back from the ring's style) and turned with the ring's rotate(), the panel is 180px wide and as tall as
 * its rows, and the screen is innerWidth x innerHeight. The screen and position are seeded so every placement
 * candidate (below, above, right, left) and the clamp fallback are reached.
 *
 * Recorded: the DOM after every step (the panel's inline left/top, the ring's --fv-ring-x/y), the actions that
 * leave the component (assignThrust, updateAssignThrust, unAssignThrust, doneAssignThrust,
 * cancelAssignThrustEvent, setExtendedTurn), the resize / fv-thrust-relayout listeners added and removed (on
 * unmount too), and the errors React reports.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import TsShipThrust from '../../source/public/client-ts/UI/reactJs/shipThrust/ShipThrust';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import { click, runComponent, type ComponentScenario, type Step, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const SEEDS = 160;
/** Entries of seed 1's run written out in reactShipThrust.firstSeed (errors, calls, then the first DOM snapshots; a
 *  seed is ~200 KB, so every seed goes into reactShipThrust.seeds as a digest). */
const FIRST_SEED_SHOWN = 9;
const PANEL_W = 180;

// ── One run's state (the geometry model and the guards read it) ─────────────────────────────────

interface Stats {
    places: string[];
    titles: string[];
    modes: string[];
    confirmEnabled: number;
    confirmDisabled: number;
    destroyedClicks: number;
    liveClicks: number;
    toggleClicks: number;
    texts: string[];
}
interface Ctx {
    tools: WorldTools;
    iw: number;
    ih: number;
    panelExtra: number;
    canvasSize: number | undefined;
    converter: Any;
    stats: Stats;
}
let current: Ctx | undefined;
const worlds: Ctx[] = [];

// ── Geometry model ─────────────────────────────────────────────────────────────────────────────

const rectObj = (left: number, top: number, right: number, bottom: number) =>
    ({ left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top, toJSON() { return this; } });

const anchorOf = (el: Element | null): HTMLElement | null => (el && el.id === 'thrustUIContainer' ? el as HTMLElement : null);
const isRing = (el: Element) => !!anchorOf(el.parentElement) && el.parentElement!.children[0] === el;
const isPanel = (el: Element) => !!anchorOf(el.parentElement) && el.parentElement!.children[1] === el;
const isGroup = (el: Element) => !!el.parentElement && isRing(el.parentElement);

const shipPoint = (anchor: HTMLElement) => ({ x: parseFloat(anchor.style.left) || 0, y: parseFloat(anchor.style.top) || 0 });
const ringVar = (ring: HTMLElement, name: string, fallback: number) => {
    const v = parseFloat(ring.style.getPropertyValue(name));
    return isFinite(v) ? v : fallback;
};
const ringAngle = (ring: HTMLElement) => {
    const m = /rotate\((-?[\d.]+)deg\)/.exec(ring.style.transform || '');
    return m ? Number(m[1]) : 0;
};

function groupRect(group: HTMLElement) {
    const ring = group.parentElement as HTMLElement;
    const anchor = ring.parentElement as HTMLElement;
    const { x: sx, y: sy } = shipPoint(anchor);
    const n = group.children.length;
    if (n === 0) return rectObj(sx, sy, sx, sy);
    const rx = ringVar(ring, '--fv-ring-x', 60);
    const ry = ringVar(ring, '--fv-ring-y', 80);
    const idx = Array.from(ring.children).indexOf(group); // forward, port, starboard, aft
    let l: number, t: number, w: number, h: number;
    if (idx === 0 || idx === 3) {
        w = 40; h = n * 40; t = -h / 2; l = idx === 0 ? rx : -rx - 40;
    } else {
        w = n * 40; h = 40; l = -w / 2; t = idx === 1 ? -ry - 40 : ry;
    }
    const a = ringAngle(ring) * Math.PI / 180;
    const corners = [[l, t], [l + w, t], [l, t + h], [l + w, t + h]].map(([x, y]) =>
        [sx + x! * Math.cos(a) - y! * Math.sin(a), sy + x! * Math.sin(a) + y! * Math.cos(a)]);
    const xs = corners.map((c) => c[0]!);
    const ys = corners.map((c) => c[1]!);
    return rectObj(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
}

const panelHeight = (panel: HTMLElement) => 30 + 14 * panel.querySelectorAll('div').length + (current?.panelExtra ?? 0);

const saved: Record<string, PropertyDescriptor | undefined> = {};
const realAdd = EventTarget.prototype.addEventListener;
const realRemove = EventTarget.prototype.removeEventListener;
const realWinAdd = window.addEventListener;
const realWinRemove = window.removeEventListener;
const TRACKED = new Set(['fv-thrust-relayout']);
const targetName = (t: unknown) => `<${(t as Element).nodeName?.toLowerCase()}#${(t as Element).id ?? ''}>`;

beforeAll(() => {
    for (const key of ['getBoundingClientRect', 'offsetWidth', 'offsetHeight']) {
        saved[key] = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key) ?? Object.getOwnPropertyDescriptor(Element.prototype, key);
    }
    Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', {
        configurable: true,
        value(this: HTMLElement) {
            const anchor = anchorOf(this);
            if (anchor) { const p = shipPoint(anchor); return rectObj(p.x, p.y, p.x, p.y); }
            if (isGroup(this)) return groupRect(this);
            return rectObj(0, 0, 0, 0);
        }
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get(this: HTMLElement) { return isPanel(this) ? PANEL_W : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return isPanel(this) ? panelHeight(this) : 0; } });
    EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, fn: Any, ...rest: Any[]) {
        if (TRACKED.has(type)) current?.tools.log.push(['listener', 'add', type, targetName(this), fn?.name]);
        return (realAdd as Any).call(this, type, fn, ...rest);
    };
    EventTarget.prototype.removeEventListener = function (this: EventTarget, type: string, fn: Any, ...rest: Any[]) {
        if (TRACKED.has(type)) current?.tools.log.push(['listener', 'remove', type, targetName(this), fn?.name]);
        return (realRemove as Any).call(this, type, fn, ...rest);
    };
    window.addEventListener = function (this: Any, type: string, fn: Any, ...rest: Any[]) {
        if (type === 'resize') current?.tools.log.push(['listener', 'add', type, 'window', fn?.name]);
        return (realWinAdd as Any).call(this, type, fn, ...rest);
    };
    window.removeEventListener = function (this: Any, type: string, fn: Any, ...rest: Any[]) {
        if (type === 'resize') current?.tools.log.push(['listener', 'remove', type, 'window', fn?.name]);
        return (realWinRemove as Any).call(this, type, fn, ...rest);
    };
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterAll(() => {
    for (const [key, d] of Object.entries(saved)) {
        if (d) Object.defineProperty(HTMLElement.prototype, key, d);
        else delete (HTMLElement.prototype as Any)[key];
    }
    EventTarget.prototype.addEventListener = realAdd;
    EventTarget.prototype.removeEventListener = realRemove;
    window.addEventListener = realWinAdd;
    window.removeEventListener = realWinRemove;
    vi.restoreAllMocks();
});

// ── Guard-only reimplementation of the placement choice (classifies, never compared) ────────────

function classify(container: HTMLElement): string {
    const ctx = current!;
    const anchor = container.querySelector<HTMLElement>('#thrustUIContainer');
    if (!anchor) return 'none';
    const ring = anchor.children[0] as HTMLElement;
    const panel = anchor.children[1] as HTMLElement;
    const ship = shipPoint(anchor);
    const zoom = (ctx.converter && ctx.converter.zoom) || 1;
    const clear = Math.min(Math.min((ctx.canvasSize || 200) * 0.75, 250) / 2 / zoom + 4, 120);
    const box = { left: ship.x - clear, top: ship.y - clear, right: ship.x + clear, bottom: ship.y + clear };
    for (const g of Array.from(ring.children)) {
        const r = groupRect(g as HTMLElement);
        if (r.width === 0 || r.height === 0) continue;
        box.left = Math.min(box.left, r.left); box.top = Math.min(box.top, r.top);
        box.right = Math.max(box.right, r.right); box.bottom = Math.max(box.bottom, r.bottom);
    }
    const w = PANEL_W, h = panelHeight(panel), E = 8, G = 6;
    const cx = (x: number) => Math.min(Math.max(x, E), ctx.iw - w - E);
    const cy = (y: number) => Math.min(Math.max(y, E), ctx.ih - h - E);
    const cands: Array<[string, number, number]> = [
        ['below', cx(ship.x - w / 2), box.bottom + G],
        ['above', cx(ship.x - w / 2), box.top - G - h],
        ['right', box.right + G, cy(ship.y - h / 2)],
        ['left', box.left - G - w, cy(ship.y - h / 2)]
    ];
    const fits = ([, l, t]: [string, number, number]) => l >= E && t >= E && l + w <= ctx.iw - E && t + h <= ctx.ih - E;
    const hit = cands.find(fits);
    const [name, l, t] = hit ?? ['clamp', cands[0]![1], cy(cands[0]![2])];
    const ok = panel.style.left === Math.round(l - ship.x) + 'px' && panel.style.top === Math.round(t - ship.y) + 'px';
    return ok ? name : `${name}?mismatch`;
}

// ── Scenario generation ────────────────────────────────────────────────────────────────────────

const TYPES: Array<[string, unknown]> = [
    ['extendTurnLeft', undefined], ['extendTurnRight', undefined],
    ['turnleft', undefined], ['turnright', 'turnIntoPivot'], ['turnleft', 'turnIntoPivot'], ['turnright', 'extendedTurn'],
    ['turnleft', 'extendedTurn'], ['turnright', 'other'],
    ['pivotleft', undefined], ['pivotright', undefined], ['slipleft', undefined], ['slipright', undefined],
    ['roll', undefined], ['roll', 'emergencyRoll'], ['speedchange', undefined], ['speedchange', undefined],
    ['jink', undefined], ['halfPhase', undefined], ['contract', undefined], ['move', undefined]
];

const thrustArray = (r: Rand, kind: 'total' | 'remaining'): Any => {
    if (r.chance(0.04)) return r.pick([{ 1: null, 2: 3 }, 'abc', undefined] as Any[]);
    return [0, 1, 2, 3, 4].map((i) => {
        if (i > 0 && r.chance(0.3)) return null;
        if (kind === 'remaining' && i === 0 && r.chance(0.3)) return -r.int(1, 4);
        if (r.chance(0.3)) return 0;
        return r.int(kind === 'remaining' ? -1 : 1, 5);
    });
};

function buildProps(r: Rand, ship: Any) {
    const [type, value] = r.pick(TYPES);
    const movement: Any = { type, value, speed: r.int(0, 8), heading: r.int(0, 5) };
    if (type === 'speedchange') {
        const prev: Any = { type: 'move', speed: r.pick([0, movement.speed, movement.speed + 1, movement.speed - 1]), heading: r.pick([movement.heading, String(movement.heading), (movement.heading + 3) % 6]) };
        const where = r.int(0, 3);
        ship.movement = where === 0 ? [movement] : where === 1 ? [prev] : where === 2 ? [prev, movement] : [prev, movement, { ...movement }];
    }
    let totalRequired = thrustArray(r, 'total');
    if (totalRequired === undefined) totalRequired = r.pick([[1, 2, null, null, 1], { 1: null, 2: 3 }]);
    return {
        ship,
        position: { x: r.int(-40, 1700), y: r.int(-40, 950) },
        rotation: r.pick([0, 90, -90, 180, 270, 45, -135, r.float(-400, 400)]),
        totalRequired,
        remainginRequired: thrustArray(r, 'remaining'),
        movement
    };
}

function makeWorld(seed: number, tools: WorldTools): { props: Record<string, unknown>; globals: Record<string, unknown> } {
    const r = createRandom(seed);
    const iw = r.pick([200, 320, 400, 800, 1600, r.int(150, 1800)]);
    const ih = r.pick([150, 300, 600, 900, r.int(120, 1000)]);
    const canvasSize = r.pick([undefined, 0, 60, 200, 400, r.int(20, 500)]);
    const converter = r.chance(0.1) ? undefined : { zoom: r.pick([0, 0.25, 0.5, 1, 2, r.float(0.2, 3)]) };

    const thrusters: Record<number, Any[]> = {};
    const info = new Map<Any, Any>();
    let id = 100;
    for (const d of [1, 2, 3, 4]) {
        thrusters[d] = Array.from({ length: r.pick([0, 1, 1, 2, 3, 5]) }, () => {
            const t = { id: id++, name: 'thruster' };
            info.set(t, {
                destroyed: r.chance(0.2), accept: r.chance(0.7), channeled: r.int(0, 6), output: r.int(0, 5),
                crits: { HalfEfficiency: r.chance(0.25), FirstThrustIgnored: r.chance(0.25) }
            });
            return t;
        });
    }
    const ship: Any = { id: 7, name: 'ship', canvasSize, movement: [] };
    const props = buildProps(r, ship);

    const startMode = r.int(0, 2);
    const toggle = r.pick([null, null, { enabled: true, checked: false }, { enabled: true, checked: true },
        { enabled: false, checked: true, hint: 'Normal turn unaffordable' }, { enabled: false, checked: false }]);
    const cost = r.pick([0, 4, 8, r.int(1, 12)]);
    const payment = { valid: r.chance(0.5), paid: r.int(0, cost + 2), minimum: r.int(0, 4), cost, owed: { any: r.int(0, 3), rear: r.int(0, 2), side: r.int(0, 2) } };
    const turn = r.chance(0.5);

    const ctx: Ctx = {
        tools, iw, ih, panelExtra: r.int(0, 60), canvasSize, converter,
        stats: { places: [], titles: [], modes: [], confirmEnabled: 0, confirmDisabled: 0, destroyedClicks: 0, liveClicks: 0, toggleClicks: 0, texts: [] }
    };
    current = ctx;
    worlds.push(ctx);

    const I = (t: Any) => info.get(t) ?? { destroyed: false, accept: false, channeled: -1, output: -1, crits: {} };
    const isShip = (s: Any) => s === ship;
    const movementApi = {
        isExtendedTurnStart: (m: Any) => m === props.movement && startMode === 1,
        isExtendedTurnCompletion: (m: Any) => m === props.movement && startMode === 2,
        getExtendedTurnToggle: (s: Any, m: Any) => (isShip(s) && m && m.type ? toggle : null),
        getExtendedTurnStartPayment: (s: Any, m: Any) => (isShip(s) && m ? payment : null),
        getRemainingEngineThrust: (s: Any) => (isShip(s) ? 9 : -9),
        isTurn: (m: Any) => !!m && m.type !== 'speedchange' && turn,
        calculateTurndelay: (s: Any, m: Any, speed: Any) => (isShip(s) ? 1 : 0) + (m && m.type ? 10 : 0) + 100 * (speed ?? -1),
        wouldAcceptThrust: (s: Any, t: Any) => isShip(s) && I(t).accept,
        getAmountChanneled: (s: Any, t: Any) => (isShip(s) ? I(t).channeled : -5),
        assignThrust: tools.spy('movement.assignThrust'),
        updateAssignThrust: tools.spy('movement.updateAssignThrust'),
        unAssignThrust: tools.spy('movement.unAssignThrust'),
        doneAssignThrust: tools.spy('movement.doneAssignThrust'),
        cancelAssignThrustEvent: tools.spy('movement.cancelAssignThrustEvent'),
        setExtendedTurn: tools.spy('movement.setExtendedTurn')
    };
    const shipManager = {
        movement: movementApi,
        systems: {
            getThrusters: (s: Any, d: Any) => (isShip(s) ? thrusters[d] ?? [] : []),
            isDestroyed: (s: Any, t: Any) => isShip(s) && I(t).destroyed,
            getOutput: (s: Any, t: Any) => (isShip(s) ? I(t).output : -7)
        },
        criticals: { hasCritical: (t: Any, name: Any) => !!(I(t).crits as Any)[name] }
    };
    const globals: Record<string, unknown> = {
        shipManager,
        coordinateConverter: converter,
        UI: r.chance(0.5) ? { shipMovement: { extendedTurnColour: '#123456' } } : r.pick([undefined, {}]),
        innerWidth: iw,
        innerHeight: ih
    };
    return { props, globals };
}

const anchor = (c: HTMLElement) => c.querySelector<HTMLElement>('#thrustUIContainer');
const thrusterTiles = (c: HTMLElement): HTMLElement[] => {
    const a = anchor(c);
    if (!a) return [];
    return Array.from(a.children[0]!.children).flatMap((g) => Array.from(g.children) as HTMLElement[]);
};
const panelOf = (c: HTMLElement) => anchor(c)?.children[1] as HTMLElement | undefined;

const probe = (label: string): Step => ({
    label,
    run: (c) => {
        const s = current!.stats;
        s.places.push(classify(c));
        const p = panelOf(c);
        if (p) { s.titles.push(p.children[0]!.textContent ?? ''); s.texts.push(p.textContent ?? ''); }
    }
});

function buildSteps(seed: number): Step[] {
    const r = createRandom(seed * 31 + 5);
    const steps: Step[] = [probe('probe render')];
    for (let k = 0; k < 3; k++) {
        const pick = r.int(0, 20);
        steps.push({
            label: `click thruster ${pick}`,
            run: (c) => {
                const tiles = thrusterTiles(c);
                if (!tiles.length) return;
                const log = current!.tools.log;
                const before = log.length;
                click(tiles[pick % tiles.length]!);
                if (log.length === before) current!.stats.destroyedClicks++; else current!.stats.liveClicks++;
            }
        });
        const rpick = r.int(0, 20);
        steps.push({
            label: `contextmenu thruster ${rpick}`,
            run: (c) => {
                const tiles = thrusterTiles(c);
                if (!tiles.length) return;
                const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
                tiles[rpick % tiles.length]!.dispatchEvent(ev);
                current!.tools.log.push(['prevented', ev.defaultPrevented]);
            }
        });
    }
    steps.push({
        label: 'click confirm',
        run: (c) => {
            const p = panelOf(c);
            if (!p) return;
            const btn = p.lastElementChild!.children[0] as HTMLElement;
            if (btn.hasAttribute('disabled')) current!.stats.confirmDisabled++; else current!.stats.confirmEnabled++;
            click(btn);
        }
    });
    steps.push({
        label: 'click toggle',
        run: (c) => {
            const row = Array.from(c.querySelectorAll('div')).find((d) => d.textContent === 'Make Extended Turn');
            if (!row) return;
            current!.stats.toggleClicks++;
            click(row);
        }
    });
    const iw = r.pick([180, 250, 500, 1200]);
    const ih = r.pick([140, 250, 500, 900]);
    steps.push({
        label: `resize ${iw}x${ih}`,
        run: () => {
            current!.iw = iw; current!.ih = ih;
            (window as Any).innerWidth = iw; (window as Any).innerHeight = ih;
            window.dispatchEvent(new Event('resize'));
        }
    });
    steps.push(probe('probe resize'));
    const nx = r.int(-20, 1300), ny = r.int(-20, 900), zoom = r.pick([0.3, 1, 2.5]);
    steps.push({
        label: `relayout ${nx},${ny} z${zoom}`,
        run: (c) => {
            const a = anchor(c);
            if (!a) return;
            a.style.left = nx + 'px'; a.style.top = ny + 'px';
            if (current!.converter) current!.converter.zoom = zoom;
            a.dispatchEvent(new Event('fv-thrust-relayout'));
        }
    });
    steps.push(probe('probe relayout'));
    steps.push({ label: 'click cancel', run: (c) => { const p = panelOf(c); if (p) click(p.lastElementChild!.children[1]!); } });
    return steps;
}

function scenario(seed: number): ComponentScenario {
    return {
        label: `seed ${seed}`,
        setup: (tools) => makeWorld(seed, tools),
        steps: buildSteps(seed),
        outgoing: (entry) => entry[0] === 'call' || entry[0] === 'listener' || entry[0] === 'prevented',
        rerender: (_tools, first) => {
            const r = createRandom(seed + 7777);
            const next = buildProps(r, (first.props as Any).ship);
            return { ...next, ship: (first.props as Any).ship };
        }
    };
}

// ── Tests ──────────────────────────────────────────────────────────────────────────────────────

describe('ShipThrust (recorded)', () => {
    const contexts: Ctx[] = [];
    const runs: Any[] = [];

    it(`${SEEDS} seeded scenarios`, async () => {
        const views: Any[] = [];
        await expectRecordedForAll('reactShipThrust.seeds', Array.from({ length: SEEDS }, (_, i) => i + 1), (seed) => {
            worlds.length = 0;
            const run = runComponent(TsShipThrust, scenario(seed));
            runs.push(run);
            contexts.push(worlds[0]!);
            const view = { errors: run.errors, calls: run.calls, snapshots: run.snapshots.map((x) => ({ label: x.label, dom: x.dom ?? null })) };
            views.push(view);
            return view;
        }, 0);
        const first = views[0];
        const firstLog: unknown[] = [['errors', first.errors], ['calls', first.calls], ...first.snapshots.map((x: Any) => ['snapshot', x.label, x.dom])];
        await expectRecordedForAll('reactShipThrust.firstSeed', firstLog, (e) => e, FIRST_SEED_SHOWN);
    });

    it('guards: the scenarios reach every branch', () => {
        const count = (xs: string[], x: string) => xs.filter((v) => v === x).length;
        const places = contexts.flatMap((w) => w.stats.places);
        const titles = new Set(contexts.flatMap((w) => w.stats.titles));
        const texts = contexts.flatMap((w) => w.stats.texts).join('\n');
        const calls = runs.flatMap((r) => r.calls);
        const callCount = (path: string) => calls.filter((c: Any) => c[0] === 'call' && c[1] === path).length;
        const s = (k: keyof Stats) => contexts.reduce((n, w) => n + (w.stats[k] as number), 0);
        const g = {
            below: count(places, 'below'), above: count(places, 'above'), right: count(places, 'right'),
            left: count(places, 'left'), clamp: count(places, 'clamp'),
            mismatch: places.filter((p) => p.includes('mismatch')).length,
            titles: titles.size,
            confirmEnabled: s('confirmEnabled'), confirmDisabled: s('confirmDisabled'),
            destroyedClicks: s('destroyedClicks'), liveClicks: s('liveClicks'), toggleClicks: s('toggleClicks'),
            assign: callCount('movement.assignThrust'), unassign: callCount('movement.unAssignThrust'),
            done: callCount('movement.doneAssignThrust'), cancel: callCount('movement.cancelAssignThrustEvent'),
            setExtended: callCount('movement.setExtendedTurn'),
            listenerAdd: calls.filter((c: Any) => c[0] === 'listener' && c[1] === 'add').length,
            listenerRemove: calls.filter((c: Any) => c[0] === 'listener' && c[1] === 'remove').length,
            errorRuns: runs.filter((r) => r.errors.length > 0).length
        };
        console.info('ShipThrust guards', JSON.stringify(g));
        for (const k of ['below', 'above', 'right', 'left', 'clamp'] as const) expect(g[k], k).toBeGreaterThanOrEqual(8);
        expect(g.mismatch).toBe(0);
        // the ring's offsets and the panel's place are in the compared DOM
        const dom = JSON.stringify(runs.slice(0, 20).map((r) => r.snapshots));
        expect(dom).toMatch(/--fv-ring-x: [\d.]+px; --fv-ring-y: [\d.]+px/);
        expect(dom).toMatch(/left: -?\d+px; top: -?\d+px/);
        // every getTitle case (the guard's own list): 21 distinct titles
        for (const t of ['Begin Extended Turn\nPort', 'Begin Extended Turn\nStarboard', 'Turn Port', 'Turn Starboard',
            'Turn into Pivot · Port', 'Turn into Pivot · Starboard', 'Complete Extended Turn\nPort', 'Complete Extended Turn\nStarboard',
            'Pivot Port', 'Pivot Starboard', 'Slip Port', 'Slip Starboard', 'Roll', 'Emergency Roll', 'Accelerate', 'Decelerate',
            'Jink', 'Half-Phase', 'Contraction', 'Assign Thrust']) expect(titles.has(t), t).toBe(true);
        for (const t of ['Extra thrust', 'Turn delay', 'Either', 'Any', 'Front', 'Aft', 'Port', 'Stbd', 'Turn cost',
            'Completes on next turn', 'Begun last turn', 'Make Extended Turn', 'Normal turn unaffordable']) expect(texts.includes(t), t).toBe(true);
        expect(g.confirmEnabled).toBeGreaterThanOrEqual(20);
        expect(g.confirmDisabled).toBeGreaterThanOrEqual(20);
        expect(g.destroyedClicks).toBeGreaterThanOrEqual(30);
        expect(g.liveClicks).toBeGreaterThanOrEqual(50);
        expect(g.assign).toBeGreaterThanOrEqual(50);
        expect(g.unassign).toBeGreaterThanOrEqual(50);
        expect(g.done).toBe(g.confirmEnabled);
        expect(g.setExtended).toBeGreaterThanOrEqual(20);
        expect(g.toggleClicks).toBeGreaterThan(g.setExtended);
        expect(g.listenerAdd).toBe(g.listenerRemove);
        expect(g.listenerAdd).toBe(SEEDS * 2);
        expect(g.errorRuns).toBe(0);
    });
});
