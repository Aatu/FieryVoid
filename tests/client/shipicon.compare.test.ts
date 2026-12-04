/**
 * Legacy vs TS: ShipIcon and FlightIcon (renderer/icon/). The sprites and HexRegion are the real
 * files of each world (legacy JS vs ported TS); gamedata, shipManager, ew, weaponManager,
 * damageManager, UI, gameOptions, matchMedia and the coordinate converter are identical recording
 * stubs in both. The hull art for destroyed sections is a synthetic alpha image, and the texture
 * readiness callback is flushed by hand, so the whole tear/char/fire pipeline runs synchronously.
 */
import { Vector3 } from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { installCanvasRecorder } from './support/recordingContext';

const NEEDED = /mathlib|hexagon\/|HexagonMath|AbstractCanvas|graphics|renderer\/sprite\/|HexRegion|icon\/(ShipIcon|FlightIcon)\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const SHADERS = '<script id="spriteVertexShader">v</script><script id="spriteFragmentShader">f</script>';

// Shared by both worlds: the instanceof gates in showWeaponArc only need the same class objects.
class Weapon { constructor(props: object) { Object.assign(this, props); } }
class Thruster { constructor(props: object) { Object.assign(this, props); } }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface State { coarse: boolean; inGame: boolean; teams: number; showIni: boolean | undefined; replay: boolean; turn: number; mines: boolean }

/** Identical recording stubs for the still-legacy collaborators. */
function stubs(log: unknown[], state: State) {
    const rec = (name: string, value: unknown) => { log.push([name, value]); return value; };
    const arcsOf = (ship: Any, system: Any) => {
        const arcs = { start: system.startArc, end: system.endArc };
        return ship.rolled ? { start: (360 - arcs.end) % 360, end: (360 - arcs.start) % 360 } : arcs;
    };
    return {
        Weapon, Thruster,
        Config: { HEX_SIZE: 50 },
        AssetManager: { getSmartImagePath: (p: string) => p },
        matchMedia: (query: string) => ({ matches: rec('matchMedia ' + query, state.coarse) }),
        webglScene: { requestRender: () => log.push(['requestRender']) },
        gamedata: {
            get replay() { return state.replay; },
            get turn() { return state.turn; },
            get areMinesPresent() { return state.mines; },
            isMyShip: (s: Any) => s.userid === 1,
            isMyorMyTeamShip: (s: Any) => s.team === 1,
            isTerrain: (sizeClass: number, userid: number) => sizeClass === 5 || userid === -5,
            isPlayerInGame: () => state.inGame,
            getDistinctTeamCount: () => state.teams,
            getTeamColorRGB: (team: number) => `rgb(${team},${team * 2},${team * 3})`,
            isDriftingTerrain: (s: Any) => !!s.drifting,
            getShipOverlayColor: (s: Any, mine: boolean, ally: boolean, terrain: boolean) => `overlay:${s.id}:${mine}:${ally}:${terrain}`
        },
        shipManager: {
            movement: {
                isAnyJumpVortex: (s: Any) => !!s.vortex,
                getJinking: (s: Any) => s.jink,
                isRolled: (s: Any) => !!s.rolled
            },
            systems: {
                getArcs: (ship: Any, system: Any) => arcsOf(ship, system),
                getMultipleArcs: (ship: Any, system: Any) => (system.arcs || []).map((a: Any) => arcsOf(ship, { startArc: a.start, endArc: a.end })),
                isDestroyed: (_ship: Any, system: Any) => !!system.destroyed
            },
            getFighterPosition: (location: number, _a: number, _b: number) => ({ x: location * 10, y: -location * 5 })
        },
        ew: {
            getDefensiveEW: (s: Any) => s.dew,
            getCCEW: (s: Any) => s.ccew,
            getBDEW: (s: Any) => s.bdew,
            elintRange: (s: Any, hexes: number) => (s.elint ? Math.floor(hexes * 1.25) : hexes),
            getDetectMEW: (s: Any) => s.mdew
        },
        weaponManager: { getLinkedGroupDeclaredBearing: (_ship: Any, w: Any) => (w.declaredBearing === undefined ? null : w.declaredBearing) },
        damageManager: { getTurnDestroyed: (_ship: Any, system: Any) => (system.turnDestroyed === undefined ? null : system.turnDestroyed) },
        UI: { shipMovement: { chargeColour: '#abcdef', chargeTargetOpacity: '0.7', warLeaderTargetOpacity: 'not a number' } },
        gameOptions: { get: (key: string) => rec('gameOptions.get ' + key, state.showIni) }
    };
}

/** A converter on the 86.6 x 75 offset grid, built on the world's own hexagon.Offset. */
function converter(C: LegacyWorld) {
    return {
        getHexDistance: () => 86.6,
        fromHexToGame: (hex: Any) => ({ x: hex.q * 86.6 + (hex.r & 1) * 43.3, y: hex.r * 75 }),
        fromGameToHex: (p: Any) => new C.hexagon.Offset(Math.round(p.x / 86.6), Math.round(p.y / 75))
    };
}

/* Synthetic hull art: solid parts at alpha 255 with a three-step antialiased fringe round them -
   60 (still holds pieces together, HULL_PIECE_ALPHA 48), 30 (drawn, but loose fringe) and 15
   (barely drawn, HULL_DRAWN_ALPHA 13) - in the texture shape getHullAlpha reads. */
function hullTexture(width: number, height: number, solid: (x: number, y: number) => boolean) {
    const data = new Uint8ClampedArray(width * height * 4);
    const near = (x: number, y: number, r: number) => {
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (solid(x + dx, y + dy)) return true;
        return false;
    };
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            data[(y * width + x) * 4 + 3] = solid(x, y) ? 255 : near(x, y, 1) ? 60 : near(x, y, 2) ? 30 : near(x, y, 3) ? 15 : 0;
        }
    }
    return { image: { width, height, getContext: () => ({ getImageData: () => ({ data }) }) } };
}

/* An 80x60 hull: an ellipse body, a thin spike off the stern (-x), a fin off the port side (up)
   and a detached pod below. */
function hullA(x: number, y: number): boolean {
    return ((x - 40) / 28) ** 2 + ((y - 30) / 12) ** 2 <= 1
        || (y >= 29 && y <= 30 && x >= 2 && x <= 13) // spike
        || (x >= 50 && x <= 53 && y >= 8 && y <= 19) // fin
        || (x - 40) ** 2 + (y - 53) ** 2 <= 9; // pod
}

/* A long, slim 120x24 hull for the deeper bow and stern (SECTION_DAMAGE_LONG_END). */
function hullB(x: number, y: number): boolean {
    return ((x - 60) / 56) ** 2 + ((y - 12) / 5) ** 2 <= 1;
}

/* 100x60: a main body with a second, smaller lobe forward on a thin neck. The lobe's core is 21%
   of the main one's - between measureBulk's 15% keep threshold and anything a nearby number would
   give. (Found by running the legacy functions over a range of lobe sizes.) */
function hullC(x: number, y: number): boolean {
    return ((x - 38) / 26) ** 2 + ((y - 30) / 14) ** 2 <= 1
        || ((x - 81) / 11) ** 2 + ((y - 30) / 9) ** 2 <= 1
        || (x >= 60 && x <= 74 && y >= 29 && y <= 30);
}

/* 100x50: a 10px spine with a low pod flush on its port side (up). Losing the port section tears
   the pod off and leaves a cliff in the edge that easeSteps really bevels (found the same way). */
function hullD(x: number, y: number): boolean {
    return (y >= 22 && y <= 31 && x >= 8 && x <= 92)
        || (x >= 40 && x <= 53 && y >= 19 && y <= 21);
}

const structure = (id: number, location: number, startArc: number, endArc: number, extra: object = {}) =>
    ({ id, name: 'structure', location, startArc, endArc, ...extra });

const FOUR_SECTIONS = [structure(100, 0, 0, 0), structure(101, 1, 300, 60), structure(102, 2, 120, 240), structure(103, 3, 240, 300), structure(104, 4, 60, 120)];

function movementsFor1() {
    return [
        { id: 1, type: 'start', turn: 1, facing: 0, heading: 0, position: { q: 0, r: 0 }, commit: true, xOffset: 3 },
        { id: 2, type: 'deploy', turn: 1, facing: 0, heading: 0, position: { q: 0, r: 0 }, commit: true, value: 'deployed' },
        { id: 3, type: 'move', turn: 1, facing: 0, heading: 0, position: { q: 1, r: 0 }, commit: true, value: 'host 9' },
        { id: 4, type: 'pivotright', turn: 1, facing: 1, heading: 0, position: { q: 1, r: 0 }, commit: true, value: 7 },
        { id: 5, type: 'turnright', turn: 1, facing: 1, heading: 1, position: { q: 1, r: 0 }, commit: true },
        { id: 6, type: 'move', turn: 1, facing: 1, heading: 1, position: { q: 2, r: 1 }, commit: false }, // uncommitted
        { id: 7, type: 'end', turn: 1, facing: 1, heading: 1, position: { q: 1, r: 0 }, commit: true },
        { id: 8, type: 'move', turn: 2, facing: 2, heading: 1, position: { q: 2, r: 1 }, commit: true },
        { id: 9, type: 'slipleft', turn: 2, facing: 2, heading: 2, position: { q: 2, r: 2 }, commit: true },
        { id: 10, type: 'prefire', turn: 2, facing: 2, heading: 2, position: { q: 3, r: 2 }, commit: true },
        { id: 10, type: 'prefire', turn: 2, facing: 2, heading: 2, position: { q: 3, r: 2 }, commit: true }, // duplicate id
        { id: 11, type: 'gravity', turn: 1, facing: 2, heading: 2, position: { q: 3, r: 3 }, commit: true }, // not this turn
        { id: 12, type: 'end', turn: 2, facing: 2, heading: 2, position: { q: 2, r: 2 }, commit: true }
    ];
}

function scenario(C: LegacyWorld, log: unknown[], state: State) {
    const THREE = C.THREE;
    const scene = new THREE.Object3D();
    const out: Record<string, unknown> = {};
    const snap = (icon: Any) => toPlain({ ...icon, scene: icon.scene ? 'scene' : icon.scene, ship: icon.ship && icon.ship.id });
    const world = (icon: Any) => ({ arcs: icon.weaponArcs.length, children: icon.mesh.children.map((c: Any) => c.id), z: icon.mesh.position.z });

    out.statics = toPlain(Object.keys(C.ShipIcon).map((key) => [key, C.ShipIcon[key]]));

    // ---- construction: own ship, enemy with a gappy movement object, terrain kinds, a flight ----
    const ship1: Any = { id: 1, name: 'Own', imagePath: 'own.png', canvasSize: 200, userid: 1, team: 1, shipSizeClass: 3, movement: movementsFor1(), dew: 2, ccew: 1, bdew: 3, elint: true, mdew: 4.6,
        systems: FOUR_SECTIONS };
    const icon1 = new C.ShipIcon(ship1, scene);
    out.icon1 = snap(icon1);
    out.icon1Keys = forInKeys(icon1);

    const gappy = { 0: { id: 20, type: 'start', turn: 1, facing: 3, heading: 3, position: { q: 5, r: 5 }, commit: true }, 2: { id: 21, type: 'move', turn: 1, facing: 3, heading: 3, position: { q: 4, r: 5 }, commit: true }, 7: { id: 22, type: 'move', turn: 2, facing: 4, heading: 3, position: { q: 3, r: 5 }, commit: true } };
    const ship2: Any = { id: 2, name: 'Enemy', imagePath: 'enemy.png', canvasSize: 300, userid: 2, team: 2, shipSizeClass: 4, movement: gappy, dew: 0, ccew: 0, bdew: 2, facingArrow: 'arrow.png', systems: [] };
    const icon2 = new C.ShipIcon(ship2, scene);
    out.icon2 = snap(icon2);
    out.ship2MovementRepaired = Array.isArray(ship2.movement);

    const asteroid: Any = { id: 3, name: 'Rocks', imagePath: 'rocks.png', canvasSize: 150, userid: -5, team: 0, shipSizeClass: 5, drifting: true, movement: [{ id: 30, type: 'move', turn: 1, facing: 0, heading: 2, position: { q: 9, r: 9 }, commit: true }], systems: [] };
    const iconRock = new C.ShipIcon(asteroid, scene);
    out.rock = snap(iconRock);
    const vortex: Any = { id: 4, name: 'Vortex', imagePath: 'v.png', canvasSize: 200, userid: -5, team: 0, shipSizeClass: 5, vortex: true, facingArrow: 'varrow.png', movement: null, systems: [] };
    out.vortex = snap(new C.ShipIcon(vortex, scene));
    const junk: Any = { id: 5, name: 'Junk', imagePath: 'j.png', canvasSize: 100, userid: 3, team: 3, shipSizeClass: 2, movement: 'junk', systems: [] };
    const iconJunk = new C.ShipIcon(junk, scene);
    out.junk = snap(iconJunk);

    const flightShip: Any = { id: 6, name: 'Flight', imagePath: 'f.png', canvasSize: 80, userid: 1, team: 1, flight: true, jink: 4, ccew: 0, movement: [{ id: 60, type: 'move', turn: 1, facing: 5, heading: 5, position: { q: 1, r: 1 }, commit: true }],
        systems: [{ id: 61, imagePath: 'f1.png', destroyed: false, location: 0 }, { id: 62, imagePath: 'f1.png', destroyed: true, location: 1 }, { id: 63, imagePath: 'f1.png', destroyed: false, location: 2 }] };
    const flight = new C.FlightIcon(flightShip, scene);
    out.flight = snap(flight);
    out.flightKeys = forInKeys(flight);
    out.flightIs = [flight instanceof C.ShipIcon, flight.constructor === C.ShipIcon, flight instanceof C.FlightIcon];

    // ---- movement queries ----
    const moves = icon1.movements;
    out.movementQueries = toPlain({
        last: icon1.getLastMovement(),
        first1: icon1.getFirstMovementOnTurn(1), first9: icon1.getFirstMovementOnTurn(9),
        end1: icon1.getEndMovementOnTurn(1), end2: icon1.getEndMovementOnTurn(2),
        last1: icon1.getLastMovementOnTurn(1), last9: icon1.getLastMovementOnTurn(9),
        before: moves.map((m: Any) => icon1.getMovementBefore(m)),
        after: moves.map((m: Any) => icon1.getMovementAfter(m)),
        beforeUnknown: icon1.getMovementBefore({}),
        replayAll: icon1.getMovementsReplay(), replay2: icon1.getMovementsReplay(2), replay1: icon1.getMovementsReplay(1),
        equal: [icon1.movesEqual(moves[0], moves[0]), icon1.movesEqual(moves[0], moves[1])],
        emptyLast: iconJunk.getLastMovement()
    });
    state.replay = true;
    const replayIcon = new C.ShipIcon({ ...ship1, id: 7, movement: movementsFor1() }, scene);
    out.replayMovements = toPlain({ movements: replayIcon.movements, preFire: replayIcon.preFireMovements, end1: replayIcon.getEndMovementOnTurn(1) });
    state.replay = false;
    // Plenty of moves, so getMovementAfter's string-index lookup ("2" + 1 = "21") finds something.
    const many = Array.from({ length: 25 }, (_, i) => ({ id: 200 + i, type: 'move', turn: 1 + Math.floor(i / 3), facing: 0, heading: 0, position: { q: i, r: 0 }, commit: true }));
    const manyIcon = new C.ShipIcon({ ...ship1, id: 8, movement: many }, scene);
    out.manyAfter = toPlain([1, 2, 3].map((i) => manyIcon.getMovementAfter(manyIcon.movements[i])));

    // ---- position, facing, heading, scale, visibility ----
    icon1.positionAndFaceIcon({ x: 5, y: -7 });
    out.placed = toPlain({ pos: icon1.getPosition(), facing: icon1.getFacing(), rot: icon1.shipSprite.mesh.rotation.z, heading: icon1.shipDirectionOfMovementSprite.mesh.rotation.z });
    icon2.positionAndFaceIcon(null);
    out.placed2 = toPlain({ pos: icon2.getPosition(), facing: icon2.getFacing(), arrow: icon2.facingArrowSprite.mesh.rotation.z });
    iconRock.setFacing(120); iconRock.setHeading(60); iconRock.getHeading(240);
    out.rockFacing = toPlain({ facing: iconRock.getFacing(), heading: iconRock.shipDirectionOfMovementSprite.mesh.rotation.z });
    icon1.hide(); icon1.hide(); out.hidden = icon1.hidden; icon1.show(); icon1.show();
    icon1.setOpacity(0.4); icon1.setOverlayColorAlpha(0.3);

    // ---- selection, highlight, markers ----
    const flags: unknown[] = [];
    for (const coarse of [false, true]) {
        state.coarse = coarse;
        for (const icon of [icon1, iconRock, flight]) {
            icon.setSelected(true, true); flags.push(world(icon));
            icon.setHighlighted(true); flags.push(world(icon));
            icon.setHighlighted(false); flags.push(world(icon), icon.shipDirectionOfProwSprite && icon.shipDirectionOfProwSprite.mesh.visible);
            icon.setSelected(true, false); icon.setSelected(false); flags.push(world(icon));
            icon.setNotMoved(true); icon.setNotMoved(false);
            icon.showSideSprite && (icon.ShipSideSprite && icon.showSideSprite(true));
        }
    }
    state.coarse = false;
    out.flags = toPlain(flags);
    for (const show of [true, false, undefined]) {
        state.showIni = show;
        icon1.setIniOrderLabel('5+'); iconRock.setIniOrderLabel('3');
    }
    const savedOptions = C.gameOptions; C.gameOptions = undefined; icon1.setIniOrderLabel('7'); C.gameOptions = savedOptions;
    icon1.setIniOrderZoom(2.5); iconRock.setIniOrderZoom(2.5);
    out.marks = [icon1.setChargeMarked(false), icon1.setChargeMarked(true), icon1.setChargeMarked(true), icon1.setChargeMarked(false),
        icon1.setWarLeaderMarked(null), icon1.setWarLeaderMarked('#f00'), icon1.setWarLeaderMarked('#f00'), icon1.setWarLeaderMarked('#0f0'), icon1.setWarLeaderMarked(null),
        icon2.setWarLeaderMarked('#f00')];
    out.markSprites = toPlain({ charge: icon1.chargeMarkSprite, warLeader: icon1.warLeaderMarkSprite, colour: icon1.warLeaderMarkColour });
    out.sideArgs = toPlain([[true, 2], [false, 2], [true, 3], [true, 1]].flatMap(([inGame, teams]) => {
        state.inGame = inGame as boolean; state.teams = teams as number;
        return [icon1, icon2, iconRock, iconJunk, new C.ShipIcon({ ...junk, id: 9, team: 1 }, scene)].map((icon) => icon.getSideSpriteArgs(icon.ship));
    }));
    state.inGame = true; state.teams = 2;
    icon1.consumeEW({ ...ship1, dew: 5, ccew: 2 }); flight.consumeEW(flightShip); icon1.showEW(); icon1.hideEW();

    // ---- weapon arcs (icon1 faces -60 after positionAndFaceIcon; facing 1) ----
    const arcResults: unknown[] = [];
    const tryArc = (ship: Any, icon: Any, system: Any) => {
        arcResults.push([system.name, outcome(() => icon.showWeaponArc(ship, system)), icon.weaponArcs.length]);
    };
    tryArc(ship1, icon1, { name: 'EWDetector', effectiveRange: '3' });
    tryArc(ship1, icon1, { name: 'EWDetector', effectiveRange: 'abc', range: '2' });
    tryArc(ship1, icon1, { name: 'EWDetector', effectiveRange: '0' });
    tryArc(ship1, icon1, { name: 'KirishiacElintModule', startArc: 300, endArc: 60 });
    tryArc(ship1, icon1, { name: 'notAWeapon' });
    tryArc(ship1, icon1, new Weapon({ name: 'stowed', stowed: true, stowedArcStart: null, startArc: 0, endArc: 0 }));
    tryArc(ship1, icon1, new Weapon({ name: 'stowedLive', stowed: true, stowedArcStart: 5, startArc: 330, endArc: 30, range: 2, rangePenalty: 0, intercept: 1 }));
    for (const direction of [1, 2, 3, 4, 9]) tryArc(ship1, icon1, new Thruster({ name: 'thruster' + direction, direction, startArc: 0, endArc: 60 }));
    tryArc({ ...ship1, rolled: true }, icon1, new Thruster({ name: 'thrusterRolled', direction: 3, startArc: 240, endArc: 300 }));
    tryArc(ship1, icon1, { name: 'shield', defensiveSystem: true, startArc: 300, endArc: 60 });
    tryArc(ship1, icon1, new Weapon({ name: 'straight', shootsStraight: true, range: 3, rangePenalty: 0, startArc: 300, endArc: 60 }));
    tryArc(ship1, icon1, new Weapon({ name: 'straightNoReach', shootsStraight: true, range: 0, rangePenalty: 0, startArc: 0, endArc: 0 }));
    tryArc(ship1, icon1, new Weapon({ name: 'split', splitArcs: true, arcs: [{ start: 0, end: 60 }, { start: 180, end: 240 }], startArc: 0, endArc: 60, range: 0, rangePenalty: 10, intercept: 2 }));
    tryArc(ship1, icon1, new Weapon({ name: 'splitNoArrays', splitArcs: true, startArc: 0, endArc: 90, rangePenalty: 25, getInterceptRating: () => 3 }));
    tryArc(ship1, icon1, new Weapon({ name: 'normal', startArc: 270, endArc: 90, range: 0, rangePenalty: 12, intercept: 1 }));
    tryArc(ship1, icon1, new Weapon({ name: 'display', startArc: 0, endArc: 0, range: 0, rangePenalty: 0, arcDisplayRange: 2.7 }));
    tryArc(ship1, icon1, new Weapon({ name: 'nan', startArc: 0, endArc: 120 }));
    tryArc(ship1, icon1, new Weapon({ name: 'zero', startArc: 0, endArc: 120, range: 0, rangePenalty: 0 }));
    tryArc(ship1, icon1, new Weapon({ name: 'jumpEngine', startArc: 0, endArc: 0, range: 3, rangePenalty: 0 }));
    tryArc(ship1, icon1, new Weapon({ name: 'linkedFull', startArc: 0, endArc: 0, range: 2, rangePenalty: 0, linkedFiringSpread: 30, declaredBearing: 90, intercept: 1 }));
    // icon1 faces -120 here, so a bearing of 330 puts the link wedge at 30..150: it starts INSIDE the
    // jammed 0..60 arc and runs out past it (overlap 30..60).
    tryArc(ship1, icon1, new Weapon({ name: 'linkedJammed', startArc: 0, endArc: 60, range: 2, rangePenalty: 0, linkedFiringSpread: 60, declaredBearing: 330 }));
    tryArc(ship1, icon1, new Weapon({ name: 'linkedInside', startArc: 0, endArc: 120, range: 2, rangePenalty: 0, linkedFiringSpread: 20, declaredBearing: 300 }));
    tryArc(ship1, icon1, new Weapon({ name: 'linkedApart', startArc: 0, endArc: 60, range: 2, rangePenalty: 0, linkedFiringSpread: 10, declaredBearing: 240, intercept: 2 }));
    tryArc(ship1, icon1, new Weapon({ name: 'linkedUndeclared', startArc: 0, endArc: 60, range: 2, rangePenalty: 0, linkedFiringSpread: 10 }));
    tryArc(ship1, icon1, new Weapon({ name: 'special', specialArcs: true, startArc: 0, endArc: 60, range: 1, rangePenalty: 0, intercept: 2 }));
    tryArc(ship1, icon1, new Weapon({ name: 'zeroIntercept', startArc: 0, endArc: 60, range: 1, rangePenalty: 0, getInterceptRating: () => 0 }));
    tryArc(flightShip, flight, new Weapon({ name: 'flightGun', startArc: 300, endArc: 60, range: 1, rangePenalty: 0, intercept: 1 }));
    icon1.showRangeArc(0, 86.6, [{ start: 0, end: 60 }], 'red');
    icon1.showRangeArc(3, 86.6, [], 'red');
    out.arcs = toPlain(arcResults);
    out.arcMeshes = toPlain(icon1.weaponArcs);
    icon1.setScale(0.5, 0.25);
    out.scaled = toPlain(icon1.mesh.children.map((c: Any) => [c.id, c.scale, c.position, c.userData]));
    icon1.setScale(1, 1);
    icon1.hideWeaponArcs();
    flight.hideWeaponArcs();
    out.afterHide = toPlain({ arcs: icon1.weaponArcs, children: icon1.mesh.children.length });

    // ---- structure arcs ----
    const structResults: unknown[] = [];
    const small: Any = { ...ship1, shipSizeClass: 1, systems: [structure(1, 0, 0, 0), structure(2, 31, 270, 330), structure(3, 32, 210, 330), structure(4, 41, 30, 90), structure(5, 42, 90, 150), structure(6, 5, 150, 210), { id: 7, name: 'structure', location: 3, hideInShipWindow: true }] };
    const tryStructure = (ship: Any, system: Any) => structResults.push([system && system.location, outcome(() => icon1.showStructureArc(ship, system)), icon1.structureArcs.length]);
    for (const s of small.systems) tryStructure(small, s);
    tryStructure(ship1, FOUR_SECTIONS[0]); // primary on a big hull: no wedge
    for (const s of FOUR_SECTIONS.slice(1)) tryStructure({ ...ship1, rolled: true }, s);
    tryStructure(ship1, { name: 'reactor', location: 1, startArc: 0, endArc: 60 });
    tryStructure(ship1, null);
    tryStructure(flightShip, structure(9, 1, 300, 60));
    tryStructure({ ...ship1, systems: undefined }, structure(10, 32, 210, 330));
    out.structures = toPlain(structResults);
    out.structureMeshes = toPlain(icon1.structureArcs);
    icon1.hideStructureArcs();

    // ---- blanket EW, mine detection ----
    out.bdew = [icon1.showBDEW(), icon1.showBDEW(), icon2.showBDEW(), iconJunk.showBDEW()];
    out.bdewMesh = toPlain(icon1.BDEWSprite);
    icon1.hideBDEW(); icon2.hideBDEW();
    const mdew: unknown[] = [icon1.showMDEW()];
    state.mines = true;
    mdew.push(icon1.showMDEW(), icon1.showMDEW(), iconJunk.showMDEW());
    out.mdew = mdew;
    out.mdewMesh = toPlain(icon1.MDEWSprite);
    icon1.hideMDEW();

    // ---- targeted hexagon areas ----
    const gun = { id: 50, startArc: 300, endArc: 60 };
    const narrow = { id: 51, startArc: 175, endArc: 185 };
    icon2.setPosition({ x: 3 * 86.6, y: 0 });
    const targeted: unknown[] = [];
    targeted.push(outcome(() => icon2.showTargetedHexagonInArc(ship1, icon1, gun, 'many')));
    targeted.push(outcome(() => icon2.showTargetedHexagonInArc(ship1, icon1, gun, 1.8)), icon2.shipHexagonSpritesMap.size);
    targeted.push(outcome(() => icon2.showTargetedHexagonInArc(ship1, icon1, gun, 1, 'rgb(1,2,3)', 0.9)), icon2.shipHexagonSpritesMap.size);
    targeted.push(outcome(() => icon2.showTargetedHexagonInArc(ship1, icon1, narrow, 1)), icon2.shipHexagonSpritesMap.size);
    targeted.push(outcome(() => icon2.showTargetedHexagonInArc(ship1, icon1, { id: 52, startArc: 0, endArc: 0 }, 0)), icon2.shipHexagonSpritesMap.size);
    // icon1's getFacing() reads back -119.99999999999999 here. Unrounded, a 240..300 arc's end comes
    // out at 59.99999999999999 (addToDirection's wrap-around keeps the dust; most sums round it
    // away), and the target's own hex - bearing 60 from the shooter - would fall outside it.
    targeted.push(outcome(() => icon2.showTargetedHexagonInArc(ship1, icon1, { id: 53, startArc: 240, endArc: 300 }, 0)), icon2.shipHexagonSpritesMap.size);
    out.targetedMeshes = toPlain([...icon2.shipHexagonSpritesMap.values()]);
    icon2.removeTargetedHexagonInArc(gun); icon2.removeTargetedHexagonInArc(gun);
    targeted.push(icon2.shipHexagonSpritesMap.size);
    icon2.removeHexagonArcs();
    targeted.push(icon2.shipHexagonSpritesMap.size);
    out.targeted = toPlain(targeted);

    // ---- declared areas ----
    const declared: unknown[] = [];
    const sys = new Weapon({ id: 70, startArc: 300, endArc: 60, range: 2, rangePenalty: 0 });
    const tryDeclared = (spec: Any) => declared.push(toPlain(icon1.resolveDeclaredArea(sys, spec)), outcome(() => icon1.showDeclaredArea(sys, spec)), icon1.declaredAreas.size);
    tryDeclared(null);
    tryDeclared({ shape: 'triangle' });
    tryDeclared({ shape: 'forward', hexes: 3 });
    tryDeclared({ shape: 'forward', hexes: 3 }); // unchanged: kept
    icon1.setFacing(-120);
    tryDeclared({ shape: 'forward', hexes: 3 }); // turned: rebuilt
    tryDeclared({ shape: 'arc' });
    tryDeclared({ shape: 'arc', arcs: { start: 0, end: 90 }, color: null, opacity: null, borderOpacity: 0.6 });
    tryDeclared({ shape: 'radius', hexes: 2.9, color: 0x123456, opacity: 0.5 });
    tryDeclared({ shape: 'radius', hexes: 0 });
    tryDeclared({ shape: 'radius', hexes: 'lots' });
    tryDeclared({ shape: 'arc', arcs: null, hexes: 1 });
    icon1.showDeclaredArea({ id: 71, startArc: 0, endArc: 0 }, { shape: 'radius', hexes: 1 });
    declared.push(icon1.declaredAreas.size);
    icon1.removeDeclaredArea({ id: 71 }); icon1.removeDeclaredArea({ id: 71 });
    declared.push(icon1.declaredAreas.size);
    out.declared = declared;

    // ---- Energy Draining Field ----
    const edf: unknown[] = [];
    edf.push(icon1.showEdfField('wide'), icon1.showEdfField(2), icon1.showEdfField(2.7), icon1.edfFieldKey, icon1.edfFieldSprite && icon1.edfFieldSprite.position.z);
    icon1.setHighlighted(true); edf.push(icon1.edfFieldSprite.position.z);
    icon1.setHighlighted(false); edf.push(icon1.edfFieldSprite.position.z);
    icon1.setPosition({ x: 6 * 86.6, y: 150 });
    edf.push(icon1.showEdfField(1, 'rgb(9,9,9)', 0.3), icon1.edfFieldKey, icon1.showEdfField(-1), icon1.removeEdfField(), icon1.edfFieldKey);
    out.edf = toPlain(edf);

    // ---- flights ----
    flight.hideDestroyedFighters();
    flight.hideFighters([{ id: 61 }]);
    flight.setOverlayColorAlpha(0.6);
    flight.setOpacity(0.2);
    flight.setFacing(-240);
    out.flightState = toPlain({ facing: flight.getFacing(), visible: flight.fighterSprites.map((s: Any) => s.mesh.visible), fighters: flight.fighters });
    flight.consumeShipdata({ ...flightShip, systems: [{ id: 64, imagePath: 'f2.png', destroyed: true, location: 0 }] });
    out.flightConsumed = toPlain(flight.fighters);

    // ---- destroyed sections on the hull art ----
    const lostShips: Any[] = [];
    out.lostSections = toPlain([
        C.ShipIcon.getLostSections(null), C.ShipIcon.getLostSections(flightShip), C.ShipIcon.getLostSections({ systems: undefined }),
        C.ShipIcon.getLostSections({ systems: [structure(1, 2, 0, 0, { destroyed: true }), structure(2, 1, 0, 0, { destroyed: true }), structure(3, 1, 0, 0, { destroyed: true }), structure(4, 0, 0, 0, { destroyed: true }), structure(5, 3, 0, 0), { id: 6, name: 'reactor', location: 4, destroyed: true }, null] }),
        C.ShipIcon.getLostSections({ systems: [structure(1, 2, 0, 0, { turnDestroyed: 3 }), structure(2, 1, 0, 0, { turnDestroyed: 4 }), structure(3, 4, 0, 0)] }, 4)
    ]);

    // A hand-flushed texture queue in place of each sprite's real (async) one.
    const pending: Array<() => void> = [];
    const damageIcon = (id: number, systems: Any[], image: Any, extra: object = {}) => {
        const ship = { id, name: 'Hull' + id, imagePath: `hull${id}.png`, canvasSize: 160, userid: 2, team: 2, shipSizeClass: 3, movement: [], systems, ...extra };
        const icon = new C.ShipIcon(ship, scene);
        icon.shipSprite.whenTextureReady = (callback: (t: Any) => void) => { pending.push(() => callback(image)); };
        lostShips.push(icon);
        return icon;
    };
    const flush = () => { while (pending.length) pending.shift()!(); };
    const texA = hullTexture(80, 60, hullA);
    const a = damageIcon(80, FOUR_SECTIONS, texA);
    const damage: unknown[] = [];
    for (const lost of [[1], [1], [1, 3], [2], [4, 2], [1, 2, 3, 4], []]) {
        a.setLostSections(lost); flush(); damage.push(a.lostSectionsKey);
    }
    const rolledA = damageIcon(81, FOUR_SECTIONS, texA, { rolled: true }); // shares texA's cached alpha
    rolledA.setLostSections([3]); flush();
    damageIcon(82, FOUR_SECTIONS.slice(0, 3), texA).setLostSections([1]); flush(); // two outer sections
    damageIcon(83, FOUR_SECTIONS.slice(0, 3), texA).setLostSections([1, 2]); flush();
    damageIcon(84, [structure(1, 1, 300, 60), structure(2, 2, 120, 240)], hullTexture(120, 24, hullB)).setLostSections([1]); flush();
    damageIcon(91, FOUR_SECTIONS, hullTexture(100, 60, hullC)).setLostSections([1]); flush();
    const spine = hullTexture(100, 50, hullD);
    damageIcon(92, FOUR_SECTIONS, spine).setLostSections([3]); flush();
    damageIcon(93, FOUR_SECTIONS, spine).setLostSections([3, 1]); flush();
    damageIcon(85, [structure(1, 3, 0, 0), structure(2, 31, 0, 0)], hullTexture(80, 60, hullA)).setLostSections([3, 31, 9]); flush(); // no usable arcs: fallback bearings
    damageIcon(86, [structure(1, 3, 0, 0)], hullTexture(80, 60, hullA), { rolled: true }).setLostSections([3]); flush();
    const superseded = damageIcon(87, FOUR_SECTIONS, hullTexture(80, 60, hullA));
    superseded.setLostSections([1]); superseded.setLostSections([2]); flush(); // the first map is skipped
    damageIcon(88, FOUR_SECTIONS, { image: { width: 0, height: 10 } }).setLostSections([1]); flush();
    damageIcon(89, FOUR_SECTIONS, { image: { width: 10, height: 10 } }).setLostSections([1]); flush(); // no getContext
    damageIcon(90, FOUR_SECTIONS, { image: { width: 4, height: 4, getContext: () => { throw new Error('tainted'); } } }).setLostSections([1]); flush();
    iconRock.setLostSections([1]);
    out.damage = toPlain(damage);
    out.damageState = toPlain(lostShips.map((icon) => ({ key: icon.lostSectionsKey, material: icon.shipSprite.mesh.material && icon.shipSprite.mesh.material.id, uniforms: icon.shipSprite.uniforms.damageScorchStrength })));
    out.hullCache = toPlain(texA.image && (texA as Any).userData);

    out.sceneChildren = scene.children.length;
    return out;
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
});

describe('ShipIcon and FlightIcon', () => {
    it('behave like the legacy ones', () => {
        const fresh = (): State => ({ coarse: false, inGame: true, teams: 2, showIni: true, replay: false, turn: 2, mines: false });
        vi.useFakeTimers(); // the sprites' texture queues start on a timer; nothing here waits for them

        document.body.innerHTML = SHADERS;
        const legacyLog: unknown[] = [];
        installCanvasRecorder(legacyLog);
        vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => { legacyLog.push(['warn', String(args[0])]); });
        vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => { legacyLog.push(['log', String(args[0])]); });
        const legacyFake = createFakeRenderer();
        Object.assign(legacyFake.THREE, { Vector3 });
        const legacyState = fresh();
        const legacy = createLegacyWorld(FILES, { THREE: legacyFake.THREE, document, $: window.$, jQuery: window.$, setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args), ...stubs(legacyLog, legacyState) });
        legacy.coordinateConverter = converter(legacy);
        const legacyResult = scenario(legacy, legacyLog, legacyState);
        legacyResult.three = toPlain(legacyFake.log);
        legacyResult.log = toPlain(legacyLog);
        vi.restoreAllMocks();

        document.body.innerHTML = SHADERS;
        const tsLog: unknown[] = [];
        installCanvasRecorder(tsLog);
        vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => { tsLog.push(['warn', String(args[0])]); });
        vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => { tsLog.push(['log', String(args[0])]); });
        const tsFake = createFakeRenderer();
        Object.assign(tsFake.THREE, { Vector3 });
        const tsState = fresh();
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        Object.assign(window, stubs(tsLog, tsState));
        loadPortedFiles(FILES, window);
        window.coordinateConverter = converter(window as unknown as LegacyWorld) as unknown as Window['coordinateConverter'];
        const tsResult = scenario(window as unknown as LegacyWorld, tsLog, tsState);
        tsResult.three = toPlain(tsFake.log);
        tsResult.log = toPlain(tsLog);

        // Guards: the scenario really reached the expensive and the odd paths.
        const kinds = new Set((legacyFake.log as unknown[][]).map((e) => `${e[0]} ${e[1]}`));
        for (const kind of ['new CircleGeometry', 'new LineSegments', 'new Line', 'new CanvasTexture', 'new ShapeGeometry']) expect(kinds, kind).toContain(kind);
        const canvasCalls = new Set((legacyLog as unknown[][]).map((e) => `${e[0]}`.startsWith('canvas#') ? e[1] : e[0]));
        for (const call of ['putImageData', 'strokeText', 'measureText', 'warn', 'log', 'requestRender']) expect(canvasCalls, String(call)).toContain(call);
        expect((legacyResult.damage as string[]).filter((key) => key).length).toBeGreaterThan(3);

        for (const key of Object.keys(legacyResult)) {
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }
    });
});
