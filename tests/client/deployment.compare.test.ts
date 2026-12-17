/**
 * Recorded results (data/recorded/deployment.*.json, recorded while still compared with the legacy client, so they
 * hold what legacy answered): DeploymentPhaseStrategy (client/renderer/phaseStrategy/DeploymentPhaseStrategy.js), with
 * the three window.validate… globals it defines while loading.
 *
 * It runs through the same harness as the other phase strategies (support/phaseScenario.ts: every
 * collaborator a recorder, every handler fired with four payload variants, every method called), plus:
 * deployment slots for three players, the deployment zones as recorded DeploymentIcon instances, the
 * dock/mine/hangar modules as recorders, and targeted steps for what the generic pass can't reach -
 * placing ships inside and outside their zone, terrain and one-per-hex blocks, arrivals and legacy rides,
 * the LCV, bay and arrival-flight dock picks, shift-click stacking, double-click selection, and a grid
 * sweep of the validate… globals for every kind of unit.
 *
 * TS-only rules (user 2026-12-12; TYPESCRIPT_CLIENT_LOG.md), in the recording since melkorium's DouglasChanges merge:
 * - selectShip's carrier button is "Hangar" (launchFighters icon), asked of DeploymentDock.shipHasUndockableDeployDocks;
 * - a flight clicked onto a ship opens the picker only when DeploymentDock.carrierAcceptsFlightDeployDock says that
 *   ship would take it (the fixture: any ship of mine; `noRoom`: none). The rule itself: deploymentDockUndock.test.ts.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import ported from '../../source/public/client-ts/ported.json';
import { loadJQuery, type PageGlobals } from './support/pageGlobals';
import { DOM, fleet, scenario, world, type Extension, type State } from './support/phaseScenario';
import { outcome, toPlain } from './support/plain';
import { compareView, QUERY_VERBS, recorderPath, summarise, type LogPolicy } from './support/recorder';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const NEEDED = /mathlib|hexagon\/|lib\/HexagonMath|lib\/coordinateConverter|SimultaneousMovementRule|phaseStrategy\/(PhaseStrategy|DeploymentPhaseStrategy)\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const STRATEGIES = ['DeploymentPhaseStrategy'];
const PHASE = { DeploymentPhaseStrategy: -1 };
const TURN = 3;

/** Turn each unit is placed on, and the deployment-specific flags, by id. */
const PLACED: Record<number, number> = { 1: TURN, 2: TURN, 3: TURN, 4: TURN, 5: TURN, 6: TURN, 7: 1, 8: TURN, 9: TURN, 10: TURN, 11: TURN, 12: 2, 13: TURN, 14: TURN };
/** In the `wave` variant only these of mine are still to place this turn: all optional, or already placed. */
const WAVE = [4, 8, 10, 11, 13, 14];

const extension = (variant: { toDeploy: boolean; wave: boolean; noRoom?: boolean }): Extension => ({
    ships(ships) {
        // Slots: 1 is mine (team 1), 2 the enemy's (team 2), 3 and 4 my allies' (team 1, other players).
        for (const s of ships) s.slot = s.team === 2 ? 2 : 1;
        ships[2].slot = 3;
        ships[3].flight = true; ships[3].arriving = true;                      // 4: an arriving flight
        ships[4].mine = true;                                                   // 5: a mine
        ships[7].pendingDeployDock = { carrierId: 1 };                          // 8: queued in a hangar
        const mv = (q: number, r: number, extra: object = {}) => ({ turn: TURN, position: { q, r }, facing: 0, heading: 0, commit: true, type: 'start', ...extra });
        ships.push(
            { id: 9, name: 'Lcv', team: 1, userid: 1, slot: 1, hangarRequired: 'LCVs', movement: [mv(-10, 0, { commit: false })], systems: [] }, // not yet placed on the map
            { id: 10, name: 'Rider', team: 1, userid: 1, slot: 1, flight: true, arriving: true, legacyRide: true, movement: [mv(-10, 0)], systems: [] },
            { id: 11, name: 'Corvette', team: 1, userid: 1, slot: 1, phpclass: 'Corvette', arriving: true, legacyRide: true, movement: [mv(-10, 0)], systems: [] },
            { id: 12, name: 'PreOrder', team: 1, userid: 1, slot: 1, canPreOrder: true, movement: [mv(-12, 2)], systems: [] },
            // 13: a flight already placed this phase (alone in its hex, in my zone); 14: an arrival flagged placed whose deploy row is not in yet.
            { id: 13, name: 'Placed', team: 1, userid: 1, slot: 1, flight: true, deploymove: true, movement: [mv(-16, 3, { type: 'deploy' })], systems: [] },
            { id: 14, name: 'Flagged', team: 1, userid: 1, slot: 1, arriving: true, deploymove: true, movement: [mv(-10, 0)], systems: [] },
            // 15: a plain ship of mine standing in my zone (a flight clicked onto it reaches the picker branch);
            // 16: an arriving flight standing on its doorway, the vortex hex 8,8 (the arrival's same-hex dock branch).
            { id: 15, name: 'Escort', team: 1, userid: 1, slot: 1, movement: [mv(-12, -2)], systems: [] },
            { id: 16, name: 'Wave', team: 1, userid: 1, slot: 1, flight: true, arriving: true, movement: [mv(8, 8)], systems: [] }
        );
        ships[11]!.Huge = 3; // 12: a Huge-3 unit, standing in my zone
    },
    gamedata: (ships) => ({
        gamespace: '42x30', thisplayer: 1,
        slots: {
            1: { team: 1, playerid: 1, deptype: 'box', depx: -14, depy: 0, depwidth: 8, depheight: 12, depavailable: 1 },
            2: { team: 2, playerid: 2, deptype: 'box', depx: 14, depy: 0, depwidth: 8, depheight: 12, depavailable: TURN },
            3: { team: 1, playerid: 3, deptype: 'distance', depx: -14, depy: 10, depwidth: 4, depheight: 4, depavailable: TURN },
            // 4: another ally's slot (no units) opening this turn - the one allied box the strategy shows.
            4: { team: 1, playerid: 4, deptype: 'box', depx: -14, depy: -10, depwidth: 4, depheight: 4, depavailable: TURN }
        },
        getPlayerTeam: () => 1,
        getPlayerSlot: () => 3, // not the slot my playerid is on: the ally test then turns on the slot id alone
        getFirstFriendlyShipDeployment: () => ships[0],
        isTerrain: (size: number, uid: number) => size === 5 || uid === -5
    }),
    answers: (ships) => {
        const pos = (s: Any) => { const m = s.movement[s.movement.length - 1]; return { q: m.position.q, r: m.position.r }; };
        return {
            'shipManager.getTurnPlaced()': (s: Any) => (variant.wave && s.userid === 1 && !WAVE.includes(s.id) ? 1 : PLACED[s.id] ?? TURN),
            'shipManager.isArrivingReinforcement()': (s: Any) => !!(s && s.arriving),
            'shipManager.movement.getArrivalVortex()': (s: Any) => (s && s.arriving && s.id !== 10 ? ships[2] : null),
            'shipManager.movement.getLegacyRideHost()': (s: Any) => (s && s.legacyRide ? ships[0] : null),
            'shipManager.getShipPosition()': (s: Any) => pos(s),
            'shipManager.getShipsInSameHex()': (_s: Any, hex: Any) => ships.filter((x: Any) => { const p = pos(x); return p.q === hex.q && p.r === hex.r; }),
            'shipManager.hasShipsToDeployThisTurn()': () => variant.toDeploy,
            'DeploymentDock.shipHasOpenableDockDialog()': (s: Any) => !!(s && s.id === 1),
            // see the header; `noRoom`: no carrier would take a flight and none holds anything to release
            'DeploymentDock.shipHasUndockableDeployDocks()': (s: Any) => !variant.noRoom && !!(s && s.id === 1),
            'DeploymentDock.carrierAcceptsFlightDeployDock()': (c: Any) => !variant.noRoom && !!(c && c.userid === 1),
            'DeploymentDock.carrierAcceptsLcvDeployDock()': (c: Any, l: Any) => !!(c && l && c.id === 1 && l.id === 9),
            'DeploymentDock.carrierAcceptsBayShipDeployDock()': (c: Any, l: Any) => !!(c && l && c.id === 1 && l.id === 12),
            'DeploymentDock.arrivesOnSameTurn()': () => true,
            'DeploymentDock.queueDeployStartDock()': (_c: Any, f: Any) => f.id === 10,
            'DeploymentDock.queueBayShipDeployDock()': () => null
        };
    },
    globals: (make, log) => {
        let icons = 0;
        return {
        Config: { HEX_SIZE: 50 },
        // The zones, constructed with their geometry logged in full (the recorder summary stops two levels down).
        DeploymentIcon: new Proxy(function () { /* class */ }, { construct: (_t, args) => { log.push(['new DeploymentIcon', toPlain(args.map((a) => (recorderPath(a) ? `<${recorderPath(a)}>` : a)))]); return make(`zone${++icons}`); } }),
        MineDeployment: make('MineDeployment'),
        DeploymentDock: make('DeploymentDock'),
        refreshAllHangarTooltips: make('refreshAllHangarTooltips'),
        hexgrid: make('hexgrid'),
        THREE: make('THREE') // the LoS ruler draws with it
        };
    },
    before(C: PageGlobals) {
        C.coordinateConverter.init(1600, 900); // the game always does; hex positions need the hex size
    },
    after(C: PageGlobals, w: Any, out) {
        const ships: Any[] = w.gamedata.ships;
        const byId = (id: number) => ships.find((s) => s.id === id);
        w.gamedata.showLoS = false; // the generic pass's LoS toggles leave it on
        const strategy = new C.DeploymentPhaseStrategy(w.converter);
        out.reactivate = outcome(() => summarise(strategy.activate(w.icons, w.make('ew2'), w.make('ballistic2'), w.gamedata, w.make('webglScene2'), w.make('shipWindows2'))));
        out.spriteKeys = strategy.deploymentSprites.map((icon: Any) => [icon.slotId, icon.team, icon.playerid, icon.available, Object.keys(icon)]);
        const steps: unknown[] = [];
        const step = (label: string, fn: () => unknown) => { steps.push([label, outcome(() => summarise(fn())), strategy.selectedShip ? strategy.selectedShip.id : null]); vi.runOnlyPendingTimers(); };
        const hex = (q: number, r: number) => ({ q, r });
        const select = (id: number) => step(`select ${id}`, () => strategy.setSelectedShip(byId(id)));
        // Placement: own ship inside and outside its zone, onto an occupied hex, onto terrain.
        for (const [id, q, r] of [[1, -14, 0], [1, -10, 3], [1, 0, 0], [1, 8, 8], [1, -19, 0], [5, 0, 0], [5, 12, 0], [5, 40, 40], [3, 0, 0], [3, 100, 0], [4, 8, 8], [4, 1, 1], [13, 5, 5], [13, -12, 2], [1, -16, 3], [12, -14, 0], [7, -14, 0]] as number[][]) {
            select(id!);
            step(`hex ${id} ${q},${r}`, () => strategy.onHexClicked({ hex: hex(q!, r!) }));
        }
        // Dock picks: an LCV clicking its carrier, a bay ship, an arrival flight on its carrier's hex.
        for (const [sel, target, q, r, shift] of [[9, 1, 1, 1, 0], [12, 1, 1, 1, 0], [4, 1, 8, 8, 0], [5, 1, 1, 1, 0], [5, 1, 1, 1, 1], [5, 2, -14, 0, 1], [1, 4, 8, 8, 0], [1, 3, 8, 8, 0], [1, 2, 4, 2, 0], [2, 1, 1, 1, 0],
            // A non-arrival flight on its carrier in its own hex; and on a unit not yet placed, from another hex.
            [13, 1, -16, 3, 0], [13, 9, -15, 3, 0]] as number[][]) {
            select(sel!);
            vi.advanceTimersByTime(500); // not a double-click on the previous step's target
            step(`ship ${sel}->${target}`, () => strategy.onShipClicked(byId(target!), { hex: hex(q!, r!), shiftKey: !!shift }));
        }
        // Double-click on an own ship placed this turn, and on a pre-order ship placed earlier.
        for (const id of [1, 12, 2]) {
            step(`click ${id}`, () => strategy.onShipClicked(byId(id), { hex: hex(1, 1) }));
            vi.advanceTimersByTime(100);
            step(`dblclick ${id}`, () => strategy.onShipClicked(byId(id), { hex: hex(1, 1) }));
            vi.advanceTimersByTime(500);
        }
        // Shift-click stacking over a group, with the selection a flight, a mine and a plain ship.
        for (const [sel, ids] of [[4, [4, 5]], [5, [1, 2]], [1, [4, 5]], [1, [1, 2]], [1, [1, 4, 5]]] as [number, number[]][]) {
            select(sel);
            step(`ships ${sel} ${ids}`, () => strategy.onShipsClicked(ids.map(byId), { hex: hex(-14, 0), shiftKey: true }));
        }
        // Fighters no longer stack (master sync 2026-11-30, upstream 2026-11-20): a flight onto a ship's or a flight's
        // hex, a ship onto a flight's, a unit onto its own hex (it lists itself), each by plain and shift click, by
        // hex and by ship; and shift-click groups whose drop is now refused, so they fall through to the picker.
        const at = (id: number) => { const p = byId(id).movement[byId(id).movement.length - 1].position; return hex(p.q, p.r); };
        for (const [sel, onto] of [[13, 1], [13, 4], [13, 12], [13, 13], [1, 13], [1, 1], [4, 13], [5, 13]] as number[][]) {
            select(sel!);
            step(`stack hex ${sel}->${onto}`, () => strategy.onHexClicked({ hex: at(onto!) }));
            for (const shift of [false, true]) {
                select(sel!);
                vi.advanceTimersByTime(500);
                step(`stack ship ${sel}->${onto} ${shift}`, () => strategy.onShipClicked(byId(onto!), { hex: at(onto!), shiftKey: shift }));
            }
        }
        for (const [sel, ids] of [[13, [1]], [13, [12]], [13, [13, 4]], [4, [1, 2]]] as [number, number[]][]) {
            select(sel);
            step(`stack ships ${sel} ${ids}`, () => strategy.onShipsClicked(ids.map(byId), { hex: at(ids[0]!), shiftKey: true }));
        }
        // A flight clicked onto a ship of mine in my zone, plain and shift; an arrival on its doorway clicking a carrier
        // from its own hex. These open the picker only while DeploymentDock says the ship would take the flight.
        for (const shift of [false, true]) {
            select(13);
            vi.advanceTimersByTime(500);
            step(`room ship 13->15 ${shift}`, () => strategy.onShipClicked(byId(15), { hex: at(15), shiftKey: shift }));
        }
        select(16);
        vi.advanceTimersByTime(500);
        step('room ship 16->1', () => strategy.onShipClicked(byId(1), { hex: hex(8, 8) }));
        select(13); // the same selection going on, whichever unit those clicks left selected
        step('autoPlace', () => strategy.autoPlaceArrivingReinforcements().map((s: Any) => s.id));
        step('createReplayUI 1', () => strategy.createReplayUI({ turn: 1 }));
        step('createReplayUI 3', () => strategy.createReplayUI({ turn: TURN }));
        out.steps = steps;
        // The validate… globals over a hex grid, for every kind of unit, with and without the sprites published.
        const sprites = strategy.deploymentSprites;
        const grid: unknown[] = [];
        for (let q = -40; q <= 40; q += 3) {
            for (let r = -30; r <= 30; r += 3) {
                const h = hex(q, r);
                grid.push(C.validateMineDeploymentHex(h, sprites));
                for (const id of [1, 2, 3, 4, 5, 9, 13]) grid.push(outcome(() => C.validateDeploymentPositionForShip(byId(id), h)));
            }
        }
        out.grid = grid;
        // The mine rule's edges (map border, enemy-zone buffer) at single-hex resolution.
        const mines: boolean[] = [];
        for (let q = -45; q <= 45; q++) for (let r = -32; r <= 32; r++) mines.push(C.validateMineDeploymentHex(hex(q, r), sprites));
        out.mines = mines;
        out.validAll = [C.validateAllDeploymentGlobal(w.gamedata, sprites), outcome(() => C.validateDeploymentPositionForShip(null, hex(0, 0)))];
        out.deactivate = outcome(() => summarise(strategy.deactivate()));
        out.afterDeactivate = outcome(() => C.validateDeploymentPositionForShip(byId(1), hex(-14, 0)));
        out.ships = ships.map((s) => summarise({ id: s.id, deploymove: s.deploymove, forcedDeployDock: s.forcedDeployDock, pendingDeployDock: s.pendingDeployDock }));
    }
});

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

/**
 * Boundary mode (the test-dependability audit): every lookup the strategy makes of its collaborators is an
 * input, answered from the fixture; its effect shows in the event results, the steps, the grid, the DOM and
 * the strategy's state, all still compared. Compared of the recorder log: what the strategy DOES (icons,
 * zones, ship windows, menus, EW and ballistic layers, deploy and docking orders, gamedata writes), in order.
 * FV_LOG_MODE=strict compares the whole log as before.
 */
const POLICY: LogPolicy = {
    mode: 'boundary',
    markers: ['=== strategy'],
    // QUERY_VERBS covers get* / is* / has* / can* / should* / check* (shipManager.*, UI.*.isOpen / getPosition,
    // shipWindows.isOpen, weaponManager.hasHexWeaponsSelected, the animation's isAnimating, power.isOffline / getBoost).
    queries: [QUERY_VERBS, 'shipManager.systems.showsArcWhenSelected', 'shipManager.systems.selectedShipHasSelectedWeapons',
        'shipManager.movement.chargePickingFor', 'officers.warLeaderMarks', 'EdfNetLinks.resolve', 'matchMedia',
        'DeploymentDock.shipHasOpenableDockDialog', 'DeploymentDock.carrierAcceptsLcvDeployDock',
        'DeploymentDock.carrierAcceptsBayShipDeployDock', 'DeploymentDock.arrivesOnSameTurn',
        'DeploymentDock.shipHasUndockableDeployDocks', 'DeploymentDock.carrierAcceptsFlightDeployDock']
};

/** The scenario's parts without the log, the grid and mine sweeps written one character per cell
 *  (1 / 0 true / false, t / f { ok: true / false }, anything else as [JSON]), so they fit the recording. */
function compactParts(result: Record<string, unknown>): Record<string, unknown> {
    const cell = (g: Any) => (g === true ? '1' : g === false ? '0' : g?.ok === true && Object.keys(g).length === 1 ? 't'
        : g?.ok === false && Object.keys(g).length === 1 ? 'f' : `[${JSON.stringify(g)}]`);
    const out = Object.fromEntries(Object.entries(result).filter(([k]) => k !== 'log'));
    for (const key of ['grid', 'mines']) out[key] = (out[key] as Any[]).map(cell).join('');
    return out;
}

/** The TS ports published on window, driven through phaseScenario's scenario: the recorder world, console and dispatchEvent recorded into the log. */
function runTs(ext_: Extension): Record<string, unknown> {
    vi.useFakeTimers();
    vi.setSystemTime(1_700_000_000_000);
    const state: State = { hex: false, vortexOpen: true, gateOpen: false, coarse: false };
    document.body.innerHTML = DOM;
    const log: unknown[] = [];
    const ships = fleet();
    ext_.ships?.(ships);
    const w = world(log, state, ships, ext_);
    Object.assign(window, w.globals);
    vi.spyOn(window, 'dispatchEvent').mockImplementation((event: Event) => { log.push(['dispatchEvent', event.type]); return true; });
    vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(['console.log', String(a[0])]); });
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { log.push(['console.warn', String(a[0])]); });
    vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { log.push(['console.error', String(a[0])]); });
    loadPortedFiles(FILES, window);
    const result: Record<string, unknown> = scenario(window as unknown as PageGlobals, w, log, state, ships, STRATEGIES, PHASE, ext_);
    result.log = toPlain(log);
    return result;
}

describe('DeploymentPhaseStrategy', () => {
    it.each([[true, false], [false, false], [true, true]])('makes the recorded calls (ships to deploy: %s, wave only: %s)', async (toDeploy, wave) => {
        const tsResult = runTs(extension({ toDeploy, wave }));

        // Guards: it activated, went deep, and the targeted steps and the grid reached both answers.
        expect(tsResult['DeploymentPhaseStrategy:activate']).toEqual({ ok: true });
        expect((tsResult.log as unknown[]).length).toBeGreaterThan(1000);
        const steps = tsResult.steps as Any[];
        expect(steps.filter((s) => s[1].threw).length, JSON.stringify(steps.filter((s) => s[1].threw))).toBeLessThan(steps.length / 4);
        expect(steps.filter((s) => s[0].startsWith('hex') && s[1].ok === true).length).toBeGreaterThan(wave ? 0 : 3); // in the wave, most of mine were placed turns ago
        expect(steps.filter((s) => s[0].startsWith('hex') && s[1].ok === false).length).toBeGreaterThan(3);
        const grid = tsResult.grid as Any[];
        expect(grid.filter((g) => g === true || g?.ok === true).length).toBeGreaterThan(100);
        expect(grid.filter((g) => g === false || g?.ok === false).length).toBeGreaterThan(100);

        // The boundary view keeps the strategy's actions on the scene (icons, zones, menus, docking orders).
        const kept = compareView(tsResult.log as unknown[], { ...POLICY, mode: 'boundary' }) as Any[];
        expect(kept.length).toBeGreaterThan(1000);
        for (const path of ['shipManager.movement.deploy', 'zone1.show', 'DeploymentDock.queueDeployStartDock', 'webglScene.requestRender']) {
            expect(kept.filter((e) => e[1] === path || String(e[1]).replace(/\d+/, '1') === path).length, path).toBeGreaterThan(0);
        }

        const name = `deployment.${toDeploy ? 'toDeploy' : 'none'}${wave ? 'Wave' : ''}`;
        await expectRecorded(compactParts(tsResult), `${name}.parts`);
        await expectRecordedForAll(`${name}.log`, compareView(tsResult.log as unknown[], { ...POLICY, mode: 'boundary' }), (e) => e, 150);
    });

    /* The TS-only rules themselves (user 2026-12-12), with DeploymentDock saying no carrier has room and none
       holds anything: a flight clicked onto one of my ships SELECTS that ship where, with room, the picker opens
       (the flight stays selected), and no "Hangar" button is added. Every other step ends as it does with room. */
    it('selects a ship with no room instead of opening the picker, and hides the Hangar button (TS-only)', () => {
        const roomResult = runTs(extension({ toDeploy: true, wave: false }));
        vi.restoreAllMocks();
        const noRoomResult = runTs(extension({ toDeploy: true, wave: false, noRoom: true }));
        const roomSteps = roomResult.steps as Any[];
        const noRoomSteps = noRoomResult.steps as Any[];
        expect(noRoomSteps.map((s) => s[0])).toEqual(roomSteps.map((s) => s[0]));

        const differing = noRoomSteps.filter((s, i) => JSON.stringify(s) !== JSON.stringify(roomSteps[i])).map((s) => s[0]);
        // 13 is a flight placed this phase, 16 an arriving flight on its doorway; 15 and 1 are ships of mine placed
        // this phase, so selectable: the click picks them.
        expect(differing).toEqual(['room ship 13->15 false', 'room ship 13->15 true', 'room ship 16->1']);
        for (const label of differing) {
            const [, sel, target] = /ship (\d+)->(\d+)/.exec(label)!.map(Number);
            const i = noRoomSteps.findIndex((s) => s[0] === label);
            expect(roomSteps[i][2], `${label}: with room the flight stays selected (the picker opened)`).toBe(sel);
            expect(noRoomSteps[i][2], `${label}: with no room the clicked ship is selected`).toBe(target);
        }

        const buttons = (log: unknown[]) => log.filter((e) => Array.isArray(e) && e[0] === 'call' && /\.addLeadingButton$/.test(String(e[1]))).map((e) => (e as Any)[2][0]);
        expect(buttons(roomResult.log as unknown[])).toContain('launchFighters');
        expect(buttons(noRoomResult.log as unknown[])).not.toContain('launchFighters');
    });
});
