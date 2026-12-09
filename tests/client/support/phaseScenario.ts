/**
 * The phase-strategy comparison harness (TYPESCRIPT_CLIENT_LOG.md, batches 13 and 14), shared by
 * phase.compare.test.ts and deployment.compare.test.ts: a fleet fixture, a recorder world for every
 * still-legacy collaborator, the payload variants, and the scenario that drives one strategy through
 * construct / activate / every handler / every method / update / done / deactivate. An `Extension`
 * adds answers, gamedata fields, globals and extra scenario steps for a particular strategy.
 */
import { vi } from 'vitest';
import { loadPortedFiles } from '../../../source/public/client-ts/publish';
import { createLegacyWorld, type LegacyWorld } from './legacyWorld';
import { forInKeys, outcome, toPlain } from './plain';
import { createRecorder, summarise } from './recorder';

export const DOM = '<div id="phaseheader"><span class="turn value"></span><span class="phase value"></span><span class="activeship value"></span></div>'
    + '<div data-ship-window><button id="sysbtn">x</button></div>';

export interface Extension {
    /** Adjust the fleet fixture (each world's copy) before anything uses it. */
    ships?: (ships: Any[]) => void;
    /** Extra recorder answers, keyed by path like the base ones (and overriding them). */
    answers?: (ships: Any[], state: State) => Record<string, unknown>;
    gamedata?: (ships: Any[]) => object;
    globals?: (make: (path: string) => Any, log: unknown[]) => Record<string, unknown>;
    before?: (C: LegacyWorld, w: Any, out: Record<string, unknown>) => void;
    after?: (C: LegacyWorld, w: Any, out: Record<string, unknown>) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export class Weapon { constructor(props: object) { Object.assign(this, props); } }

export interface State { hex: boolean; vortexOpen: boolean; gateOpen: boolean; coarse: boolean }

export function fleet() {
    const sys = (id: number, name: string, extra: object = {}) => ({ id, name, ...extra });
    const mv = (turn: number, q: number, r: number, extra: object = {}) => ({ turn, position: { q, r }, facing: 1, heading: 1, commit: true, type: 'move', ...extra });
    return [
        { id: 1, name: 'Own', team: 1, userid: 1, shipSizeClass: 3, iniative: 40, movement: [mv(3, 1, 1)], hasAttached: { 4: 3 }, hasAttachedFacing: {},
            systems: [sys(11, 'EnergyDrainingField', { effectiveRadius: '2', boostedRadius: '3', getDeclaredArea: () => ({ shape: 'arc' }) }), sys(12, 'EnergyDrainingNet'),
                sys(13, 'Bay', { isDockingBay: true, shipsDocked: [{ shipId: 5 }, null], stowedEdfRadius: '1', hangarUsage: [{ dockedFlightId: 6 }], lcvDocked: { shipId: 7 } })] },
        { id: 2, name: 'Enemy', team: 2, userid: 2, shipSizeClass: 3, iniative: 40, movement: [mv(3, 4, 2)], allyTarget: false, trueStealth: true,
            systems: [sys(21, 'SensorChargeTransceiver'), sys(22, 'Laser', { getDeclaredArea: () => null })] },
        { id: 3, name: 'Rocks', team: 0, userid: -5, shipSizeClass: 5, iniative: 60, movement: [mv(1, 8, 8)], systems: [] },
        { id: 4, name: 'Pod', team: 1, userid: 1, shipSizeClass: 1, iniative: 60, movement: [mv(2, 1, 1), mv(3, 1, 1)], systems: [] },
        { id: 5, name: 'Docked', team: 1, userid: 1, iniative: 40, movement: [mv(3, 1, 1)], systems: [sys(51, 'EnergyDrainingField', { effectiveRadius: '4' })] },
        { id: 6, name: 'Hidden', team: 2, userid: 2, hidden: true, iniative: 55, movement: [mv(3, 6, 6)], systems: [] },
        { id: 7, name: 'Wreck', team: 2, userid: 2, destroyed: true, turnDestroyed: 1, movement: [mv(1, 7, 7)], systems: [] },
        { id: 8, name: 'Pending', team: 1, userid: 1, pendingDeployDock: true, movement: [mv(3, 0, 0, { type: 'start' })], systems: [] }
    ];
}

export function world(log: unknown[], state: State, ships: Any[], ext_: Extension = {}) {
    const make = createRecorder(log, {
        'shipManager.shouldBeHidden()': (s: Any) => !!(s && s.hidden),
        'shipManager.getTurnDestroyed()': (s: Any) => (s && s.turnDestroyed) ?? null,
        'shipManager.isDestroyed()': (s: Any) => !!(s && s.destroyed),
        'shipManager.isDestroyedByDamage()': (s: Any) => !!(s && s.destroyed),
        'shipManager.getTurnDeployed()': (s: Any) => (s && s.deployed) ?? 1,
        'shipManager.isHiddenUnit()': (s: Any) => !!(s && s.hiddenUnit),
        'shipManager.getStealthToggleForecast()': (s: Any) => (s && s.trueStealth ? 1 : null),
        'shipManager.canManagePowerFromHyperspace()': () => false,
        'shipManager.movement.isAnyJumpVortex()': (s: Any) => !!(s && s.vortex),
        'shipManager.movement.getChargeMarked()': (s: Any) => (s && s.id === 1 ? ships[1] : null),
        'shipManager.movement.getAttachedFacingOffset()': (loc: number) => loc,
        'shipManager.movement.isRolled()': (s: Any) => !!(s && s.rolled),
        'shipManager.systems.showsArcWhenSelected()': (sys: Any) => !!(sys && sys.arc),
        'shipManager.systems.selectedShipHasSelectedWeapons()': () => false,
        'shipManager.systems.isDestroyed()': () => false,
        'shipManager.movement.isMovementReady()': (s: Any) => !!(s && s.id !== 4),
        'shipManager.isElint()': (s: Any) => !!(s && s.id === 1),
        'shipManager.hasSpecialAbility()': () => false,
        'shipManager.movement.canPivot()': () => true,
        'shipManager.movement.chargePickingFor()': () => null,
        'weaponManager.hasHexWeaponsSelected()': () => state.hex,
        'UI.vortexFacing.isOpenFor()': () => true,
        'UI.vortexFacing.isOpen()': () => state.vortexOpen,
        'UI.vortexFacing.getPosition()': () => ({ x: 10, y: 20 }),
        'UI.gateSignal.isOpenFor()': () => false,
        'UI.gateSignal.isOpen()': () => state.gateOpen,
        'UI.gateSignal.getPosition()': () => ({ x: 30, y: 40 }),
        'UI.shipMovement.drawShipMovementUI()': () => true,
        'officers.warLeaderMarks()': () => [{ unit: 2, ability: 'wrath' }, { unit: 4, ability: 'glory' }],
        'EdfNetLinks.resolve()': () => [{ q: 9, r: 9 }],
        'matchMedia()': () => ({ matches: state.coarse }),
        ...(ext_.answers ? ext_.answers(ships, state) : {})
    });
    const ext = <T extends object>(path: string, real: T): T => new Proxy(real, {
        get(t: Any, key) { return (typeof key === 'symbol' || key in t) ? t[key] : make(`${path}.${String(key)}`); },
        set(t: Any, key, value) { log.push(['set', `${path}.${String(key)}`, summarise(value)]); t[key] = value; return true; }
    });

    const gamedata = ext('gamedata', {
        turn: 3, gamephase: 2, ships, selectedSystems: [] as Any[], rules: { friendlyFire: 0 }, showLoS: false, waiting: false, replay: false, thisplayer: 1,
        edfHexes: { '1,1': 1 }, edfNetHexes: null as Any, edfNetPreview: null as Any, blockedHexes: [{ q: 1, r: 1 }, { q: 3, r: 2 }],
        getShip: (sid: unknown) => ships.find((s: Any) => s.id == sid),
        isMyShip: (s: Any) => !!s && s.userid === 1,
        isMyorMyTeamShip: (s: Any) => !!s && s.team === 1,
        isMyOrTeamOneShip: (s: Any) => !!s && s.team === 1,
        isTerrain: (c: number) => c === 5,
        canTargetAlly: (s: Any) => !!(s && s.allyTarget),
        getFirstFriendlyShip: () => ships[0],
        getMyActiveShips: () => ships.filter((s: Any) => s.userid === 1 && !s.pendingDeployDock),
        isEnemy: (s: Any) => !!s && s.team !== 1,
        isPlayerInGame: () => true,
        getActiveShips: () => ships.filter((s: Any) => s.team === 1 && s.userid === 1 && !s.pendingDeployDock),
        ...(ext_.gamedata ? ext_.gamedata(ships) : {})
    });
    const iconCache = new Map<number, Any>();
    const iconFor = (sid: number) => {
        const ship = ships.find((s: Any) => s.id === sid);
        if (!ship) return undefined;
        if (!iconCache.has(sid)) {
            const last = ship.movement[ship.movement.length - 1];
            iconCache.set(sid, ext(`icon${sid}`, {
                ship, shipId: sid, warLeaderMarkColour: null, BDEWSprite: null, MDEWSprite: null,
                getPosition: () => ({ x: last.position.q * 86.6, y: last.position.r * 75 }),
                getLastMovement: () => last
            }));
        }
        return iconCache.get(sid);
    };
    const icons = ext('icons', {
        getArray: () => ships.filter((s: Any) => s.id !== 8).map((s: Any) => iconFor(s.id)),
        getByShip: (s: Any) => s && iconFor(s.id),
        getById: (sid: number) => iconFor(sid),
        getIconsInProximity: (p: Any) => (p.near || []).map(iconFor)
    });
    const converter = ext('converter', {
        fromGameToHex: (p: Any) => ({ q: Math.round(p.x / 86.6), r: Math.round(p.y / 75) }),
        fromGameToViewPort: (p: Any) => ({ x: p.x * 2, y: p.y * 2 })
    });
    const tooltip = (...args: Any[]) => ext('tooltip', { ships: [...args[1]], menu: args[4], ballisticsMenu: args[6], destroyed: false, isForAnyOf: () => false });
    const globals: Record<string, unknown> = {
        Weapon,
        gamedata,
        shipManager: make('shipManager'), weaponManager: make('weaponManager'), UI: make('UI'), officers: make('officers'),
        EdfNetLinks: make('EdfNetLinks'), ajaxInterface: make('ajaxInterface'), infowindow: make('infowindow'), fleetListManager: make('fleetListManager'),
        combatLog: make('combatLog'), botPanel: make('botPanel'), mineSweep: make('mineSweep'), CnC: make('CnC'), JumpEngine: make('JumpEngine'),
        webglScene: make('webglScene'), LosSprite: make('LosSprite'), ShipMovementCallbacks: make('ShipMovementCallbacks'),
        ShipTooltipMenu: make('ShipTooltipMenu'), ShipTooltipFireMenu: make('ShipTooltipFireMenu'), ShipTooltipInitialOrdersMenu: make('ShipTooltipInitialOrdersMenu'),
        ShipTooltipBallisticsMenu: make('ShipTooltipBallisticsMenu'), ShipTooltipMovementMenu: make('ShipTooltipMovementMenu'),
        IdleAnimationStrategy: make('IdleAnimationStrategy'), ReplayAnimationStrategy: make('ReplayAnimationStrategy'), Ship: make('Ship'),
        ReplayUI: new Proxy(function () { /* class */ }, { construct: (_t, args) => { log.push(['new', 'ReplayUI', summarise(args)]); const ui: Any = ext('replayUI', { activate: () => { log.push(['replayUI.activate']); return ui; } }); return ui; } }),
        UIManager: new Proxy(function () { /* class */ }, { construct: (_t, args) => { log.push(['new', 'UIManager', summarise(args)]); return ext('uiManager', { canShowSystemInfoMenu: () => true }); } }),
        // applyScale (upstream 2026-12-02): onZoomEvent resizes the card before anything else runs.
        ShipTooltip: new Proxy(function () { /* class */ }, {
            construct: (_t, args) => { log.push(['new', 'ShipTooltip', summarise(args)]); return tooltip(...args); },
            get: (t, key) => key === 'applyScale' ? (...args: unknown[]) => { log.push(['ShipTooltip.applyScale', summarise(args)]); } : (t as Any)[key]
        }),
        SelectFromShips: new Proxy(function () { /* class */ }, { construct: (_t, args) => { log.push(['new', 'SelectFromShips', summarise(args)]); return ext('picker', { destroyed: false }); } }),
        matchMedia: make('matchMedia'),
        confirm: make('confirm')
    };
    if (ext_.globals) Object.assign(globals, ext_.globals(make, log));
    return { globals, gamedata, icons, converter, make, iconFor };
}

export function payloads(ships: Any[]) {
    const element = document.getElementById('sysbtn');
    const p1 = { ship: ships[0], hex: { q: 1, r: 1 }, system: ships[0].systems[0], element, up: false, button: 0, target: ships[1], shooter: ships[0],
        weapons: [new Weapon({ id: 31, ballistic: true })], weapon: new Weapon({ id: 31, ballistic: true, hextarget: true }), shipId: 2, select: true, toggle: false,
        type: 'BDEW', active: true, structure: { id: 41, name: 'structure', location: 1 }, showInfo: true, near: [2], size: 2, color: 'red', opacity: 0.5, dock: null,
        movement: ships[0].movement[0], totalRequired: 3, remainginRequired: 1, craft: null };
    const p2 = { ...p1, ship: ships[1], hex: { q: 5, r: 5 }, system: ships[1].systems[0], up: true, button: 2, near: [1, 2, 3], shipId: 9, active: false,
        select: false, toggle: true, type: 'MDEW', showInfo: false, weapons: [], shooter: ships[1], target: ships[0], zoom: 2.25 };
    const p3 = { ...p1, ship: ships[5], near: [], button: undefined, system: { id: 99, name: 'Plain', ballistic: false }, shipId: 1, select: true, type: 'BDEW', active: false };
    // Exactly two units under the click (the pending-dock one is filtered out), no button, an own ship
    // hovered with hex weapons selected, a split-shot system.
    const p4 = { ...p1, near: [1, 3, 8], button: undefined, ship: ships[0], system: { id: 98, name: 'Splitter', canSplitShots: true }, shipId: 2, type: 'BDEW', active: true };
    return [p1, p2, p3, p4];
}

export function scenario(C: LegacyWorld, w: ReturnType<typeof world>, log: unknown[], state: State, ships: Any[], STRATEGIES: string[], PHASE: Record<string, number>, ext_: Extension = {}) {
    const out: Record<string, unknown> = {};
    if (ext_.before) ext_.before(C, w, out);
    out.statics = toPlain([
        C.PhaseStrategy.EDF_NET_PREVIEW_PHASES, C.PhaseStrategy.isOffBoardForEdf(w.iconFor(8)), C.PhaseStrategy.isOffBoardForEdf(w.iconFor(1)), C.PhaseStrategy.isOffBoardForEdf(null),
        C.PhaseStrategy.getStowedEdfRadius(ships[0]), C.PhaseStrategy.getEdfRadiusForShip(ships[0]), C.PhaseStrategy.shipCarriesEdf(ships[1]), C.PhaseStrategy.anyEdfNetPresent()
    ]);
    for (const name of STRATEGIES) {
        log.push(['=== strategy', name]);
        w.gamedata.gamephase = PHASE[name]!;
        w.gamedata.selectedSystems = [];
        w.gamedata.showLoS = false;
        Object.assign(state, { hex: false, vortexOpen: true, gateOpen: false, coarse: false });
        const strategy = new C[name](w.converter);
        if (name === 'PhaseStrategy') strategy.animationStrategy = w.make('baseAnimation'); // abstract: its subclasses always set one
        out[name + ':keys'] = forInKeys(strategy);
        out[name + ':activate'] = outcome(() => strategy.activate(w.icons, w.make('ew'), w.make('ballistic'), w.gamedata, w.make('webglScene'), w.make('shipWindows'), () => log.push(['done callback'])) === strategy);
        vi.runOnlyPendingTimers();
        const keys = forInKeys(strategy).filter((key) => typeof strategy[key] === 'function');
        const events = keys.filter((key) => /^on[A-Z]/.test(key));
        const others = keys.filter((key) => !/^on[A-Z]/.test(key) && !['activate', 'deactivate', 'update', 'onEvent', 'done', 'constructor'].includes(key));
        const results: unknown[] = [];
        out[name + ':domAfterActivate'] = document.body.innerHTML;
        payloads(ships).forEach((payload, index) => {
            state.hex = index === 1 || index === 3;
            state.coarse = index === 2;
            w.gamedata.showLoS = index === 2;
            w.gamedata.rules.friendlyFire = index === 3 ? 1 : 0;
            ships[0].rolled = index === 3;
            if (index === 1) {
                // The hovered system is also selected (one arc, not two), and a non-hex weapon is selected.
                const both = { id: 77, arc: true, ship: ships[0] };
                w.gamedata.selectedSystems = [both, new Weapon({ id: 78, hextarget: false })];
                (payload as Any).system = both;
            }
            if (index === 3) w.iconFor(2).BDEWSprite = { id: 'already shown' };
            if (index === 3) { strategy._startHexRuler = { q: 2, r: 2 }; strategy._lastHoveredHex = null; } // a ruler started earlier: toggling LoS on draws from it
            for (const key of events) {
                results.push([key, index, outcome(() => summarise(strategy.onEvent(key.slice(2), payload)))]);
                if (key === 'onMouseMoveEvent') results.push([key, index, 'again', outcome(() => summarise(strategy.onEvent(key.slice(2), payload)))]);
                // One unit under the pointer: a click with no button (index 2), an own ship hovered with hex weapons selected (index 3).
                if (key === 'onClickEvent' && index === 2) results.push([key, index, 'one unit', outcome(() => summarise(strategy.onEvent('ClickEvent', { ...payload, near: [5] })))]);
                if (key === 'onMouseMoveEvent' && index === 3) results.push([key, index, 'own ship', outcome(() => summarise(strategy.onEvent('MouseMoveEvent', { ...payload, near: [1] })))]);
            }
            w.iconFor(2).BDEWSprite = null;
            vi.runOnlyPendingTimers();
            out[`${name}:dom${index}`] = document.body.innerHTML;
        });
        const [p1] = payloads(ships);
        for (const key of others) results.push([key, outcome(() => summarise(strategy[key](ships[0], p1, false, true)))]);
        vi.runOnlyPendingTimers();
        out[name + ':results'] = results;
        out[name + ':update'] = outcome(() => summarise(strategy.update(w.gamedata)));
        out[name + ':done'] = outcome(() => summarise(strategy.done()));
        out[name + ':deactivate'] = outcome(() => summarise(strategy.deactivate()));
        // Selecting while inactive: the charge crosshair must stay off.
        out[name + ':inactiveSelect'] = outcome(() => summarise(strategy.onEvent('OpenShipWindowFor', { ship: ships[0], select: true })));
        vi.runOnlyPendingTimers();
        out[name + ':state'] = summarise(Object.fromEntries(Object.entries(strategy).filter(([, v]) => typeof v !== 'function')));
        out[name + ':dom'] = document.body.innerHTML;
    }
    if (ext_.after) ext_.after(C, w, out);
    return out;
}

/**
 * Run the scenario over the given strategies in both worlds - the legacy files in a sandbox, then the TS
 * ports published on window - with fake timers, the same DOM and the same fixture. Returns both results
 * (the recorder log under `log`). Call inside a test that restores timers and mocks afterwards.
 */
export function compareStrategies(FILES: string[], STRATEGIES: string[], PHASE: Record<string, number>, ext_: Extension = {}) {
    vi.useFakeTimers();
    vi.setSystemTime(1_700_000_000_000);
    const state: State = { hex: false, vortexOpen: true, gateOpen: false, coarse: false };

    document.body.innerHTML = DOM;
    const legacyLog: unknown[] = [];
    const legacyShips = fleet();
    ext_.ships?.(legacyShips);
    const lw = world(legacyLog, state, legacyShips, ext_);
    const legacy = createLegacyWorld(FILES, {
        document, $: window.$, jQuery: window.$, Date, CustomEvent: window.CustomEvent,
        setTimeout: (...a: Parameters<typeof setTimeout>) => setTimeout(...a), clearTimeout: (id: number) => clearTimeout(id),
        setInterval: (...a: Parameters<typeof setInterval>) => setInterval(...a), clearInterval: (id: number) => clearInterval(id),
        dispatchEvent: (event: Event) => { legacyLog.push(['dispatchEvent', event.type]); return true; },
        console: { log: (...a: unknown[]) => legacyLog.push(['console.log', String(a[0])]), warn: (...a: unknown[]) => legacyLog.push(['console.warn', String(a[0])]), error: (...a: unknown[]) => legacyLog.push(['console.error', String(a[0])]) },
        ...lw.globals
    });
    const legacyResult: Record<string, unknown> = scenario(legacy, lw, legacyLog, state, legacyShips, STRATEGIES, PHASE, ext_);
    legacyResult.log = toPlain(legacyLog);

    vi.setSystemTime(1_700_000_000_000);
    document.body.innerHTML = DOM;
    const tsLog: unknown[] = [];
    const tsShips = fleet();
    ext_.ships?.(tsShips);
    const tw = world(tsLog, state, tsShips, ext_);
    Object.assign(window, tw.globals);
    vi.spyOn(window, 'dispatchEvent').mockImplementation((event: Event) => { tsLog.push(['dispatchEvent', event.type]); return true; });
    vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { tsLog.push(['console.log', String(a[0])]); });
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { tsLog.push(['console.warn', String(a[0])]); });
    vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { tsLog.push(['console.error', String(a[0])]); });
    loadPortedFiles(FILES, window);
    const tsResult: Record<string, unknown> = scenario(window as unknown as LegacyWorld, tw, tsLog, state, tsShips, STRATEGIES, PHASE, ext_);
    tsResult.log = toPlain(tsLog);

    return { legacyResult, tsResult };
}
