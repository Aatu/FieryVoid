/**
 * Legacy vs TS: client/UI/confirm.js, PART B (legacy lines 2106-3749): the saved-fleet dialogs (fleetDialogShell,
 * fleetNotice(Html), showLoadFleet, showSaveFleet), the basic dialogs every other file calls (error, confirm,
 * warning, confirmWithOptions, confirmOrSurrender, exception), attachStepper, askForMultipleValues,
 * hyperplasmaIntercept, the LCV-rail dialogs and sections, the Docking Bay ship dialogs and sections, and
 * hangarLaunch.
 *
 * Each world loads its own object (the legacy sandbox's `confirm`, window.confirm for the port), which it calls
 * itself through (`confirm.`, `window.confirm.`). HangarShared is real in both (legacy file / ported TS; it is
 * pure). Every other collaborator (gamedata.getShip, shipManager.systems.isDestroyed, the LCV / bay helpers of
 * shipTooltipFireMenu.js, DeploymentDock, the refresh hooks, alert, console.dir, the other half's
 * hangarLaunchNoSplit) is a logging stub answering from that world's own copy of the same seeded fixture
 * (carriers with LCV rails, Docking Bays and hangars, LCVs and ships, pending orders, thrust left); the stubs that
 * clear or queue orders really do so on the fixture. The callbacks handed to the dialogs log their `this` and
 * arguments (and some throw).
 *
 * The page's real jQuery (fx off, so fades end at once) and the jsdom DOM are shared. A seeded sequence opens
 * dialogs and sections, then drives them through the built DOM: OK / cancel / surrender / option clicks, checkbox
 * toggles, typing into the number inputs (input / keyup / change / blur), stepper presses, add/remove-shot links,
 * Enter / Escape keydowns, and calls on the returned sections (commit, hasOverflow, selectedBayIds, refit). After
 * every step: the outcome (incl. thrown errors), the body HTML with every input's value / checked / disabled and
 * the focused element, and the fixture's ships (pending orders) are compared.
 */
import { describe, expect, it } from 'vitest';
import { createConfirm } from '../../source/public/client-ts/UI/confirm';
import { createHangarShared } from '../../source/public/client-ts/hangarShared';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;

interface Env { log: unknown[]; cbs: number }
let active: Env = { log: [], cbs: 0 };

const elDesc = (el: Any): string => {
    if (!el || typeof el.nodeType !== 'number') return String(el);
    const all = Array.from(document.body.querySelectorAll('*'));
    return `${String(el.nodeName).toLowerCase()}.${el.className || ''}@${all.indexOf(el)}`;
};
const sum = (v: Any): unknown => {
    if (v && typeof v === 'object') {
        if (typeof v.isDefaultPrevented === 'function' && 'type' in v) return `event:${v.type}:${elDesc(v.currentTarget)}`;
        if (v.jquery) return `$[${Array.from(v as ArrayLike<unknown>).map(elDesc).join(',')}]`;
        if (typeof v.nodeType === 'number') return elDesc(v);
        if (Array.isArray(v)) return v.map(sum);
    }
    return summarise(v);
};
const note = (name: string, args: unknown[]) => { active.log.push([name, args.map(sum)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

const CLASSES = ['Tug', 'Lander', 'Cutter'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const n = R.int(5, 9);
    const ids: Any[] = Array.from({ length: n }, (_, i) => (R.chance(0.1) ? String(10 + i) : 10 + i));
    let sysId = 100;
    const otherId = (self: Any) => R.pick(ids.filter((x) => x != self));
    const ships: Any[] = [];
    for (let i = 0; i < n; i++) {
        ships.push({
            id: ids[i], name: R.pick(['Alpha', 'Beta <i>', 'Gamma & Co', 'Delta']) + ' ' + i, phpclass: R.pick(CLASSES),
            fxBoxes: R.pick<Any>([1, 2, 3, 4, 6, '2']), fxThrust: R.pick<Any>([0, 1, 3, '2', undefined]), fxLcv: R.chance(0.5),
            forcedDeployDock: R.chance(0.15), systems: [] as Any[]
        });
    }
    for (let i = 0; i < n; i++) {
        const ship = ships[i];
        const sys = ship.systems;
        const railCount = i < 2 ? R.int(1, 3) : (R.chance(0.3) ? R.int(1, 2) : 0);
        for (let k = 0; k < railCount; k++) {
            const rail: Any = {
                id: sysId++, name: 'dockingCollar', isLCVRail: true,
                lcvDocked: R.pick<Any>([null, null, undefined, { shipId: otherId(ship.id) }, { shipId: String(otherId(ship.id)) }, { shipId: 0 }]),
                pendingLcvDockOrders: R.pick<Any>([undefined, undefined, [], [{ shipId: otherId(ship.id), thrustLeft: 1 }], 'bad']),
                pendingLcvLaunchOrders: R.pick<Any>([undefined, [], [{ shipId: otherId(ship.id) }]]),
                pendingLcvDeployStartOrders: R.pick<Any>([undefined, [], [{ shipId: otherId(ship.id) }], [{ shipId: String(otherId(ship.id)) }], [{ shipId: '0' }], [{ shipId: 99 }]]),
                fxDestroyed: R.chance(0.15), fxLaunchable: R.chance(0.75)
            };
            if (R.chance(0.2)) { const d = R.chance(0.5); rail.isDestroyed = fn('rail.isDestroyed', () => d); }
            if (R.chance(0.6)) rail.refreshHangarTooltip = fn('rail.refreshHangarTooltip');
            sys.push(rail);
        }
        const bayCount = (i === 2 || i === 3) ? R.int(1, 2) : (R.chance(0.25) ? 1 : 0);
        for (let k = 0; k < bayCount; k++) {
            const order = () => ({ shipId: R.pick<Any>([otherId(ship.id), String(otherId(ship.id))]), boxes: R.pick<Any>([1, 2, 3, undefined, '2']), phpclass: R.pick(CLASSES) });
            const bay: Any = {
                id: sysId++, name: 'hangar', isDockingBay: true,
                shipLaunchRates: R.chance(0.85) ? Object.fromEntries(CLASSES.map((c) => [c, R.pick<Any>([0, 1, 1, 2, 2, 3, '3'])])) : undefined,
                twoTurnShipClasses: R.pick<Any>([undefined, [], ['Lander'], ['Tug', 'Cutter']]),
                pendingBayShipDockOrders: R.chance(0.35) ? Array.from({ length: R.int(0, 2) }, order) : undefined,
                pendingBayShipLaunchOrders: R.chance(0.3) ? Array.from({ length: R.int(0, 2) }, order) : undefined,
                pendingBayShipDeployStartOrders: R.chance(0.4) ? Array.from({ length: R.int(1, 3) }, order) : undefined,
                pendingDockOrders: R.chance(0.15) ? [{ count: R.pick([0, 2]) }] : undefined,
                pendingLaunchOrders: R.chance(0.15) ? [{ size: R.pick([0, 1]) }] : undefined,
                fxCapacity: R.int(0, 12),
                fxStoredShips: Array.from({ length: R.int(0, 3) }, order),
                hangarUsage: R.chance(0.3) ? [{ occupancy: [{ systemId: sysId - 1 }] }] : undefined
            };
            if (R.chance(0.6)) bay.refreshHangarTooltip = fn('bay.refreshHangarTooltip');
            sys.push(bay);
        }
        const hangarCount = R.chance(0.5) ? R.int(1, 3) : 0;
        for (let k = 0; k < hangarCount; k++) {
            if (R.chance(0.1)) { sys.push(null); continue; }
            sys.push({
                id: sysId++, name: R.pick(['hangar', 'catapult', 'fighterRail', 'engine']), isShadowHangar: R.chance(0.3),
                hangarUsage: R.pick<Any>([undefined, [], [{ occupancy: [{ systemId: R.int(100, sysId) }] }], [{}], [{ occupancy: [{ systemId: String(sysId + 1) }] }]])
            });
        }
    }
    const gamedata: Any = { name: R.pick<Any>(['Second Contact', 'A "B" <&>', '', undefined]), turn: R.pick<Any>([0, 3, 7, undefined]), gamephase: R.pick([-2, 1, 3]) };
    return { ships, gamedata };
}
type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; helpers: boolean; refresh: boolean; deploy: 'none' | 'bare' | 'full'; launchable: boolean }

const h = (a: Any, b: Any, salt: number) => ((Number(a) * 31 + Number(b) * 17 + salt * 13) % 7 + 7) % 7 < 4;

function makeGlobals(fx: Fixture, spec: Spec) {
    const ships = fx.ships;
    const getShip = (id: Any) => ships.find((s: Any) => s.id == id) ?? null;
    const rails = (s: Any) => s.systems.filter((x: Any) => x && x.isLCVRail);
    const bays = (s: Any) => s.systems.filter((x: Any) => x && x.isDockingBay);
    const g: Record<string, unknown> = {};
    const gamedata: Any = fx.gamedata;
    gamedata.getShip = fn('gamedata.getShip', getShip);
    g.gamedata = gamedata;
    g.shipManager = { systems: { isDestroyed: fn('shipManager.systems.isDestroyed', (_c: Any, r: Any) => !!r.fxDestroyed) } };
    g.alert = fn('alert');
    if (spec.helpers) {
        g.findEligibleLCVRailsForDock = fn('findEligibleLCVRailsForDock', (lcv: Any) => ships
            .filter((c: Any) => c !== lcv && rails(c).length && h(c.id, lcv.id, 1))
            .map((c: Any) => ({ ship: c, rails: rails(c).filter((r: Any) => !r.fxDestroyed && !(r.lcvDocked && r.lcvDocked.shipId)
                && !(Array.isArray(r.pendingLcvDockOrders) && r.pendingLcvDockOrders.length)) })));
        g.findEligibleLCVsForRecover = fn('findEligibleLCVsForRecover', (c: Any) => ships.filter((s: Any) => s !== c && s.fxLcv && h(s.id, c.id, 2)));
        g.findEligibleBaysForShipDock = fn('findEligibleBaysForShipDock', (ship: Any) => ships
            .filter((c: Any) => c !== ship && bays(c).length && h(c.id, ship.id, 4))
            .map((c: Any) => ({ ship: c, bays: bays(c).filter((b: Any) => h(b.id, ship.id, 5)) })));
        g.findEligibleBayShipsForRecover = fn('findEligibleBayShipsForRecover', (c: Any) => {
            const bs = bays(c);
            if (!bs.length) return [];
            return ships.filter((s: Any) => s !== c && !s.fxLcv && h(s.id, c.id, 6)).map((s: Any) => ({ ship: s, bay: bs[Number(s.id) % bs.length] }));
        });
        g.bayLaunchableShips = fn('bayLaunchableShips', (_c: Any, bay: Any) =>
            (bay.fxStoredShips || []).filter((e: Any, i: number) => h(e.shipId, bay.id, 7 + i)).map((e: Any) => ({ ...e })));
    }
    if (spec.launchable) g.hasLaunchableBayShip = fn('hasLaunchableBayShip', (s: Any) => bays(s).some((b: Any) => (b.fxStoredShips || []).length > 0));
    g.lcvQueuedDockRail = fn('lcvQueuedDockRail', (lcv: Any) => {
        for (const c of ships) for (const r of rails(c)) {
            if (Array.isArray(r.pendingLcvDockOrders) && r.pendingLcvDockOrders.some((o: Any) => o.shipId == lcv.id)) return { carrier: c, rail: r };
        }
        return null;
    });
    g.lcvRemainingThrust = fn('lcvRemainingThrust', (lcv: Any) => lcv.fxThrust);
    g.lcvRailLabel = fn('lcvRailLabel', (c: Any, r: Any) => `LCV Rail ${c && c.systems ? c.systems.indexOf(r) + 1 : '?'}`);
    g.clearQueuedLcvDock = fn('clearQueuedLcvDock', (lcv: Any) => {
        for (const c of ships) for (const r of rails(c)) {
            if (!Array.isArray(r.pendingLcvDockOrders)) continue;
            const kept = r.pendingLcvDockOrders.filter((o: Any) => o.shipId != lcv.id);
            if (kept.length !== r.pendingLcvDockOrders.length) { r.pendingLcvDockOrders = kept; r.pendingLcvDockOrdersDirty = true; }
        }
    });
    g.isLCVRailSystem = fn('isLCVRailSystem', (s: Any) => !!(s && s.isLCVRail));
    g.lcvRailLaunchable = fn('lcvRailLaunchable', (_c: Any, s: Any) => !!(s && s.isLCVRail && s.lcvDocked && s.fxLaunchable));
    g.bayQueuedDock = fn('bayQueuedDock', (ship: Any) => {
        for (const c of ships) for (const b of bays(c)) {
            if (Array.isArray(b.pendingBayShipDockOrders) && b.pendingBayShipDockOrders.some((o: Any) => o.shipId == ship.id)) return { carrier: c, bay: b };
        }
        return null;
    });
    g.bayShipBoxes = fn('bayShipBoxes', (s: Any) => s.fxBoxes);
    g.bayFreeBoxesForShips = fn('bayFreeBoxesForShips', (_c: Any, bay: Any, exclude: Any) => {
        let free = bay.fxCapacity;
        for (const e of bay.fxStoredShips || []) free -= parseInt(e.boxes || 0, 10);
        for (const o of bay.pendingBayShipDockOrders || []) if (o.shipId != exclude) free -= parseInt(o.boxes || 0, 10);
        return free;
    });
    g.clearQueuedBayShipDock = fn('clearQueuedBayShipDock', (ship: Any) => {
        for (const c of ships) for (const b of bays(c)) {
            if (!Array.isArray(b.pendingBayShipDockOrders)) continue;
            const kept = b.pendingBayShipDockOrders.filter((o: Any) => o.shipId != ship.id);
            if (kept.length !== b.pendingBayShipDockOrders.length) { b.pendingBayShipDockOrders = kept; b.pendingBayShipDockOrdersDirty = true; }
        }
    });
    g.bayShipOrderFor = fn('bayShipOrderFor', (s: Any, t: Any) => ({ shipId: parseInt(s.id, 10), boxes: s.fxBoxes, phpclass: s.phpclass, thrustLeft: t ? s.fxThrust : undefined }));
    g.bayOrderBoxes = fn('bayOrderBoxes', (o: Any) => parseInt(o.boxes || 0, 10));
    g.bayOrderClass = fn('bayOrderClass', (o: Any) => String(o.phpclass));
    if (spec.refresh) {
        g.refreshFiringHangarTooltips = fn('refreshFiringHangarTooltips');
        g.refreshDeploymentUIForDeployStart = fn('refreshDeploymentUIForDeployStart');
        g.selectShipInDeploymentPhase = fn('selectShipInDeploymentPhase');
    }
    if (spec.deploy === 'bare') g.DeploymentDock = {};
    if (spec.deploy === 'full') {
        g.DeploymentDock = {
            unqueueLcvDeployDock: fn('DeploymentDock.unqueueLcvDeployDock', (lcv: Any) => {
                for (const c of ships) for (const r of rails(c)) {
                    if (Array.isArray(r.pendingLcvDeployStartOrders)) r.pendingLcvDeployStartOrders = r.pendingLcvDeployStartOrders.filter((o: Any) => o.shipId != lcv.id);
                }
            }),
            unqueueBayShipDeployDock: fn('DeploymentDock.unqueueBayShipDeployDock', (s: Any) => {
                for (const c of ships) for (const b of bays(c)) {
                    if (Array.isArray(b.pendingBayShipDeployStartOrders)) b.pendingBayShipDeployStartOrders = b.pendingBayShipDeployStartOrders.filter((o: Any) => o.shipId != s.id);
                }
            }),
            queueBayShipDeployDock: fn('DeploymentDock.queueBayShipDeployDock', (c: Any, s: Any) => {
                if (!h(c.id, s.id, 3)) return 0;
                const b = bays(c)[0];
                if (b) (b.pendingBayShipDeployStartOrders = b.pendingBayShipDeployStartOrders || []).push({ shipId: s.id, boxes: s.fxBoxes });
                return true;
            })
        };
    }
    return g;
}

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'alert', 'findEligibleLCVRailsForDock', 'findEligibleLCVsForRecover', 'findEligibleBaysForShipDock',
    'findEligibleBayShipsForRecover', 'bayLaunchableShips', 'hasLaunchableBayShip', 'lcvQueuedDockRail', 'lcvRemainingThrust', 'lcvRailLabel',
    'clearQueuedLcvDock', 'isLCVRailSystem', 'lcvRailLaunchable', 'bayQueuedDock', 'bayShipBoxes', 'bayFreeBoxesForShips', 'clearQueuedBayShipDock',
    'bayShipOrderFor', 'bayOrderBoxes', 'bayOrderClass', 'refreshFiringHangarTooltips', 'refreshDeploymentUIForDeployStart',
    'selectShipInDeploymentPhase', 'DeploymentDock', 'HangarShared', 'confirm'];

interface World { C: Any; set(key: string, value: unknown): void; get(key: string): unknown }

const MSGS: Any[] = ['Are you sure?', 'Ship <b>Alpha</b> &amp; co', '', undefined, 42];
const VALUES = ['', '0', '1', '2', '3', '4', '5', '6', '7', '9', '12', '13', '18', '-1', 'abc', '2.5', '99'];
const EVENT_SEQS = [['input'], ['keyup'], ['change'], ['blur'], ['input', 'change'], ['keyup', 'blur'], [], [], []];
const CLICKABLE = '.confirmok, .confirmcancel, .surrender, .confirmokoption, .confirmcanceloption, .hpcAddShot, .hpcRemoveShot';

const flatSystems = (fx: Fixture) => fx.ships.flatMap((s: Any) => s.systems.filter(Boolean));

function snapshot() {
    const all = Array.from(document.body.querySelectorAll('*'));
    const inputs = all.filter((e) => e.tagName === 'INPUT').map((e: Any) => [e.value, e.checked, e.disabled]);
    return JSON.stringify([document.body.innerHTML, inputs, all.indexOf(document.activeElement as Element)]);
}

function runSteps(world: World, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 7 + 3);
    const C = world.C;
    const sections: Any[] = [];
    const record = (what: unknown, f: () => unknown) => {
        const out = outcome(f);
        env.log.push(['step', what, out, snapshot(), JSON.stringify(toPlain(fx.ships))]);
        return out;
    };
    const cb = (label: string) => {
        const r = R.next();
        if (r < 0.12) return undefined;
        const throws = r > 0.92;
        const name = `cb:${label}${env.cbs++}`;
        return function (this: Any, ...args: Any[]) { note(name, [this, ...args]); if (throws) throw new Error(name + ' failed'); };
    };
    const withRails = () => fx.ships.filter((s: Any) => s.systems.some((x: Any) => x && x.isLCVRail));
    const withBays = () => fx.ships.filter((s: Any) => s.systems.some((x: Any) => x && x.isDockingBay));
    const pickShip = (pool: Any[]) => (R.chance(0.06) ? R.pick<Any>([null, undefined, { name: 'Bare' }]) : R.pick(pool.length ? pool : fx.ships));
    const host = () => $('<div class="cfbHost"></div>').appendTo('body');
    const bayList = () => flatSystems(fx).filter((x: Any) => x.isDockingBay);
    const sectionOpts = () => {
        const k = R.int(0, 4);
        const salt = R.int(0, 6);
        const fc = fn('opts.fighterClaim', (bay: Any) => (Number(bay.id) + salt) % 4 === 0);
        return [undefined, {}, { fighterClaim: fc }, { onChange: fn('opts.onChange') }, { fighterClaim: fc, onChange: fn('opts.onChange') }][k];
    };
    const makeChecks = (withRows: boolean) => {
        const bl = bayList();
        const bs = bl.length ? bl : [{ id: 1 }];
        const h0 = host();
        return Array.from({ length: R.int(0, 4) }, () => {
            const $row = $('<div class="cfbRow"></div>').appendTo(h0);
            const c: Any = {
                bay: R.pick(bs), boxes: R.pick<Any>([1, 2, 3, 5, 1, 2, '2']), cls: R.pick(CLASSES),
                $chk: $('<input type="checkbox">').appendTo($row).prop('checked', R.chance(0.6))
            };
            if (withRows) { c.$row = $row; c.$why = R.chance(0.85) ? $('<span class="cfbWhy"></span>').appendTo($row) : null; }
            return c;
        });
    };
    const bayCallbacks = () => {
        const salt = R.int(0, 6);
        const baseFor = fn('baseFor', (bay: Any) => ({ free: (Number(bay.id) + salt) % 8, used: (Number(bay.id) + salt) % 3 }));
        const otherClass = fn('otherClass', (bay: Any) => [null, null, 'Tug', 'Lander'][(Number(bay.id) + salt) % 4]);
        const fighterClaim = R.chance(0.5) ? undefined : fn('fighterClaim', (bay: Any) => (Number(bay.id) + salt) % 5 === 0);
        return { baseFor, otherClass, fighterClaim };
    };

    const OPENERS: Record<string, () => unknown> = {
        fleetNotice: () => C.fleetNotice(R.pick(MSGS), R.pick([undefined, 'Fleet saved'])),
        fleetNoticeHtml: () => C.fleetNoticeHtml(R.pick(['<ul><li>A</li></ul>', '', undefined]), R.pick([undefined, '', 'Units Not Loaded'])),
        fleetDialogShell: () => {
            const e = C.fleetDialogShell(R.pick(['T', '<i>T</i>']), R.pick([undefined, '', 'Sub']), R.pick([undefined, '', '<p>b</p>']), R.pick([undefined, '', 'Go']));
            e.appendTo('body');
            return e.length;
        },
        showLoadFleet: () => C.showLoadFleet(R.pick(['Fleet A', '<b>X</b>']),
            R.pick<Any>([undefined, {}, { hasDamage: true }, { hasDamage: false, hasCrits: null }, { hasDamage: 0, hasCrits: 1 }, { hasCrits: false }, { hasDamage: false, hasCrits: false }]),
            cb('load')),
        showSaveFleet: () => {
            const gd = fx.gamedata as Any;
            const mode = R.int(0, 4);
            if (mode === 1) { gd.name = R.pick(['Second Contact', 'A "B" <&>', '']); gd.turn = R.pick([0, 5, undefined]); gd.gamephase = R.pick([-2, 1]); }
            if (mode === 2) world.set('gamedata', undefined);
            try { return C.showSaveFleet(cb('save'), R.pick<Any>([undefined, {}, { offerTransient: true }, { offerTransient: 0 }])); } finally { world.set('gamedata', gd); }
        },
        error: () => C.error(R.pick(MSGS), cb('error')),
        confirm: () => C.confirm(R.pick(MSGS), cb('ok'), cb('cancel')),
        warning: () => C.warning(R.pick(MSGS)),
        confirmWithOptions: () => C.confirmWithOptions(R.pick(MSGS), R.pick(['Yes', '<b>Y</b>']), R.pick(['No', '']), cb('opt')),
        confirmOrSurrender: () => C.confirmOrSurrender(R.pick(MSGS), cb('commit'), cb('surrender')),
        exception: () => C.exception(R.chance(0.08) ? null : { code: R.pick<Any>([undefined, 0, 500, 'E1']), logid: R.pick<Any>([undefined, 77]), error: R.pick<Any>(['Boom', '<i>bad</i>', undefined]) }),
        attachStepper: () => {
            const field = $('<input type="number" class="cfbStep">');
            for (const a of ['min', 'max', 'step']) { const v = R.pick<Any>([undefined, '0', '1', '3', '6', 'x', '-2', '10']); if (v !== undefined) field.attr(a, v); }
            field.val(R.pick(['', '0', '2', '5', '9', '11']));
            field.on('change', fn('stepper.change', function (this: Any) { return undefined; }));
            if (R.chance(0.9)) field.appendTo(host());
            return C.attachStepper(field);
        },
        askForMultipleValues: () => {
            const inputs = Array.from({ length: R.int(1, 4) }, (_, i) => {
                const item: Any = { id: R.pick<Any>([`r${i}`, i, `${i}`]), label: R.pick(['Dice', 'Set <b>dmg</b>', '']) };
                for (const [k, vals] of [['min', [undefined, 0, 1, 2]], ['max', [undefined, 0, 3, 6, 12, '8', 12]], ['value', [undefined, undefined, 0, 2, 5, 20, '3']],
                    ['unit', [undefined, undefined, 'pts']]] as Array<[string, Any[]]>) { const v = R.pick(vals); if (v !== undefined) item[k] = v; }
                if (R.chance(0.5)) item.multiplier = R.pick([true, 2]);
                if (R.chance(0.4)) {
                    item.extra = { max: R.pick<Any>([0, 6, 12, 18, '12']) };
                    for (const [k, vals] of [['value', [undefined, 0, 6, 7, 30]], ['min', [undefined, 0, 2]], ['label', [undefined, 'set dmg', '']], ['step', [undefined, 0, 1, 6, '6', -1]]] as Array<[string, Any[]]>) {
                        const v = R.pick(vals); if (v !== undefined) item.extra[k] = v;
                    }
                }
                return item;
            });
            return C.askForMultipleValues(R.pick(MSGS), inputs, cb('values'), R.pick<Any>([undefined, {}, { cssClass: 'hpcConfirm' }]));
        },
        hyperplasmaIntercept: () => C.hyperplasmaIntercept(R.pick<Any>(['Cutter', '', null, 'A <b>']), R.pick<Any>([0, -2, 1, 3, 5, 9, '7', 'x', null, 12, 4]), cb('dice')),
        lcvDock: () => C.lcvDock(pickShip(fx.ships.filter((s: Any) => s.fxLcv))),
        lcvRecover: () => C.lcvRecover(pickShip(withRails())),
        appendLcvRecoverSection: () => { const s = C.appendLcvRecoverSection(host(), pickShip(withRails())); sections.push(s); return s; },
        lcvLaunch: () => C.lcvLaunch(pickShip(withRails())),
        appendLcvLaunchSection: () => { const s = C.appendLcvLaunchSection(host(), pickShip(withRails())); sections.push(s); return s; },
        appendLcvDeployDockSection: () => {
            const unset = R.chance(0.1);
            const keep = world.get('isLCVRailSystem');
            if (unset) world.set('isLCVRailSystem', undefined);
            try { const s = C.appendLcvDeployDockSection(host(), pickShip(withRails())); sections.push(s); return s; } finally { world.set('isLCVRailSystem', keep); }
        },
        bayShipDock: () => C.bayShipDock(pickShip(fx.ships)),
        appendBayShipRecoverSection: () => { const s = C.appendBayShipRecoverSection(host(), pickShip(withBays()), sectionOpts()); sections.push(s); return s; },
        appendBayShipLaunchSection: () => { const s = C.appendBayShipLaunchSection(host(), pickShip(withBays()), sectionOpts()); sections.push(s); return s; },
        bayShipLaunch: () => C.bayShipLaunch(pickShip(withBays())),
        appendBayShipDeployDockSection: () => { const s = C.appendBayShipDeployDockSection(host(), pickShip(withBays())); sections.push(s); return s; },
        bayShipDeployDockCarrierPicker: () => C.bayShipDeployDockCarrierPicker(pickShip(fx.ships),
            R.chance(0.1) ? R.pick<Any>([undefined, [], 'x']) : withBays().filter(() => R.chance(0.7))),
        hangarLaunch: () => C.hangarLaunch(R.pick(fx.ships.filter((s: Any) => s.systems.some((x: Any) => x && x.name !== 'dockingCollar')).concat(fx.ships.slice(0, 1)))),
        bayShipLabel: () => C.bayShipLabel(R.pick<Any>([...withBays(), null, { name: 'NoSys' }]), R.pick<Any>([...bayList(), {}])),
        bayShipBayProblem: () => {
            const checks = makeChecks(false);
            const { baseFor, otherClass, fighterClaim } = bayCallbacks();
            const extra = checks.length && R.chance(0.5) ? R.pick(checks) : null;
            const bay = checks.length && R.chance(0.85) ? R.pick(checks).bay : R.pick<Any>([...bayList(), {}]);
            return C.bayShipBayProblem(checks, bay, extra, baseFor, otherClass, fighterClaim);
        },
        bayShipSelectionProblem: () => { const checks = makeChecks(false); const b = bayCallbacks(); return C.bayShipSelectionProblem(checks, b.baseFor, b.otherClass, b.fighterClaim); },
        refitBayShipRows: () => { const checks = makeChecks(true); const b = bayCallbacks(); return C.refitBayShipRows(checks, b.baseFor, b.otherClass, b.fighterClaim); },
        setDialogRowBlocked: () => {
            const h0 = host();
            const $row = $('<div class="cfbRow" title="t"></div>').appendTo(h0);
            const $c = $('<input type="checkbox">').appendTo($row);
            const $why = R.chance(0.8) ? $('<span></span>').appendTo($row) : null;
            return C.setDialogRowBlocked($row, $c, $why, R.pick<Any>(['', null, undefined, 'too big', 'x', 'fighters are using the bay']));
        }
    };
    // Weighted: the dialog families more often than the small helpers.
    const WEIGHTS: Record<string, number> = {
        fleetNotice: 1, fleetNoticeHtml: 1, fleetDialogShell: 1, showLoadFleet: 3, showSaveFleet: 3, error: 2, confirm: 3, warning: 1, confirmWithOptions: 3,
        confirmOrSurrender: 2, exception: 2, attachStepper: 3, askForMultipleValues: 9, hyperplasmaIntercept: 8, lcvDock: 4, lcvRecover: 7,
        appendLcvRecoverSection: 2, lcvLaunch: 3, appendLcvLaunchSection: 2, appendLcvDeployDockSection: 4, bayShipDock: 4, appendBayShipRecoverSection: 5,
        appendBayShipLaunchSection: 5, bayShipLaunch: 5, appendBayShipDeployDockSection: 3, bayShipDeployDockCarrierPicker: 6, hangarLaunch: 5,
        bayShipLabel: 1, bayShipBayProblem: 5, bayShipSelectionProblem: 3, refitBayShipRows: 3, setDialogRowBlocked: 1
    };
    const bag = Object.entries(WEIGHTS).flatMap(([k, w]) => Array(w).fill(k) as string[]);

    const indexOf = (el: Element) => Array.from(document.body.querySelectorAll('*')).indexOf(el);
    const interact = () => {
        // Mostly the newest dialog's controls (the one on top), sometimes anything on the page.
        const top = $('.confirm').last();
        const scope = top.length && R.chance(0.7) ? top : $('body');
        const clickables = $(CLICKABLE, scope).toArray() as Element[];
        const checks = ($('input[type=checkbox]', scope).toArray() as Any[]).filter((e) => !e.disabled);
        const nums = $('input[type=number], input[type=text]', scope).toArray() as Any[];
        const steppers = $('.multi-value-step', scope).toArray() as Element[];
        const live = sections.filter((s) => s && ['commit', 'hasOverflow', 'selectedBayIds', 'refit'].some((m) => typeof s[m] === 'function'));
        const kinds: string[] = ['key'];
        if (clickables.length) kinds.push('click', 'click', 'click', 'click');
        if (checks.length) kinds.push('toggle', 'toggle', 'toggle', 'toggle');
        if (nums.length) kinds.push('type', 'type', 'type');
        if (steppers.length) kinds.push('step', 'step');
        if (live.length) kinds.push('section', 'section');
        const kind = R.pick(kinds);
        if (kind === 'toggle') {
            const el = R.pick(checks);
            return record(['toggle', indexOf(el)], () => { el.checked = !el.checked; $(el).trigger('change'); });
        }
        if (kind === 'type') {
            const el = R.pick(nums); const v = R.pick(VALUES); const evs = R.pick(EVENT_SEQS);
            return record(['type', indexOf(el), v, evs], () => { $(el).val(v); for (const ev of evs) $(el).trigger(ev); });
        }
        if (kind === 'step') {
            const el = R.pick(steppers);
            return record(['step', indexOf(el)], () => { $(el).trigger('mousedown'); });
        }
        if (kind === 'section') {
            const s = R.pick(live);
            const m = R.pick(['commit', 'hasOverflow', 'selectedBayIds', 'refit'].filter((x) => typeof s[x] === 'function'));
            return record(['section', sections.indexOf(s), m], () => s[m]());
        }
        if (kind === 'click') {
            const el = R.pick(clickables);
            return record(['click', indexOf(el), el.className], () => { $(el).trigger('click'); });
        }
        const key = R.pick(['Enter', 'Escape']);
        const target = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
        return record(['key', key, indexOf(target)], () => { $(target).trigger($.Event('keydown', { key, which: key === 'Enter' ? 13 : 27, keyCode: key === 'Enter' ? 13 : 27 })); });
    };
    const tweak = () => {
        const sys = R.pick(flatSystems(fx)) as Any;
        const id = R.pick(fx.ships).id;
        const which = R.int(0, 4);
        return record(['tweak', sys.id, which], () => {
            if (which === 0) sys.pendingLcvDockOrders = R.chance(0.5) ? [] : [{ shipId: id, thrustLeft: 2 }];
            if (which === 1) sys.pendingBayShipLaunchOrders = R.chance(0.5) ? [] : [{ shipId: id, boxes: 2, phpclass: R.pick(CLASSES) }];
            if (which === 2) sys.pendingBayShipDockOrders = R.chance(0.5) ? [] : [{ shipId: id, boxes: R.pick([1, 3]), phpclass: R.pick(CLASSES) }];
            if (which === 3) sys.lcvDocked = R.chance(0.5) ? null : { shipId: id };
            if (which === 4) sys.pendingLcvDeployStartOrders = [{ shipId: id }];
        });
    };

    for (let round = 0; round < 90; round++) {
        const name = R.pick(bag);
        record(['open', name], OPENERS[name]!);
        const k = R.int(0, 8);
        for (let j = 0; j < k; j++) interact();
        if (R.chance(0.15)) record(['wipe'], () => { document.body.innerHTML = ''; sections.length = 0; });
        if (R.chance(0.15)) tweak();
    }
}

interface Result { log: unknown[]; shape: unknown }

function prep(spec: Spec) {
    document.body.innerHTML = '';
    $.fx.off = true;
    const fx = makeFixture(spec.seed);
    const env: Env = { log: [], cbs: 0 };
    active = env;
    return { fx, env, globals: makeGlobals(fx, spec), dir: fn('console.dir') };
}

function runLegacy(spec: Spec): Result {
    const { fx, env, globals, dir } = prep(spec);
    const legacyConsole = Object.assign(Object.create(console), { dir });
    const W = createLegacyWorld(['client/hangarShared.js', 'client/UI/confirm.js'],
        { ...globals, $, jQuery: $, document, innerWidth: window.innerWidth, innerHeight: window.innerHeight, console: legacyConsole });
    const shape = { keys: forInKeys(W.confirm), plain: toPlain(W.confirm) };
    W.confirm.hangarLaunchNoSplit = fn('confirm.hangarLaunchNoSplit', () => 'noSplit');
    runSteps({ C: W.confirm, set: (k, v) => { W[k] = v; }, get: (k) => W[k] }, fx, spec, env);
    return { log: env.log, shape };
}

function runTs(spec: Spec): Result {
    const { fx, env, globals, dir } = prep(spec);
    const w = window as Any;
    const saved: Record<string, unknown> = {};
    const had: Record<string, boolean> = {};
    for (const k of GLOBAL_KEYS) { had[k] = k in w; saved[k] = w[k]; delete w[k]; }
    const savedDir = console.dir;
    try {
        Object.assign(w, globals);
        w.HangarShared = createHangarShared();
        console.dir = dir;
        w.confirm = createConfirm();
        const C = w.confirm;
        const shape = { keys: forInKeys(C), plain: toPlain(C) };
        C.hangarLaunchNoSplit = fn('confirm.hangarLaunchNoSplit', () => 'noSplit');
        runSteps({ C, set: (k, v) => { w[k] = v; }, get: (k) => w[k] }, fx, spec, env);
        return { log: env.log, shape };
    } finally {
        console.dir = savedDir;
        for (const k of GLOBAL_KEYS) { if (had[k]) w[k] = saved[k]; else delete w[k]; }
    }
}

const SPECS: Spec[] = Array.from({ length: 50 }, (_, i) => ({
    seed: 11 + i * 37, helpers: i % 7 !== 6, refresh: i % 3 !== 2, deploy: (['full', 'none', 'full', 'bare'] as const)[i % 4]!, launchable: i % 5 !== 4
}));

describe('client/UI/confirm.js part B (fleet, basic, value, LCV and Docking Bay dialogs)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBeGreaterThan(130);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (helpers ${s.helpers}, refresh ${s.refresh}, deploy ${s.deploy})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, DOM and fixture state after every step', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
        });
    });

    it('guards: every dialog opens, is driven both ways, reaches its key branches, and mostly does not throw', () => {
        const all: Any[] = [];
        for (const spec of SPECS) all.push(...runLegacy(spec).log);
        const steps = all.filter((e) => e[0] === 'step');
        expect.soft(steps.length, 'steps').toBeGreaterThan(5000);
        const opens = steps.filter((e) => e[1][0] === 'open');
        const counts: Record<string, [number, number]> = {};
        for (const e of opens) { const c = (counts[e[1][1]] ??= [0, 0]); c[0]++; if ('threw' in e[2]) c[1]++; }
        for (const [name, [n, threw]] of Object.entries(counts)) {
            expect.soft(n - threw, `${name} opened without throwing`).toBeGreaterThanOrEqual(15);
        }
        expect.soft(Object.keys(counts).length, 'openers used').toBe(32);
        const inter = steps.filter((e) => ['click', 'toggle', 'type', 'step', 'section'].includes(e[1][0]));
        expect.soft(inter.length, 'interactions').toBeGreaterThan(3000);
        expect.soft(inter.filter((e) => 'threw' in e[2]).length / inter.length, 'interaction throw rate').toBeLessThan(0.08);
        for (const kind of ['click', 'toggle', 'type', 'step', 'section', 'key', 'wipe', 'tweak']) {
            expect.soft(steps.filter((e) => e[1][0] === kind).length, kind).toBeGreaterThanOrEqual(100);
        }
        const clicks = steps.filter((e) => e[1][0] === 'click');
        for (const cls of ['confirmok', 'confirmcancel', 'surrender', 'confirmokoption', 'confirmcanceloption', 'hpcAddShot', 'hpcRemoveShot']) {
            expect.soft(clicks.filter((e) => e[1][2] === cls).length, `click ${cls}`).toBeGreaterThanOrEqual(15);
        }
        const htmls = new Set(steps.map((e) => JSON.parse(e[3])[0] as string));
        const html = [...htmls].join('\n');
        for (const pat of ['fleetDialogTitle', 'loadFleetDamage', 'fleetTransientCritsCheckbox', 'Second Contact T', 'Unnamed Fleet', 'SERVER ERROR', 'Log id',
            'multi-value-stepper', 'mult-input', 'extra-input', 'multi-value-remaining', 'depleted', 'hpcShotRow', 'Intercept shot 2', '(-',
            'Dock ', 'LCV Rail ', ': Destroyed', ': 1/1', ': 0/1', 'No eligible LCVs', 'No launchable LCVs', 'boxes free', '2-turn procedure',
            'limit of ', 'only this turn', 'not enough room', 'fighters are using the bay', 'none selected', ' per turn', 'arrives aboard',
            'No docked ship can launch', 'choose carrier', 'bay-row-why', 'opacity: 0.5', 'lcvDeployDockCheck']) {
            expect.soft(html.includes(pat), pat).toBe(true);
        }
        const calls = (name: string) => all.filter((e) => e[0] === name).length;
        for (const ev of ['alert', 'console.dir', 'clearQueuedLcvDock', 'clearQueuedBayShipDock', 'bayShipOrderFor', 'lcvRemainingThrust', 'rail.refreshHangarTooltip',
            'bay.refreshHangarTooltip', 'refreshFiringHangarTooltips', 'DeploymentDock.unqueueLcvDeployDock', 'DeploymentDock.unqueueBayShipDeployDock',
            'DeploymentDock.queueBayShipDeployDock', 'selectShipInDeploymentPhase', 'confirm.hangarLaunchNoSplit', 'hasLaunchableBayShip', 'opts.onChange',
            'opts.fighterClaim', 'baseFor', 'otherClass', 'fighterClaim', 'stepper.change', 'shipManager.systems.isDestroyed', 'rail.isDestroyed', 'bayOrderBoxes', 'bayOrderClass']) {
            expect.soft(calls(ev), ev).toBeGreaterThanOrEqual(10);
        }
        for (const cb of ['load', 'save', 'error', 'ok', 'cancel', 'opt', 'commit', 'surrender', 'values', 'dice']) {
            expect.soft(all.filter((e) => String(e[0]).startsWith(`cb:${cb}`)).length, `callback ${cb}`).toBeGreaterThanOrEqual(10);
        }
        // Orders really written: some step changes the fixture state.
        let changed = 0;
        for (let i = 1; i < steps.length; i++) if (steps[i][4] !== steps[i - 1][4] && steps[i][1][0] !== 'tweak') changed++;
        expect.soft(changed, 'state-changing steps').toBeGreaterThanOrEqual(100);
    }, 30000); // re-runs every spec; slow under full-suite load
});
