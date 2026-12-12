/**
 * React UI, the system card (Phase 4, React batch 7): system/SystemCard.tsx through the component harness
 * (support/reactHarness.ts), against recorded results (data/recorded/reactSystemCard.*.json, recorded while still
 * compared with the legacy SystemCard.js; the first seed written out, the rest as a digest).
 *
 * The card is rendered by a small wrapper that fills it with the module's own pieces (Structure, Cells,
 * Criticals, CalledShot, Profile, OfficerLine/OfficerLabel, SectionLabel, CardNote) from the same seeded fixture.
 * Names and rules text are real: the displayName strings and every data["Special"] piece of the PHP system files.
 *
 * jsdom has no layout. offsetWidth / offsetHeight / getBoundingClientRect are stubbed from the card's DOM and its
 * own inline styles (data-wide, the rules pane's width and column count, max-height, the wrapper's zoom), so measuring, opening wide, placing and snapping the structure boxes all run. The viewport, the
 * device pixel ratio, CSS.supports("zoom") and the browser's zoom flavour (rect in screen px or in own px) are seeded.
 *
 * Recorded: the DOM after every step (snapped box styles, left/top), a layout probe (the expandos jsdom keeps off the
 * style attribute: zoom, columnCount), uiEvents.relay (the touch card's close), isCardPinned, React's errors.
 * The page-wide Shift tracker is driven through real window events (the module installed it at import).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as React from 'react';
import * as TsCard from '../../source/public/client-ts/UI/reactJs/system/SystemCard';
import theme from '../../source/public/client-ts/UI/reactJs/styled/theme';
import { generate } from './support/compare';
import { createRandom } from './support/random';
import { expectRecorded, expectRecordedForAll } from './support/recorded';
import { runComponent, snapshotText, type ComponentRun, type Step, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const T = TsCard as Any;
const NOW = 1_800_000_000_000;
/** Seeds written out (the rest as a digest). */
const SHOWN = 1;

// ── Real text from the PHP system files ─────────────────────────────────────────────────────────

function phpStrings(pattern: RegExp): string[] {
    const out: string[] = [];
    const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.name.endsWith('.php')) {
                for (const m of fs.readFileSync(full, 'utf8').matchAll(pattern)) {
                    const raw = m[2] as string;
                    out.push(m[1] === '"' ? raw.replace(/\\t/g, '\t').replace(/\\n/g, '\n').replace(/\\(["\\$])/g, '$1') : raw.replace(/\\'/g, "'"));
                }
            }
        }
    };
    walk(path.resolve(__dirname, '../../source/server/model'));
    return out;
}
const SPECIALS = phpStrings(/data\["Special"\]\s*\.?=\s*(["'])((?:[^\\]|\\.)*?)\1/g);
const NAMES = [...new Set(phpStrings(/\$displayName\s*=\s*(["'])((?:[^\\]|\\.)*?)\1/g))];

// ── Layout stubs ──────────────────────────────────────────────────────────────────────────────

interface Ctx {
    tools: WorldTools;
    webkitZoom: boolean; // the older zoom: a zoomed element's rect in its own px
    trackOffset: number; // where the track's left edge falls between device pixels
}
let current: Ctx | undefined;

const len = (el: Element | null | undefined) => (el?.textContent ?? '').length;
const isCard = (el: Element) => Boolean(el.firstElementChild && el.firstElementChild.hasAttribute('data-scale'));
const zoomOf = (scaled: Element | null) => parseFloat(String((scaled as Any)?.style?.zoom)) || 1;

function rulesHeight(rules: HTMLElement): number {
    const cols = parseInt(String(rules.style.columnCount)) || 1;
    const width = parseFloat(rules.style.width) || contentWidth(rules.closest('[data-scale]'));
    const colW = Math.max(40, (width - (cols - 1) * 18) / cols);
    const lines = Math.ceil(len(rules) * 6.5 / colW);
    return Math.ceil(lines / cols) * 17;
}
function contentWidth(scaled: Element | null): number {
    const head = scaled?.querySelector('[data-head]');
    return Math.max(178, Math.min(284, 120 + len(head) * 4));
}
function isWide(scaled: Element | null): boolean {
    return Boolean(scaled?.parentElement?.hasAttribute('data-wide'));
}
function leftHeight(scaled: Element | null): number {
    return 30 + Math.round(len(scaled?.querySelector('[data-left]')) * 0.6);
}
function bodyHeight(scaled: Element | null): number {
    const rules = scaled?.querySelector<HTMLElement>('[data-rules]');
    const left = leftHeight(scaled);
    if (isWide(scaled)) return Math.max(left, rules ? rulesHeight(rules) : 0) + 17;
    return left + (rules ? rulesHeight(rules) + 10 : 0) + 17;
}
function scaledWidth(scaled: Element | null): number {
    if (isWide(scaled)) {
        const rules = scaled?.querySelector<HTMLElement>('[data-rules]');
        return 20 + 284 + 18 + (parseFloat(rules?.style.width ?? '') || 296);
    }
    return contentWidth(scaled) + 20;
}
function scaledHeight(scaled: Element | null): number {
    const last = scaled?.lastElementChild;
    const foot = last && !last.hasAttribute('data-body') ? 20 : 0;
    return 40 + bodyHeight(scaled) + foot;
}

const LAYOUT: Record<string, PropertyDescriptor> = {
    offsetWidth: {
        get(this: HTMLElement) {
            if (isCard(this)) return Math.round(scaledWidth(this.firstElementChild) * zoomOf(this.firstElementChild)) + 2;
            if (this.hasAttribute('data-scale')) return scaledWidth(this);
            return 0;
        }
    },
    offsetHeight: {
        get(this: HTMLElement) {
            if (isCard(this)) {
                const natural = Math.round(scaledHeight(this.firstElementChild) * zoomOf(this.firstElementChild)) + 2;
                const max = parseFloat(this.style.maxHeight);
                return max > 0 ? Math.min(natural, max) : natural;
            }
            if (this.hasAttribute('data-scale')) return scaledHeight(this);
            if (this.hasAttribute('data-body')) return bodyHeight(this.closest('[data-scale]'));
            if (this.hasAttribute('data-rules')) return rulesHeight(this);
            return 0;
        }
    },
    getBoundingClientRect: {
        value(this: HTMLElement) {
            const own = current?.webkitZoom ?? false;
            const rect = (left: number, top: number, width: number, height: number) =>
                ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() { return this; } });
            if (this.hasAttribute('data-scale')) {
                const zoom = zoomOf(this);
                return rect(0, 0, scaledWidth(this) * (own ? 1 : zoom), scaledHeight(this) * (own ? 1 : zoom));
            }
            if (this.hasAttribute('data-track')) {
                const scaled = this.closest('[data-scale]');
                const card = scaled?.parentElement as HTMLElement | undefined;
                const zoom = zoomOf(scaled ?? null);
                const left = (parseFloat(card?.style.left ?? '') || 0) + 1 + 10 * zoom + (current?.trackOffset ?? 0);
                const width = (scaledWidth(scaled ?? null) - 20) * zoom;
                return own ? rect(left / zoom, 0, width / zoom, 10) : rect(left, 0, width, 10 * zoom);
            }
            return rect(0, 0, 0, 0);
        }
    }
};
const saved: Array<[string, PropertyDescriptor | undefined]> = [];
let savedClient: Array<[string, PropertyDescriptor | undefined]> = [];
const view = { width: 0, height: 0 };

beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    for (const [name, descriptor] of Object.entries(LAYOUT)) {
        saved.push([name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)]);
        Object.defineProperty(HTMLElement.prototype, name, { configurable: true, ...descriptor });
    }
    const root = document.documentElement;
    savedClient = ['clientWidth', 'clientHeight'].map((n) => [n, Object.getOwnPropertyDescriptor(root, n)]);
    Object.defineProperty(root, 'clientWidth', { configurable: true, get: () => view.width });
    Object.defineProperty(root, 'clientHeight', { configurable: true, get: () => view.height });
});
afterAll(() => {
    vi.useRealTimers();
    for (const [name, descriptor] of saved) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
        else delete (HTMLElement.prototype as Any)[name];
    }
    for (const [name, descriptor] of savedClient) {
        if (descriptor) Object.defineProperty(document.documentElement, name, descriptor);
        else delete (document.documentElement as Any)[name];
    }
});

// ── Fixtures ────────────────────────────────────────────────────────────────────────────────────

const CLASS_COLORS = Object.values(theme.chips.weaponClass);
const DAMAGE_COLORS = Object.values(theme.chips.damageType);
const LABELS = ['Arc', 'Armor', 'Output', 'OB', 'Power', 'Fire control', 'Damage', 'Range', 'Intercept', ' - Mode A', ' - sub item', 'Rate of fire', 'A very long label that wraps over the column'];
const VALUES: unknown[] = [0, 5, -3, '−2', '24-60', '6-11<br>8', '<b>Bold</b> text', 'plain words', '1d10+4', '12345678901234567', '1234567890123456', '123456789012345', null, undefined, '', 'x'.repeat(40), 'Special', 7.5];
const FCS: unknown[] = ['5/3/-', '-20/10/0', '1 / 2 / 3', '-/-/-', 'x/y', '4/5', '<b>a</b>/2/3', 7, '-5/-5/-5', '//', '-a/- 4/+3', '-x/-/-'];
const CRIT_TEXTS = ['Output reduced by 2', 'Damaged fire control', 'Range penalty increased', 'Cannot fire', 'ForcedOfflineOneTurn'];

interface Fixture {
    name: string;
    id: unknown;
    chips: Any[] | undefined;
    rules: unknown;
    footer: unknown;
    closeEvent: string | undefined;
    pieces: Any[];
    boundingBox: Any;
    avoidBox: Any;
    subject: Any;
}

function pieces(R: Rand): Any[] {
    const out: Any[] = [];
    if (R.chance(0.1)) return [{ kind: 'note', text: 'No details known, scan with OEW to identify.' }];
    if (R.chance(0.8)) {
        const max = R.pick([0, 1, 2, 6, 12, 20, 36, 60, 61, 80, 119, 120, 121, 150, R.int(1, 130)]);
        out.push({ kind: 'structure', remaining: R.pick([max, 0, -2, max + 3, R.int(0, max)]), max, crit: R.chance(0.3) });
    }
    if (R.chance(0.8)) {
        out.push({ kind: 'cells', cells: generate(R.int(1, 4), (i) => ({ label: R.pick(LABELS) + i, value: R.pick(VALUES), crit: R.pick([true, false, undefined]) })) });
    }
    if (R.chance(0.4)) {
        out.push({ kind: 'crits', lines: generate(R.int(1, 4), (i) => ({ key: 'Crit' + i, count: R.pick([1, 1, 2, 3]), text: R.pick(CRIT_TEXTS), until: R.pick(['', '(until end of turn 4)', '(until end of turn 3+)', undefined]) })) });
    }
    if (R.chance(0.4)) {
        out.push({
            kind: 'called', title: R.pick(['Called shot, approx. to hit', 'Called shot target']),
            rows: generate(R.int(1, 4), () => R.pick([
                { label: R.pick(NAMES), pct: R.pick([0, 35, 100, '40', null]) },
                { label: R.pick(NAMES), note: R.pick(['Not in Arc', 'Not in Range', 'Cannot Called Shot', '']) },
                { label: R.pick(NAMES) + ' (ID 3) on Ship' }
            ]))
        });
    }
    if (R.chance(0.3)) {
        out.push({ kind: 'officers', gold: R.chance(0.5), lines: generate(R.int(1, 3), () => ({ out: R.chance(0.3), label: R.pick(['Gunnery', 'Engineering', 'Jump']), text: R.pick(['+1 to hit', 'Out of action', 'within 5 hexes']) })) });
    }
    if (R.chance(0.85)) {
        out.push({
            kind: 'profile', rows: generate(R.int(1, 9), () => {
                const label = R.pick(LABELS);
                const roll = R.next();
                if (roll < 0.15) return { label, fc: R.pick(FCS) };
                if (roll < 0.3) return { label, modes: generate(R.int(1, 4), (i) => ({ name: R.pick(['Normal', 'Piercing', 'Raking', 'Sustained']) + i, active: R.chance(0.4) })) };
                return { label, value: R.pick(VALUES), big: R.pick([true, false, undefined]), crit: R.pick([true, false, undefined]), aux: R.pick([undefined, '', '(per turn)', 'x2']) };
            })
        });
    }
    return out;
}

function box(R: Rand, w: number, h: number): Any {
    const left = R.int(-20, w), top = R.int(-20, h);
    const width = R.int(0, 400), height = R.int(0, 300);
    return { left, top, right: left + width, bottom: top + height, width, height };
}

function fixture(R: Rand, w: number, h: number): Fixture {
    const longRules = () => generate(R.pick([R.int(1, 40), R.int(30, 90)]), () => R.pick(SPECIALS)).join(R.pick(['<br>', '<br/>', '<br>']));
    return {
        name: R.pick(NAMES),
        id: R.pick([undefined, null, '', 0, 4, '12', 107]),
        chips: R.chance(0.2) ? R.pick([undefined, []]) : generate(R.int(1, 5), (i) => R.pick([
            { kind: 'class', label: 'Laser' + i, color: R.pick(CLASS_COLORS) },
            { kind: 'class', label: 'Unlisted' + i },
            { kind: 'damage', label: 'Raking' + i, color: R.pick(DAMAGE_COLORS) },
            { kind: 'flag', label: 'Uninterceptable' + i }
        ])),
        rules: R.pick([null, undefined, '', R.pick(SPECIALS), longRules(), longRules(), longRules()]),
        footer: R.pick([null, undefined, '', 'Resolution priority 5 (ship/fighter)']),
        closeEvent: R.pick([undefined, 'SystemMouseOut', 'StructureMouseOut']),
        pieces: pieces(R),
        boundingBox: box(R, w, h),
        avoidBox: R.chance(0.3) ? R.pick([null, undefined]) : box(R, w, h),
        subject: { name: R.pick(['laser', 'ammoMagazine', 'structure', 'particleCannon']), id: R.int(1, 30) }
    };
}

/** The card with the module's own pieces as children. */
function makeWrap(M: Any) {
    const h = React.createElement;
    const piece = (p: Any, i: number): React.ReactNode => {
        switch (p.kind) {
            case 'note': return h(M.CardNote, { key: i }, p.text);
            case 'structure': return h(M.Structure, { key: i, remaining: p.remaining, max: p.max, crit: p.crit });
            case 'cells': return h(M.Cells, { key: i, cells: p.cells });
            case 'crits': return h(M.Criticals, { key: i, lines: p.lines });
            case 'called': return h(M.CalledShot, { key: i, title: p.title, rows: p.rows });
            case 'officers': return h('div', { key: i },
                h(M.SectionLabel, { $gold: p.gold }, 'Officers'),
                ...p.lines.map((l: Any, j: number) => h(M.OfficerLine, { key: j, $out: l.out }, h(M.OfficerLabel, null, l.label + ': '), h(M.Lab, null, l.text))));
            case 'profile': return h(M.Profile, { key: i, rows: p.rows });
            default: return null;
        }
    };
    return function Wrap(props: Any) {
        const { fixture: f, ...rest } = props;
        // after every render: the card's own didMount/didUpdate (syncPinned) has run by now
        React.useEffect(() => { log('rendered', pinned()); });
        return h(M.default, { ...rest, subject: f.subject, name: f.name, id: f.id, chips: f.chips, rules: f.rules, footer: f.footer, closeEvent: f.closeEvent, boundingBox: f.boundingBox, avoidBox: f.avoidBox }, ...f.pieces.map(piece));
    };
}
const TsWrap = makeWrap(T);

// ── Steps ───────────────────────────────────────────────────────────────────────────────────────

const pinned = () => Boolean(T.isCardPinned());
const log = (...entry: unknown[]) => current?.tools.log.push(entry);

/** What the DOM snapshot can't see: expandos jsdom keeps off the style attribute, and the module's pinned card. */
const probe: Step = {
    label: 'probe',
    run(container) {
        const card = container.firstElementChild as HTMLElement | null;
        const scaled = card?.firstElementChild as HTMLElement | null;
        const rules = card?.querySelector<HTMLElement>('[data-rules]');
        log('probe', {
            zoom: (scaled?.style as Any)?.zoom, wide: card?.hasAttribute('data-wide'), maxHeight: card?.style.maxHeight,
            left: card?.style.left, top: card?.style.top, rulesWidth: rules?.style.width, columns: (rules?.style as Any)?.columnCount
        }, pinned());
    }
};
const key = (type: string, k: string): Step => ({ label: `${type} ${k}`, run: () => window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true })) });
const STEPS: Step[] = [
    key('keydown', 'Shift'), key('keyup', 'Shift'), key('keydown', 'a'), key('keyup', 'a'),
    { label: 'mouseover shift', run: () => document.body.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, shiftKey: true })) },
    { label: 'mouseover', run: () => document.body.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, shiftKey: false })) },
    { label: 'blur', run: () => window.dispatchEvent(new Event('blur')) },
    { label: 'pointerdown outside', run: () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })) },
    {
        label: 'pointerdown inside', run: (container) => {
            const inner = container.querySelector('[data-body]') ?? container.firstElementChild;
            inner?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        }
    }
];

interface World { w: number; h: number; dpr: unknown; zoomSupport: 'yes' | 'no' | 'absent' | 'nosupports'; touch: unknown; shift: boolean; relay: boolean; innerW: number; innerH: number; cardSize?: unknown }

function globalsFor(tools: WorldTools, world: World): Record<string, unknown> {
    const css = world.zoomSupport === 'absent' ? undefined
        : world.zoomSupport === 'nosupports' ? {}
            : { supports: (prop: string, value: string) => world.zoomSupport === 'yes' && prop === 'zoom' && value === '0.5' };
    return {
        CSS: css,
        devicePixelRatio: world.dpr,
        innerWidth: world.innerW,
        innerHeight: world.innerH,
        lastTouchActiveTime: world.touch,
        getComputedStyle: (el: Element) => (el.hasAttribute('data-body') ? { paddingTop: '8px', paddingBottom: '9px' } : { paddingTop: '0px', paddingBottom: '0px' }),
        uiEvents: world.relay ? { relay: tools.spy('uiEvents.relay') } : undefined,
        //The OPTIONS tab's "System tooltip size" (upstream 2026-12-02): absent, a number, junk, or a throwing get.
        gameOptions: world.cardSize === undefined ? undefined
            : { get: (key: string) => { if (world.cardSize === 'throw') throw new Error('no ' + key); return key === 'systemCardSize' ? world.cardSize : true; } }
    };
}

function scenario(seed: number) {
    const R = createRandom(seed);
    const world: World = {
        w: R.pick([0, 320, 640, 900, 1280, 1920, R.int(200, 2200)]),
        h: R.pick([0, 240, 360, 500, 800, 1080, R.int(150, 1300)]),
        dpr: R.pick([undefined, 0, 1, 1.1, 1.25, 1.5, 2, 3]),
        zoomSupport: R.pick(['yes', 'yes', 'yes', 'no', 'absent', 'nosupports'] as const),
        touch: R.pick([undefined, undefined, undefined, undefined, 0, NOW - 200, NOW - 1499, NOW - 1500, NOW - 5000]),
        shift: R.chance(0.25),
        relay: R.chance(0.85),
        innerW: R.pick([800, 1366, 1600]),
        innerH: R.pick([600, 768, 900])
    };
    const webkitZoom = R.chance(0.25);
    const trackOffset = R.pick([0, 0.37, 0.5, 0.81]);
    const first = fixture(R, world.w || world.innerW, world.h || world.innerH);
    const sameSubject = R.chance(0.5);
    const second = fixture(R, world.w || world.innerW, world.h || world.innerH);
    if (sameSubject) second.subject = first.subject;
    const touchAfter = R.pick([undefined, NOW - 100, NOW - 9000]);
    world.cardSize = R.pick([undefined, undefined, 100, 80, 115, 150, 0, 'abc', '120', 'throw']);
    const steps: Step[] = [probe];
    for (let i = 0, n = R.int(2, 7); i < n; i++) steps.push(R.pick(STEPS), probe);
    return {
        label: `seed ${seed}`,
        setup: (tools: WorldTools) => {
            current = { tools, webkitZoom, trackOffset };
            view.width = world.w;
            view.height = world.h;
            window.dispatchEvent(new KeyboardEvent(world.shift ? 'keydown' : 'keyup', { key: 'Shift' }));
            return { props: { fixture: first }, globals: globalsFor(tools, world) };
        },
        steps,
        rerender: () => {
            (window as Any).lastTouchActiveTime = touchAfter;
            return { fixture: second };
        }
    };
}

// ── Tests ───────────────────────────────────────────────────────────────────────────────────────

describe('system/SystemCard', () => {
    it('export names (recorded)', async () => {
        await expectRecorded(Object.keys(T).sort(), 'reactSystemCard.exports');
        expect(SPECIALS.length).toBeGreaterThan(1000);
        expect(NAMES.length).toBeGreaterThan(300);
    });

    it('minusSign and rangeDash (recorded)', async () => {
        const R = createRandom(77);
        const inputs: unknown[] = ['-5', '-x', '5', '24-60', '1-2-3', 'a-b', '-1-2', -3, 0, null, undefined, '', ...generate(300, () => R.pick(VALUES))];
        await expectRecordedForAll('reactSystemCard.minusSign', inputs, (x) => [x, T.minusSign(x)], inputs.length);
        await expectRecordedForAll('reactSystemCard.rangeDash', inputs, (x) => [x, T.rangeDash(x)], inputs.length);
    });

    it('renders, lays out, snaps and closes (seeded cards, recorded)', async () => {
        const SEEDS = 400;
        const runs: ComponentRun[] = [];
        await expectRecordedForAll('reactSystemCard.seeds', Array.from({ length: SEEDS }, (_, i) => i + 1), (seed) => {
            const run = runComponent(TsWrap, scenario(seed));
            runs.push(run);
            expect(pinned(), `seed ${seed}: pinned after unmount`).toBe(false);
            return { errors: run.errors, calls: run.calls, snapshots: run.snapshots.map((x) => ({ label: x.label, dom: x.dom ?? null })) };
        }, SHOWN);
        // guards against a vacuous run
        const text = runs.map((r) => r.snapshots.map((s) => snapshotText(s.dom)).join('|'));
        const probes = runs.flatMap((r) => r.calls.filter((c) => c[0] === 'probe')) as Any[];
        const count = (f: (s: string) => boolean) => text.filter(f).length;
        expect(count((t) => t.includes('hold Shift for all'))).toBeGreaterThan(40);
        expect(count((t) => t.includes('Tap outside to close'))).toBeGreaterThan(40);
        expect(count((t) => t.includes('Special rules'))).toBeGreaterThan(100);
        expect(probes.filter((p) => p[1].wide).length).toBeGreaterThan(30);
        expect(probes.filter((p) => p[1].columns && Number(p[1].columns) >= 2).length).toBeGreaterThan(60);
        expect(probes.filter((p) => Number(p[1].columns) >= 3).length).toBeGreaterThan(15);
        expect(probes.filter((p) => p[1].maxHeight).length).toBeGreaterThan(30);
        expect(probes.filter((p) => p[1].zoom === '0.75').length).toBeGreaterThan(100);
        expect(probes.filter((p) => p[2] === true).length).toBeGreaterThan(30);
        expect(runs.filter((r) => r.calls.some((c) => c[1] === 'uiEvents.relay')).length).toBeGreaterThan(15);
        const doms = JSON.stringify(runs.map((r) => r.snapshots.map((s) => s.dom)));
        expect((doms.match(/position: absolute; top: 0px; left:/g) ?? []).length).toBeGreaterThan(500);
        expect(runs.filter((r) => r.errors.length > 0).length).toBeLessThan(5);
    }, 90_000); // ~9 s alone, ~21 s under the full suite's load (the snapshot re-reads every injected style)
});
