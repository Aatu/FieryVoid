// Ship editor (shipEditor.php): pick a faction and a ship, and look at its 3D model as the game's 3D
// view draws it, to check a new model, and set its model, scale, height and material colours.
//
// - Factions come from getFactions.php and are grouped as the lobby's Faction Picker groups them
//   (factionPickerEntry, customSubgroups); a faction's ships from gamelobbyloader.php, as the lobby's
//   Store loads them.
// - The view is the game's 3D view cut down to one ship: the same camera (CameraRig3D) moved by the
//   same input (cameraInput3D.ts), the board pressed flat (BOARD_Z_SCALE), the model fitted, lit
//   and cavity-shaded by ShipModels3D, and the frame drawn in the same order (webglScene.render).
//   Left out: the starfield and everything about the game (icons, EW, movement).
// - A ship with no model shows its image flat on the board, as the game does.
// - "Manage system locations" opens the ship's ship window, the lobby Store's "details" window
//   (shipEditor.php loads the lobby's client, whose window.gamedata builds and opens it:
//   lobbyShipWindow), and the system position panel; the panel's X closes both.
//
// - Clicking a system in the ship window selects it: its position on the model is typed in x, y, z
//   (model frame, systemPositions.ts) and a white sphere marks it (selectSystems).
// - The model panel (shipModelPanel.ts) sets the class's model, scale and height (img/3d/ships.json,
//   shipModelCatalog.ts) and the model's material colours (materialColours.ts), and saves them.
// - "Hangar launch" opens the launch panel (launchPanel.ts): the class's fighter launch path, and a
//   test flight of one of the faction's fighters launched out of the shown ship.
import { SkyDome } from '../renderer/terrain/SkyDome';
import { mapBackgroundUrl } from '../renderer/backgroundTint';
import {
    Box3, BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
    Object3D, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, SRGBColorSpace, Scene, TextureLoader,
    Vector2, Vector3, WebGLRenderer
} from 'three';
import { CameraRig3D } from '../renderer/cameraRig3D';
import { ROTATE_KEYS, dragTurn, wheelZoomTarget, zoomGlide } from '../renderer/cameraInput3D';
import { ShipModels3D, shadowRadius, type ModelledIcon } from '../renderer/shipModels3D';
import { assignDrawOrder } from '../renderer/drawOrder';
import { editColours } from './materialColours';
import { materialWindow } from './materialWindow';
import { playerToggleOf, type MaterialColour, type PlayerToggle } from './materialColours';
import type { ColouredMaterial } from '../renderer/modelColours';
import { editShipModel } from './shipModelPanel';
import { editAsteroids } from './asteroidPanel';
import { editLaunch } from './launchPanel';
import { editVariant, fitShipWindow } from './variantPanel';
import { shipModelCatalog } from '../renderer/shipModelCatalog';
import { SystemIconOverlay, SystemMarker, SystemPositions, catalogStore, systemKey, systemLabel, type PickedSystem, type PlacedSystem, type Position } from './systemPositions';
import { FACTION_GROUP_ORDER, createGamelobby, factionPickerEntry, isCustomShip, type FactionGroupName, type FactionPickerEntry } from '../gamelobby';

/** As the game's 3D view: the board's z pressed to this (webglScene BOARD_Z_SCALE_3D). */
export const BOARD_Z_SCALE = 1e-3;
/** The editor opens this close (game units per pixel; the game's 3D view starts at 1). */
export const START_ZOOM = 0.25;
/** With one ship shown (the editor, the Appearance window): the farthest the camera zooms out (game units per pixel). */
export const SHIP_MAX_ZOOM = 1;
/** With one ship shown: the view's centre stays within this many of the ship's sizes (its image's) from it, at least SHIP_MIN_ROOM game units. */
const SHIP_ROOM = 1.5;
const SHIP_MIN_ROOM = 150;
/** The editor camera's tilt (degrees from straight down): from overhead round to straight up from under the board. */
const EDITOR_TILT = [0, 180] as const;
/** The hex grid round the ship: this many rings of hexes. Config.HEX_SIZE is 50 in the game. */
const GRID_RINGS = 4;
const HEX_SIZE = 50;
const GRID_OPACITY = 0.12;
/** The sky's twinkle: at most this long between frames. */
const SKY_FRAME_MS = 33;

/** What the editor reads of a ship's system: a hangar's launch direction(s) too (0..5, hex sides from the ship's facing). */
export interface EditorSystem { id: number; name?: string; displayName?: string; location?: number; iconPath?: string | null; direction?: number; directions?: number[] }

/** What the editor reads of a ship from the lobby's ship data. */
export interface EditorShip {
    phpclass: string;
    shipClass: string;
    faction?: string;
    /** A ship's own name (the Appearance window's lobby ship); none in the editor (a text showing it: the class's). */
    name?: string;
    imagePath?: string;
    canvasSize?: number;
    pointCost?: number;
    /** A fighter flight. */
    flight?: boolean;
    /** true: a custom ship (its name yellow in an official faction's list, as the lobby's Store); 'S' and others: not. */
    unofficial?: boolean | string;
    /** Its systems, by id (the launch panel reads the hangars). */
    systems?: Record<string, EditorSystem> | EditorSystem[];
}

export interface FactionGroup {
    name: FactionGroupName | string;
    custom: boolean;
    entries: FactionPickerEntry[];
    /** Custom Factions only: its sub-groups (Babylon 5 Wars, Nexus...), alphabetical, the empty ones left out. */
    subgroups: { name: string; entries: FactionPickerEntry[] }[];
}

const lobby = createGamelobby();

/** The factions in the lobby picker's groups and order, each group alphabetical. */
export function groupFactions(names: readonly string[], powerRating: (faction: string) => string = (f) => lobby.getPowerRating(f)): FactionGroup[] {
    const entries = names.map((faction) => factionPickerEntry(faction, powerRating(faction)));
    const groups: FactionGroup[] = [];
    for (const name of FACTION_GROUP_ORDER) {
        const inGroup = entries.filter((e) => e.group === name).sort((a, b) => a.faction.localeCompare(b.faction));
        if (!inGroup.length) continue;
        const group: FactionGroup = { name, custom: name === 'Custom Factions', entries: inGroup, subgroups: [] };
        if (group.custom) {
            const subs = lobby.customSubgroups;
            const catchAll = subs.findIndex((sub) => !sub.test);
            const bodies = subs.map((sub) => ({ name: sub.name, entries: [] as FactionPickerEntry[] }));
            for (const entry of inGroup) {
                let index = subs.findIndex((sub) => sub.test && sub.test.test(entry.faction));
                if (index === -1) index = catchAll;
                bodies[index]!.entries.push(entry);
            }
            group.subgroups = bodies.filter((b) => b.entries.length).sort((a, b) => a.name.localeCompare(b.name));
        }
        groups.push(group);
    }
    return groups;
}

/** A faction's ships for the list: by class name, optionally only those with a model (hasModel: by class). */
export function shipRows(ships: readonly EditorShip[], modelOnly: boolean, hasModel: (phpclass: string) => boolean): EditorShip[] {
    return ships.filter((s) => !modelOnly || hasModel(s.phpclass)).slice().sort((a, b) => a.shipClass.localeCompare(b.shipClass));
}

/** What the editor uses of the lobby's window.gamedata (gamelobby.ts), to open a ship window. */
export interface LobbyShipWindowHost {
    gamephase: number;
    allShips: Record<string, unknown> | unknown[] | null;
    setShipsFromFaction(faction: string, ships: unknown): void;
    onShipContextMenu(phpclass: string, faction: string, id: undefined, fleetList: boolean): unknown;
}

/**
 * The lobby Store's "details" window for a ship, through the lobby's own code: its gamedata builds
 * the faction's ships (setShipsFromFaction, once per faction) and opens the one asked for
 * (onShipContextMenu, as the Store's details button). Any window already open is closed first.
 * Read-only as in the lobby: gamephase -2 keeps the window's actions off. Nothing happens if the
 * lobby's client is not on the page.
 */
export function lobbyShipWindow(gamedata: LobbyShipWindowHost | undefined, manager: { closeAll(): void } | undefined,
    faction: string, ships: readonly EditorShip[], phpclass: string): boolean {
    if (!gamedata || !manager) return false;
    gamedata.gamephase = -2;
    // the lobby's own list is an array keyed by faction name (parseFactions), null until then
    if (!gamedata.allShips) gamedata.allShips = {};
    if (!(gamedata.allShips as Record<string, unknown>)[faction]) gamedata.setShipsFromFaction(faction, ships);
    manager.closeAll();
    gamedata.onShipContextMenu(phpclass, faction, undefined, false);
    return true;
}

/** gamelobbyloader.php's reply ({ faction: { phpclass: ship } }) as a list, each ship of the faction asked (its palette's). */
export function shipsFromReply(reply: unknown, faction: string): EditorShip[] {
    const byFaction = (reply ?? {}) as Record<string, unknown>;
    const ships = byFaction[faction] ?? Object.values(byFaction)[0] ?? [];
    return ((Array.isArray(ships) ? ships : Object.values(ships as object)) as EditorShip[]).map((ship) => ({ ...ship, faction }));
}

/**
 * The hex grid's lines round the origin (a hex centre), pointy-topped as the game's: each shared
 * edge once, so the transparent lines do not double up.
 */
export function hexGridPositions(rings = GRID_RINGS, size = HEX_SIZE): number[] {
    const out: number[] = [];
    const seen = new Set<string>();
    const corner = (cx: number, cy: number, k: number) => {
        const angle = Math.PI / 6 + k * Math.PI / 3;
        return [cx + size * Math.cos(angle), cy + size * Math.sin(angle)] as const;
    };
    const key = (x: number, y: number) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
    for (let q = -rings; q <= rings; q++) {
        for (let r = Math.max(-rings, -q - rings); r <= Math.min(rings, -q + rings); r++) {
            const cx = size * Math.sqrt(3) * (q + r / 2);
            const cy = size * 1.5 * r;
            for (let k = 0; k < 6; k++) {
                const [ax, ay] = corner(cx, cy, k);
                const [bx, by] = corner(cx, cy, k + 1);
                const edge = [key(ax, ay), key(bx, by)].sort().join('|');
                if (seen.has(edge)) continue;
                seen.add(edge);
                out.push(ax, ay, 0, bx, by, 0);
            }
        }
    }
    return out;
}

/** Where a screen point (normalised, -1..1) looks onto the board (z = 0); null if it looks past it. */
export function boardPointAt(camera: PerspectiveCamera, ndc: { x: number; y: number }): Vector2 | null {
    const raycaster = new Raycaster();
    raycaster.setFromCamera(new Vector2(ndc.x, ndc.y), camera);
    const hit = raycaster.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), 0), new Vector3());
    return hit ? new Vector2(hit.x, hit.y) : null;
}

/** The 3D view: one ship on a patch of hex grid, the game's camera and lighting. */
export class ShipEditorView {
    readonly renderer: WebGLRenderer;
    readonly rig: CameraRig3D;
    private scene = new Scene();
    private models: ShipModels3D | null = null;
    private icon: ModelledIcon | null = null;
    private readonly marker = new SystemMarker();
    private markerAt: Position | null = null;
    /** "Show all system locations": the placed systems' icons over the ship. */
    private readonly systemIcons = new SystemIconOverlay(() => this.requestRender());
    /** Called when the shown ship's model is in, or replaced, or gone (null): the editor's colours panel. */
    onModel: ((model: Object3D | null) => void) | null = null;
    private reportedModel: Object3D | null = null;
    private zoomTarget = START_ZOOM;
    private dirty = true;
    private drag: { button: number; x: number; y: number; grab: Vector2 | null } | null = null;
    /** The game's 3D sky (SkyDome.ts) behind the ship: the background picture as a dome, and stars. */
    private readonly sky = new SkyDome(1, () => this.requestRender());
    private readonly started = performance.now();
    private lastSky = 0;
    /** Icons drawn over the ship (the launch panel's test flight), until the next show(). */
    private extras: ModelledIcon[] = [];
    /** Called each frame while it returns true (the test launch), before the models are synced. */
    private ticker: ((now: number) => boolean) | null = null;
    /** A click (not a drag) on a ship - its model, or its flat 2D image (FLAT_PICK) - the showcase opens it in the editor. Set, the cursor shows a hand over a ship. */
    onPick: ((icon: ModelledIcon) => void) | null = null;
    /** The ship under the pointer as it moves (null: none, or a drag, or the pointer off the view): the showcase's tooltip. */
    onHover: ((icon: ModelledIcon | null, event: MouseEvent) => void) | null = null;
    private pressedAt: { x: number; y: number } | null = null;
    /** The hex grid's rings at the next show() (the showcase's formation needs more). */
    gridRings = GRID_RINGS;

    /** leftInset: screen pixels the menu covers on the left; the ship starts centred in the rest. */
    constructor(private readonly container: HTMLElement, leftInset = 0) {
        this.renderer = new WebGLRenderer({ alpha: true, antialias: true, stencil: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.outputColorSpace = SRGBColorSpace;
        container.appendChild(this.renderer.domElement);
        this.rig = new CameraRig3D(container.clientWidth || 1, container.clientHeight || 1);
        this.rig.setZoom(START_ZOOM);
        this.rig.tiltLimits = EDITOR_TILT; // round under the ship, to see its underside
        this.rig.setTarget({ x: -leftInset / 2 * START_ZOOM, y: 0 }); // yaw 0: screen x is board x
        this.resize();
        this.bindInput();
        window.addEventListener('resize', () => this.resize());
        requestAnimationFrame(() => this.frame());
    }

    /** Shows a ship (null: an empty board): a fresh scene, so the lights re-sample the background. */
    show(ship: EditorShip | null): void {
        this.models?.dispose();
        this.scene = new Scene();
        this.scene.scale.z = BOARD_Z_SCALE;
        this.scene.add(hexGrid(this.gridRings));
        this.models = new ShipModels3D(() => this.requestRender(), this.renderer);
        // everything here shares the one hex, stacked as in the game: the ship lowest
        this.models.stackPlace = () => ({ x: 0, y: 0, hexes: [{ key: '0,0', x: 0, y: 0 }] });
        this.models.stackOrder = (a, b) => (a === this.icon ? -1 : b === this.icon ? 1 : 0);
        this.extras = [];
        this.ticker = null;
        this.icon = null;
        this.reportedModel = null;
        if (ship) {
            const size = ship.canvasSize ?? 200;
            const mesh = new Object3D();
            const sprite = flatImage(ship.imagePath, size / 2, () => this.requestRender());
            mesh.add(sprite);
            this.scene.add(mesh);
            this.icon = { ship, mesh, size, shipSprite: { mesh: sprite } };
        }
        this.requestRender();
    }

    requestRender(): void { this.dirty = true; }

    /** Shows the ship as another of its class would look: another name, so another camo (modelCamo.ts, camoSeed). */
    reroll(): void {
        if (!this.icon) return;
        this.icon.ship = { ...this.icon.ship, name: 'Preview ' + Math.floor(Math.random() * 1e9) };
        this.requestRender();
    }

    /** The shown ship's icon (null: none), and its models: the launch panel's test. */
    get shipIcon(): ModelledIcon | null { return this.icon; }
    get shipModels(): ShipModels3D | null { return this.models; }
    /** What everything shown hangs under (the showcase's palette repaints the models in it). */
    get sceneRoot(): Scene { return this.scene; }

    /** Draws another icon over the ship until the next show() or removeIcon. */
    addIcon(icon: ModelledIcon): void {
        this.extras.push(icon);
        this.scene.add(icon.mesh);
        this.requestRender();
    }

    removeIcon(icon: ModelledIcon): void {
        this.extras = this.extras.filter((other) => other !== icon);
        icon.mesh.removeFromParent();
        this.requestRender();
    }

    /** Calls tick each frame (performance.now()) while it returns true; another replaces it, null stops it. */
    animate(tick: ((now: number) => boolean) | null): void {
        this.ticker = tick;
        this.requestRender();
    }

    /**
     * The camera over a board area (game units), the area fitted into the screen right of leftInset
     * (pixels): the showcase's formation.
     */
    fit(area: { minX: number; maxX: number; minY: number; maxY: number }, leftInset = 0): void {
        const width = Math.max(1, (this.container.clientWidth || 1) - leftInset), height = this.container.clientHeight || 1;
        const zoom = Math.max((area.maxX - area.minX) / width, (area.maxY - area.minY) / height) * 1.35;
        this.zoomTarget = zoom;
        this.rig.setZoom(zoom);
        this.rig.setTarget({ x: (area.minX + area.maxX) / 2 - leftInset / 2 * zoom, y: (area.minY + area.maxY) / 2 });
        this.requestRender();
    }

    /** The white sphere at a point of the model (its own frame), or none. */
    setMarker(position: Position | null): void {
        this.markerAt = position && { ...position };
        this.requestRender();
    }

    /** The placed systems' ship-window icons over the ship (null: none). */
    setSystemIcons(systems: readonly PlacedSystem[] | null): void {
        this.systemIcons.set(systems);
        this.requestRender();
    }

    /** The shown ship's model extent in its own frame; null until it is loaded (or with no model). */
    modelBox(): Box3 | null {
        return this.icon && this.models ? this.models.modelOf(this.icon)?.box ?? null : null;
    }

    private resize(): void {
        const width = this.container.clientWidth || 1, height = this.container.clientHeight || 1;
        this.renderer.setSize(width, height);
        this.rig.resize(width, height);
        this.requestRender();
    }

    /** As webglScene.render in 3D: sync the models, draw order, cavity pre-pass, the frame, then the bloom. */
    private frame(): void {
        requestAnimationFrame(() => this.frame());
        if (this.zoomTarget !== this.rig.zoom) {
            this.rig.setZoom(zoomGlide(this.rig.zoom, this.zoomTarget).zoom);
            this.dirty = true;
        }
        // the stars twinkle: a frame every SKY_FRAME_MS even when nothing else moves (one ship: cheap)
        if (performance.now() - this.lastSky >= SKY_FRAME_MS) this.dirty = true;
        if (this.ticker) {
            if (!this.ticker(performance.now())) this.ticker = null;
            this.dirty = true;
        }
        if (!this.dirty || !this.models) return;
        this.dirty = false;
        const { clientWidth: width, clientHeight: height } = this.container;
        const focus = { ...this.rig.target, radius: shadowRadius(this.rig.zoom, width, height), yaw: this.rig.yaw };
        this.models.sync(this.icon ? [this.icon, ...this.extras] : this.extras, true, this.scene, BOARD_Z_SCALE, focus);
        const shown = this.icon ? this.models.modelOf(this.icon) : null;
        if ((shown?.model ?? null) !== this.reportedModel) {
            this.reportedModel = shown?.model ?? null;
            this.onModel?.(this.reportedModel);
        }
        this.marker.place(shown, this.markerAt);
        this.systemIcons.place(shown?.model ?? null, height);
        this.scene.updateMatrixWorld();
        assignDrawOrder(this.scene, BOARD_Z_SCALE, true);
        const autoUpdate = this.scene.matrixWorldAutoUpdate;
        this.scene.matrixWorldAutoUpdate = false;
        this.models.renderCavity(this.renderer, this.scene, this.rig.camera);
        // the sky first (it clears the canvas), the board and ship over it
        this.sky.setPicture(mapBackgroundUrl());
        this.sky.render(this.renderer, this.rig.camera, height || 1, (performance.now() - this.started) / 1000);
        this.lastSky = performance.now();
        const autoClear = this.renderer.autoClear;
        this.renderer.autoClear = false;
        this.renderer.clearDepth();
        this.renderer.render(this.scene, this.rig.camera);
        this.renderer.autoClear = autoClear;
        this.models.renderBloom(this.renderer, this.scene, this.rig.camera); // glowing parts (modelBloom.ts)
        this.scene.matrixWorldAutoUpdate = autoUpdate;
    }

    /** The ship under the pointer: its model (ShipModels3D.pick), else a flat 2D image marked FLAT_PICK, nearest first. */
    private pickAt(event: MouseEvent): ModelledIcon | null {
        const ndc = this.ndc(event);
        const model = this.models?.pick(this.rig.camera, ndc);
        if (model) return model;
        const flats: { mesh: Object3D; icon: ModelledIcon }[] = [];
        for (const icon of [...(this.icon ? [this.icon] : []), ...this.extras]) {
            if (!icon.mesh.parent) continue;
            icon.mesh.traverseVisible((o) => { if (o.userData[FLAT_PICK]) flats.push({ mesh: o, icon }); });
        }
        if (!flats.length) return null;
        const ray = new Raycaster();
        ray.setFromCamera(new Vector2(ndc.x, ndc.y), this.rig.camera);
        const hit = ray.intersectObjects(flats.map((f) => f.mesh), false)[0];
        return hit ? flats.find((f) => f.mesh === hit.object)!.icon : null;
    }

    private ndc(event: MouseEvent): { x: number; y: number } {
        const box = this.renderer.domElement.getBoundingClientRect();
        return { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: -((event.clientY - box.top) / box.height) * 2 + 1 };
    }

    /** With one ship shown, the view's centre is kept within reach of it (the showcase, with none, roams free). */
    private keepNearShip(): void {
        if (!this.icon) return;
        const room = Math.max(SHIP_MIN_ROOM, this.icon.size * SHIP_ROOM);
        const { x, y } = this.rig.target;
        const distance = Math.hypot(x, y);
        if (distance > room) this.rig.setTarget({ x: x / distance * room, y: y / distance * room });
    }

    private bindInput(): void {
        const canvas = this.renderer.domElement;
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        canvas.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.drag = { button: e.button, x: e.clientX, y: e.clientY, grab: e.button === 2 ? null : boardPointAt(this.rig.camera, this.ndc(e)) };
            this.pressedAt = e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
        });
        window.addEventListener('mouseup', (e) => {
            this.drag = null;
            const pressed = this.pressedAt;
            this.pressedAt = null;
            // a click: pressed and let go in about the same place
            if (!pressed || !this.onPick || e.button !== 0 || Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4) return;
            const icon = this.pickAt(e);
            if (icon) this.onPick(icon);
        });
        window.addEventListener('mousemove', (e) => {
            const drag = this.drag;
            if (!drag) {
                const over = (this.onPick || this.onHover) && e.target === canvas ? this.pickAt(e) : null;
                if (this.onPick && e.target === canvas) canvas.style.cursor = over ? 'pointer' : '';
                this.onHover?.(over, e);
                return;
            }
            this.onHover?.(null, e);
            if (drag.button === 2) {
                // the game's right-drag: sideways turns, up/down tilts
                dragTurn(this.rig, e.clientX - drag.x, e.clientY - drag.y);
            } else if (drag.grab) {
                // the game's left-drag: the board point grabbed stays under the cursor
                const now = boardPointAt(this.rig.camera, this.ndc(e));
                if (now) {
                    this.rig.moveTarget({ x: drag.grab.x - now.x, y: drag.grab.y - now.y });
                    this.keepNearShip();
                }
            }
            drag.x = e.clientX;
            drag.y = e.clientY;
            this.requestRender();
        });
        // the game's wheel: one step per event, whatever its size
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.zoomTarget = wheelZoomTarget(this.rig.zoom, e.deltaY > 0 ? 1 : -1);
            if (this.icon) this.zoomTarget = Math.min(this.zoomTarget, SHIP_MAX_ZOOM);
        }, { passive: false });
        window.addEventListener('keydown', (e) => {
            if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
            const target = e.target as HTMLElement | null;
            if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
            const turn = ROTATE_KEYS[e.keyCode];
            if (!turn) return;
            e.preventDefault();
            this.rig.rotate(turn[0]);
            this.rig.tiltBy(turn[1]);
            this.requestRender();
        });
    }
}

function hexGrid(rings: number): LineSegments {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(hexGridPositions(rings), 3));
    const grid = new LineSegments(geometry, new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: GRID_OPACITY }));
    grid.name = 'hexGrid';
    return grid;
}

/** userData key of a flat 2D image the view's click and hover find (a ship without a model: ShipEditorView.pickAt). */
export const FLAT_PICK = 'flatPick';

/** A custom ship, as the editor's ship list marks it: isCustomShip, a custom faction's own ships not counted. */
export function shipIsCustom(ship: { unofficial?: unknown }, faction: string): boolean {
    return isCustomShip(ship, factionPickerEntry(faction, lobby.getPowerRating(faction)).isCustom);
}

/** The ship's image flat on the board, size game units square: what shows without a model, as in the game's 2D icon. */
export function flatImage(path: string | undefined, size: number, onLoad: () => void): Mesh {
    const material = new MeshBasicMaterial({ transparent: true, depthWrite: false });
    if (path) {
        new TextureLoader().load(path, (texture) => {
            texture.colorSpace = SRGBColorSpace;
            material.map = texture;
            material.needsUpdate = true;
            onLoad();
        });
    }
    return new Mesh(new PlaneGeometry(size, size), material);
}

// ── The menu ─────────────────────────────────────────────────────────────────────────────────────

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

/** A lobby-picker row: a button with a name and a tag. */
function row(name: string, tag: string, custom: boolean, onPick: () => void): HTMLButtonElement {
    const button = element('button', 'lb-faction' + (custom ? ' lb-faction--custom' : ''));
    button.type = 'button';
    button.append(element('span', 'lb-faction-name', name), element('span', 'lb-faction-tag', tag));
    button.addEventListener('click', onPick);
    return button;
}

/** A lobby-picker group: a disclosure header over its rows. */
function group(name: string, sub: boolean, custom: boolean, collapsed: boolean): { root: HTMLElement; body: HTMLElement } {
    const root = element('div', 'lb-fgroup' + (sub ? ' lb-fgroup--sub' : '') + (custom ? ' lb-fgroup--custom' : '') + (collapsed ? ' is-collapsed' : ''));
    const head = element('button', 'lb-fgroup-head');
    head.type = 'button';
    head.append(element('span', 'lb-disclosure'), element('span', 'lb-fgroup-name', name));
    head.addEventListener('click', () => root.classList.toggle('is-collapsed'));
    const body = element('div', 'lb-fgroup-body');
    root.append(head, body);
    return { root, body };
}

/** Builds the page: the menu on the left, the 3D view behind it. */
export async function startShipEditor(): Promise<void> {
    const $ = (id: string) => document.getElementById(id)!;
    const panel = document.querySelector('.se-panel');
    const view = new ShipEditorView($('seView'), panel ? panel.getBoundingClientRect().right : 0);
    view.show(null);

    // background picker: the rim light takes its colour from the picture, so the scene is rebuilt
    let current: EditorShip | null = null;
    const backgroundSelect = $('seBackground') as HTMLSelectElement;
    for (const map of (window as unknown as { editorMaps?: string[] }).editorMaps ?? []) {
        backgroundSelect.append(new Option(map.replace(/\.jpg$/, ''), map));
    }
    backgroundSelect.addEventListener('change', () => {
        $('background').style.backgroundImage = `url(img/maps/${backgroundSelect.value})`;
        view.show(current);
    });

    const info = $('seShipInfo');
    const page = window as unknown as SelectionPage & { gamedata?: LobbyShipWindowHost; shipWindowManagerReact?: { closeAll(): void; update(): void } };
    let faction = '';
    let ships: EditorShip[] = [];
    // positions go into the class's entry: the model panel's Save writes them
    const systems = selectSystems(view, page, new SystemPositions(catalogStore(shipModelCatalog, () => modelPanel.changed())));
    const editorPage = window as unknown as { editorCanSave?: boolean; editorModels?: string[] };
    const catalogLoad = shipModelCatalog.load();
    // a material's window (materialWindow.ts): the shown class's own pattern and symbol fields, over its faction's
    const materialEditor = materialWindow();
    const openMaterial = (material: ColouredMaterial, colour: MaterialColour, refreshList: () => void) => {
        if (!current) return;
        const { phpclass } = current;
        const name = material.name;
        const entry = shipModelCatalog.entry(phpclass);
        materialEditor.open({
            name,
            hasTexture: Boolean((material as ColouredMaterial & { map?: unknown }).map),
            own: { camo: { ...entry?.camo?.[name] }, decal: { ...entry?.decal?.[name] }, text: { ...entry?.text?.[name] }, pearl: structuredClone(entry?.pearl?.[name] ?? {}) },
            under: {
                camo: shipModelCatalog.factionCamo(current.faction)[name] ?? {},
                decal: shipModelCatalog.factionDecals(current.faction)[name] ?? {},
                text: shipModelCatalog.factionTexts(current.faction)[name] ?? {},
                pearl: shipModelCatalog.factionPearls(current.faction)[name] ?? {}
            },
            underName: 'the faction\'s',
            change: (settings) => {
                const entry = shipModelCatalog.entry(phpclass);
                if (!entry) return;
                const camo = { ...entry.camo, [name]: settings.camo };
                const decal = { ...entry.decal, [name]: settings.decal };
                if (!Object.keys(settings.camo).length) delete camo[name];
                if (!Object.keys(settings.decal).length) delete decal[name];
                const text = { ...entry.text, [name]: settings.text };
                if (!Object.keys(settings.text).length) delete text[name];
                if (Object.keys(text).length) entry.text = text;
                else delete entry.text;
                const pearl = { ...entry.pearl, [name]: settings.pearl };
                if (!Object.keys(settings.pearl).length) delete pearl[name];
                if (Object.keys(pearl).length) entry.pearl = pearl;
                else delete entry.pearl;
                if (Object.keys(camo).length) entry.camo = camo;
                else delete entry.camo;
                if (Object.keys(decal).length) entry.decal = decal;
                else delete entry.decal;
                shipModelCatalog.set(phpclass, entry);
                modelPanel.changed();
                view.requestRender();
            },
            reroll: () => view.reroll(),
            colour,
            player: playerToggle,
            playerChanged: refreshList,
            help: 'This ship class\'s own settings; a field it does not set is the faction\'s (the showcase\'s faction colours). Saved with the 3D model panel\'s Save.'
        });
    };
    // each material's player-editable mark (playerEditable.ts): the class's own, else the faction's; a click sets the
    // class's own, or clears it when it would be the faction's anyway
    const playerToggle: PlayerToggle = playerToggleOf(
        () => (current ? shipModelCatalog.entry(current.phpclass)?.player : undefined),
        (marks) => {
            if (!current) return;
            const entry = shipModelCatalog.entry(current.phpclass);
            if (!entry) return;
            if (marks.materials || marks.decal) entry.player = marks;
            else delete entry.player;
            shipModelCatalog.set(current.phpclass, entry);
            modelPanel.changed();
        },
        () => shipModelCatalog.factionPlayer(current?.faction),
        'the faction\'s');
    const colours = editColours(view, (materials) => modelPanel.setColours(materials), openMaterial, {
        ...playerToggle,
        // the list's player button disallows: an open window shows it
        toggle: (name, field) => { playerToggle.toggle(name, field); materialEditor.refresh(); }
    });
    const modelPanel = editShipModel({
        view, catalog: shipModelCatalog, canSave: editorPage.editorCanSave === true, models: editorPage.editorModels ?? [],
        onChange: () => {
            // the 3D tags follow the entry; the list keeps its scroll
            const list = $('seShipList');
            const top = list.scrollTop;
            listShips();
            list.scrollTop = top;
        }
    });
    const launch = editLaunch({
        view, catalog: shipModelCatalog, canSave: editorPage.editorCanSave === true,
        factionShips: () => ships, onChange: () => modelPanel.changed(),
        beforeTest: () => dock.endTest() // the docking test's flight gone
    });
    const dock = editLaunch({
        view, catalog: shipModelCatalog, canSave: editorPage.editorCanSave === true,
        factionShips: () => ships, onChange: () => modelPanel.changed(), path: 'dock',
        beforeTest: () => launch.endTest() // the launch test's flight gone
    });
    // Hangar operations (#seHangar): the launch and the docking, a tab each
    const hangarPanel = $('seHangar');
    const launchTab = $('seHangarLaunchTab'), dockTab = $('seHangarDockTab');
    const showTab = (docking: boolean) => {
        launchTab.classList.toggle('is-active', !docking);
        dockTab.classList.toggle('is-active', docking);
        (docking ? launch : dock).close();
        (docking ? dock : launch).open();
    };
    launchTab.addEventListener('click', () => showTab(false));
    dockTab.addEventListener('click', () => showTab(true));
    $('seHangarOpen').addEventListener('click', () => {
        if (!current) return;
        hangarPanel.hidden = false;
        showTab(dockTab.classList.contains('is-active'));
    });
    $('seHangarClose').addEventListener('click', () => { hangarPanel.hidden = true; });
    // the main panel (#seModel) steps aside while System locations, Hangar operations or a material's window is open, back when they close
    const modelAside = $('seModel');
    const asteroids = editAsteroids({ view, canSave: editorPage.editorCanSave === true });
    // Ship variant (#seVariant, variantPanel.ts): only on the page of a player allowed to make variants. Full
    // screen; the draft's ship (as the server builds it) in the lobby's ship window, whose clicked systems it picks
    const variantRoot = document.getElementById('seVariant');
    /* The docked ship window, zoomed (its UI scale, as its inline transform) from its top-right corner: shrunk
       if it would leave the form too little room, and the form's right column made as wide as it is. */
    const fitVariantShipWindow = (): boolean => {
        const shipWindow = document.querySelector<HTMLElement>('#shipWindowsReact [data-ship-window]');
        if (!shipWindow || !variantRoot || variantRoot.hidden) return false;
        const own = Number(/scale\(([\d.]+)\)/.exec(shipWindow.style.transform)?.[1] ?? 1) || 1;
        const fit = fitShipWindow(shipWindow.offsetWidth, own, window.innerWidth);
        document.body.style.setProperty('--se-variant-ship-scale', String(fit.scale));
        variantRoot.style.setProperty('--se-variant-ship-width', `${fit.column}px`);
        return true;
    };
    /** Fitted once the window is on the page: the first one opened takes React a few frames. */
    const fitVariantShipWindowSoon = (frames = 60) => {
        requestAnimationFrame(() => { if (!fitVariantShipWindow() && frames > 0) fitVariantShipWindowSoon(frames - 1); });
    };
    window.addEventListener('resize', fitVariantShipWindow);
    const variantShipWindow = {
        show(blueprint: Record<string, unknown>) {
            const gamedata = page.gamedata, manager = page.shipWindowManagerReact as { open?(ship: unknown): void; closeAll(): void } | undefined;
            const ShipClass = (window as unknown as { Ship?: new (json: unknown) => unknown }).Ship;
            if (!gamedata || !manager?.open || !ShipClass) return;
            gamedata.gamephase = -2; //read-only, as the lobby's details window
            systems.watchClicks();
            manager.closeAll();
            manager.open(new ShipClass({ id: -1, userid: 0, team: 1, ...blueprint }));
            //the form's right column as wide as the docked window, so the two never overlap
            fitVariantShipWindowSoon();
        },
        close() { page.shipWindowManagerReact?.closeAll(); },
    };
    const variant = variantRoot ? editVariant({ root: variantRoot, shipWindow: variantShipWindow }) : null;
    if (variant) systems.onPick((system) => { if (variantRoot && !variantRoot.hidden) variant.selectSystem(Number(system.id)); });
    document.getElementById('seVariantOpen')?.addEventListener('click', () => {
        if (!current || !variant) return;
        variant.setShip(current);
        variant.open();
    });
    // all the player's variants, with no ship picked first
    document.getElementById('seVariantMine')?.addEventListener('click', () => variant?.open());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && variantRoot && !variantRoot.hidden) variant?.close(); });
    document.getElementById('seVariantClose')?.addEventListener('click', () => variant?.close());
    const sidePanels = [$('seSystem'), hangarPanel, $('seAsteroids'), $('seMaterialWindow'), ...(variantRoot ? [variantRoot] : [])];
    const syncModelAside = () => modelAside.classList.toggle('is-away', sidePanels.some((panel) => !panel.hidden));
    const watcher = new MutationObserver(syncModelAside);
    for (const panel of sidePanels) watcher.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    view.onModel = (model) => {
        colours.setModel(model);
        modelPanel.setModel(model);
    };
    const showShip = (ship: EditorShip) => {
        current = ship;
        materialEditor.close();
        colours.setModel(null);
        modelPanel.setShip(ship.phpclass);
        view.show(ship);
        launch.setShip(ship);
        dock.setShip(ship);
        if (!hangarPanel.hidden) showTab(dockTab.classList.contains('is-active')); // the tab follows the new ship
        systems.setShip(ship);
        asteroids.setShip(ship);
        variant?.setShip(ship);
        info.textContent = '';
        info.append(element('strong', '', ship.shipClass), element('div', '', ship.phpclass));
    };

    // system locations: the ship window and the position panel, until the panel's X
    $('seManageSystems').addEventListener('click', () => {
        if (!current) return;
        try {
            lobbyShipWindow(page.gamedata, page.shipWindowManagerReact, faction, ships, current.phpclass);
        } catch (error) {
            console.error('Ship editor: the ship window did not open', error);
        }
        systems.open();
    });

    // ships of one faction
    const modelOnly = $('seModelOnly') as HTMLInputElement;
    const listShips = () => {
        const list = $('seShipList');
        list.textContent = '';
        const hasModel = (phpclass: string) => Boolean(shipModelCatalog.settingsFor(phpclass));
        for (const ship of shipRows(ships, modelOnly.checked, hasModel)) {
            const button = row(ship.shipClass, hasModel(ship.phpclass) ? '3D' : '', false, () => {
                list.querySelectorAll('.is-current').forEach((n) => n.classList.remove('is-current'));
                button.classList.add('is-current');
                showShip(ship);
            });
            button.classList.toggle('is-current', ship === current);
            button.classList.toggle('se-ship--custom', shipIsCustom(ship, faction));
            list.append(button);
        }
        if (!list.childElementCount) list.append(element('p', 'lb-picker-empty', 'No ships with a 3D model.'));
    };
    modelOnly.addEventListener('change', listShips);

    const pickFaction = async (picked: string) => {
        faction = picked;
        $('seFactionStep').hidden = true;
        $('seShipStep').hidden = false;
        $('seFactionName').textContent = faction;
        $('seShipList').textContent = 'Loading…';
        showcase.disabled = true;
        const reply = await fetch('gamelobbyloader.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ faction })
        }).then((r) => r.json());
        ships = shipsFromReply(reply, faction);
        await catalogLoad; // the 3D tags
        showcase.disabled = !ships.length;
        showcase.title = showcase.disabled ? 'This faction has no ships' : 'All of this faction\'s ships in formation - those without a 3D model as their 2D image';
        listShips();
    };
    // the showcase: the faction's ships together (3D models, or the 2D image where there is none), on a page of its own with nothing to edit (showcase.ts)
    const showcase = $('seShowcase') as HTMLButtonElement;
    showcase.addEventListener('click', () => { location.href = 'shipEditor.php?showcase=' + encodeURIComponent(faction); });
    $('seFactionBack').addEventListener('click', () => {
        $('seFactionStep').hidden = false;
        $('seShipStep').hidden = true;
    });

    // factions, grouped as the lobby's picker
    const factions = await fetch('getFactions.php').then((r) => r.json()) as string[];
    const list = $('seFactionList');
    for (const g of groupFactions(factions)) {
        const { root, body } = group(g.name, false, g.custom, false);
        const add = (target: HTMLElement, e: FactionPickerEntry) =>
            target.append(Object.assign(row(e.faction, lobby.factionTierTag(e.tier), e.isCustom, () => void pickFaction(e.faction)), { title: e.powerRating }));
        if (g.subgroups.length) {
            for (const sub of g.subgroups) {
                const s = group(sub.name, true, true, true);
                sub.entries.forEach((e) => add(s.body, e));
                body.append(s.root);
            }
        } else {
            g.entries.forEach((e) => add(body, e));
        }
        list.append(root);
    }
    // shipEditor.php?faction=<faction>&ship=<phpclass> (the showcase's links): that ship shown
    const params = new URLSearchParams(location.search);
    const askedFaction = params.get('faction');
    if (askedFaction && factions.includes(askedFaction)) {
        await pickFaction(askedFaction);
        const asked = ships.find((s) => s.phpclass === params.get('ship'));
        if (asked) {
            if (!shipModelCatalog.settingsFor(asked.phpclass)) modelOnly.checked = false;
            showShip(asked);
            listShips();
            $('seShipList').querySelector('.is-current')?.scrollIntoView({ block: 'center' });
        }
    }
    const search = $('seFactionSearch') as HTMLInputElement;
    search.addEventListener('input', () => {
        const text = search.value.trim().toLowerCase();
        list.classList.toggle('is-searching', text !== '');
        list.querySelectorAll<HTMLElement>('.lb-faction').forEach((n) => { n.hidden = text !== '' && !n.textContent!.toLowerCase().includes(text); });
        list.querySelectorAll<HTMLElement>('.lb-fgroup').forEach((g) => { g.hidden = !g.querySelector('.lb-faction:not([hidden])'); });
    });
}

// ── Selecting a system and its position ──────────────────────────────────────────────────────────

/** The page's lobby globals the selection uses. */
interface SelectionPage {
    uiEvents?: { handler: ((name: string, payload?: unknown) => void) | null; setHandler(handler: (name: string, payload?: unknown) => void): void };
    weaponManager?: { isSelectedWeapon(system: unknown): boolean };
    shipWindowManagerReact?: { update(): void; closeAll?(): void };
}

/**
 * Selects the system clicked in the ship window: shown selected in the window, and its position
 * (#seSystem: x, y, z) edits the marker. One selection at a time. Only while open (open(), with the
 * ship window): close() or a new ship clears the selection, hides the panel and closes the window.
 *
 * The window sends no click event in the lobby (gamedata.waiting keeps it read-only, and
 * SystemIcon.clickSystem returns first), so the click is read off the page: the lobby's uiEvents
 * relay says which system the pointer is over (SystemMouseOver, with its icon element; still
 * passed on to the lobby's handler, which shows the system's info), and a click inside that icon
 * selects it.
 */
export function selectSystems(view: Pick<ShipEditorView, 'setMarker' | 'modelBox' | 'setSystemIcons'>, page: SelectionPage, positions = new SystemPositions()) {
    const panel = document.getElementById('seSystem');
    const label = document.getElementById('seSystemName');
    const fields = document.getElementById('seSystemFields');
    let isOpen = false;
    const inputs = (['x', 'y', 'z'] as const).map((axis) => document.getElementById('seSystem' + axis.toUpperCase()) as HTMLInputElement | null);
    let ship: EditorShip | null = null;
    let selected: { key: string; phpclass: string; system: PickedSystem } | null = null;
    let ourHandler: ((name: string, payload?: unknown) => void) | null = null;
    let weaponWrapped = false;
    let hovered: { system: PickedSystem; element: Element } | null = null;

    const refreshWindow = () => page.shipWindowManagerReact?.update();
    /** "Show all system locations": each placed system's icon over the ship, kept up to date while on. */
    const showAll = document.getElementById('seSystemShowAll') as HTMLButtonElement | null;
    let showingAll = false;
    const refreshIcons = () => {
        if (showAll) {
            showAll.textContent = showingAll ? 'Hide system locations' : 'Show all system locations';
            showAll.classList.toggle('is-active', showingAll);
        }
        if (!showingAll || !ship) {
            view.setSystemIcons(null);
            return;
        }
        const list = Object.values(ship.systems ?? {}) as PickedSystem[];
        view.setSystemIcons(list.flatMap((system) => {
            const position = positions.get(ship!.phpclass, system.id);
            return position ? [{ system, position }] : [];
        }));
    };
    showAll?.addEventListener('click', () => {
        showingAll = !showingAll;
        refreshIcons();
    });
    const show = (position: Position | null) => {
        if (panel) panel.hidden = !isOpen;
        if (fields) fields.hidden = !selected;
        if (!selected && label) label.textContent = 'Click a system in the ship window';
        if (position) inputs.forEach((input, i) => { if (input) input.value = String(round([position.x, position.y, position.z][i]!)); });
        view.setMarker(position);
    };

    const select = (system: PickedSystem) => {
        if (!ship || !isOpen) return;
        const key = systemKey(ship.phpclass, system);
        selected = { key, phpclass: ship.phpclass, system };
        if (label) label.textContent = systemLabel(system);
        show(positions.getOrCentre(ship.phpclass, system.id, view.modelBox()));
        refreshWindow();
    };

    /* Wraps the lobby's handler, again whenever the one in place is not ours: the lobby sets its handler at
       its own DOM-ready bootstrap, which can come after a wrap made while the editor starts (and would then
       drop it). Called when a ship is shown and when the variant editor shows one. */
    const wrapRelay = () => {
        if (!page.uiEvents || (ourHandler !== null && page.uiEvents.handler === ourHandler)) return;
        const lobbyHandler = page.uiEvents.handler;
        ourHandler = (name, payload) => {
            const over = payload as { system?: PickedSystem; element?: Element } | undefined;
            if (name === 'SystemMouseOver' && over?.system && over.element) hovered = { system: over.system, element: over.element };
            else if (name === 'SystemMouseOut') hovered = null;
            lobbyHandler?.(name, payload);
        };
        page.uiEvents.setHandler(ourHandler);
        // the window shows the selected system as the game shows a selected weapon
        const manager = page.weaponManager;
        if (manager && !weaponWrapped) {
            weaponWrapped = true;
            const lobbySelected = manager.isSelectedWeapon.bind(manager);
            manager.isSelectedWeapon = (system) => (selected !== null && system === selected.system) || lobbySelected(system);
        }
    };

    /** Others told of every system clicked in the ship window (the Ship variant panel), open or not. */
    const pickListeners: ((system: PickedSystem) => void)[] = [];

    /** A click on the page: selects the hovered system if it landed on its icon. */
    const click = (target: EventTarget | null) => {
        if (!(hovered && target instanceof Node && hovered.element.contains(target))) return;
        for (const listener of pickListeners) listener(hovered.system);
        select(hovered.system);
    };
    document.getElementById('shipWindowsReact')?.addEventListener('click', (e) => click(e.target), true);

    inputs.forEach((input) => input?.addEventListener('input', () => {
        if (!selected) return;
        const [x, y, z] = inputs.map((i) => parseFloat(i?.value ?? ''));
        if (![x, y, z].every((n) => Number.isFinite(n))) return;
        const position = { x: x!, y: y!, z: z! };
        positions.set(selected.phpclass, selected.system.id, position);
        view.setMarker(position);
        if (showingAll) refreshIcons();
    }));
    document.getElementById('seSystemCentre')?.addEventListener('click', () => {
        const box = view.modelBox();
        if (!selected || !box) return;
        const centre = box.getCenter(new Vector3());
        positions.set(selected.phpclass, selected.system.id, { x: centre.x, y: centre.y, z: centre.z });
        show(positions.get(selected.phpclass, selected.system.id)!);
        if (showingAll) refreshIcons();
    });

    /** Back to the ship alone: nothing selected, the panel and the ship window closed. */
    const close = () => {
        const wasOpen = isOpen;
        isOpen = false;
        selected = null;
        showingAll = false;
        refreshIcons();
        show(null);
        if (wasOpen) page.shipWindowManagerReact?.closeAll?.();
        refreshWindow();
    };
    document.getElementById('seSystemClose')?.addEventListener('click', close);

    return {
        positions,
        /** A new ship: closed, nothing selected. */
        setShip(next: EditorShip | null): void {
            ship = next;
            wrapRelay();
            close();
        },
        /** The panel shown (the ship window is opened by the caller): clicks in the window select. */
        open(): void {
            if (!ship) return;
            isOpen = true;
            show(selected ? positions.getOrCentre(selected.phpclass, selected.system.id, view.modelBox()) : null);
        },
        close,
        isOpen: () => isOpen,
        select,
        click,
        /** Tells `listener` of each system clicked in the ship window. */
        onPick(listener: (system: PickedSystem) => void): void {
            pickListeners.push(listener);
        },
        /** Makes sure clicks in the ship window are seen (wrapRelay). */
        watchClicks: wrapRelay,
        selected: () => selected,
    };
}

/** Two decimals, for the inputs (the model frame is in Blender units). */
function round(value: number): number {
    return Math.round(value * 100) / 100;
}
