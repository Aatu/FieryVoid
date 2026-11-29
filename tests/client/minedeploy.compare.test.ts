/**
 * Legacy vs TS: MineDeployment (the Deploy Minefield drag mode) and AutoDeploy (the Auto-Deploy
 * button), from client/renderer/phaseStrategy/. Both are singleton modules that talk to the page:
 * pointer events on #pagecontainer, dialogs and toasts in the DOM, gamedata / shipManager /
 * the active phase strategy, and (AutoDeploy) one $.ajax request per plan.
 *
 * Each world gets the same fixtures and the same collaborators: shipManager is a RECORDER
 * (support/recorder.ts); gamedata, the phase strategy, the coordinate converter, the deployment
 * validators and $.ajax are small stubs that log every call. Both run one long scenario that walks
 * every branch (clicks vs drags, every dialog control, every server answer), and the comparison
 * covers the call log, every return value, the DOM after each step and the fixtures' final state.
 * Mine placement is random: Math.random is the same seeded stream in both worlds.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, runInWorld, type LegacyWorld } from './support/legacyWorld';
import { toPlain, outcome } from './support/plain';
import { createRandom } from './support/random';
import { createRecorder, summarise } from './support/recorder';

const FILES = ['client/renderer/phaseStrategy/MineDeployment.js', 'client/renderer/phaseStrategy/AutoDeploy.js'];
const DOM = '<div id="pagecontainer"><canvas id="board"></canvas></div><div id="iniGui"><button id="mineDeployBtn">Mines</button></div>';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The page's hexagon.Offset, reduced to what these files use: from (q, r) or from a position object. */
function Offset(this: Any, a: Any, b?: Any) {
    if (a && typeof a === 'object') { this.q = a.q; this.r = a.r; } else { this.q = a; this.r = b; }
}

function mines() {
    const mine = (id: number, shipClass: string, extra: object = {}) => ({ id, name: `Mine ${id}`, shipClass, mine: true, userid: 1, spawned: -1, ...extra });
    return [
        mine(1, 'Alpha Mine'), mine(2, 'Alpha Mine'), mine(3, 'Alpha Mine', { deploymove: { position: { q: 9, r: 9 } } }),
        mine(4, 'Beta-Mine/2'), mine(5, 'Beta-Mine/2'),
        mine(6, 'Alpha Mine', { destroyed: true }), mine(7, 'Alpha Mine', { userid: 2 }), mine(8, 'Alpha Mine', { spawned: 2 }),
        mine(9, 'Alpha Mine', { turnPlaced: 2 }), { id: 10, name: 'Not a mine', shipClass: 'Ship', userid: 1, spawned: -1 },
        mine(11, 'Zeta', { turnPlaced: 0 })
    ];
}

function fleet() {
    const mv = [{ type: 'start', position: { q: 0, r: 0 } }];
    const ship = (id: number, size: number, slot: number, extra: object = {}) => ({ id, name: `Ship ${id}`, userid: 1, shipSizeClass: size, slot, movement: mv, ...extra });
    return [
        ship(21, 3, 1), ship(22, 4, 1), ship(23, 2, 1), ship(24, 0, 1, { flight: true }), ship(41, 3, 1),
        ship(25, 1, 2), ship(26, 1, 2),
        ship(27, 0, 1, { mine: true, deploymove: { position: { q: 5, r: 5 } } }), ship(28, 5, 1, { base: true, deploymove: { position: { q: 6, r: 6 } } }),
        ship(29, 4, 1, { smallBase: true }), ship(30, 1, 1, { osat: true, deploymove: { position: { q: 7, r: 7 } } }),
        ship(31, 5, 3, { terrain: true }), ship(32, 2, 1, { turnPlaced: 2 }), ship(33, 2, 1, { arriving: true }),
        ship(34, 0, 1, { pendingDeployDock: true }), ship(35, 0, 1, { pendingLcvDeployDock: true }), ship(36, 2, 1, { removed: true }),
        ship(37, 2, 1, { movement: [] }), { id: 38, name: 'No moves', userid: 1, shipSizeClass: 2, slot: 1 },
        ship(39, 3, 1, { destroyed: true }), ship(40, 3, 1, { userid: 2 }), ship(42, 1, 1, { flight: true, deploymove: { position: { q: 8, r: 1 } } }),
        ship(43, 2, 1, { turnPlaced: 0 }), ship(44, 3, 1, { flight: true }), ship(45, 3, 1, { flight: true })
    ];
}

function world(log: unknown[]) {
    const spy = (name: string, impl: (...a: Any[]) => unknown = () => undefined) => function (this: unknown, ...args: Any[]) {
        log.push(['call', name, summarise(args)]);
        return impl.apply(this, args);
    };
    const state = { validateAll: true, getByShip: true };
    const strategy = (name: string): Any => {
        const s: Any = {
            selectedShip: null, deploymentSprites: { sprites: name },
            onClickEvent: spy(`${name}.onClickEvent`),
            setSelectedShip: spy(`${name}.setSelectedShip`, (ship: Any) => { s.selectedShip = ship; }),
            deselectShip: spy(`${name}.deselectShip`, () => { s.selectedShip = null; }),
            onShipMovementChanged: spy(`${name}.onShipMovementChanged`),
            drawMovementUI: spy(`${name}.drawMovementUI`),
            shipIconContainer: { getByShip: spy(`${name}.getByShip`, (ship: Any) => state.getByShip && ship.id !== 22) }
        };
        return s;
    };
    const gamedata: Any = {
        ships: mines(), thisplayer: 1, turn: 1, gamephase: -1, waiting: false, replay: false, status: 'ACTIVE', gameid: 77,
        isMyShip: spy('gamedata.isMyShip', (s: Any) => s.userid === 1),
        isTerrain: spy('gamedata.isTerrain', (size: number) => size === 5),
        showCommitButton: spy('gamedata.showCommitButton')
    };
    const make = createRecorder(log, {
        'shipManager.isDestroyed()': (s: Any) => !!s.destroyed,
        'shipManager.getTurnPlaced()': (s: Any) => s.turnPlaced ?? 1,
        'shipManager.isArrivingReinforcement()': (s: Any) => !!s.arriving,
        'shipManager.movement.deploy()': (s: Any, hex: Any) => { if (!s.noDeploy) s.deploymove = { position: { q: hex.q, r: hex.r }, facing: 0, heading: 0, speed: 0 }; }
    });
    const scene: Any = { phaseDirector: { phaseStrategy: strategy('strategy') } };
    const pending: Any[] = [];
    const ajax = (opts: Any) => {
        log.push(['ajax', opts.type, opts.url, opts.contentType, opts.dataType, JSON.parse(opts.data), opts.timeout]);
        const request: Any = { done(cb: Any) { request.onDone = cb; return request; }, fail(cb: Any) { request.onFail = cb; return request; } };
        pending.push(request);
        return request;
    };
    const globals: Record<string, unknown> = {
        gamedata,
        shipManager: make('shipManager'),
        webglScene: scene,
        fvFeatures: { autoDeploy: true },
        hexagon: { Offset },
        $: { ajax },
        HexagonMath: { getHexWidth: spy('HexagonMath.getHexWidth', () => 30), getHexRowHeight: spy('HexagonMath.getHexRowHeight', () => 26) },
        coordinateConverter: {
            fromViewPortToGame: spy('coordinateConverter.fromViewPortToGame', (p: Any) => ({ x: p.x - 400, y: 300 - p.y })),
            fromGameToHex: (p: Any, ...rest: Any[]) => { log.push(['call', 'coordinateConverter.fromGameToHex', summarise([p, ...rest])]); return { q: Math.round(p.x / 30), r: Math.round(p.y / 26) }; },
            fromHexToGame: (h: Any) => ({ x: h.q * 30, y: h.r * 26 })
        },
        validateMineDeploymentHex: spy('validateMineDeploymentHex', (hex: Any) => hex.q !== -2),
        validateAllDeploymentGlobal: spy('validateAllDeploymentGlobal', () => state.validateAll)
    };
    return { globals, gamedata, scene, strategy, pending, state };
}

type World = ReturnType<typeof world>;
type SetGlobal = (name: string, value: unknown) => void;

function setupDom(log: unknown[]) {
    document.body.innerHTML = DOM;
    const container: Any = document.getElementById('pagecontainer');
    container.getBoundingClientRect = () => ({ left: 10, top: 20, right: 810, bottom: 620, width: 800, height: 600, x: 10, y: 20 });
    // The map canvas under the container: an event reaches it only if the capture listener let it through.
    const board = document.getElementById('board')!;
    for (const type of ['pointerdown', 'pointermove', 'pointerup']) board.addEventListener(type, () => log.push(['board got', type]));
}

/** A pointer/wheel/input event with exactly the given fields (`button` left out = undefined, as on some pointers). */
function fire(target: Element, type: string, props: Record<string, unknown> = {}) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    for (const [key, value] of Object.entries(props)) Object.defineProperty(event, key, { value });
    target.dispatchEvent(event);
    return event.defaultPrevented;
}

function mineScenario(C: LegacyWorld, w: World, log: unknown[], setGlobal: SetGlobal) {
    const out: Record<string, unknown> = {};
    const MD = C.MineDeployment;
    const steps: unknown[] = [];
    const board = () => document.getElementById('board')!;
    const snap = (label: string) => steps.push([label, document.body.innerHTML, MD.isActive()]);
    const step = (label: string, fn: () => unknown) => { log.push(['=== mine', label]); steps.push([label, outcome(fn)]); snap(label); };
    const drag = (from: [number, number], to: [number, number], button: number | 'none' = 0) => {
        const btn = button === 'none' ? {} : { button };
        const r: unknown[] = [];
        r.push(fire(board(), 'pointerdown', { clientX: from[0], clientY: from[1], ...btn }));
        r.push(fire(board(), 'pointermove', { clientX: (from[0] + to[0]) / 2, clientY: (from[1] + to[1]) / 2, ...btn }));
        r.push(fire(board(), 'pointermove', { clientX: to[0], clientY: to[1], ...btn }));
        r.push(document.getElementById('mineDeployRect')?.getAttribute('style'));
        r.push(fire(board(), 'pointerup', { clientX: to[0], clientY: to[1], ...btn }));
        return r;
    };
    const click = (selector: string) => (document.querySelector(selector) as HTMLElement).click();
    const AREA: [[number, number], [number, number]] = [[300, 200], [420, 290]];

    out.keys = Object.keys(MD);
    step('inactive', () => [MD.isActive(), MD.deactivate(), MD.isActive()]);
    step('events while inactive', () => drag(...AREA));
    step('toggle on', () => [MD.toggle(), MD.isActive(), MD.activate(), w.scene.phaseDirector.phaseStrategy.selectedShip?.id]);
    step('right button and stray move/up', () => [
        fire(board(), 'pointerdown', { clientX: 300, clientY: 200, button: 2 }),
        fire(board(), 'pointermove', { clientX: 330, clientY: 260, button: 2 }),
        fire(board(), 'pointerup', { clientX: 330, clientY: 260, button: 2 })
    ]);
    step('tiny drag is a click', () => drag([500, 400], [503, 407]));
    step('toggle back on', () => [MD.toggle(), MD.isActive()]);
    step('tiny drag with no button', () => drag([510, 410], [512, 405], 'none'));
    MD.toggle();
    step('click with a strategy that takes no clicks', () => { w.scene.phaseDirector.phaseStrategy = {}; return drag([200, 100], [207, 100]); });
    w.scene.phaseDirector.phaseStrategy = w.strategy('strategy2');
    MD.toggle();
    step('click with no phase director', () => { const director = w.scene.phaseDirector; w.scene.phaseDirector = null; const r = drag([200, 100], [200, 100]); w.scene.phaseDirector = director; return r; });
    MD.toggle();

    // Area A without sprites: no validation, 12 hexes. Every dialog control, then Deploy Selected.
    step('drag area A', () => drag(...AREA));
    const input = (cls: string) => document.getElementById('count_' + cls) as HTMLInputElement;
    step('dialog controls', () => {
        const r: unknown[] = [];
        for (let i = 0; i < 4; i++) click('.btn-plus[data-class="Alpha Mine"]');
        r.push(input('AlphaMine').value);
        click('.btn-minus[data-class="Alpha Mine"]');
        click('.btn-minus[data-class="Beta-Mine/2"]');
        click('.btn-max[data-class="Zeta"]');
        click('.btn-plus[data-class="Beta-Mine/2"]');
        r.push(input('AlphaMine').value, input('BetaMine2').value, input('Zeta').value);
        for (const typed of ['abc', '-3', '99', '1', '0x1', '']) {
            input('BetaMine2').value = typed;
            fire(input('BetaMine2'), 'input');
            r.push(input('BetaMine2').value);
        }
        input('BetaMine2').value = '1'; fire(input('BetaMine2'), 'input');
        for (const deltaY of [-1, -1, 1, 0, 1, 1, 1, -1, -1]) r.push(fire(input('AlphaMine'), 'wheel', { deltaY }), input('AlphaMine').value);
        r.push(fire(input('Zeta'), 'focus'), input('Zeta').selectionStart, input('Zeta').selectionEnd);
        input('BetaMine2').setSelectionRange(0, 0);
        r.push(fire(input('BetaMine2'), 'dblclick'), input('BetaMine2').selectionStart, input('BetaMine2').selectionEnd);
        return r;
    });
    step('deploy selected', () => click('#mineDeployConfirm'));
    vi.advanceTimersByTime(2999); snap('toast at 2999');
    vi.advanceTimersByTime(1); snap('toast at 3000');

    // Sprites set: q = -2 is not a mine hex.
    MD.setDeploymentSprites({ sprites: 'deployment' });
    step('reselected for the next drag', () => w.scene.phaseDirector.phaseStrategy.setSelectedShip({ id: 1, name: 'Mine 1' }));
    step('drag area A, cancel', () => { const r = drag(...AREA); click('.btn-plus[data-class="Zeta"]'); click('#mineDeployCancel'); return r; });
    step('drag area A, confirm nothing', () => { drag(...AREA); return click('#mineDeployConfirm'); });
    w.state.validateAll = false;
    step('two-hex area, deploy all (stacking)', () => { drag([395, 295], [435, 305]); click('#mineDeployAll'); out.stacked = w.gamedata.ships.filter((s: Any) => s.deploymove).map((s: Any) => `${s.id}@${s.deploymove.position.q},${s.deploymove.position.r}`); });
    step('exactly 8px wide is a drag', () => { const r = drag([400, 300], [408, 303]); click('#mineDeployCancel'); return r; });
    step('exactly 8px tall is a drag', () => { const r = drag([400, 300], [403, 292]); click('#mineDeployCancel'); return r; });
    step('area edges on hex centres', () => { const r = drag([310, 248], [430, 330]); click('.btn-max[data-class="Alpha Mine"]'); click('#mineDeployConfirm'); return r; });
    w.state.validateAll = true;
    step('area where every hex is rejected', () => drag([335, 295], [345, 305]));
    step('area holding no hex centre', () => drag([410, 295], [420, 305]));
    step('second drag replaces the open dialog', () => { drag(...AREA); return drag([420, 290], [300, 200]); });
    step('dialog deploys a strip, reversed drag', () => { click('.btn-max[data-class="Beta-Mine/2"]'); click('.btn-plus[data-class="Alpha Mine"]'); return click('#mineDeployConfirm'); });
    step('strategy without sprites: no commit check', () => {
        const s = w.scene.phaseDirector.phaseStrategy; const sprites = s.deploymentSprites; s.deploymentSprites = null;
        drag(...AREA); click('.btn-plus[data-class="Zeta"]'); click('#mineDeployConfirm');
        s.deploymentSprites = sprites;
    });
    step('no validator on the page', () => { setGlobal('validateMineDeploymentHex', undefined); drag(...AREA); click('#mineDeployCancel'); setGlobal('validateMineDeploymentHex', w.globals.validateMineDeploymentHex); });
    step('deactivate with the dialog open', () => { drag(...AREA); MD.deactivate(); return [MD.isActive(), document.getElementById('mineDeployDialog')]; });
    step('events after deactivate', () => drag(...AREA));
    w.gamedata.turn = 2;
    step('no mines: activate selects nothing', () => { MD.activate(); return w.scene.phaseDirector.phaseStrategy.selectedShip?.id; });
    step('no mines to deploy', () => drag(...AREA));
    w.gamedata.turn = 1;
    step('activate without the button', () => { MD.deactivate(); document.getElementById('mineDeployBtn')!.remove(); MD.activate(); MD.deactivate(); return MD.isActive(); });
    step('activate without a page container', () => { const pc = document.getElementById('pagecontainer')!; pc.id = 'elsewhere'; MD.toggle(); MD.toggle(); pc.id = 'pagecontainer'; return MD.isActive(); });
    vi.runAllTimers();
    snap('end');
    out.steps = steps;
    out.ships = toPlain(w.gamedata.ships);
    return out;
}

function autoScenario(C: LegacyWorld, w: World, log: unknown[], setGlobal: SetGlobal) {
    const out: Record<string, unknown> = {};
    const AD = C.AutoDeploy;
    const steps: unknown[] = [];
    const snap = (label: string) => steps.push([label, document.body.innerHTML]);
    const step = (label: string, fn: () => unknown) => { log.push(['=== auto', label]); steps.push([label, outcome(fn)]); snap(label); };
    const click = (selector: string) => (document.querySelector(selector) as HTMLElement).click();
    const resolve = (answer: unknown) => { const req = w.pending.shift(); if (!req) return 'no request'; req.onDone(answer); return 'resolved'; };
    const failRequest = () => { const req = w.pending.shift(); if (!req) return 'no request'; req.onFail(); return 'failed'; };
    const gd = w.gamedata;
    const all = (facing: number) => gd.ships.map((s: Any, i: number) => ({ shipid: s.id, x: i, y: -i, facing, speed: i % 4 }));

    out.keys = Object.keys(AD);
    gd.ships = fleet();
    const offered: unknown[] = [];
    const tryOffer = (label: string, fn: () => void, undo: () => void) => { fn(); offered.push([label, outcome(() => AD.isOffered())]); undo(); };
    tryOffer('as is', () => {}, () => {});
    tryOffer('no features', () => setGlobal('fvFeatures', undefined), () => setGlobal('fvFeatures', { autoDeploy: true }));
    tryOffer('flag off', () => setGlobal('fvFeatures', { autoDeploy: false }), () => setGlobal('fvFeatures', { autoDeploy: true }));
    tryOffer('phase 1', () => { gd.gamephase = 1; }, () => { gd.gamephase = -1; });
    tryOffer('phase "-1"', () => { gd.gamephase = '-1'; }, () => { gd.gamephase = -1; });
    tryOffer('waiting', () => { gd.waiting = true; }, () => { gd.waiting = false; });
    tryOffer('replay', () => { gd.replay = true; }, () => { gd.replay = false; });
    tryOffer('finished', () => { gd.status = 'FINISHED'; }, () => { gd.status = 'ACTIVE'; });
    tryOffer('no status', () => { gd.status = ''; }, () => { gd.status = 'ACTIVE'; });
    tryOffer('nothing to place', () => { gd.ships = fleet().filter((s) => s.id >= 27); }, () => { gd.ships = fleet(); });
    out.offered = offered;
    step('not offered: button does nothing', () => { gd.waiting = true; const r = AD.onButtonClicked(); gd.waiting = false; return [r, w.pending.length]; });

    // One battlegroup, nothing placed: straight to the server.
    gd.ships = fleet().filter((s) => [21, 27, 40, 43, 44, 45].includes(s.id)); // heavy flights never anchor a battlegroup
    w.scene.phaseDirector.phaseStrategy.selectedShip = gd.ships[0];
    step('single group requests at once', () => AD.onButtonClicked());
    step('busy: second press ignored', () => [AD.onButtonClicked(), w.pending.length]);
    step('placements', () => resolve({ placements: [{ shipid: 21, x: 3, y: 4, facing: 2, speed: 5 }, { shipid: 40, x: 1, y: 1, facing: 1, speed: 1 }, { shipid: 99, x: 0, y: 0, facing: 0, speed: 0 }, { shipid: 44, x: 2, y: 3, facing: 5, speed: 7 }, { shipid: 45, x: 2, y: 3, facing: 0, speed: 7 }, { shipid: 43, x: 9, y: 9, facing: 0, speed: 0 }] }));
    vi.advanceTimersByTime(3999); snap('toast at 3999');
    vi.advanceTimersByTime(1); snap('toast at 4000');

    // The full fleet, nothing placed of its own (mine, base, OSAT and a flight stand already): three battlegroups.
    gd.ships = fleet();
    step('panel: groups, no replace box', () => AD.onButtonClicked());
    step('steppers', () => {
        const r: unknown[] = [];
        const value = () => (document.getElementById('autoDeployGroups') as HTMLInputElement).value;
        for (const sel of ['[data-step="-1"]', '[data-step="1"]', '[data-step="1"]', '[data-step="1"]', '[data-step="1"]', '[data-step="-1"]', '[data-step="max"]', '[data-step="-1"]']) { click(sel); r.push(value()); }
        (document.getElementById('autoDeployGroups') as HTMLInputElement).value = 'x';
        click('[data-step="1"]'); r.push(value());
        click('[data-step="-1"]'); r.push(value());
        return r;
    });
    step('confirm', () => click('#autoDeployConfirm'));
    step('server unreachable', () => failRequest());
    step('panel again, shuffle', () => { AD.onButtonClicked(); click('[data-step="max"]'); return click('#autoDeployShuffle'); });
    step('shuffle while busy', () => [click('#autoDeployShuffle'), w.pending.length]);
    step('server error', () => resolve({ error: 'No zone' }));
    gd.ships.find((s: Any) => s.id === 26).noDeploy = true;
    step('shuffle, partly placed', () => { click('#autoDeployShuffle'); return resolve({ placements: all(3) }); });
    vi.advanceTimersByTime(3999); snap('long toast at 3999');
    vi.advanceTimersByTime(1); snap('long toast at 4000');
    vi.advanceTimersByTime(1999); snap('long toast at 5999');
    vi.advanceTimersByTime(1); snap('long toast at 6000');
    step('cancel', () => click('#autoDeployCancel'));

    // Some placed now: the replace box appears.
    step('panel with replace box', () => AD.onButtonClicked());
    step('confirm without replace', () => click('#autoDeployConfirm'));
    step('null answer', () => resolve(null));
    step('confirm with replace', () => { AD.onButtonClicked(); (document.getElementById('autoDeployReplace') as HTMLInputElement).checked = true; return click('#autoDeployConfirm'); });
    step('answer without placements', () => resolve({}));
    step('phase moved on', () => { AD.onButtonClicked(); click('#autoDeployShuffle'); gd.gamephase = 1; const r = resolve({ placements: all(4) }); gd.gamephase = -1; return r; });
    step('waiting by the time it answers', () => { click('#autoDeployShuffle'); gd.waiting = true; const r = resolve({ placements: all(4) }); gd.waiting = false; return r; });
    step('no room at all', () => { click('#autoDeployShuffle'); return resolve({ placements: [] }); });
    delete gd.ships.find((s: Any) => s.id === 26).noDeploy;
    w.state.validateAll = false;
    step('shuffled, all placed, commit not armed', () => { click('#autoDeployShuffle'); return resolve({ placements: all(5) }); });
    w.state.validateAll = true;
    step('no strategy', () => { const director = w.scene.phaseDirector; w.scene.phaseDirector = null; click('#autoDeployConfirm'); AD.onButtonClicked(); (document.getElementById('autoDeployReplace') as HTMLInputElement).checked = true; click('#autoDeployConfirm'); const r = resolve({ placements: all(1) }); w.scene.phaseDirector = director; return r; });
    step('strategy with nothing selected, no sprites', () => {
        const s = w.scene.phaseDirector.phaseStrategy; s.selectedShip = null; s.deploymentSprites = null; w.state.getByShip = false;
        AD.onButtonClicked(); click('#autoDeployShuffle'); const r = resolve({ placements: all(2) });
        s.deploymentSprites = { sprites: 'back' }; w.state.getByShip = true; return r;
    });
    step('selected unit not auto-placed', () => { w.scene.phaseDirector.phaseStrategy.selectedShip = gd.ships.find((s: Any) => s.id === 40); click('#autoDeployShuffle'); return resolve({ placements: all(0) }); });
    step('close', () => [AD.close(), AD.close()]);

    // Everything placed, one possible group: the panel is just the replace box, and without it nothing to do.
    gd.ships = fleet().filter((s) => [21, 27].includes(s.id));
    gd.ships[0].deploymove = { position: { q: 1, r: 2 } };
    step('all placed, panel', () => AD.onButtonClicked());
    step('confirm without replace: nothing to move', () => [click('#autoDeployConfirm'), w.pending.length]);
    step('shuffle with groups input absent', () => { AD.onButtonClicked(); return click('#autoDeployShuffle'); });
    step('answer', () => resolve({ placements: [{ shipid: 21, x: 2, y: 2, facing: 4, speed: 6 }] }));
    vi.runAllTimers();
    snap('end');
    out.pendingLeft = w.pending.length;
    out.steps = steps;
    out.ships = toPlain(gd.ships);
    return out;
}

function runLegacy() {
    document.body.innerHTML = '';
    const log: unknown[] = [];
    setupDom(log);
    const w = world(log);
    const legacy = createLegacyWorld(FILES, {
        document,
        setTimeout: (...a: Parameters<typeof setTimeout>) => setTimeout(...a), clearTimeout: (id: number) => clearTimeout(id),
        console: { log: (...a: unknown[]) => log.push(['console.log', String(a[0])]), warn: (...a: unknown[]) => log.push(['console.warn', String(a[0])]), error: (...a: unknown[]) => log.push(['console.error', String(a[0])]) },
        ...w.globals
    });
    legacy.__random = createRandom(4242).next;
    runInWorld(legacy, 'Math.random = function () { return __random(); };');
    const setGlobal: SetGlobal = (name, value) => { legacy[name] = value; };
    return finish(legacy, w, log, setGlobal);
}

function runTs() {
    document.body.innerHTML = '';
    const log: unknown[] = [];
    setupDom(log);
    const w = world(log);
    const saved = Object.fromEntries(Object.keys(w.globals).map((key) => [key, (window as Any)[key]]));
    Object.assign(window, w.globals);
    vi.spyOn(Math, 'random').mockImplementation(createRandom(4242).next);
    vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(['console.log', String(a[0])]); });
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { log.push(['console.warn', String(a[0])]); });
    vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { log.push(['console.error', String(a[0])]); });
    loadPortedFiles(FILES, window);
    const setGlobal: SetGlobal = (name, value) => { (window as Any)[name] = value; };
    try {
        return finish(window as unknown as LegacyWorld, w, log, setGlobal);
    } finally {
        Object.assign(window, saved);
    }
}

function finish(C: LegacyWorld, w: World, log: unknown[], setGlobal: SetGlobal) {
    // A listener that throws is reported to window, not to the dispatcher: catch it into the log.
    const onError = (event: ErrorEvent) => { log.push(['listener threw', String(event.message).replace(/__vite_ssr_import_\d+__\./g, '')]); event.preventDefault(); };
    window.addEventListener('error', onError);
    try {
        const mine = mineScenario(C, w, log, setGlobal);
        vi.clearAllTimers();
        document.body.innerHTML = '';
        setupDom(log);
        const auto = autoScenario(C, w, log, setGlobal);
        return { mine, auto, log: toPlain(log) as unknown[] };
    } finally {
        window.removeEventListener('error', onError);
    }
}

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('MineDeployment and AutoDeploy', () => {
    it('make the same calls, DOM and placements as the legacy ones, step for step', () => {
        vi.useFakeTimers();
        const legacy = runLegacy();
        vi.clearAllTimers();
        vi.restoreAllMocks();
        const ts = runTs();

        // Guards: the scenario reached every branch it means to.
        const log = legacy.log;
        const calls = (name: string) => log.filter((e: Any) => e[0] === 'call' && e[1] === name).length;
        const entries = (tag: string) => log.filter((e: Any) => e[0] === tag).length;
        const html = JSON.stringify([legacy.mine.steps, legacy.auto.steps]);
        expect(log.length).toBeGreaterThan(3000);
        expect(entries('listener threw')).toBe(0);
        expect(calls('shipManager.movement.deploy')).toBeGreaterThan(50);
        expect(calls('strategy.onClickEvent')).toBe(2);
        expect(calls('validateMineDeploymentHex')).toBeGreaterThan(60);
        expect(calls('gamedata.showCommitButton')).toBeGreaterThan(3);
        expect(entries('ajax')).toBe(14);
        expect(entries('board got')).toBeGreaterThan(20);
        for (const text of ['No valid mine deployment hexes', 'no mines available', '6 mine(s) deployed', 'Every unit is already placed', 'could not reach', 'No zone',
            'Auto-Deploy failed.', 'found no room for', 'unit(s) found no room', 'Fleet shuffled', 'Fleet auto-deployed - adjust', 'Replace units', 'Max (3)']) {
            expect(html, text).toContain(text);
        }
        // Stacking happened: six mines into the two-hex area, both hexes used.
        const stacked = (legacy.mine.stacked as string[]).filter((p) => /@[01],0$/.test(p));
        expect(stacked.length).toBe(6);
        expect(new Set(stacked.map((p) => p.split('@')[1])).size).toBe(2);

        for (const part of ['mine', 'auto'] as const) {
            for (const key of Object.keys(legacy[part])) {
                expect(toPlain((ts[part] as Any)[key]), `${part}: ${key}`).toEqual(toPlain((legacy[part] as Any)[key]));
            }
        }
        expect(ts.log.length).toBe(log.length);
        ts.log.forEach((entry, index) => expect(entry, `log entry ${index}`).toEqual(log[index]));
    });
});
