/**
 * Three small game-page files against recorded results (data/recorded/pageMisc.<part>.*.json: every seed as a digest,
 * the first seed's log written out):
 *  - client/UI/replayUI.js: the ReplayUI constructor (replay controls in #topcontainer) - recorded from the TS replay
 *    bar (redesigned, 940ad289d); never verified against legacy (the whole #replayUI markup differs);
 *  - client/UI/moveTooltip.js: the moveTooltipHTML global and its ready handler (hover / mousemove tooltip on
 *    .movement-icon, "Stop Pivoting" / "Stop Rolling" while the active pivot / roll icons are visible);
 *  - client/windowevents.js: getWindowDimensions, fvGetNavigationType, fvRefreshAfterRestore, its ready handler
 *    (commit / cancel buttons) and the window "pageshow" listener.
 *
 * The moveTooltip and windowevents recordings were recorded while still compared with the legacy client, so they hold
 * what legacy answered.
 *
 * The TS files are published onto the real jsdom window by loadPortedFiles, with the page's real jQuery and jsdom
 * DOM, rebuilt per run from the seed. gamedata, webglScene and
 * ajaxInterface are logging recorders (support/recorder) built per run from the same answers; the replay
 * callbacks and commit / cancel handlers log their name, `this` and the event type. `:visible` and offset() are
 * driven by getClientRects / getBoundingClientRect stubs on the shared elements; `performance` is a seeded stub
 * (navigation entries, the old navigation fallback, throwing, absent), installed around each step only.
 *
 * After each step: the result or thrown error, defaultPrevented where an event was dispatched, the body HTML
 * (inline styles included), the call log, and (replay) the instances' own fields.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';
import { ABSENT, captureListenerErrors, flush, tsPageWorld, type PageWorld } from './support/pageWorlds';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;

let log: unknown[] = [];
const note = (name: string, args: unknown[]) => { log.push([name, summarise(args)]); };
const describeThis = (t: Any) => (t && t.nodeType ? `<${t.nodeName.toLowerCase()}#${t.id}.${t.className}>` : t && t.__replay ? `replay#${t.__replay}` : typeof t);

interface Run { log: unknown[]; shape: unknown }
const SEEDS = Array.from({ length: 30 }, (_, i) => 7 + i * 61);
/** How many of each part's first-seed log entries are written out (the rest: a digest). */
const FIRST_SHOWN = { replay: 1000, tooltip: 1000, windowEvents: 1000 };

async function withWorld(file: string, globals: Record<string, unknown>, tsClear: string[],
    body: (world: PageWorld) => Promise<unknown>): Promise<unknown> {
    const stopErrors = captureListenerErrors(note);
    let world: PageWorld | undefined;
    try {
        world = tsPageWorld();
        for (const k of tsClear) world.set(k, ABSENT);
        for (const [k, v] of Object.entries(globals)) world.set(k, v);
        loadPortedFiles([file], window);
        return await body(world);
    } finally {
        stopErrors();
        world?.restore();
    }
}

const fnShape = (f: Any) => (typeof f === 'function' ? { name: f.name, length: f.length } : typeof f);

/* ───────────────────────────── replayUI ───────────────────────────── */
// Recorded from the TS replay bar (redesigned, 940ad289d); never verified against legacy.

const CALLBACKS = ['playPause', 'back', 'slower', 'faster', 'turnForward', 'turnBack', 'endReplay', 'toFiringPhase', 'toMovementPhase'];
const BUTTONS = ['activateReplay', 'deactivateReplay', 'toMovement', 'toFiring', 'turnBack', 'back', 'slower', 'faster', 'playPause', 'turnForward'];

async function runReplay(seed: number): Promise<Run> {
    log = [];
    const R = createRandom(seed);
    const hasTop = !R.chance(0.1);
    document.body.innerHTML = hasTop ? '<div id="topcontainer"><span id="topOther">x</span></div>' : '<div id="elsewhere"></div>';
    const rec = createRecorder(log, {});
    const globals = { gamedata: rec('gamedata'), webglScene: rec('webglScene') };
    let shape: unknown;
    await withWorld('client/UI/replayUI.js', globals, ['ReplayUI'], async (world) => {
        const RU = world.g.ReplayUI;
        const probe = new RU();
        shape = { ctor: fnShape(RU), proto: forInKeys(RU.prototype), protoFns: Object.keys(RU.prototype).map((k) => fnShape(RU.prototype[k])),
            inst: forInKeys(probe), plain: toPlain(probe) };
        const instances: Any[] = [];
        const instSnap = () => instances.map((x) => ({
            replayActive: x.replayActive, element: x.element === null ? null : (x.element && x.element.jquery ? Array.from(x.element as ArrayLike<Element>).map((e) => e.id) : typeof x.element),
            fns: CALLBACKS.map((k) => (typeof x[k] === 'function' ? x[k].name || 'anon' : typeof x[k]))
        }));
        const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), document.body.innerHTML, instSnap()]); };
        const make = () => {
            const active = R.pick<Any>([true, false, undefined, 0, 1, 'yes', null]);
            const mode = R.pick(['none', 'empty', 'all', 'some', 'some']);
            let cbs: Any;
            if (mode === 'empty') cbs = {};
            else if (mode !== 'none') {
                cbs = {};
                for (const k of CALLBACKS) {
                    if (mode === 'all' || R.chance(0.5)) {
                        cbs[k] = ({ [k]: function (this: Any, e: Any) { note('cb.' + k, [describeThis(this), e && e.type]); return R ? 'r' : undefined; } })[k];
                    }
                }
                if (R.chance(0.1)) cbs.back = 0;
            }
            step(['new', String(active), mode], () => {
                const x = mode === 'none' && R.chance(0.3) ? new RU(active) : new RU(active, cbs);
                Object.defineProperty(x, '__replay', { value: instances.length + 1, enumerable: false });
                instances.push(x);
                return forInKeys(x);
            });
        };
        make();
        const n = R.int(30, 50);
        for (let i = 0; i < n; i++) {
            const kind2 = R.pick(['new', 'activate', 'activate', 'deactivate', 'click', 'click', 'click', 'click', 'method', 'method', 'method', 'env']);
            const x = instances.length ? R.pick(instances) : null;
            if (kind2 === 'new' || !x) { make(); continue; }
            const id = x.__replay;
            if (kind2 === 'activate') step(['activate', id], () => x.activate() === x);
            else if (kind2 === 'deactivate') step(['deactivate', id], () => x.deactivate() === x);
            else if (kind2 === 'click') {
                const b = R.pick(BUTTONS);
                step(['click', b], () => {
                    const els = Array.from(document.querySelectorAll(`#${b}`));
                    return els.length ? (els[R.int(0, els.length - 1)] as HTMLElement).click() : 'none';
                });
            } else if (kind2 === 'method') {
                const m = R.pick(['startReplay', 'startLoading', 'stopLoading', 'setTurn', 'setTurn', 'setTransportState', 'setTransportState', 'setTransportState', 'setSpeed', 'setSpeed']);
                const arg = m === 'setTurn' ? R.pick<Any>([1, 7, '3', undefined, '<b>5</b>', 0])
                    : m === 'setTransportState' ? R.pick<Any>(['forward', 'rewind', 'paused', undefined, 'Forward', 'rewind'])
                        : m === 'setSpeed' ? R.pick<Any>([1, 2, 0.5, '1', 1.0, 4, -1, undefined]) : undefined;
                step(['method', id, m, String(arg)], () => x[m](arg));
            } else {
                const what = R.pick(['topToggle', 'element']);
                if (what === 'topToggle') {
                    const top = document.getElementById('topcontainer');
                    if (top) top.id = 'topcontainerOff'; else { const off = document.getElementById('topcontainerOff'); if (off) off.id = 'topcontainer'; }
                } else x.element = R.pick<Any>([null, $('#topcontainer'), $('body')]);
                step(['env', what], () => 'ok');
            }
        }
    });
    return { log, shape };
}

/* ───────────────────────────── moveTooltip ───────────────────────────── */

const ICONS = [['pivotleft', 'Pivot left'], ['pivotright', 'Pivot right'], ['roll', 'Roll'], ['accel', 'Accelerate'], ['plain', null], ['num', '5'], ['pivotLeftDup', 'Pivot']] as const;
const ACTIVE = ['pivotLeftActive', 'pivotRightActive', 'rollActive'];

async function runTooltip(seed: number): Promise<Run> {
    log = [];
    const R = createRandom(seed);
    const icons = ICONS.filter(() => !R.chance(0.1));
    const actives = ACTIVE.filter(() => !R.chance(0.15));
    document.body.innerHTML = `<div id="moveIcons">${icons.map(([id, t]) => `<div class="movement-icon" id="${id}"${t === null ? '' : ` data-movement-type="${t}"`}><span id="${id}Inner"></span></div>`).join('')}</div>`
        + actives.map((id) => `<div id="${id}"></div>`).join('') + '<div id="outside"></div>';
    const visible: Record<string, boolean> = {};
    const pos: Record<string, { top: number; left: number; shown: boolean }> = {};
    for (const id of actives) {
        visible[id] = R.chance(0.4);
        (document.getElementById(id) as Any).getClientRects = () => (visible[id] ? [{}] : []);
    }
    for (const [id] of icons) {
        pos[id] = { top: R.int(0, 900), left: R.int(0, 1500), shown: !R.chance(0.1) };
        const el: Any = document.getElementById(id);
        el.getClientRects = () => (pos[id]!.shown ? [{}] : []);
        el.getBoundingClientRect = () => ({ top: pos[id]!.top, left: pos[id]!.left, width: 20, height: 20, right: pos[id]!.left + 20, bottom: pos[id]!.top + 20 });
    }
    const altHtml = R.chance(0.2);
    const savedFx = $.fx.off;
    $.fx.off = true;
    let shape: unknown;
    try {
        await withWorld('client/UI/moveTooltip.js', {}, ['moveTooltipHTML'], async (world) => {
            shape = { html: world.g.moveTooltipHTML };
            if (altHtml) world.set('moveTooltipHTML', '<div id="movetooltip" class="alt"><b class="movementType">?</b><i>extra</i></div>');
            await flush();
            log.push(['ready', document.body.innerHTML]);
            // An icon added after DOM ready is never bound.
            if (R.chance(0.5)) $('#moveIcons').append('<div class="movement-icon" id="late" data-movement-type="Late"></div>');
            const n = R.int(30, 50);
            for (let i = 0; i < n; i++) {
                const k = R.pick(['enter', 'enter', 'enter', 'leave', 'leave', 'move', 'move', 'toggle', 'toggle', 'shift']);
                let label: unknown[] = [k];
                let res: Any;
                const ids = [...icons.map((x) => x[0] as string), 'late', 'outside'];
                if (k === 'enter' || k === 'leave') {
                    const id = R.pick(ids);
                    const target = R.chance(0.2) ? document.getElementById(`${id}Inner`) ?? document.getElementById(id) : document.getElementById(id);
                    label = [k, id, target?.id];
                    res = outcome(() => target ? target.dispatchEvent(new MouseEvent(k === 'enter' ? 'mouseover' : 'mouseout', { bubbles: true, cancelable: true, relatedTarget: document.getElementById('outside') })) : 'none');
                } else if (k === 'move') {
                    const id = R.pick(ids);
                    const x = R.int(0, 1600); const y = R.int(-20, 900);
                    label = [k, id, x, y];
                    res = outcome(() => document.getElementById(id)?.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x, clientY: y })));
                } else if (k === 'toggle') {
                    const id = R.pick(ACTIVE);
                    visible[id] = !visible[id];
                    label = [k, id, visible[id]];
                    res = 'ok';
                } else {
                    const id = R.pick(icons.map((x) => x[0] as string));
                    if (id) { pos[id] = { top: R.int(-50, 900), left: R.int(0, 1500), shown: R.chance(0.85) }; label = [k, id, pos[id]]; }
                    res = 'ok';
                }
                // $.fx.off: fadeIn on the (already visible) tooltip finishes synchronously, nothing to wait for.
                log.push(['step', label, res, document.body.innerHTML]);
            }
        });
    } finally {
        $.fx.off = savedFx;
    }
    return { log, shape };
}

/* ───────────────────────────── windowevents ───────────────────────────── */

type PerfMode = 'navigate' | 'reload' | 'back_forward' | 'prerender' | 'empty2' | 'empty0' | 'throws2' | 'throws1' | 'nullEntries' | 'noApi' | 'noApiNav2' | 'bare';
const PERF_MODES: PerfMode[] = ['navigate', 'reload', 'back_forward', 'back_forward', 'prerender', 'empty2', 'empty0', 'throws2', 'throws1', 'nullEntries', 'noApi', 'noApiNav2', 'bare'];

function perfStub(mode: PerfMode): Any {
    const nav = (type: number) => ({ type, TYPE_BACK_FORWARD: 2 });
    const entries = (list: unknown) => function getEntriesByType(t: string) { note('performance.getEntriesByType', [t]); return list; };
    switch (mode) {
        case 'empty2': return { getEntriesByType: entries([]), navigation: nav(2) };
        case 'empty0': return { getEntriesByType: entries([]), navigation: nav(0) };
        case 'throws2': return { getEntriesByType() { throw new Error('nope'); }, navigation: nav(2) };
        case 'throws1': return { getEntriesByType() { throw new Error('nope'); }, navigation: nav(1) };
        case 'nullEntries': return { getEntriesByType: entries(null) };
        case 'noApi': return {};
        case 'noApiNav2': return { navigation: nav(2) };
        case 'bare': return { getEntriesByType: entries([{ name: 'x' }]) };
        default: return { getEntriesByType: entries([{ type: mode }, { type: 'navigate' }]), navigation: nav(0) };
    }
}

async function runWindowEvents(seed: number): Promise<Run> {
    log = [];
    const R = createRandom(seed);
    const commits = R.int(0, 2); const cancels = R.int(0, 2);
    document.body.innerHTML = `${'<button class="committurn">Commit</button>'.repeat(commits)}${'<span class="cancelturn">Cancel</span>'.repeat(cancels)}<div id="other"></div>`;
    const answers: Record<string, unknown> = {
        'gamedata.waiting': R.pick<Any>([true, false]),
        'gamedata.onCommitClicked': function onCommitClicked(this: Any, e: Any) { note('commit', [describeThis(this), e.type]); },
        'gamedata.onCancelClicked': function onCancelClicked(this: Any, e: Any) { note('cancel', [describeThis(this), e.type]); }
    };
    const rec = createRecorder(log, answers);
    const gamedata = rec('gamedata');
    const ajax = rec('ajaxInterface');
    const tsListeners: [string, Any][] = [];
    const realAdd = window.addEventListener.bind(window);
    const globals: Record<string, unknown> = { gamedata, ajaxInterface: ajax, innerWidth: 1280, innerHeight: 720 };
    let shape: unknown;
    try {
        await withWorld('client/windowevents.js',
            { ...globals, addEventListener: function addEventListener(t: string, f: Any, o: Any) { tsListeners.push([t, f]); realAdd(t, f, o); } },
            ['getWindowDimensions', 'fvGetNavigationType', 'fvRefreshAfterRestore'], async (world) => {
                const g = world.g;
                shape = ['getWindowDimensions', 'fvGetNavigationType', 'fvRefreshAfterRestore'].map((k) => fnShape(g[k]));
                world.set('addEventListener', ABSENT);
                await flush();
                log.push(['ready']);
                const tsPerf = Object.getOwnPropertyDescriptor(globalThis, 'performance');
                const withPerf = (mode: PerfMode, fn: () => unknown) => {
                    const stub = perfStub(mode);
                    Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: stub });
                    try { return fn(); } finally { delete (globalThis as Any).performance; if (tsPerf) Object.defineProperty(globalThis, 'performance', tsPerf); }
                };
                const n = R.int(35, 55);
                for (let i = 0; i < n; i++) {
                    const k = R.pick(['click', 'click', 'dims', 'nav', 'nav', 'refresh', 'refresh', 'pageshow', 'pageshow', 'pageshow', 'env', 'env']);
                    const mode = R.pick(PERF_MODES);
                    let label: unknown[] = [k, mode];
                    let res: Any;
                    if (k === 'click') {
                        const els = Array.from(document.querySelectorAll('.committurn, .cancelturn, #other')) as HTMLElement[];
                        const el = R.pick(els);
                        label = [k, el.className || el.id];
                        res = outcome(() => el.click());
                    } else if (k === 'dims') {
                        // Without gamedata it throws (the legacy client threw a ReferenceError, the TS a TypeError); the page always has it.
                        res = g.gamedata === undefined ? "skipped" : outcome(() => g.getWindowDimensions());
                    } else if (k === 'nav') {
                        res = withPerf(mode, () => outcome(() => g.fvGetNavigationType()));
                    } else if (k === 'refresh') {
                        res = withPerf(mode, () => outcome(() => g.fvRefreshAfterRestore()));
                    } else if (k === 'pageshow') {
                        const persisted = R.chance(0.4);
                        label = [k, mode, persisted];
                        res = withPerf(mode, () => outcome(() => {
                            const ev = new PageTransitionEvent('pageshow', { persisted });
                            return window.dispatchEvent(ev);
                        }));
                    } else {
                        const what = R.pick(['waitingTrue', 'waitingFalse', 'waitingOdd', 'noAjax', 'ajax', 'noGamedata', 'gamedata', 'size']);
                        if (what === 'waitingTrue') answers['gamedata.waiting'] = true;
                        else if (what === 'waitingFalse') answers['gamedata.waiting'] = false;
                        else if (what === 'waitingOdd') answers['gamedata.waiting'] = R.pick<Any>([0, 1, '', 'yes', undefined]);
                        else if (what === 'noAjax') world.set('ajaxInterface', ABSENT);
                        else if (what === 'ajax') world.set('ajaxInterface', ajax);
                        else if (what === 'noGamedata') world.set('gamedata', ABSENT);
                        else if (what === 'gamedata') world.set('gamedata', gamedata);
                        else { world.set('innerWidth', R.int(0, 3000)); world.set('innerHeight', R.int(0, 2000)); }
                        label = [k, what];
                        res = 'ok';
                    }
                    log.push(['step', label, res, document.body.innerHTML]);
                }
            });
    } finally {
        for (const [t, f] of tsListeners) window.removeEventListener(t, f);
    }
    return { log, shape };
}

/* ───────────────────────────── tests ───────────────────────────── */

/** [title, run, recording part, how many of the first seed's log entries are written out] */
const FILES = [
    // ReplayUI: recorded from the TS replay bar (redesigned, 940ad289d); never verified against legacy
    ['client/UI/replayUI.js (ReplayUI)', runReplay, 'replay', FIRST_SHOWN.replay],
    ['client/UI/moveTooltip.js (moveTooltipHTML and its ready handler)', runTooltip, 'tooltip', FIRST_SHOWN.tooltip],
    ['client/windowevents.js (globals, ready handler, pageshow)', runWindowEvents, 'windowEvents', FIRST_SHOWN.windowEvents]
] as const;

for (const [title, run, part, firstShown] of FILES) {
    describe(title, () => {
        it('publishes the shape', async () => {
            const ts = await run(SEEDS[0]!);
            await expectRecorded(ts.shape, `pageMisc.${part}.shape`);
        });
        it('every seed: results, call logs and DOM', { timeout: 30000 }, async () => {
            const runs: Run[] = [];
            for (const seed of SEEDS) runs.push(await run(seed));
            await expectRecordedForAll(`pageMisc.${part}.seeds`, runs, (r) => r.log, 0);
            await expectRecordedForAll(`pageMisc.${part}.firstSeed`, runs[0]!.log, (e) => e, firstShown);
        });
    });
}

const threw = (e: Any) => (e[2] && typeof e[2] === 'object' && 'threw' in e[2]);
const okOf = (e: Any) => (e[2] && typeof e[2] === 'object' && 'ok' in e[2] ? e[2].ok : undefined);

describe('guards: the page-file scenarios reach the branches that matter', () => {
    it('replayUI', { timeout: 30000 }, async () => {
        const all: Any[] = [];
        for (const s of SEEDS) all.push(...(await runReplay(s)).log);
        const steps = all.filter((e) => e[0] === 'step');
        const c: Record<string, number> = {
            steps: steps.length, throws: steps.filter(threw).length,
            cbCalls: all.filter((e) => String(e[0]).startsWith('cb.')).length,
            cbKinds: new Set(all.filter((e) => String(e[0]).startsWith('cb.')).map((e) => e[0])).size,
            replay: all.filter((e) => e[0] === 'call' && e[1] === 'webglScene.receiveGamedata').length,
            active: steps.filter((e) => /id="replayUI" class="active"/.test(e[3])).length,
            inactive: steps.filter((e) => /id="replayUI" class="inactive"/.test(e[3])).length,
            loading: steps.filter((e) => /class="[^"]*loading[^-]/.test(e[3])).length,
            // the TS bar's markup (redesigned, 940ad289d): the buttons have their own classes, before the title
            pausePlay: steps.filter((e) => /id="playPause" class="[^"]*\bactive\b[^"]*" title="Pause"/.test(e[3])).length,
            pauseBack: steps.filter((e) => /id="back" class="[^"]*\bactive\b[^"]*" title="Pause"/.test(e[3])).length,
            speedActive: steps.filter((e) => /speed-control active/.test(e[3])).length,
            turn: steps.filter((e) => /selected-replay"><span class="fv-turnword">Turn <\/span>/.test(e[3])).length
        };
        // eslint-disable-next-line no-console
        if (process.env.PM_GUARDS) console.log('replay', JSON.stringify(c));
        expect.soft(c.steps).toBeGreaterThan(900);
        expect.soft(c.throws).toBeLessThan(c.steps! * 0.05);
        expect.soft(c.cbKinds).toBe(9);
        for (const k of ['cbCalls', 'replay', 'active', 'inactive', 'loading', 'pausePlay', 'pauseBack', 'speedActive', 'turn']) expect.soft(c[k], k).toBeGreaterThanOrEqual(15);
    });

    it('moveTooltip', { timeout: 30000 }, async () => {
        const all: Any[] = [];
        for (const s of SEEDS) all.push(...(await runTooltip(s)).log);
        const steps = all.filter((e) => e[0] === 'step');
        const enters = steps.filter((e) => e[1][0] === 'enter');
        const c: Record<string, number> = {
            steps: steps.length, throws: steps.filter(threw).length,
            stopPivot: enters.filter((e) => e[3].includes('Stop Pivoting')).length,
            stopRoll: enters.filter((e) => e[3].includes('Stop Rolling')).length,
            plainType: enters.filter((e) => /movementType">(Pivot left|Pivot right|Roll|Accelerate)</.test(e[3])).length,
            numType: enters.filter((e) => /movementType">5</.test(e[3])).length,
            positioned: steps.filter((e) => /id="movetooltip"[^>]*style="top: \d+px; left: \d+px/.test(e[3])).length,
            moved: steps.filter((e) => e[1][0] === 'move' && /movetooltip/.test(e[3])).length,
            removed: steps.filter((e) => e[1][0] === 'leave' && !/movetooltip/.test(e[3])).length,
            stacked: steps.filter((e) => (e[3].match(/id="movetooltip"/g) || []).length > 1).length
        };
        // eslint-disable-next-line no-console
        if (process.env.PM_GUARDS) console.log('tooltip', JSON.stringify(c));
        expect.soft(c.steps).toBeGreaterThan(900);
        expect.soft(c.throws).toBe(0);
        for (const k of ['stopPivot', 'stopRoll', 'plainType', 'numType', 'positioned', 'moved', 'removed']) expect.soft(c[k], k).toBeGreaterThanOrEqual(10);
        expect.soft(c.stacked, 'stacked (ts-client-fixes: a mouseenter removes the old tooltip first)').toBe(0);
    });

    it('windowevents', { timeout: 30000 }, async () => {
        const all: Any[] = [];
        for (const s of SEEDS) all.push(...(await runWindowEvents(s)).log);
        const steps = all.filter((e) => e[0] === 'step');
        const of = (k: string) => steps.filter((e) => e[1][0] === k);
        const c: Record<string, number> = {
            steps: steps.length, throws: steps.filter(threw).length, uncaught: all.filter((e) => e[0] === 'uncaught').length,
            commit: all.filter((e) => e[0] === 'commit').length, cancel: all.filter((e) => e[0] === 'cancel').length,
            navBF: of('nav').filter((e) => okOf(e) === 'back_forward').length,
            navOther: of('nav').filter((e) => okOf(e) !== 'back_forward').length,
            stop: all.filter((e) => e[0] === 'call' && e[1] === 'ajaxInterface.stopPolling').length,
            poll: all.filter((e) => e[0] === 'call' && e[1] === 'ajaxInterface.startPollingGamedata').length,
            submiting: all.filter((e) => e[0] === 'set' && e[1] === 'ajaxInterface.submiting').length,
            width: all.filter((e) => e[0] === 'set' && e[1] === 'gamedata.gamewidth').length
        };
        const idx = (i: number) => all[i];
        let showRefresh = 0; let showIgnored = 0;
        all.forEach((e, i) => {
            if (e[0] !== 'step' || e[1][0] !== 'pageshow') return;
            const prev = idx(i - 1);
            if (prev && (prev[0] === 'call' || prev[0] === 'set')) showRefresh++; else showIgnored++;
        });
        c.showRefresh = showRefresh; c.showIgnored = showIgnored;
        // eslint-disable-next-line no-console
        if (process.env.PM_GUARDS) console.log('windowevents', JSON.stringify(c));
        expect.soft(c.steps).toBeGreaterThan(1000);
        expect.soft(c.throws).toBeLessThan(c.steps! * 0.05);
        for (const k of ['commit', 'cancel', 'navBF', 'navOther', 'stop', 'poll', 'submiting', 'width', 'showRefresh', 'showIgnored']) expect.soft(c[k], k).toBeGreaterThanOrEqual(15);
    });
});
