/**
 * BallisticIconContainer (renderer/icon/) against recordings (data/recorded/ballistic.*.json). The sprites, HexRegion,
 * HexagonMath, AbstractCanvas and mathlib are the real TS files; gamedata, shipManager, weaponManager, the ship icons,
 * the icon container and the coordinate converter are recording stubs. One long scenario: three rounds of consumeGamedata (live, firing phase,
 * replay) over a fleet of ballistics, terrain, board features and markers, then every public
 * method that refreshes, hides, shows, zooms or toggles them.
 * The parts in ballistic.parts were verified against the legacy client in the same run (the TS-only member
 * refreshSceneObjects, 5bced4ec3, left out of that comparison). ballistic.snap1, .three and .log were recorded from
 * the TS (BallisticIconContainer changed by the 3D terrain commits e8122a31a, ce6bace13, ee255f8ca, 54d58b786);
 * never verified against legacy.
 */
import { createHash } from 'node:crypto';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { loadJQuery, type PageGlobals } from './support/pageGlobals';
import { forInKeys, outcome, toPlain } from './support/plain';
import { installCanvasRecorder } from './support/recordingContext';
import { expectRecorded, expectRecordedForAll, stableNumbers } from './support/recorded';

const NEEDED = /mathlib|hexagon\/|HexagonMath|lib\/coordinateConverter|AbstractCanvas|graphics|texture\/HexagonTexture|renderer\/sprite\/|HexRegion|icon\/BallisticIconContainer\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const THREE_SHOWN = 100;
const LOG_SHOWN = 200;
const SHADERS = '<script id="spriteVertexShader">v</script><script id="spriteFragmentShader">f</script>';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// Shared by both worlds: only identity matters (instanceof, `window.X` presence checks).
class MolecularSlicerBeamL { weaponClass = 'Molecular'; firingModes = { 1: 'Sweep' }; constructor(public id: number) {} }
function SensorChargeTransceiver() { /* presence is all that's checked */ }

interface State { phase: number; turn: number; team: number; reinforcements: boolean; highlight: number | null }

const weapon = (id: number, modes: Record<number, string>, extra: object = {}) => ({ id, firingModes: modes, fireOrders: [], ...extra });

/** The fleet: shooters, targets, terrain, a gate, reinforcements. Systems are the weapons the orders name. */
function fleet(state: State) {
    const mv = (q: number, r: number, turn: number, type = 'move', extra: object = {}) => ({ type, turn, facing: 1, heading: 1, position: { q, r }, commit: true, ...extra });
    const scg = {
        id: 40, name: 'SensorChargeTransceiver',
        plan: { legs: [{ from: { q: 2, r: 2 }, to: { q: 5, r: 2 }, length: 3 }, { from: { q: 5, r: 2 }, to: { q: 6, r: 4 }, length: 2 }], markers: [{ q: 6, r: 4 }], receiver: null as Any,
            head: { q: 6, r: 4 }, hexesUsed: 5, hexesLeft: 3, manoeuvresUsed: 1, manoeuvresLeft: 2, boost: 1, boostLeft: 2 },
        getCoursePlan(this: Any) { return this.plan; },
        getReachableHexes() { return [{ q: 7, r: 4 }, { q: 7, r: 5 }, { q: 6, r: 5 }]; }
    };
    return [
        { id: 1, name: 'Own', team: 1, mine: true, movement: [mv(0, 0, 1, 'start'), mv(1, 1, 3), mv(2, 1, 3, 'prefire'), mv(2, 2, 3)], systems: [
            weapon(10, { 1: 'Standard' }), weapon(11, { 1: 'Energy Mine', 2: 'Shredder' }),
            weapon(12, { 1: 'Z - Antimine' }, { fireOrders: [{ targetid: 5, turn: 3 }] }), weapon(13, { 1: 'Flare' }),
            weapon(14, { 1: 'Missile' }), weapon(15, { 1: 'Standard - GN', 2: 'Gravitic Mine' }), weapon(16, { 1: 'Targeting' }, { hasSpecialLaunchHexCalculation: true }),
            weapon(17, { 1: 'Bomb' }, { noTargetHexIcon: true }), weapon(18, { 1: 'Jump' }), weapon(19, { 1: 'Mine' }, { alwaysHideFireOrders: true, fireOrders: [{ damageclass: 'Normal' }] }),
            weapon(20, { 1: 'Basic Mine' }, { alwaysHideFireOrders: true, fireOrders: [{ damageclass: 'Normal' }, { damageclass: 'SecondAttack' }] }),
            weapon(21, { 1: 'Asteroid Salvo', 2: 'Clockwise' }), weapon(22, { 1: 'Sweep' }, { weaponClass: 'Particle' }),
            { id: 23, name: 'FlareGenerator', mode2FiredThisTurn: 3, firingModes: { 1: 'Launch', 2: 'Flare' } }, { id: 24, name: 'FlareGenerator', mode2FiredThisTurn: 2, firingModes: { 2: 'Flare' } }, scg] },
        { id: 2, name: 'Enemy', team: 2, movement: [mv(5, 3, 3)], systems: [
            weapon(30, { 1: 'Ion Storm', 2: 'Transverse Jump' }), weapon(31, { 1: 'Alpha' }, { multiModeHexIcon: true, getModeNameForEnemy: () => 'Unknown Mode' }),
            new MolecularSlicerBeamL(32), weapon(33, { 1: 'Sweep' }, { weaponClass: 'Molecular' }), weapon(34, { 1: 'Mine' }, { alwaysHideFireOrders: true, fireOrders: [{ damageclass: 'Normal' }] }),
            { id: 35, name: 'ShadingField', detected: false, isDetectedTorvalus(this: Any) { return this.detected; } }] },
        { id: 3, name: 'Gate', team: 1, gate: true, movement: [mv(8, 8, 1)], systems: [weapon(50, { 1: 'Vortex' })] },
        { id: 4, name: 'Rocks', team: 0, userid: -5, Enormous: true, shipSizeClass: 5, phpclass: 'AsteroidField', hexOffsets: [{ q: 1, r: 0 }, { q: 0, r: 1 }], movement: [mv(10, 10, 1)], systems: [] },
        { id: 5, name: 'Dust', team: 0, userid: 7, phpclass: 'DustField', Huge: 1, movement: [mv(12, 4, 1)], systems: [] },
        { id: 6, name: 'Unplaced', team: 0, userid: 7, phpclass: 'MeteorSwarm', movement: [mv(0, 0, 1, 'start')], systems: [] },
        { id: 7, name: 'Wreck', team: 0, userid: -5, Enormous: true, shipSizeClass: 5, destroyed: true, movement: [mv(3, 9, 1)], systems: [] },
        { id: 8, name: 'Arrival', team: 1, deployed: state.turn, movement: [mv(9, 1, 3)], systems: [] },
        { id: 9, name: 'Hidden arrival', team: 2, deployed: state.turn, hidden: true, movement: [mv(9, 2, 3)], systems: [] },
        { id: 10, name: 'Next turn', team: 1, deployed: state.turn + 1, movement: { 0: mv(4, 7, 4, 'deploy', { commit: false }), 3: mv(4, 8, 4, 'deploy') }, systems: [] },
        { id: 11, name: 'Next turn docked', team: 1, deployed: state.turn + 1, pendingDeployDock: true, movement: [mv(4, 9, 4, 'deploy')], systems: [] },
        { id: 12, name: 'Next turn spawn', team: 1, deployed: state.turn + 1, spawned: 4, movement: [mv(4, 10, 4, 'deploy')], systems: [] }
    ];
}

/** Identical recording stubs for the still-legacy collaborators. */
function stubs(log: unknown[], state: State, ships: Any[], orders: { list: Any[] }) {
    const byId = (id: unknown) => ships.find((s) => s.id == id);
    return {
        MolecularSlicerBeamL, SensorChargeTransceiver,
        Config: { HEX_SIZE: 50 },
        AssetManager: { getSmartImagePath: (p: string) => p },
        ReinforcementEntry: { getHighlightedOpener: () => state.highlight },
        gamedata: {
            get gamephase() { return state.phase; },
            get turn() { return state.turn; },
            ships,
            rules: {} as Any,
            slots: { a: { formingExits: [{ x: 13, y: 2, facing: '8' }] }, b: { formingExits: 'none' }, c: null },
            edfNetHexes: null as Any, edfNetPreview: null as Any, selectedSystems: [] as Any[],
            isMyOrTeamOneShip: (s: Any) => s.team === 1,
            isMyorMyTeamShip: (s: Any) => s.team === 1,
            isJumpGate: (s: Any) => !!(s && s.gate),
            getPlayerTeam: () => state.team,
            reinforcementsAllowed: () => state.reinforcements,
            getShip: (id: unknown) => byId(id)
        },
        shipManager: {
            systems: {
                getSystem: (ship: Any, id: unknown) => ship.systems.find((s: Any) => s.id == id) || null,
                getSystemByName: (ship: Any, name: string) => ship.systems.find((s: Any) => s.name === name)
            },
            movement: {
                getLastCommitedMove: (ship: Any) => { const m = Object.values(ship.movement) as Any[]; return m[m.length - 1]; },
                getPositionAtStartOfTurn: (ship: Any) => ({ q: ship.movement[0].position.q, r: ship.movement[0].position.r }),
                getMaintainableExitHeldBy: (ship: Any) => (ship.id === 1 ? { held: true } : null)
            },
            isDestroyed: (ship: Any) => !!ship.destroyed,
            shouldBeHidden: (ship: Any) => !!ship.hidden,
            getTurnDeployed: (ship: Any) => (ship.deployed === undefined ? 1 : ship.deployed),
            getShipPosition: (ship: Any) => { const m = Object.values(ship.movement) as Any[]; return m[m.length - 1].position; }
        },
        weaponManager: {
            getAllFireOrdersForAllShipsForTurn: (turn: number, type: string) => { log.push(['getAllFireOrders', turn, type]); return orders.list; },
            getFiringHex: (ship: Any, w: Any) => ({ q: ship.id + w.id, r: 1 })
        }
    };
}

/** A converter on the 86.6 x 75 offset grid (null in, null out, so a missing move doesn't throw). */
function converter(C: PageGlobals) {
    return {
        getHexDistance: () => 86.6,
        fromHexToGame: (hex: Any) => (hex ? { x: hex.q * 86.6 + (hex.r & 1) * 43.3, y: hex.r * 75 } : null),
        fromGameToHex: (p: Any) => new C.hexagon.Offset(Math.round(p.x / 86.6), Math.round(p.y / 75))
    };
}

/** Ship icons and the container the code asks for them: positions from each ship's own moves. */
function icons(C: PageGlobals, ships: Any[]) {
    const THREE = C.THREE;
    const map = new Map<number, Any>();
    for (const ship of ships) {
        const moves = (Object.values(ship.movement) as Any[]).filter((m) => m.type !== 'start');
        const at = (m: Any) => (m ? { position: new C.hexagon.Offset(m.position.q, m.position.r) } : undefined);
        map.set(ship.id, {
            ship, mesh: new THREE.Object3D(),
            getLastMovement: () => at(moves[moves.length - 1]) || { position: new C.hexagon.Offset(0, 0) },
            getFirstMovementOnTurn: (turn: number) => at(moves.find((m) => m.turn === turn) || moves[moves.length - 1]),
            getLastMovementOnTurn: (turn: number) => at([...moves].reverse().find((m) => m.turn === turn))
        });
    }
    return { getById: (id: number) => map.get(id), map };
}

const order = (id: unknown, shooterid: number, weaponid: number, extra: object) =>
    ({ id, shooterid, weaponid, targetid: -1, firingMode: 1, turn: 3, type: 'ballistic', damageclass: 'Normal', x: 'null', y: 'null', notes: '', ...extra });

function liveOrders() {
    return [
        order(101, 1, 10, { targetid: 2 }),                                                     // plain, at a ship
        order(102, 1, 11, { x: 6, y: 3 }),                                                      // Energy Mine: splash 1
        order(103, 1, 12, { x: 7, y: 3 }),                                                      // Z - Antimine: splash 3, line skipped (a live sibling)
        order(104, 2, 30, { x: 4, y: 4 }),                                                      // enemy Ion Storm: no splash live
        order(105, 1, 13, { targetid: 8 }),                                                     // Flare at an untargeted ship: splash 1 then 2, sprite on the ship
        order(106, 1, 14, { targetid: 2, damageclass: 'HomingMissile', x: 3, y: 0 }),          // homing: launched from its hex, no position
        order(107, 1, 11, { firingMode: 2, type: 'normal', damageclass: 'support', x: 2, y: 5 }), // normal + support
        order(108, 1, 10, { type: 'prefiring', x: 9, y: 9 }),                                   // prefire: the fire hex skips the prefire move
        order(109, 1, 18, { damageclass: 'jumppoint', firingMode: 3, x: 11, y: 6 }),           // forming a jump point + its arrow
        order(110, 1, 18, { damageclass: 'jumppoint', firingMode: 7, x: 11, y: 7 }),           // maintaining (held exit: blue), no arrow
        order(111, 3, 50, { damageclass: 'jumppoint', x: 8, y: 9 }),                           // a gate's signal: no arrow, no launch hex
        order(112, 3, 50, { damageclass: 'gateexit', x: 8, y: 10 }),                           // arrival gate signalled
        order(113, 1, 18, { damageclass: 'jumpexit', firingMode: 2, x: 12, y: 8 }),            // exit marker (highlighted opener)
        order(114, 2, 30, { damageclass: 'jumpexit', firingMode: 'x', x: 12, y: 9 }),
        order(115, 1, 18, { damageclass: 'jumpexit', x: 'null', y: 'null' }),                  // exit with no hex: dropped
        order(116, 1, 18, { damageclass: 'sensorcharge', x: 1, y: 1 }),                        // drawn as a course, not here
        order(117, 2, 31, { x: 5, y: 6 }),                                                      // multi-mode hex, enemy name
        order(118, 2, 32, { damageclass: 'Sweeping', targetid: 1 }),                           // sweeps: no icon, coloured lines
        order(119, 2, 33, { damageclass: 'Sweeping', targetid: 1 }),
        order(120, 1, 22, { damageclass: 'Sweeping', targetid: 2 }),
        order(121, 1, 15, { firingMode: 2, damageclass: 'gravNetMoveHex', gravNetTargetId: 2, x: 6, y: 6, type: 'normal' }),
        order(122, 1, 16, { damageclass: 'Targeter', x: 3, y: 8 }),                            // special launch hex: Targeter keeps it
        order(123, 1, 16, { damageclass: 'Normal', x: 3, y: 9 }),                              // ...anything else uses the launcher hex
        order(124, 1, 17, { x: 2, y: 9 }),                                                      // no target hex icon: line skipped
        order(125, 2, 30, { firingMode: 2, x: 1, y: 8 }),                                      // enemy Transverse Jump, undetected: no icon
        order(126, 1, 10, { damageclass: 'PersistentEffectPlasma', x: 8, y: 2 }),
        order(127, 1, 10, { damageclass: 'abduction', targetid: 2 }),
        order(128, 1, 10, { x: 'null', y: 'null' }),                                           // hidden hex: no line
        order(129, 1, 21, { x: 9, y: 5 }),                                                      // Asteroid Salvo
        order(130, 1, 21, { firingMode: 2, x: 10, y: 1 }),                                     // Clockwise: radius 10
        order(131, 1, 10, { targetid: 2, notes: 'Split' }),
        order(132, 1, 10, { targetid: 2, turn: 2 }),                                           // another turn: still drawn live
        order(133, 1, 10, { damageclass: 'HPC-subordinate', x: 1, y: 2 })
    ];
}

function scenario(C: PageGlobals, log: unknown[], state: State, ships: Any[], orders: { list: Any[] }) {
    const THREE = C.THREE;
    const scene = new THREE.Object3D();
    const container = icons(C, ships);
    const out: Record<string, unknown> = {};
    const gd = C.gamedata;
    const bic = new C.BallisticIconContainer(converter(C), scene);
    const snap = () => toPlain({
        icons: bic.ballisticIcons, lines: bic.ballisticLineIcons,
        objects: [...bic.sceneObjects.entries()].map(([key, e]: [string, Any]) => [key, e.signature, e.used, e.object.id, e.object.visible]),
        flags: [bic.zoomScale, bic.iconsVisible, bic.friendlyLinesVisible, bic.enemyLinesVisible],
        sceneChildren: scene.children.map((c: Any) => c.id)
    });
    out.keys = forInKeys(bic);

    // ---- round 1: live orders, every board feature ----
    orders.list = liveOrders();
    gd.rules.dustZone = { coverage: '40', spans: [[2, 1, 4], [3, 0, 2]] }; // 7 hexes: an odd count, so the middle one is unambiguous
    gd.rules.nebula = true;
    gd.edfNetHexes = [{ q: 1, r: 1 }, { q: 2, r: 1 }, { q: 8, r: 8 }, { q: 1, r: 2 }, { q: 4, r: 1 }]; // (4,1) is two hexes from a cluster: its own
    gd.selectedSystems = [ships[0].systems.find((s: Any) => s.name === 'SensorChargeTransceiver')];
    state.highlight = 1;
    bic.showLines([ships[0]]);
    out.r1 = outcome(() => bic.consumeGamedata(gd, container));
    out.snap1 = snap();
    out.targetMeshes = toPlain([...container.map.values()].map((icon: Any) => icon.mesh.children.map((c: Any) => c.id)));

    // ---- round 2: firing phase - GN skipped, flares from generators, some orders gone ----
    state.phase = 3;
    state.highlight = null;
    ships[1].systems.find((s: Any) => s.name === 'ShadingField').detected = true;
    gd.rules.dustZone = { coverage: 100 };
    gd.rules.nebula = false;
    gd.rules.emStorm = true;
    gd.edfNetPreview = [{ q: 8, r: 8 }, { q: 9, r: 8 }];
    orders.list = liveOrders().filter((o) => ![101, 105, 117].includes(o.id as number)).concat([
        order(140, 1, 15, { x: 4, y: 2 }),                       // Standard - GN in the firing phase: skipped
        order(141, 1, 15, { firingMode: 2, x: 4, y: 3 }),        // Gravitic Mine: skipped
        order(142, 1, 10, { targetid: 2, notes: 'Split' })       // split: never reuses an icon
    ]);
    ships[0].systems.find((s: Any) => s.id === 40).plan.receiver = { id: 9 };
    out.r2 = outcome(() => bic.consumeGamedata(gd, container));
    out.snap2 = snap();

    // ---- round 3: replay data ----
    state.phase = 2;
    state.team = 2;
    const replay = [
        order(150, 1, 19, { x: 3, y: 3 }),                       // hidden to the other team: no second attack
        order(151, 1, 20, { x: 3, y: 4 }),                       // ...but a second attack keeps it shown
        order(152, 2, 34, { x: 3, y: 5 }),                       // own team: shown
        order(153, 2, 30, { targetid: 1, x: 'null', y: 'null' }), // replay line to a ship's move on that turn
        order(154, 2, 30, { firingMode: 1, x: 6, y: 1, turn: 2 }), // another turn: skipped in replay
        order(155, 2, 30, { targetid: 1, x: 'null', y: 'null' }),
        order(156, 2, 30, { x: 2, y: 7 })                         // an enemy Ion Storm splashes in a replay
    ];
    out.r3 = outcome(() => bic.consumeGamedata(gd, container, replay));
    out.r3again = outcome(() => bic.consumeGamedata(gd, container, replay)); // replay lines are recreated
    out.snap3 = snap();

    // ---- refreshes, visibility, zoom, line toggles ----
    state.team = 1;
    ships[3].movement = [{ type: 'move', turn: 3, facing: 3, heading: 3, position: { q: 11, r: 10 }, commit: true }];
    ships[4].destroyed = true;
    bic.refreshTerrainHexes(gd);
    out.place = [bic.placeTerrainOverlay(4, { x: 1, y: 2 }), bic.placeTerrainOverlay(99, { x: 1, y: 2 })];
    gd.edfNetPreview = [{ q: 8, r: 8 }, { q: 9, r: 8 }];
    out.edfSame = bic.refreshEdfNetHexes(gd);
    gd.edfNetPreview = [{ q: 8, r: 8 }];
    out.edfChanged = bic.refreshEdfNetHexes(gd);
    gd.edfNetPreview = null; gd.edfNetHexes = [];
    out.edfGone = bic.refreshEdfNetHexes(gd);
    gd.selectedSystems = [];
    ships[0].systems.find((s: Any) => s.id === 40).plan.legs = [];
    bic.refreshSensorChargeCourses(gd);
    out.snap4 = snap();

    out.hidden = toPlain(bic.hide() === bic);
    out.snapHidden = snap();
    document.body.insertAdjacentHTML('beforeend', '<div id="background" style="background-image: none"></div>');
    bic.show();
    bic.onMapBackgroundSet();
    out.snapNoBackground = snap();
    document.getElementById('background')!.style.backgroundImage = 'url(x.png)';
    bic.onMapBackgroundSet();
    // setLineWidth is what the container asks of its line sprites (the sprite itself ignores it).
    for (const line of bic.ballisticLineIcons) {
        const original = line.lineSprite.setLineWidth;
        line.lineSprite.setLineWidth = (width: number) => { log.push(['setLineWidth', line.id, width]); return original.call(line.lineSprite, width); };
    }
    bic.onEvent('ZoomEvent', { zoom: 0.25 });
    bic.onEvent('NoSuchEvent', {});
    out.zoomed = bic.zoomScale;
    bic.onZoomEvent({ zoom: 1.5 });
    out.lines = toPlain([
        bic.toggleBallisticLines([ships[1]]) === bic, bic.enemyLinesVisible,
        bic.toggleBallisticLines([ships[0]]) === bic, bic.friendlyLinesVisible,
        bic.hideLines([ships[1]]) === bic, bic.showLines([ships[0], ships[1]]) === bic, bic.hideLines([]) === bic,
        bic.ballisticLineIcons.map((l: Any) => [l.id, l.lineSprite.isVisible, l.lineSprite.mesh.visible])
    ]);
    state.turn = 3;
    orders.list = liveOrders();
    bic.updateLinesForShip(ships[1], container);
    bic.updateLinesForShip(ships[0], container);
    out.afterUpdate = snap();
    bic.createHexNumbers(scene);
    bic.createHexNumbers(scene);
    out.hexNumbers = toPlain({ visible: bic.hexNumberMesh.visible, position: bic.hexNumberMesh.position });

    // ---- an empty board clears everything it owns ----
    orders.list = [];
    gd.rules = {};
    gd.slots = {};
    state.reinforcements = false;
    state.phase = -1;
    out.r5 = outcome(() => bic.consumeGamedata(gd, container));
    out.snapEmpty = snap();
    return out;
}

/** For the recording: each snapshot's icons and lines with their small fields written out and each big one (sprites,
 *  meshes) as a short SHA-256, so the many snapshots stay readable in a small file. */
function compactSnaps(parts: Record<string, unknown>): Record<string, unknown> {
    const short = (v: unknown) => { const json = JSON.stringify(v, stableNumbers) ?? 'undefined'; return json.length < 120 ? v : '~sha256:' + createHash('sha256').update(json).digest('hex').slice(0, 16); };
    const entry = (e: Any) => (e && typeof e === 'object' ? Object.fromEntries(Object.entries(e).map(([k, v]) => [k, short(v)])) : e);
    return Object.fromEntries(Object.entries(parts).map(([key, v]: [string, Any]) => [key,
        key.startsWith('snap') || key === 'afterUpdate' ? { ...v, icons: v.icons.map(entry), lines: v.lines.map(entry) } : v]));
}

/** For the recording: a real THREE texture (the dust zone's edge-fade alphaMap, ee255f8ca) carries random uuids. */
function noUuids(v: unknown): unknown {
    if (Array.isArray(v)) return v.map(noUuids);
    if (!v || typeof v !== 'object') return v;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'uuid' && typeof x === 'string' ? '~uuid' : noUuids(x)]));
}

/** The fake THREE has no Object3D.traverse, which the TS container uses (e8122a31a: terrain drawn through the 3D
 *  models): as THREE's, this object and then every descendant, depth first. */
function withTraverse(fake: ReturnType<typeof createFakeRenderer>) {
    const base = Object.getPrototypeOf((fake.THREE as Any).Object3D.prototype);
    const visit = (o: Any, cb: (o: Any) => void) => { cb(o); for (const c of o.children ?? []) visit(c, cb); };
    base.traverse = function traverse(this: Any, cb: (o: Any) => void) { visit(this, cb); };
    return fake;
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
});

describe('BallisticIconContainer', () => {
    it('behaves as recorded', async () => {
        const fresh = (): State => ({ phase: 2, turn: 3, team: 1, reinforcements: true, highlight: null });
        vi.useFakeTimers(); // the sprites' texture queues start on a timer; nothing here waits for them

        const run = (log: unknown[], fake: ReturnType<typeof createFakeRenderer>, makeWorld: (globals: Any) => PageGlobals) => {
            document.body.innerHTML = SHADERS;
            installCanvasRecorder(log);
            const state = fresh();
            const orders = { list: [] as Any[] };
            const ships = fleet(state);
            const C = makeWorld(stubs(log, state, ships, orders));
            const result = scenario(C, log, state, ships, orders);
            result.three = toPlain(fake.log);
            result.log = toPlain(log);
            vi.restoreAllMocks();
            return result;
        };

        const tsLog: unknown[] = [];
        const tsFake = withTraverse(createFakeRenderer());
        const tsResult = run(tsLog, tsFake, (globals) => {
            window.THREE = tsFake.THREE as unknown as typeof window.THREE;
            Object.assign(window, globals);
            loadPortedFiles(FILES, window);
            return window as unknown as PageGlobals;
        });

        // Guards: every round ran to the end, and reached the board features and the line colours.
        for (const round of ['r1', 'r2', 'r3', 'r3again', 'r5']) expect(tsResult[round], round).toEqual({ ok: undefined });
        const keys = new Set((tsResult.snap1 as Any).objects.map((o: Any[]) => String(o[0]).split(':')[0]));
        for (const kind of ['terrain', 'dustzone', 'nebula', 'edfnet', 'sct', 'sctray', 'sctmark', 'sctfig', 'reinforcement', 'jumpexit', 'jumpexitArrow', 'jumppointArrow', 'splash']) expect(keys, kind).toContain(kind);
        expect((tsResult.snap2 as Any).objects.map((o: Any[]) => o[0])).toContain('emstorm');
        // Ballistic line colours (the ArrowHelper's colour argument): every getLineColorByType branch but the fallback.
        const colours = new Set((tsFake.log as Any[]).filter((e) => e[0] === 'new' && e[1] === 'ArrowHelper').map((e) => e[3][3]));
        expect([...colours].sort()).toEqual(['rgba(0, 179, 0)', 'rgba(0,184,230)', 'rgba(204, 51, 255)', 'rgba(230,20,10)', 'rgba(250,153,53)', 'rgba(255, 255, 0)', 'rgba(255, 255, 255)']);

        expect(tsResult.keys).toEqual(expect.arrayContaining(['refreshSceneObjects'])); // TS-only: the cinematic replay's refresh, 5bced4ec3

        const { snap1, three, log, ...parts } = tsResult;
        await expectRecorded(compactSnaps(noUuids(parts) as Record<string, unknown>), 'ballistic.parts');
        // recorded from the TS (BallisticIconContainer changed by the 3D terrain commits e8122a31a, ce6bace13, ee255f8ca,
        // 54d58b786); never verified against legacy
        await expectRecorded(compactSnaps(noUuids({ snap1 }) as Record<string, unknown>), 'ballistic.snap1');
        await expectRecordedForAll('ballistic.three', three as unknown[], noUuids, THREE_SHOWN);
        await expectRecordedForAll('ballistic.log', log as unknown[], noUuids, LOG_SHOWN);

    });
});
