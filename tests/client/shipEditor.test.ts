/**
 * Ship editor (shipEditor.php, client-ts/editor/shipEditor.ts): the menu groups factions as the
 * lobby's Faction Picker does and lists a faction's ships; the 3D view uses the game's camera input
 * (renderer/cameraInput3D.ts, which webglScene uses too) and a patch of the game's hex grid.
 */
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, WebGLRenderTarget } from 'three';
import {
    DRAG_TILT_PER_PIXEL, DRAG_TURN_PER_PIXEL, ROTATE_KEYS, ZOOM_MAX, ZOOM_MIN, dragTurn, wheelZoomTarget, zoomGlide
} from '../../source/public/client-ts/renderer/cameraInput3D';
import { CameraRig3D } from '../../source/public/client-ts/renderer/cameraRig3D';
import { FACTION_GROUP_ORDER, factionPickerEntry, isCustomShip } from '../../source/public/client-ts/gamelobby';
import {
    boardPointAt, groupFactions, hexGridPositions, lobbyShipWindow, shipRows, shipsFromReply, type EditorShip, type LobbyShipWindowHost
} from '../../source/public/client-ts/editor/shipEditor';
import { ModelCavity } from '../../source/public/client-ts/renderer/modelCavity';
import type { WebGLRenderer } from 'three';

describe('cameraInput3D (the game\'s 3D camera input, shared with the editor)', () => {
    it('wheel: each step moves the zoom by half of itself (never more than half in), within ZOOM_MIN..ZOOM_MAX', () => {
        expect(wheelZoomTarget(1, 1)).toBe(1.5);
        expect(wheelZoomTarget(1, -1)).toBe(0.5);
        expect(wheelZoomTarget(1, -3)).toBe(0.5); // a step in is never more than half
        expect(wheelZoomTarget(0.15, -1)).toBe(ZOOM_MIN);
        expect(wheelZoomTarget(6, 1)).toBe(ZOOM_MAX);
    });

    it('the zoom glides a tenth of the way per frame, and lands on the target once close', () => {
        expect(zoomGlide(1, 2)).toEqual({ zoom: 1.1, arrived: false });
        expect(zoomGlide(1, 1.0005)).toEqual({ zoom: 1.0005, arrived: true });
    });

    it('right-drag turns sideways and tilts up/down, as the game', () => {
        const calls: [string, number][] = [];
        dragTurn({ rotate: (d) => calls.push(['rotate', d]), tiltBy: (d) => calls.push(['tilt', d]) }, 10, -20);
        expect(calls).toEqual([['rotate', -10 * DRAG_TURN_PER_PIXEL], ['tilt', 20 * DRAG_TILT_PER_PIXEL]]);
        expect(ROTATE_KEYS).toEqual({ 37: [-15, 0], 39: [15, 0], 38: [0, -5], 40: [0, 5] });
    });
});

describe('factionPickerEntry (the lobby picker\'s grouping, shared with the editor)', () => {
    it('puts custom first, then minor > major > league > ancients > other; reads the tier', () => {
        expect(factionPickerEntry('A', 'Tier 1; Major Faction')).toMatchObject({ group: 'Major Factions', tier: 'Tier 1', isCustom: false });
        expect(factionPickerEntry('B', 'Tier 3; Minor Custom faction')).toMatchObject({ group: 'Custom Factions', tier: 'Tier 3', isCustom: true });
        expect(factionPickerEntry('C', 'Tier 2; League Faction').group).toBe('League of Non-Aligned Worlds');
        expect(factionPickerEntry('D', 'Tier 3; Minor faction').group).toBe('Minor Factions');
        expect(factionPickerEntry('E', 'Tier Ancients').group).toBe('Ancients');
        expect(factionPickerEntry('F', '')).toMatchObject({ group: 'Other Factions', tier: 'Unknown' });
    });
    it('isCustomShip: unofficial === true in an official faction only (the Store\'s and the editor\'s yellow names)', () => {
        expect(isCustomShip({ unofficial: true }, false)).toBe(true);
        expect(isCustomShip({ unofficial: true })).toBe(true);
        expect(isCustomShip({ unofficial: true }, true)).toBe(false);
        expect(isCustomShip({ unofficial: 'S' }, false)).toBe(false);
        expect(isCustomShip({ unofficial: false }, false)).toBe(false);
        expect(isCustomShip({}, false)).toBe(false);
    });
});

describe('ship editor menu', () => {
    const ratings: Record<string, string> = {
        'Narn Regime': 'Tier 1; Major Faction', 'Centauri Republic': 'Tier 1; Major Faction',
        'Drazi Freehold': 'Tier 1; League Faction', 'Nexus Craytan Union': 'Tier 2; Custom faction',
        'Zzz Custom': 'Tier 2; Custom faction', 'Vorlon Empire': 'Tier Ancients'
    };

    it('groups factions in the picker\'s order, alphabetical, with Custom\'s sub-groups', () => {
        const groups = groupFactions(Object.keys(ratings), (f) => ratings[f]!);
        expect(groups.map((g) => g.name)).toEqual(FACTION_GROUP_ORDER.filter((n) => ['Major Factions', 'League of Non-Aligned Worlds', 'Ancients', 'Custom Factions'].includes(n)));
        expect(groups[0]!.entries.map((e) => e.faction)).toEqual(['Centauri Republic', 'Narn Regime']);
        const custom = groups.find((g) => g.custom)!;
        expect(custom.subgroups.map((s) => [s.name, s.entries.map((e) => e.faction)])).toEqual([
            ['Babylon 5 Wars', ['Zzz Custom']],
            ['Nexus', ['Nexus Craytan Union']]
        ]);
    });

    const ships: EditorShip[] = [
        { phpclass: 'Primus', shipClass: 'Primus Battlecruiser' },
        { phpclass: 'Altarian', shipClass: 'Altarian Destroyer' },
        { phpclass: 'Octurion', shipClass: 'Octurion Battleship' }
    ];

    it('lists a faction\'s ships by class name, or only those with a model', () => {
        const hasModel = (phpclass: string) => phpclass === 'Primus';
        expect(shipRows(ships, false, hasModel).map((s) => s.phpclass)).toEqual(['Altarian', 'Octurion', 'Primus']);
        expect(shipRows(ships, true, hasModel).map((s) => s.phpclass)).toEqual(['Primus']);
    });

    it('reads gamelobbyloader.php\'s reply, keyed by faction, as a list or a map', () => {
        expect(shipsFromReply({ 'Centauri Republic': ships }, 'Centauri Republic')).toEqual(ships.map((s) => ({ ...s, faction: 'Centauri Republic' })));
        expect(shipsFromReply({ 'Centauri Republic': { Primus: ships[0] } }, 'Centauri Republic')).toEqual([{ ...ships[0], faction: 'Centauri Republic' }]);
        expect(shipsFromReply(null, 'X')).toEqual([]);
    });
});

describe('ship editor view', () => {
    it('draws a hex grid round a hex centre at the origin, pointy-topped, each edge once', () => {
        const positions = hexGridPositions(1, 50);
        const edges: string[] = [];
        for (let i = 0; i < positions.length; i += 6) {
            const a = `${positions[i]!.toFixed(2)},${positions[i + 1]!.toFixed(2)}`;
            const b = `${positions[i + 3]!.toFixed(2)},${positions[i + 4]!.toFixed(2)}`;
            edges.push([a, b].sort().join('|'));
            // every edge is a hex side, HEX_SIZE long, on the board
            expect(Math.hypot(positions[i]! - positions[i + 3]!, positions[i + 1]! - positions[i + 4]!)).toBeCloseTo(50);
            expect([positions[i + 2], positions[i + 5]]).toEqual([0, 0]);
        }
        expect(new Set(edges).size).toBe(edges.length);
        expect(edges.length).toBe(30); // 7 hexes: 6 + 6×4 sides, the shared ones once
        // pointy-topped: the top corner of the middle hex is straight above the origin
        expect(edges.some((e) => e.includes('0.00,50.00') || e.includes('-0.00,50.00'))).toBe(true);
    });

    it('finds the board point under the cursor (the pan keeps it there): the screen centre is the rig target', () => {
        const rig = new CameraRig3D(800, 600);
        rig.setZoom(0.25);
        rig.rotate(30);
        rig.setTarget({ x: 120, y: -40 });
        const centre = boardPointAt(rig.camera, { x: 0, y: 0 })!;
        expect(centre.x).toBeCloseTo(120);
        expect(centre.y).toBeCloseTo(-40);
        // straight down at the horizon and above it: no board point
        const flat = new PerspectiveCamera(45, 1);
        flat.position.set(0, 0, 10);
        flat.lookAt(0, 100, 10);
        flat.updateMatrixWorld();
        expect(boardPointAt(flat, { x: 0, y: 0.5 })).toBeNull();
    });

    it('frees the cavity texture when the editor drops a scene', () => {
        const cavity = new ModelCavity();
        const renderer = {
            shadowMap: { autoUpdate: true }, getDrawingBufferSize: (v: { set(x: number, y: number): unknown }) => v.set(10, 10),
            getPixelRatio: () => 1, getClearAlpha: () => 0, getClearColor: (c: unknown) => c, setClearColor: () => { },
            getRenderTarget: () => null, setRenderTarget: () => { }, clear: () => { }, render: () => { }
        };
        cavity.render(renderer as unknown as WebGLRenderer, new (class { overrideMaterial = null; environment = null; })() as never, new PerspectiveCamera());
        const target = (cavity as unknown as { target: WebGLRenderTarget }).target;
        let disposed = false;
        target.addEventListener('dispose', () => { disposed = true; });
        cavity.dispose();
        expect(disposed).toBe(true);
    });
});

describe('ship editor: the lobby\'s ship window', () => {
    function host() {
        const calls: string[] = [];
        const gamedata: LobbyShipWindowHost = {
            gamephase: 0,
            allShips: null,
            setShipsFromFaction(faction, ships) {
                calls.push(`build ${faction} ${(ships as EditorShip[]).length}`);
                (this.allShips as Record<string, unknown>)[faction] = ships;
            },
            onShipContextMenu(phpclass, faction, id, fleetList) { calls.push(`open ${phpclass} ${faction} ${id} ${fleetList}`); }
        };
        const manager = { closeAll: () => calls.push('closeAll') };
        return { gamedata, manager, calls };
    }
    const ships: EditorShip[] = [{ phpclass: 'Primus', shipClass: 'Primus Battlecruiser' }, { phpclass: 'Altarian', shipClass: 'Altarian Destroyer' }];

    it('builds the faction once, closes the open window, then opens the ship as the Store\'s details button does', () => {
        const { gamedata, manager, calls } = host();
        expect(lobbyShipWindow(gamedata, manager, 'Centauri Republic', ships, 'Primus')).toBe(true);
        expect(lobbyShipWindow(gamedata, manager, 'Centauri Republic', ships, 'Altarian')).toBe(true);
        expect(calls).toEqual([
            'build Centauri Republic 2', 'closeAll', 'open Primus Centauri Republic undefined false',
            'closeAll', 'open Altarian Centauri Republic undefined false'
        ]);
    });

    it('is read-only as in the lobby (gamephase -2)', () => {
        const { gamedata, manager } = host();
        lobbyShipWindow(gamedata, manager, 'Narn Regime', ships, 'Primus');
        expect(gamedata.gamephase).toBe(-2);
    });

    it('does nothing without the lobby\'s client on the page', () => {
        const { gamedata, manager } = host();
        expect(lobbyShipWindow(undefined, manager, 'X', ships, 'Primus')).toBe(false);
        expect(lobbyShipWindow(gamedata, undefined, 'X', ships, 'Primus')).toBe(false);
    });
});
