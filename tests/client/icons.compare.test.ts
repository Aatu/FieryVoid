/**
 * Legacy vs TS: DeploymentIcon, ShipIconContainer and EWIconContainer (renderer/icon/).
 * The containers are tested on their own: ShipIcon/FlightIcon (compared in shipicon.compare.test.ts)
 * are replaced by identical recording stubs in both worlds, as are the still-legacy ew, shipManager
 * and gamedata; ship movement positions use each world's own hexagon.Offset.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, toPlain } from './support/plain';
import { installCanvasRecorder } from './support/recordingContext';
import { overlayAlphaAt } from '../../source/public/client-ts/renderer/icon/ShipIconContainer';

const NEEDED = /mathlib|hexagon\/|HexagonMath|AbstractCanvas|coordinateConverter|graphics|renderer\/sprite\/|renderer\/icon\//;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file) && !/icon\/(ShipIcon|FlightIcon)\.js$/.test(file));
const SHADERS = '<script id="spriteVertexShader">v</script><script id="spriteFragmentShader">f</script>';

/** Recording stand-ins for the still-legacy ShipIcon and FlightIcon. */
function iconClasses(log: unknown[], O: new (q: number, r: number) => { q: number; r: number }) {
    class ShipIcon {
        ship: { id: number; moves: number[][]; flight?: boolean };
        shipId: number;
        constructor(ship: ShipIcon['ship'], _scene: unknown) { this.ship = ship; this.shipId = ship.id; log.push(['new ShipIcon', ship.id, this.constructor.name]); }
        moves() { return this.ship.moves.map((m) => ({ position: new O(m[0]!, m[1]!) })); }
        getLastMovement() { const m = this.moves(); return m[m.length - 1]; }
        getMovementBefore(move: { position: { q: number; r: number } }) { const m = this.moves(); const i = m.findIndex((x) => x.position.q === move.position.q && x.position.r === move.position.r); return i > 0 ? m[i - 1] : undefined; }
        getPosition() { const p = this.getLastMovement()!.position; return { x: p.q * 86.6 + this.shipId, y: p.r * 75 }; }
        consumeShipdata(ship: ShipIcon['ship']) { log.push(['consumeShipdata', ship.id]); this.ship = ship; }
        setScale(x: number, y: number) { log.push(['setScale', this.shipId, x, y]); }
        setOverlayColorAlpha(a: number) { log.push(['overlayAlpha', this.shipId, a]); }
        setIniOrderZoom(z: number) { log.push(['iniZoom', this.shipId, z]); }
        positionAndFaceIcon(offset: unknown) { log.push(['positionAndFace', this.shipId, toPlain(offset)]); }
        setSelected(s: unknown) { log.push(['selected', this.shipId, s]); }
    }
    class FlightIcon extends ShipIcon {}
    return { ShipIcon, FlightIcon };
}

function stubs(log: unknown[]) {
    const oew: Record<string, number> = { '9>1:OEW': 2, '1>9:DIST': 1, '1>2:OEW': 3, '1>2:DIST': 1, '2>1:OEW': 2, '1>3:SDEW': 4, '3>1:SOEW': 1, '2>3:JAM': 2, '3>2:OEW': 5 };
    return {
        oew,
        globals: {
            ew: { getOffensiveEW: (s: { id: number }, t: { id: number }, type?: string) => oew[`${s.id}>${t.id}:${type ?? 'OEW'}`] ?? 0 },
            shipManager: {
                shouldBeHidden: (s: { id: number }) => s.id === 9,
                isDestroyed: (s: { id: number }) => s.id === 7,
                hasBetterInitive: (a: { id: number; ini: number }, b: { id: number; ini: number }) => a.ini > b.ini,
                getShipHeadingAngle: (s: { heading: number }) => s.heading
            },
            gamedata: { ships: [] as unknown[], isMyOrTeamOneShip: (s: { id: number }) => s.id !== 3 },
            webglScene: { zoom: 2.4 }
        }
    };
}

function normaliseRenderLayer(tree: unknown): unknown {
    const seen = new Set<unknown>();
    const walk = (node: unknown) => {
        if (!node || typeof node !== 'object' || seen.has(node)) return;
        seen.add(node);
        const o = node as Record<string, unknown> & { userData?: Record<string, unknown> };
        if (o.userData && typeof o.userData === 'object' && 'renderLayer' in o.userData) {
            o.renderOrder = o.userData.renderLayer;
            delete o.userData.renderLayer;
        }
        if (o.renderOrder === 0) delete o.renderOrder;
        for (const value of Object.values(o)) walk(value);
    };
    walk(tree);
    return tree;
}

function scenario(C: LegacyWorld, log: unknown[]) {
    const out: Record<string, unknown> = {};
    const scene = { add: (o: { id?: number }) => log.push(['scene.add', o?.id]), remove: (o: { id?: number }) => log.push(['scene.remove', o?.id]) };

    // --- DeploymentIcon: plain zones (with and without a turn label) and a zone with holes.
    const zones = [
        new C.DeploymentIcon({ x: 10, y: 20 }, { width: 300, height: 200 }, 'own', scene),
        new C.DeploymentIcon({ x: 0, y: 0 }, { width: 120, height: 400 }, 'ally', scene, 3),
        new C.DeploymentIcon({ x: -50, y: 5 }, { width: 500, height: 500 }, 'terrain', scene, undefined, [
            { size: { width: 100, height: 80 }, position: { x: -20, y: 30 } }, { size: { width: 40, height: 40 }, position: { x: 100, y: -90 } }
        ]),
        new C.DeploymentIcon({ x: 1, y: 1 }, { width: 10, height: 10 }, 'mine', scene, 1, []),
        new C.DeploymentIcon({ x: 2, y: 2 }, { width: 10, height: 10 }, 'enemy', scene)
    ];
    zones[0].show(); zones[1].show(); zones[1].hide();
    out.zones = zones.map((z) => toPlain(z));
    out.zoneShape = forInKeys(zones[0]);

    // --- ShipIconContainer.
    const ships = [
        { id: 1, ini: 5, heading: 0, moves: [[0, 0], [1, 0], [2, 0]] },
        { id: 2, ini: 3, heading: 60, moves: [[1, 1], [2, 0]] },
        { id: 3, ini: 9, heading: 120, moves: [[3, 1], [2, 0]], flight: true },
        { id: 4, ini: 1, heading: 240, moves: [[2, 0]] },
        { id: 5, ini: 4, heading: 300, moves: [[5, 5], [6, 5]], attached: { 6: 2 } },
        { id: 6, ini: 2, heading: 0, moves: [[6, 5], [6, 5]], attached: { 6: 2 }, detached: true },
        { id: 7, ini: 8, heading: 0, moves: [[1, 0], [2, 0]] },
        { id: 9, ini: 0, heading: 0, moves: [[8, 8]] },
        // A dogpile of 14 in one hex: enough stacked ships to hit the offset cap (35).
        ...Array.from({ length: 14 }, (_, i) => ({ id: 20 + i, ini: 40 - i, heading: 0, moves: [[10, 9], [10, 10]] }))
    ];
    C.gamedata.ships = ships;
    const converter = {
        viewportHeight: 200,
        getHexHeightViewport() { return this.viewportHeight; },
        fromGameToHex: (p: { x: number; y: number }) => new C.hexagon.Offset(Math.round(p.x / 86.6), Math.round(p.y / 75))
    };
    const container = new C.ShipIconContainer(converter, scene);
    container.consumeGamedata({ ships: ships.slice(0, 4) });
    C.webglScene.zoom = 3.7;
    container.consumeGamedata({ ships });
    container.onEvent('ZoomEvent', { zoom: 0.4 });
    container.onEvent('ZoomEvent', { zoom: 2.5 });
    container.onEvent('NoSuchEvent', {});
    out.offsets = container.getArray().map((icon: { shipId: number }) => [icon.shipId, toPlain(container.getHexOffset(icon))]);
    container.positionAndFaceAllIcons();
    container.positionAndFaceShip(ships[1]);
    container.setAllSelected(true);
    const hex = new C.hexagon.Offset(2, 0);
    out.lookups = {
        byShip: container.getByShip({ id: 3 }).shipId, byId: container.getById(4).shipId, iconById: container.getIconById(2).shipId,
        has: [container.hasIcon(1), container.hasIcon(99)],
        sameHex: container.getIconsInSameHex(hex).map((i: { shipId: number }) => i.shipId),
        finalSameHex: container.getFinalMovementInSameHex(hex).map((i: { shipId: number }) => i.shipId),
        proximityNear: container.getIconsInProximity({ hex, game: { x: 175, y: 0 } }).map((i: { shipId: number }) => i.shipId)
    };
    converter.viewportHeight = 500;
    // Ship 1 sits at x = 2 * 86.6 + 1 = 174.2, the leftmost in its hex: probe 9 and 11 units to its
    // left (the radius is 10).
    out.proximityEdge = [9, 11].map((d) => container.getIconsInProximity({ hex, game: { x: 174.2 - d, y: 0 } }).map((i: { shipId: number }) => i.shipId));
    converter.viewportHeight = 200;
    converter.viewportHeight = 500;
    out.lookups = { ...(out.lookups as object), proximityFar: container.getIconsInProximity({ hex, game: { x: 175, y: 0 } }).map((i: { shipId: number }) => i.shipId), proximityNone: container.getIconsInProximity({ hex, game: { x: 9999, y: 0 } }).length };
    out.containerShape = { keys: Object.keys(container), forIn: forInKeys(container) };

    // --- EWIconContainer: lines appear, change, disappear; highlight; zoom.
    const ewIcons = new C.EWIconContainer(converter, scene, container);
    const ewShips = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 9 }];
    C.gamedata.ships = ewShips;
    ewIcons.consumeGamedata({ ships: ewShips });
    const lines = () => ewIcons.ewIcons.map((i: Record<string, unknown> & { sprite: { mesh: unknown; material: unknown } }) => toPlain({ type: i.type, shipId: i.shipId, targetId: i.targetId, amount: i.amount, used: i.used, highlighted: i.highlighted, mesh: i.sprite.mesh, material: i.sprite.material }));
    out.ewFirst = lines();
    ewIcons.showForShip({ id: 2 });
    ewIcons.onEvent('EwTargetHighlight', { shipId: 1, targetId: 2, type: 'OEW', active: true });
    ewIcons.highlightForTarget(1, 2, undefined, true); // already highlighted: no-op
    out.ewHighlightOn = lines();
    ewIcons.onEvent('ZoomEvent', { zoom: 0.4 });
    ewIcons.highlightForTarget(1, 2, 'OEW', false);
    ewIcons.highlightForTarget(1, 2, 'DIST', false); // never highlighted: no-op
    out.ewHighlight = lines();
    ewIcons.onZoomEvent({ zoom: 1.5 });
    const oew = (C.__oew as Record<string, number>);
    oew['1>2:OEW'] = 6; delete oew['1>3:SDEW']; oew['2>1:SOEW'] = 2;
    ewIcons.updateForShip({ id: 1 });
    ewIcons.updateForShip({ id: 2 });
    ewIcons.showByShip({ id: 1 });
    out.ewUpdated = lines();
    delete oew['3>2:OEW'];
    ewIcons.consumeGamedata({ ships: ewShips });
    ewIcons.hide();
    out.ewFinal = lines();
    out.ewShape = { keys: Object.keys(ewIcons), forIn: forInKeys(ewIcons) };
    out.calls = toPlain(log);
    return out;
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('icons', () => {
    it('DeploymentIcon, ShipIconContainer and EWIconContainer behave like the legacy ones', () => {
        document.body.innerHTML = SHADERS;
        const legacyLog: unknown[] = [];
        installCanvasRecorder(legacyLog);
        const legacyFake = createFakeRenderer();
        const legacyStubs = stubs(legacyLog);
        const legacy = createLegacyWorld(FILES, { THREE: legacyFake.THREE, document, $: window.$, Config: { HEX_SIZE: 50 }, ...legacyStubs.globals, __oew: legacyStubs.oew });
        Object.assign(legacy, iconClasses(legacyLog, legacy.hexagon.Offset));
        const legacyResult = scenario(legacy, legacyLog);
        legacyResult.three = toPlain(legacyFake.log);
        vi.restoreAllMocks();

        document.body.innerHTML = SHADERS;
        const tsLog: unknown[] = [];
        installCanvasRecorder(tsLog);
        const tsFake = createFakeRenderer();
        const tsStubs = stubs(tsLog);
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        window.Config = { HEX_SIZE: 50 };
        Object.assign(window, tsStubs.globals, { __oew: tsStubs.oew });
        loadPortedFiles(FILES, window);
        Object.assign(window, iconClasses(tsLog, window.hexagon.Offset));
        const tsResult = scenario(window as unknown as LegacyWorld, tsLog);
        tsResult.three = toPlain(tsFake.log);

        // Guards: zoom, stacking, selection and EW line churn really happened.
        const kinds = new Set((legacyLog as unknown[][]).map((e) => e[0]));
        for (const kind of ['new ShipIcon', 'consumeShipdata', 'setScale', 'overlayAlpha', 'iniZoom', 'positionAndFace', 'selected', 'scene.add', 'scene.remove']) expect(kinds, kind).toContain(kind);
        expect((legacyResult.offsets as unknown[][]).some(([, o]) => o !== null)).toBe(true);

        // 3D view step 1b: DeploymentIcon's stencil masks say "draw first" with userData.renderLayer
        // (-1), which renderer/drawOrder.ts turns into renderOrder; legacy set renderOrder -1 itself,
        // and 0 (the default) on the zone. Compare both as renderOrder, defaults left out.
        legacyResult.zones = normaliseRenderLayer(legacyResult.zones);
        tsResult.zones = normaliseRenderLayer(tsResult.zones);
        expect(JSON.stringify(tsResult.zones)).toContain('"renderOrder":-1'); // the masks are really there
        // TS only (3d-renderer): a flight turns into its side's colour at half a ship's zooms
        // (FIGHTER_OVERLAY_ZOOM_SHARE). Each overlayAlpha is followed by its icon's iniZoom, the zoom
        // it was set for: a flight's must be the TS value, and is then put back to legacy's to compare.
        const flightIds = new Set([3]);
        let flightChanged = 0;
        const calls = tsResult.calls as unknown[][];
        for (const [i, call] of calls.entries()) {
            const next = calls[i + 1];
            if (call[0] !== 'overlayAlpha' || !flightIds.has(call[1] as number)) continue;
            expect(next?.[0]).toBe('iniZoom');
            const zoom = next![2] as number;
            expect(call[2]).toBeCloseTo(overlayAlphaAt(zoom, true));
            const legacyAlpha = zoom > 2 ? Math.min(zoom - 2, 1) : 0;
            if (Math.abs(legacyAlpha - (call[2] as number)) > 1e-9) flightChanged++;
            call[2] = legacyAlpha;
        }
        expect(flightChanged).toBeGreaterThan(0); // the flight really turned at other zooms
        for (const key of Object.keys(legacyResult)) {
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }
    });
});
