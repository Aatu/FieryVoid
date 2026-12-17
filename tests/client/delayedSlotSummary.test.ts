/**
 * TS-only (the user, 2026-12-14): a DELAYED DEPLOYMENT slot's units are hidden from viewers outside its team until its
 * Deploys Turn, like hyperspace reinforcements. The server (TacGamedata::hideHyperspaceReinforcements) deletes them from
 * that viewer's payload and leaves, on the slot:
 *   - delayedCount / delayedPoints -> fleetList.ts draws one "Delayed Deployment" summary row and adds the points to the
 *     header total;
 *   - jumpPointHexes [{x, y}] -> BallisticIconContainer.ts draws the blue "Jump Point" markers the units' own deploy rows
 *     used to give (the opponent's one turn of warning).
 * There is no legacy twin of either addition, so nothing to compare with; the fleetList / ballistic compare tests still
 * pass because their fixtures never carry the new fields.
 *
 * fleetList.ts and BallisticIconContainer.ts run for real on the jsdom window; their collaborators are stubs.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { loadJQuery } from './support/pageGlobals';
import { installCanvasRecorder } from './support/recordingContext';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

beforeAll(() => { loadJQuery(); (window as Any).$ = (window as Any).jQuery; });

/* ── Fleet Info: the summary row ─────────────────────────────────────────────────────────── */

// game.php's INFO tab and its hidden row templates (as fleetList.compare.test.ts builds them).
const GAME_PAGE = `<div id="gameinfo" class="logPanelEntry">
<div class="fv-log-bar" id="fleetListControls">
<span class="fv-log-field" id="fleetTeamFilterWrap"><select id="fleetTeamFilter" class="fv-log-select"></select></span>
<button type="button" id="fleetOnMapOnly" class="fv-log-chip fv-log-chip--toggle" aria-pressed="false">On map only</button>
</div>
<div id="fleetListBody"></div>
</div>
<div id="logtemplates" style="display:none;"><div class="fleetlistentry"><div class="fleetheader"></div><div class="fleetlist"><div class="fleetlistline"></div></div></div></div>`;

const slot = (n: number, extra: Any = {}) => ({ slot: n, team: n, playerid: n, playername: `P${n}`, depavailable: 1, surrendered: null, waiting: false, ...extra });

function fleetWorld(slots: Any[], ships: Any[] = []) {
    const w = window as Any;
    document.body.innerHTML = GAME_PAGE;
    w.localStorage.removeItem('fv.fleetList.view');
    w.gamedata = {
        turn: 3, gamephase: 1, ships,
        slots: Object.fromEntries(slots.map((s) => [String(s.slot), s])),
        getShip: (id: Any) => ships.find((s) => s.id == id) ?? null,
        isTerrain: () => false,
        getFleetHeaderColorRGB: () => '#3e3',
        isMyorMyTeamShip: () => true
    };
    w.shipManager = {
        isDestroyed: () => false, hasJumpedNotDestroyed: () => false, getIniativeOrder: () => 1, carrierHolding: () => null,
        shouldBeHidden: () => false, criticals: { hasCritical: () => false }, systems: { getSystemByName: () => null },
        movement: { hasCommittedJumpOut: () => false }
    };
    w.damageManager = { getDamage: () => 0 };
    w.webglScene = { customEvent: () => undefined };
    delete w.fleetListManager;
    loadPortedFiles(['client/UI/fleetList.js'], w);
    w.fleetListManager.displayFleetLists();
    return w.fleetListManager;
}

const block = (n: number) => document.querySelector(`#fleetListBody .slot_${n}`) as HTMLElement;
const rows = (n: number) => Array.from(block(n).querySelectorAll('.fleetlistline.reinfrow')) as HTMLElement[];
const header = (n: number) => (block(n).querySelector('.fleetcp') as HTMLElement).textContent;

describe('Fleet Info: a delayed slot seen from outside its team', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    it('draws one Delayed Deployment row with the count and points, and adds them to the header', () => {
        fleetWorld([slot(1, { depavailable: 9, delayedCount: 3, delayedPoints: 1747 })]);
        const r = rows(1);
        expect(r).toHaveLength(1);
        expect(r[0]!.querySelector('.shipname')!.textContent).toBe('Delayed Deployment');
        expect(r[0]!.querySelector('.shipname')!.getAttribute('title')).toContain('Turn 9');
        expect(r[0]!.querySelector('.shipclass')!.textContent).toBe('3 units');
        expect(r[0]!.querySelector('.value')!.textContent).toBe('1747CP');
        expect(r[0]!.classList.contains('unitrow')).toBe(false);          //nothing behind it to open
        expect(r[0]!.querySelector('.clickable')).toBeNull();
        expect(header(1)).toBe('1747 / 1747 CP');
        expect(block(1).querySelector('.fv-tag--deploys')!.textContent).toBe('Deploys T9');
    });

    it('draws nothing when the slot has no hidden units (owner / team copy, or an ordinary slot)', () => {
        fleetWorld([slot(1, { depavailable: 9, delayedCount: 0, delayedPoints: 0 }), slot(2), slot(3, { delayedCount: undefined })]);
        for (const n of [1, 2, 3]) expect(rows(n)).toHaveLength(0);
        expect(header(2)).toBe('0 / 0 CP');
    });

    it('tolerates string and junk values the way the hyperspace row does', () => {
        fleetWorld([slot(1, { depavailable: 9, delayedCount: '2', delayedPoints: 'x' }), slot(2, { depavailable: 5, delayedCount: 1, delayedPoints: '300' })]);
        expect(rows(1)[0]!.querySelector('.shipclass')!.textContent).toBe('2 units');
        expect(rows(1)[0]!.querySelector('.value')!.textContent).toBe('0CP');
        expect(rows(2)[0]!.querySelector('.shipclass')!.textContent).toBe('1 unit');
        expect(header(2)).toBe('300 / 300 CP');
    });

    it('sits beside a hyperspace summary and the slot\'s own visible units, all in the header total', () => {
        const ships = [{ id: 7, name: 'Base', shipClass: 'Station', userid: 1, slot: 1, shipSizeClass: 3, pointCost: 500, systems: [] }];
        fleetWorld([slot(1, { depavailable: 9, delayedCount: 2, delayedPoints: 800, reinforcementCount: 1, reinforcementPoints: 450 })], ships);
        const names = rows(1).map((r) => r.querySelector('.shipname')!.textContent);
        expect(names).toEqual(['Reinforcements', 'Delayed Deployment']);
        expect(header(1)).toBe('1750 / 1750 CP');
    });

    it('is hidden by "On map only", like the hyperspace row', () => {
        const M = fleetWorld([slot(1, { depavailable: 9, delayedCount: 3, delayedPoints: 1747 })]);
        M.onMapOnly = true;
        M.applyView();
        expect(rows(1)[0]!.style.display).toBe('none');
        M.onMapOnly = false;
        M.applyView();
        expect(rows(1)[0]!.style.display).not.toBe('none');
    });
});

/* ── The map: republished Jump Point hexes ───────────────────────────────────────────────── */

const NEEDED = /mathlib|hexagon\/|HexagonMath|lib\/coordinateConverter|AbstractCanvas|graphics|texture\/HexagonTexture|renderer\/sprite\/|HexRegion|icon\/BallisticIconContainer\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file));
const SHADERS = '<script id="spriteVertexShader">v</script><script id="spriteFragmentShader">f</script>';

function mapWorld(phase: number, slots: Any, ships: Any[] = []) {
    const w = window as Any;
    document.body.innerHTML = SHADERS;
    installCanvasRecorder([]);
    const fake = createFakeRenderer();
    w.THREE = fake.THREE;
    Object.assign(w, {
        Config: { HEX_SIZE: 50 },
        AssetManager: { getSmartImagePath: (p: string) => p },
        ReinforcementEntry: { getHighlightedOpener: () => null },
        gamedata: {
            gamephase: phase, turn: 3, ships, rules: {}, slots,
            edfNetHexes: null, edfNetPreview: null, selectedSystems: [],
            isMyOrTeamOneShip: () => true, isMyorMyTeamShip: () => true, isJumpGate: () => false,
            getPlayerTeam: () => 2, reinforcementsAllowed: () => false, getShip: () => null
        },
        shipManager: {
            systems: { getSystem: () => null, getSystemByName: () => undefined },
            movement: { getLastCommitedMove: () => undefined, getPositionAtStartOfTurn: (s: Any) => s.movement[0].position, getMaintainableExitHeldBy: () => null },
            isDestroyed: () => false, shouldBeHidden: () => false,
            getTurnDeployed: (s: Any) => (s.deployed === undefined ? 1 : s.deployed),
            getShipPosition: () => null
        },
        weaponManager: { getAllFireOrdersForAllShipsForTurn: () => [], getFiringHex: () => ({ q: 0, r: 0 }) }
    });
    loadPortedFiles(FILES, w);
    const converter = {
        getHexDistance: () => 86.6,
        fromHexToGame: (hex: Any) => (hex ? { x: hex.q * 86.6 + (hex.r & 1) * 43.3, y: hex.r * 75 } : null),
        fromGameToHex: (p: Any) => new w.hexagon.Offset(Math.round(p.x / 86.6), Math.round(p.y / 75))
    };
    const bic = new w.BallisticIconContainer(converter, new fake.THREE.Object3D());
    bic.consumeGamedata(w.gamedata, { getById: () => undefined, map: new Map() });
    return [...bic.sceneObjects.entries()].filter(([key]: [string, Any]) => key.startsWith('reinforcement:'))
        .map(([key, e]: [string, Any]) => [key, e.signature]);
}

describe('Map: a delayed slot\'s Jump Point hexes, republished on the slot', () => {
    afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

    it('draws one blue Jump Point per hex, from every slot that has any, without the reinforcements rule', () => {
        vi.useFakeTimers();
        const got = mapWorld(2, { 1: { jumpPointHexes: [{ x: 4, y: 7 }, { x: 5, y: 7 }] }, 2: { jumpPointHexes: [{ x: '9', y: '1' }] }, 3: { jumpPointHexes: 'none' }, 4: null, 5: {} });
        expect(got).toEqual([['reinforcement:4,7', 'Jump Point|#00b8e6'], ['reinforcement:5,7', 'Jump Point|#00b8e6'], ['reinforcement:9,1', 'Jump Point|#00b8e6']]);
    });

    it('draws nothing in the Deployment phase', () => {
        vi.useFakeTimers();
        expect(mapWorld(-1, { 1: { jumpPointHexes: [{ x: 4, y: 7 }] } })).toEqual([]);
    });

    it('never doubles a hex the viewer can already see a deploy row for', () => {
        vi.useFakeTimers();
        const own = { id: 10, deployed: 4, movement: [{ type: 'deploy', turn: 3, commit: true, position: { q: 4, r: 7 } }], systems: [] };
        expect(mapWorld(2, { 1: { jumpPointHexes: [{ x: 4, y: 7 }, { x: 6, y: 2 }] } }, [own])).toEqual([
            ['reinforcement:4,7', 'Jump Point|#00b8e6'], ['reinforcement:6,2', 'Jump Point|#00b8e6']
        ]);
    });
});
