/**
 * ts-client-fixes, ballistic lines: BallisticIconContainer refreshed a ballistic's line by destroying its sprite and pushing a
 * SECOND line icon for the same order, keeping the first in the list with a destroyed sprite (and, being marked used, it
 * was never swept); replay and Split orders built a new icon on every pass too, and consumeGamedata ran
 * generateBallisticLines twice. Now there is one icon per live line, refreshed in place: its sprite is kept when nothing
 * it draws changed and swapped for a new one when something did.
 *
 * WHAT IS DRAWN MUST NOT CHANGE: after every step of one scenario (live consumes, a target ship moving, a line that stops
 * being drawable, a removed order, Split, replay twice, zoom, updateLinesForShip, an empty board) the line sprites in the
 * scene - start, end, colour, width, visible - are the same in the TS as in the RAW legacy, and the patched legacy
 * (support/legacyFixes/ballistic.ts) matches the TS in everything. The real sprite files run on the fake THREE; only the
 * BallisticLineSprite constructor and destroy() are counted.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { installCanvasRecorder } from './support/recordingContext';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const NEEDED = /mathlib|hexagon\/|HexagonMath|lib\/coordinateConverter|AbstractCanvas|graphics|texture\/HexagonTexture|renderer\/sprite\/|HexRegion|icon\/BallisticIconContainer\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const SHADERS = '<script id="spriteVertexShader">v</script><script id="spriteFragmentShader">f</script>';

interface State { phase: number; turn: number; team: number }

const mv = (q: number, r: number, turn = 3) => ({ type: 'move', turn, facing: 1, heading: 1, position: { q, r }, commit: true });
const weapon = (id: number, modes: Record<number, string>, extra: object = {}) => ({ id, firingModes: modes, fireOrders: [], ...extra });

function fleet() {
    return [
        { id: 1, name: 'Own', team: 1, movement: [mv(0, 0)], systems: [weapon(10, { 1: 'Standard' }), weapon(11, { 1: 'Energy Mine' }), weapon(12, { 1: 'Mine' }, { alwaysHideFireOrders: true, fireOrders: [{ damageclass: 'Normal' }] })] },
        { id: 2, name: 'Enemy', team: 2, movement: [mv(5, 3)], systems: [weapon(30, { 1: 'Ion Storm' }), weapon(31, { 1: 'Alpha', 2: 'Beta' }, { multiModeHexIcon: true, getModeNameForEnemy: () => 'Unknown Mode' })] },
        { id: 3, name: 'Own target', team: 1, movement: [mv(2, 6)], systems: [] }
    ];
}

function stubs(state: State, ships: Any[], orders: { list: Any[] }) {
    const byId = (id: unknown) => ships.find((s) => s.id == id);
    return {
        Config: { HEX_SIZE: 50 },
        AssetManager: { getSmartImagePath: (p: string) => p },
        ReinforcementEntry: { getHighlightedOpener: () => null },
        gamedata: {
            get gamephase() { return state.phase; },
            get turn() { return state.turn; },
            ships, rules: {} as Any, slots: {}, edfNetHexes: null, edfNetPreview: null, selectedSystems: [],
            isMyOrTeamOneShip: (s: Any) => s.team === 1,
            isMyorMyTeamShip: (s: Any) => s.team === 1,
            isJumpGate: () => false,
            getPlayerTeam: () => state.team,
            reinforcementsAllowed: () => false,
            getShip: (id: unknown) => byId(id)
        },
        shipManager: {
            systems: {
                getSystem: (ship: Any, id: unknown) => ship.systems.find((s: Any) => s.id == id) || null,
                getSystemByName: (ship: Any, name: string) => ship.systems.find((s: Any) => s.name === name)
            },
            movement: {
                getLastCommitedMove: (ship: Any) => ship.movement[ship.movement.length - 1],
                getPositionAtStartOfTurn: (ship: Any) => ship.movement[0].position,
                getMaintainableExitHeldBy: () => null
            },
            isDestroyed: () => false,
            shouldBeHidden: () => false,
            getTurnDeployed: () => 1,
            getShipPosition: (ship: Any) => ship.movement[ship.movement.length - 1].position
        },
        weaponManager: {
            getAllFireOrdersForAllShipsForTurn: () => orders.list,
            getFiringHex: () => ({ q: 0, r: 1 })
        }
    };
}

function converter(C: LegacyWorld) {
    return {
        getHexDistance: () => 86.6,
        fromHexToGame: (hex: Any) => (hex ? { x: hex.q * 86.6 + (hex.r & 1) * 43.3, y: hex.r * 75 } : null),
        fromGameToHex: (p: Any) => new C.hexagon.Offset(Math.round(p.x / 86.6), Math.round(p.y / 75))
    };
}

function icons(C: LegacyWorld, ships: Any[]) {
    const THREE = C.THREE;
    const map = new Map<number, Any>();
    for (const ship of ships) {
        const at = (m: Any) => (m ? { position: new C.hexagon.Offset(m.position.q, m.position.r) } : undefined);
        map.set(ship.id, {
            ship, mesh: new THREE.Object3D(),
            getLastMovement: () => at(ship.movement[ship.movement.length - 1]),
            getFirstMovementOnTurn: (turn: number) => at(ship.movement.find((m: Any) => m.turn === turn) || ship.movement[ship.movement.length - 1]),
            getLastMovementOnTurn: (turn: number) => at([...ship.movement].reverse().find((m: Any) => m.turn === turn))
        });
    }
    return { getById: (id: number) => map.get(id) };
}

const order = (id: number, shooterid: number, weaponid: number, extra: object) =>
    ({ id, shooterid, weaponid, targetid: -1, firingMode: 1, turn: 3, type: 'ballistic', damageclass: 'Normal', x: 'null', y: 'null', notes: '', ...extra });

const liveOrders = () => [
    order(101, 1, 10, { targetid: 2 }),                  // own, at an enemy ship
    order(102, 1, 11, { x: 6, y: 3 }),                   // own, at a hex
    order(103, 2, 31, { x: 5, y: 6 }),                   // enemy multi-mode hex icon
    order(104, 2, 30, { targetid: 1 }),                  // enemy, at an own ship
    order(105, 1, 10, { targetid: 3 }),                  // own, at an own ship that later moves onto the launch hex
    order(106, 1, 10, { targetid: 2, notes: 'Split' }),  // split: redrawn in full every pass
    order(107, 1, 10, { damageclass: 'PersistentEffectPlasma', x: 8, y: 2 })
];

interface Step { name: string; drawn: unknown[]; icons: number; ids: unknown[]; aliveIcons: number; created: number; destroyed: number }

function scenario(C: LegacyWorld, state: State, ships: Any[], orders: { list: Any[] }) {
    const THREE = C.THREE;
    const scene = new THREE.Object3D();
    const container = icons(C, ships);
    const gd = C.gamedata;

    // Count every line sprite built and destroyed; a sprite knows its mesh.
    const Original = C.BallisticLineSprite;
    const sprites = new Map<Any, Any>();
    const counts = { created: 0, destroyed: 0 };
    const destroyed = new Set<Any>();
    class Counted extends Original {
        constructor(...args: Any[]) { super(...args); counts.created++; sprites.set(this.mesh, this); }
        destroy() { counts.destroyed++; destroyed.add(this); return super.destroy(); }
    }
    C.BallisticLineSprite = Counted;

    const bic = new C.BallisticIconContainer(converter(C), scene);
    const steps: Step[] = [];
    const record = (name: string) => {
        const drawn = scene.children.filter((m: Any) => sprites.has(m)).map((m: Any) => {
            const s = sprites.get(m);
            return { start: { ...s.start }, end: { ...s.end }, color: s.color, width: s.width, visible: m.visible, arrows: m.children.length };
        }).sort((a: Any, b: Any) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
        steps.push({
            name, drawn, icons: bic.ballisticLineIcons.length,
            ids: bic.ballisticLineIcons.map((l: Any) => l.id).sort(),
            aliveIcons: bic.ballisticLineIcons.filter((l: Any) => !destroyed.has(l.lineSprite) && scene.children.includes(l.lineSprite.mesh)).length,
            created: counts.created, destroyed: counts.destroyed
        });
    };

    orders.list = liveOrders();
    bic.showLines([ships[0]]);
    bic.consumeGamedata(gd, container); record('first load');
    bic.consumeGamedata(gd, container); record('second load, nothing changed');
    bic.consumeGamedata(gd, container); record('third load');
    ships[1].movement.push(mv(6, 4));
    bic.consumeGamedata(gd, container); record('target ship moved');
    ships[2].movement.push(mv(0, 0));
    orders.list = liveOrders().filter((o) => o.id !== 102);
    bic.consumeGamedata(gd, container); record('line to a ship on the launch hex, hex order gone');
    ships[2].movement.push(mv(3, 7));
    bic.showLines([ships[1]]);
    bic.consumeGamedata(gd, container); record('drawable again, enemy lines shown');
    bic.onZoomEvent({ zoom: 0.25 });
    bic.consumeGamedata(gd, container); record('zoomed out');
    bic.onZoomEvent({ zoom: 1 });
    bic.hideLines([ships[0]]);
    bic.consumeGamedata(gd, container); record('zoomed back, own lines hidden');
    bic.showLines([ships[0]]);
    // A support order launches from the shooter's last move - the same hex here - so only its colour changes.
    orders.list = liveOrders().map((o) => (o.id === 101 ? { ...o, damageclass: 'support' } : o));
    bic.consumeGamedata(gd, container); record('same line, new colour');

    state.team = 2;
    const replay = [order(101, 1, 10, { targetid: 2 }), order(150, 1, 12, { x: 3, y: 3 }), order(151, 2, 30, { targetid: 1 }), order(102, 1, 11, { x: 6, y: 3 })];
    bic.consumeGamedata(gd, container, replay); record('replay');
    bic.consumeGamedata(gd, container, replay); record('replay again');
    state.team = 1;

    orders.list = liveOrders();
    bic.consumeGamedata(gd, container); record('live again');
    ships[1].movement.push(mv(7, 4));
    bic.updateLinesForShip(ships[1], container); record('updateLinesForShip');
    bic.consumeGamedata(gd, container); record('after updateLinesForShip');
    orders.list = [];
    bic.consumeGamedata(gd, container); record('empty board');
    return steps;
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
});

function run(makeWorld: (fake: ReturnType<typeof createFakeRenderer>, globals: Any) => LegacyWorld) {
    vi.useFakeTimers();
    document.body.innerHTML = SHADERS;
    installCanvasRecorder([]);
    const state: State = { phase: 2, turn: 3, team: 1 };
    const orders = { list: [] as Any[] };
    const ships = fleet();
    const fake = createFakeRenderer();
    const C = makeWorld(fake, stubs(state, ships, orders));
    const steps = scenario(C, state, ships, orders);
    vi.restoreAllMocks();
    return steps;
}

const legacy = (raw: boolean) => run((fake, globals) => createLegacyWorld(FILES,
    { THREE: fake.THREE, document, $: window.$, jQuery: window.$, setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args), ...globals }, raw));

describe('BallisticIconContainer ballistic lines', () => {
    it('keeps one icon per drawn line and draws exactly what raw legacy drew', () => {
        const raw = legacy(true);
        const patched = legacy(false);
        const ts = run((fake, globals) => {
            window.THREE = fake.THREE as unknown as typeof window.THREE;
            Object.assign(window, globals);
            loadPortedFiles(FILES, window);
            return window as unknown as LegacyWorld;
        });

        expect(patched).toEqual(ts);
        expect(ts.map((s) => s.name)).toEqual(raw.map((s) => s.name));

        ts.forEach((got, i) => {
            const step = got.name;
            // The same lines, positions, colours, widths and visibility as raw legacy.
            expect(got.drawn, step).toEqual(raw[i]!.drawn);
            // One icon per drawn line, each with a live sprite in the scene, no two for one order.
            expect(got.icons, step).toBe(got.drawn.length);
            expect(got.aliveIcons, step).toBe(got.icons);
            expect(new Set(got.ids).size, step).toBe(got.icons);
            // No sprite leaked: every one built and not destroyed is drawn.
            expect(got.created - got.destroyed, step).toBe(got.drawn.length);
        });

        // The scenario reached what it is about: lines drawn, hidden, shown, redrawn at the zoomed width, and cleared.
        const byName = (steps: Step[], name: string) => steps.find((s) => s.name === name)!;
        expect(byName(ts, 'first load').drawn.length).toBe(6); // all but the PersistentEffectPlasma order
        expect(byName(ts, 'line to a ship on the launch hex, hex order gone').drawn.length).toBe(4); // 102 gone, 105 not drawable
        // Zoomed out, the refreshed lines are redrawn thinner; a hex-targeted line is never refreshed live and keeps its width.
        expect(new Set(byName(ts, 'zoomed out').drawn.map((d: Any) => d.width))).toEqual(new Set([1.5, 3]));
        expect(byName(ts, 'same line, new colour').drawn.map((d: Any) => d.color)).toContain('rgba(0, 179, 0)');
        expect(byName(ts, 'replay').drawn.length).toBeGreaterThan(0);
        expect(byName(ts, 'empty board').drawn).toEqual([]);

        // Raw legacy kept extra icons with destroyed sprites, and rebuilt every line on every pass.
        expect(raw.some((s) => s.icons > s.drawn.length)).toBe(true);
        expect(raw.some((s) => s.aliveIcons < s.icons)).toBe(true);
        expect(byName(raw, 'third load').icons).toBeGreaterThan(byName(ts, 'third load').icons);
        // Unchanged lines keep their sprite: a second identical load builds nothing (raw legacy rebuilt the ship-targeted ones).
        expect(byName(ts, 'second load, nothing changed').created).toBe(byName(ts, 'first load').created);
        expect(byName(raw, 'second load, nothing changed').created).toBeGreaterThan(byName(raw, 'first load').created);
        expect(ts.at(-1)!.created).toBeLessThan(raw.at(-1)!.created);
    });
});
