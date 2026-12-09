/**
 * Legacy vs TS: client/UI/botPanel.js (window.botPanel, the three LOG_PANEL_H_* globals and its jQuery ready
 * handler: tab clicks, the expand toggle, height restore, the resize grip and context-menu suppression).
 *
 * The legacy file runs in a sandbox; the port is published onto the real jsdom window by loadPortedFiles.
 * Both share the page's real jQuery and one jsdom DOM, rebuilt per run from the same seed: the log panel
 * (#logcontainer with #logUI tabs, #expandBotPanel, #logResizeGrip, #logBody and its panels with
 * [data-log-meta] nodes and form fields) and the initiative drawer (#iniGui, #backDiv, #iniSlider), any of
 * which may be missing. backDiv / iniGui are bare globals (the browser's named access), so a missing one
 * throws a ReferenceError on expand. Each world gets its own fake localStorage (seeded heights, retired keys,
 * throwing methods), window.innerHeight and getSelection (real / absent / null / throwing). The grip's
 * pointer capture and #logBody's getBoundingClientRect are stubs on the shared elements.
 *
 * Seeded steps: real tab clicks, expand clicks and keydowns, grip pointer drags (under and over the 3px slop,
 * past both clamps, up or cancel, moves without a down), double-clicks, contextmenu on fields, contenteditable
 * and plain nodes with and without a selection inside or outside the panel, direct calls of every member,
 * and storage / drawer / callback changes. After each: the result or error, defaultPrevented, the body HTML
 * (inline styles and custom properties included), #backDiv's jQuery data, and the storage contents.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';
import { ABSENT, captureListenerErrors, flush, legacyPageWorld, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;

let log: unknown[] = [];
const note = (name: string, args: unknown[]) => { log.push([name, summarise(args)]); };

interface Fixture {
    seed: number;
    missing: Set<string>;
    large: boolean;
    backOn: string | null;
    innerHeight: number;
    stored: [string, string][];
    bodyBase: number;
}

const HEIGHT_VALUES = (ih: number) => ['200', '59', '60', '61', '119', '120', '121', String(ih), String(ih + 1), 'abc', '', '300px', '1e3', ' 150', 'NaN',
    'Infinity', '-80', '0', '150.7', '9999'];
const KEYS = ['fv.logPanel.height.v2', 'fv.logPanel.heightLarge.v2', 'fv.logPanel.height', 'fv.logPanel.heightLarge', 'other.key'];

function makeFixture(seed: number): Fixture {
    const R = createRandom(seed);
    const missing = new Set<string>();
    for (const id of ['logResizeGrip', 'logBody', 'logcontainer', 'backDiv', 'iniGui', 'iniSlider', 'logUI']) {
        if (R.chance(id === 'logcontainer' ? 0.06 : 0.08)) missing.add(id);
    }
    const innerHeight = R.pick([100, 150, 210, 500, 768, 1000]);
    const stored: [string, string][] = [];
    for (const k of KEYS) if (R.chance(0.65)) stored.push([k, R.pick(HEIGHT_VALUES(innerHeight))]);
    return { seed, missing, large: R.chance(0.3), backOn: R.pick([null, '1', '0', '1']), innerHeight, stored, bodyBase: R.pick([180, 180.4, 222.6, 90]) };
}

function buildDom(fx: Fixture) {
    const has = (id: string) => !fx.missing.has(id);
    const grip = has('logResizeGrip') ? '<div id="logResizeGrip"></div>' : '';
    const ui = has('logUI') ? `<div id="logUI"><div id="tabLog" class="logUiEntry selected" data-select="#log">Log</div><div id="tabChat" class="logUiEntry" data-select="#chat">Chat</div><div id="tabFleet" class="logUiEntry" data-select="#fleet">Fleet</div><div id="tabGone" class="logUiEntry" data-select="#nowhere">Gone</div><div id="tabBare" class="logUiEntry">Bare</div><div id="expandBotPanel" tabindex="0" role="button" aria-expanded="false"><span class="chevron">&#9650;</span></div></div>` : '';
    const panels = `<div id="log" class="logPanelEntry"><span data-log-meta="log"></span><p id="logLine">FIRE: a line of the log</p></div>
<div id="chat" class="logPanelEntry" style="display:none"><input id="chatInput"><textarea id="chatArea"></textarea><select id="chatSel"><option id="chatOpt">a</option></select><div id="editable" contenteditable="true"><b id="editChild">rich</b></div><span data-log-meta="chat"></span></div>
<div id="fleet" class="logPanelEntry" style="display:none"><span data-log-meta="fleet"></span><span data-log-meta="log"></span></div>`;
    const body = has('logBody') ? `<div id="logBody">${panels}</div>` : `<div id="noBody">${panels}</div>`;
    const inner = `${grip}${ui}${body}`;
    const container = has('logcontainer') ? `<div id="logcontainer"${fx.large ? ' class="large"' : ''}>${inner}</div>` : `<div id="notContainer">${inner}</div>`;
    const drawer = (has('iniGui') ? '<div id="iniGui"></div>' : '') + (has('backDiv') ? `<div id="backDiv"${fx.backOn === null ? '' : ` data-on="${fx.backOn}"`}></div>` : '')
        + (has('iniSlider') ? '<img id="iniSlider" src="img/pullIn.png">' : '');
    document.body.innerHTML = `${container}${drawer}<p id="outsideText">outside words</p>`;

    // Stubs on the shared elements (the same for both worlds).
    for (const id of ['editable', 'editChild']) {
        const el = document.getElementById(id);
        if (el) Object.defineProperty(el, 'isContentEditable', { configurable: true, value: true });
    }
    const gripEl: Any = document.getElementById('logResizeGrip');
    const state = { releaseThrows: false };
    if (gripEl) {
        gripEl.setPointerCapture = function (id: unknown) { note('grip.setPointerCapture', [id]); };
        gripEl.releasePointerCapture = function (id: unknown) { note('grip.releasePointerCapture', [id]); if (state.releaseThrows) throw new Error('NotFoundError'); };
    }
    const bodyEl: Any = document.getElementById('logBody');
    if (bodyEl) {
        bodyEl.getBoundingClientRect = function () {
            const c = document.getElementById('logcontainer');
            const large = !!c && c.classList.contains('large');
            const v = c ? parseFloat(c.style.getPropertyValue(large ? '--fv-log-h-large' : '--fv-log-h')) : NaN;
            const height = (isFinite(v) ? v : (large ? 2 * fx.bodyBase : fx.bodyBase)) + 0.4;
            note('logBody.getBoundingClientRect', [height]);
            return { height, width: 800, top: 0, left: 0, bottom: height, right: 800 };
        };
    }
    for (const el of Array.from(document.querySelectorAll('.logPanelEntry'))) {
        $(el).on('onshow', function (this: Element) { note('onshow', [this.id]); });
    }
    return state;
}

function makeStorage(fx: Fixture) {
    const data = new Map<string, string>(fx.stored);
    const st: Any = {
        throwGet: false, throwSet: false, throwRemove: false, data,
        getItem(k: string) { note('localStorage.getItem', [k]); if (st.throwGet) throw new Error('denied'); return data.has(k) ? data.get(k) : null; },
        setItem(k: string, v: string) { note('localStorage.setItem', [k, v]); if (st.throwSet) throw new Error('denied'); data.set(k, String(v)); },
        removeItem(k: string) { note('localStorage.removeItem', [k]); if (st.throwRemove) throw new Error('denied'); data.delete(k); },
        dump: () => [...data.entries()]
    };
    return st;
}

const SEL_MODES = ['real', 'real', 'real', 'absent', 'null', 'throws'] as const;
const selectionFor = (mode: string): unknown => {
    if (mode === 'absent') return undefined;
    if (mode === 'null') return function getSelection() { return null; };
    if (mode === 'throws') return function getSelection() { throw new Error('no selection'); };
    return function getSelection() { return document.getSelection(); };
};

const TAB_TARGETS = ['#tabLog', '#tabChat', '#tabFleet', '#tabGone', '#tabBare', '#expandBotPanel .chevron', '#expandBotPanel', '#log'];
const CTX_TARGETS = ['#logLine', '#logLine', '#chatInput', '#chatArea', '#chatSel', '#chatOpt', '#editable', '#editChild', '#logcontainer', '#logResizeGrip',
    '#tabChat', '#outsideText', 'text', '#log'];
const KEYS_PRESSED = ['Enter', ' ', 'Spacebar', 'a', 'Escape', 'Tab', 'Enter'];

interface Run { log: unknown[]; shape: unknown; final: unknown }

async function runSteps(world: PageWorld, fx: Fixture, storage: Any, gripState: Any) {
    const R = createRandom(fx.seed * 7 + 3);
    const g = world.g;
    const snap = () => {
        const back = document.getElementById('backDiv');
        return [document.body.innerHTML, back ? toPlain($(back).data()) : null, storage.dump()];
    };
    const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), snap()]); };
    const dispatch = (sel: string, make: () => Event) => {
        const el = sel === 'text' ? document.getElementById('logLine')?.firstChild : document.querySelector(sel);
        if (!el) return 'no element';
        const ev = make();
        el.dispatchEvent(ev);
        return ev.defaultPrevented;
    };
    const ptr = (type: string, clientY: number, pointerId = 7) => () => new PointerEvent(type, { clientY, pointerId, bubbles: true, cancelable: true });
    let y = 400;

    const n = R.int(45, 70);
    for (let i = 0; i < n; i++) {
        const kind = R.pick(['tab', 'tab', 'expand', 'key', 'drag', 'drag', 'drag', 'stray', 'dblclick', 'ctx', 'ctx', 'ctx', 'call', 'call', 'call', 'storage', 'env']);
        if (kind === 'tab') {
            const t = R.pick(TAB_TARGETS);
            step(['tab', t], () => dispatch(t, () => new MouseEvent('click', { bubbles: true, cancelable: true })));
        } else if (kind === 'expand') {
            step(['expand'], () => dispatch('#expandBotPanel', () => new MouseEvent('click', { bubbles: true, cancelable: true })));
        } else if (kind === 'key') {
            const key = R.pick(KEYS_PRESSED);
            step(['key', key], () => dispatch('#expandBotPanel', () => new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
        } else if (kind === 'drag') {
            y = R.int(200, 700);
            gripState.releaseThrows = R.chance(0.2);
            step(['down', y], () => dispatch('#logResizeGrip', ptr('pointerdown', y)));
            const moves = R.int(0, 4);
            let cy = y;
            for (let m = 0; m < moves; m++) {
                cy = y + R.pick([0, 1, 2, -2, 3, -3, 4, -10, 25, -60, -400, 600, -1500, R.int(-300, 300)]);
                step(['move', cy], () => dispatch('#logResizeGrip', ptr('pointermove', cy)));
            }
            const end = R.pick(['pointerup', 'pointerup', 'pointercancel', 'none']);
            if (end !== 'none') step([end], () => dispatch('#logResizeGrip', ptr(end, cy)));
        } else if (kind === 'stray') {
            const type = R.pick(['pointermove', 'pointerup', 'pointercancel']);
            const cy = R.int(0, 900);
            step(['stray', type, cy], () => dispatch('#logResizeGrip', ptr(type, cy)));
        } else if (kind === 'dblclick') {
            step(['dblclick'], () => dispatch('#logResizeGrip', () => new MouseEvent('dblclick', { bubbles: true, cancelable: true })));
        } else if (kind === 'ctx') {
            const mode = R.pick(SEL_MODES);
            world.set('getSelection', selectionFor(mode));
            const selected = R.pick(['#logLine', '#outsideText', 'collapsed', 'empty', '#editChild']);
            const sel = document.getSelection()!;
            if (selected === 'empty') sel.removeAllRanges();
            else if (selected === 'collapsed') sel.collapse(document.getElementById('logLine') ?? document.body, 0);
            else { const el = document.querySelector(selected); if (el) sel.selectAllChildren(el); else sel.removeAllRanges(); }
            const t = R.pick(CTX_TARGETS);
            step(['ctx', t, mode, selected], () => dispatch(t, () => new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
        } else if (kind === 'call') {
            const bp = g.botPanel;
            const which = R.pick(['onLogUIClicked', 'toggleExpanded', 'heightVar', 'storageKey', 'restoreHeights', 'applyStoredHeight', 'applyStoredHeight', 'initResizeGrip',
                'initContextMenuSuppression', 'setMeta', 'setMeta', 'onShipStatusChanged', 'deactivate']);
            if (which === 'onLogUIClicked') {
                const t = R.pick(['#tabLog', '#tabChat', '#tabFleet', '#tabGone', '#tabBare', '#expandBotPanel', 'none']);
                step(['call', which, t], () => bp.onLogUIClicked.call(t === 'none' ? undefined : document.querySelector(t), { type: 'click' }));
            } else if (which === 'applyStoredHeight') {
                const el = R.pick(['#logcontainer', '#log', 'null']);
                const key = R.pick(KEYS);
                const prop = R.pick(['--fv-log-h', '--fv-log-h-large', 'height', '--x']);
                if (R.chance(0.5)) storage.data.set(key, R.pick(HEIGHT_VALUES(fx.innerHeight)));
                step(['call', which, el, key, prop], () => bp.applyStoredHeight(el === 'null' ? null : document.querySelector(el), key, prop));
            } else if (which === 'setMeta') {
                const key = R.pick(['log', 'chat', 'fleet', 'none', 'lo']);
                const text = R.pick<Any>(['TURN 7 · FIRING', '', null, undefined, 0, 12, '<b>x</b>']);
                step(['call', which, key, String(text)], () => bp.setMeta(key, text));
            } else if (which === 'onShipStatusChanged') {
                const ship = { id: R.int(1, 9), name: 'ship' };
                step(['call', which, ship.id], () => bp.onShipStatusChanged(ship));
            } else {
                step(['call', which], () => bp[which]());
            }
        } else if (kind === 'storage') {
            const what = R.pick(['set', 'set', 'remove', 'throwGet', 'throwSet', 'throwRemove', 'calm']);
            if (what === 'set') storage.data.set(R.pick(KEYS), R.pick(HEIGHT_VALUES(fx.innerHeight)));
            else if (what === 'remove') storage.data.delete(R.pick(KEYS));
            else if (what === 'calm') { storage.throwGet = storage.throwSet = storage.throwRemove = false; } else storage[what] = !storage[what];
            step(['storage', what], () => (R.chance(0.5) ? g.botPanel.restoreHeights() : 'skip'));
        } else {
            const what = R.pick(['innerHeight', 'backOn', 'backOff', 'backForget', 'callback', 'noCallback', 'keyGlobal']);
            if (what === 'innerHeight') world.set('innerHeight', R.pick([100, 150, 210, 500, 768, 1000]));
            else if (what === 'callback') g.botPanel.updateCallback = function updateCallback(ship: Any) { note('updateCallback', [ship]); };
            else if (what === 'noCallback') g.botPanel.updateCallback = null;
            else if (what === 'keyGlobal') world.set('LOG_PANEL_H_KEY', R.pick(['fv.logPanel.height.v2', 'other.key']));
            else {
                const back = document.getElementById('backDiv');
                if (back) {
                    if (what === 'backOn') $(back).data('on', 1);
                    else if (what === 'backOff') $(back).data('on', 0);
                    else $(back).removeData('reopenOnCollapse');
                }
            }
            step(['env', what], () => 'ok');
        }
    }
}

function setupWorld(world: PageWorld, fx: Fixture, storage: Any) {
    world.set('localStorage', storage);
    world.set('innerHeight', fx.innerHeight);
    world.set('getSelection', selectionFor('real'));
    for (const id of ['backDiv', 'iniGui']) {
        const el = document.getElementById(id);
        world.set(id, el ?? ABSENT);
    }
}

const shapeOf = (g: Any) => ({
    keys: forInKeys(g.botPanel), plain: toPlain(g.botPanel),
    consts: toPlain([g.LOG_PANEL_H_KEY, g.LOG_PANEL_H_LARGE_KEY, g.LOG_PANEL_H_KEYS_RETIRED])
});

async function run(kind: 'legacy' | 'ts', seed: number): Promise<Run> {
    const fx = makeFixture(seed);
    log = [];
    const gripState = buildDom(fx);
    document.getSelection()?.removeAllRanges();
    const storage = makeStorage(fx);
    const stopErrors = captureListenerErrors(note);
    let world: PageWorld | undefined;
    try {
        if (kind === 'legacy') {
            const W = createLegacyWorld(['client/UI/botPanel.js'], { $, jQuery: $, document });
            world = legacyPageWorld(W);
            setupWorld(world, fx, storage);
        } else {
            world = tsPageWorld();
            for (const k of ['botPanel', 'LOG_PANEL_H_KEY', 'LOG_PANEL_H_LARGE_KEY', 'LOG_PANEL_H_KEYS_RETIRED']) world.set(k, ABSENT);
            setupWorld(world, fx, storage);
            loadPortedFiles(['client/UI/botPanel.js'], window);
        }
        const shape = shapeOf(world.g);
        log.push(['loaded', document.body.innerHTML, storage.dump()]);
        await flush();
        log.push(['ready', document.body.innerHTML, storage.dump()]);
        await runSteps(world, fx, storage, gripState);
        return { log, shape, final: toPlain({ storage: storage.dump(), html: document.body.innerHTML, cb: typeof world.g.botPanel.updateCallback }) };
    } finally {
        stopErrors();
        world?.restore();
    }
}

const SEEDS = Array.from({ length: 40 }, (_, i) => 101 + i * 53);

describe('client/UI/botPanel.js (window.botPanel, LOG_PANEL_H_* and the ready handler)', () => {
    it('publishes the same members and globals', async () => {
        const legacy = await run('legacy', SEEDS[0]!);
        const ts = await run('ts', SEEDS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(12);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, call logs, DOM and storage', async () => {
            const legacy = await run('legacy', seed);
            const ts = await run('ts', seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.final).toEqual(legacy.final);
        });
    });

    it('guards: the scenarios reach the branches that matter and mostly do not throw', async () => {
        const all: Any[] = [];
        for (const seed of SEEDS) all.push(...(await run('legacy', seed)).log);
        const steps = all.filter((e) => e[0] === 'step');
        const c: Record<string, number> = {};
        const of = (k: string) => steps.filter((e) => e[1][0] === k);
        const okIs = (list: Any[], v: unknown) => list.filter((e) => e[2] && 'ok' in e[2] && e[2].ok === v).length;
        c.steps = steps.length;
        c.throws = steps.filter((e) => e[2] && 'threw' in e[2]).length;
        c.uncaught = all.filter((e) => e[0] === 'uncaught').length;
        c.keyPrevented = okIs(of('key'), true); c.keyIgnored = okIs(of('key'), false);
        c.ctxPrevented = okIs(of('ctx'), true); c.ctxAllowed = okIs(of('ctx'), false);
        c.ctxAllowedSelection = of('ctx').filter((e) => e[2].ok === false && ['#logLine', '#tabChat', '#log', '#logcontainer', 'text'].includes(e[1][1]) && e[1][2] === 'real').length;
        c.downPrevented = okIs(of('down'), true);
        c.saved = all.filter((e) => e[0] === 'localStorage.setItem').length;
        c.removed = all.filter((e) => e[0] === 'localStorage.removeItem').length;
        c.release = all.filter((e) => e[0] === 'grip.releasePointerCapture').length;
        c.onshow = all.filter((e) => e[0] === 'onshow').length;
        c.callback = all.filter((e) => e[0] === 'updateCallback').length;
        c.htmlCustomH = steps.filter((e) => /--fv-log-h: \d+px/.test(e[3][0])).length;
        c.htmlCustomLarge = steps.filter((e) => /--fv-log-h-large: \d+px/.test(e[3][0])).length;
        c.clampMin = steps.filter((e) => e[1][0] === 'move' && /--fv-log-h(-large)?: 60px/.test(e[3][0])).length;
        c.clampMax = steps.filter((e) => e[1][0] === 'move' && /--fv-log-h(-large)?: 120px/.test(e[3][0])).length;
        c.pullIn = steps.filter((e) => /pullIn/.test(e[3][0])).length;
        c.pullOut = steps.filter((e) => /pullOut/.test(e[3][0])).length;
        c.reopen = steps.filter((e) => e[3][1] && e[3][1].reopenOnCollapse === true).length;
        c.expanded = steps.filter((e) => /aria-expanded="true"/.test(e[3][0])).length;
        // eslint-disable-next-line no-console
        if (process.env.BP_GUARDS) { const h: Record<string, number> = {}; for (const e of all) { const k = e[0] === "uncaught" ? "U " + e[1][0] : (e[0] === "step" && e[2] && "threw" in e[2] ? "T " + e[1][0] + " " + e[2].threw : ""); if (k) h[k] = (h[k] || 0) + 1; } console.log(JSON.stringify(c), JSON.stringify(h)); }
        expect.soft(c.steps).toBeGreaterThan(2500);
        expect.soft(c.throws / c.steps, 'throw rate').toBeLessThan(0.1);
        for (const k of ['keyPrevented', 'keyIgnored', 'ctxPrevented', 'ctxAllowed', 'ctxAllowedSelection', 'downPrevented', 'saved', 'removed', 'release', 'onshow', 'callback',
            'htmlCustomH', 'htmlCustomLarge', 'clampMin', 'clampMax', 'pullIn', 'pullOut', 'reopen', 'expanded', 'throws', 'uncaught']) {
            expect.soft(c[k], k).toBeGreaterThanOrEqual(k === 'uncaught' || k === 'throws' || k === 'ctxAllowedSelection' || k === 'callback' ? 3 : 15);
        }
    });
});
