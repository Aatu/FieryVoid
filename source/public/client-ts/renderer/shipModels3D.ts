// 3D view: ship models. A ship whose class has a model in img/3d/ships.json (shipModelCatalog.ts: the
// .glb, its scale and height, by ship class) is drawn in the 3D view as that model instead of its 2D
// image; in 2D, and for every ship without a model, the image stays. A changed entry (the ship
// editor) is followed: another model replaces the shown one, scale and height apply at once.
//
// - Each model file loads once (GLTFLoader, imported on first use so the 2D view never pays for it);
//   every ship gets its own clone (sharing the geometry and materials; a per-ship skin would give
//   its clone materials of its own).
// - The model hangs off the icon's mesh, so it moves, hides and scales with the icon. It turns with
//   the ship sprite (setFacing turns the sprite, not the mesh) and replaces it: the sprite is hidden
//   while the model is shown. Nothing else in the client hides the ship sprite itself.
// - Fit: the model's longest side on the board matches the image's ship (FIT_TO_IMAGE of the image's
//   width), times the class's scale; its nose points where the image's does (game facing 0, +x).
//   Models come Z-up with the nose along +y (Blender's front view, exported without "+Y up"), so they
//   turn -90° around z.
// - Height: the model's middle hovers the class's height in game units over the board, like a miniature on a
//   stand (rules stay 2D; the height is only for the look).
// - The board is pressed flat in 3D (scene.scale.z); the model's own z scale undoes that, so it
//   keeps its proportions. It draws after the board (renderLayer 1) and keeps its depth test
//   (userData.solid3D, see drawOrder.ts), so its own faces hide each other.
// - Lighting: harsh, as in space - one strong sun low over the board, so one side of a hull is lit
//   and the other falls into deep shadow, with only a faint fill and a dim reflection so the dark
//   metal keeps its shape. The board's materials are unlit, so these light the models only.
// - Spin: a class's spin (shipModelCatalog.ts) turns one part of the model round its own axis, from
//   the clock, each ship from an angle of its own so a fleet does not turn in step. While a spinning
//   model is in view in 3D, spinningInView asks the board for frames (webglScene: SPIN_FRAME_MS).
// - Shadows: the sun casts them, and every model both casts and receives, so a hull shadows itself
//   (a wing darkens the hull behind it) and ships shadow each other. One shadow map follows the
//   camera and covers the view, so its detail keeps pace with the zoom; the board itself (unlit)
//   takes no shadows.
import { AmbientLight, Box3, type Color, DirectionalLight, FrontSide, Group, MathUtils, Matrix4, Object3D, PCFShadowMap, PMREMGenerator, Quaternion, Raycaster, Vector2, Vector3 } from 'three';
import type { Material, Mesh, PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three';
import { MODEL_LAYER } from './drawOrder';
import { sampleSkyTint, skyIsGas } from './backgroundTint';
import { CAVITY_LAYER, ModelCavity, patchCavity } from './modelCavity';
import { ModelBloom } from './modelBloom';
import { fadeModel } from './modelFade';
import { fighterOverlayAlpha, overlayAlpha, setOverlayColour, type OverlaySource } from './modelOverlay';
import { applyColours, modelMaterials, ownMaterials } from './modelColours';
import { applyCamo } from './modelCamo';
import { applyDamage, damageKey, damageShows, sparkTime } from './modelDamage';
import { applyPearl, pearlShapeKey, seedPearls, updatePearls, type PearlSettings } from './modelPearl';
import { modelDamageOf } from './modelDamageState';
import { rollOf } from './modelRoll';
import { DEFAULT_MODEL_SCALE, type ModelSettings, ShipModelCatalog, shipModelCatalog, type SpinSettings } from './shipModelCatalog';
import { customizationEmpty, parseCustomization, type ShipCustomization } from './playerEditable';
import { isMapBackgroundOff } from './terrain/StarField';
import { asteroidKindOf, asteroidLook, buildAsteroids, lookFor, PROCEDURAL_PREFIX, tumbleAsteroids, type AsteroidKind } from './asteroids3D';

/** Share of the image's width the model's length takes (the ship images fill nearly all of theirs). */
export const FIT_TO_IMAGE = 0.95;
/** The sun: strong, from the board's upper left and fairly low (board x, y, z; z is up). */
export const SUN_COLOR = 0xfff0dd
export const SUN_INTENSITY = 4;
export const SUN_DIRECTION: readonly [number, number, number] = [-1, 0.6, 0.5];
/**
 * The light everything gets regardless of the sun: just enough that the shadow side is not black. In a nebula or
 * an electromagnetic storm it takes the gas's colour (as the rim does: backgroundTint.sampleSkyTint).
 */
export const AMBIENT_COLOR = 0x8899ff;
export const AMBIENT_INTENSITY = 0.5;
/** The reflection the metal shows (a neutral room, dimmed): what gives the shadow side its edges. */
export const ENVIRONMENT_INTENSITY = 0.05;

/**
 * The rim light: a light from behind the ships as the camera sees them, so the edges turned away
 * from the camera catch it and the silhouette stands out against space. It follows the camera round;
 * RIM_ELEVATION is its height above the board in degrees (low = a thin outline, high = lit tops).
 * Its colour comes from the sky (backgroundTint.ts sampleSkyTint: a nebula's or a storm's gas, else the map
 * picture's nebula); RIM_COLOR is the colour when
 * the picture is too dark, missing or switched off.
 */
export const RIM_COLOR = 0x88aaff;
export const RIM_INTENSITY = 2;
export const RIM_ELEVATION = 3;

/** Shadow map size in texels (square). Larger = sharper shadows, more GPU memory and fill. */
export const SHADOW_MAP_SIZE = 2048;
/** How much of the view the shadow map covers: its half-width is this times the view's diagonal in game units. */
export const SHADOW_VIEW_SCALE = 0.75;
/** Shadow acne fixes (dark speckles on lit faces): a depth offset, and a push along the normal (game units). */
export const SHADOW_BIAS = -0.0005;
export const SHADOW_NORMAL_BIAS = 0.4;

/**
 * The view, which the lights are fitted to: where the shadow map is centred (board point, game units),
 * its half-width in game units, and the camera's yaw (degrees, CameraRig3D) for the rim light.
 */
export interface ShadowFocus {
    x: number;
    y: number;
    radius: number;
    yaw?: number;
}

/** The shadow map's half-width for a view of width x height pixels at zoom game units per pixel. */
export function shadowRadius(zoom: number, width: number, height: number): number {
    return zoom * Math.hypot(width, height) * SHADOW_VIEW_SCALE;
}

export { DEFAULT_MODEL_HEIGHT, DEFAULT_MODEL_SCALE } from './shipModelCatalog';

/** Each ship's spinning part starts this many degrees on from the one before (by ship id): the golden angle, well spread. */
export const SPIN_PHASE_STEP = 137.508;

const SPIN_AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) } as const;

/** The spinning part's turn at `time` (ms), radians: rpm turns a minute, from the ship's own start angle. */
export function spinAngle(spin: SpinSettings, time: number, shipId = 0): number {
    const turns = spin.rpm * time / 60000 + shipId * SPIN_PHASE_STEP / 360;
    return (turns - Math.floor(turns)) * 2 * Math.PI;
}

/**
 * Turns a model's spinning part (the object named spin.node; none: nothing turns) to `angle` round its
 * own axis, from the rotation the .glb gave it; a part that is no longer the spinning one goes back
 * to that rotation. holder: the ship's model holder, which keeps which part it turned.
 */
export function applySpin(holder: Object3D, spin: SpinSettings | null, angle: number): boolean {
    const model = holder.children[0]?.children[0];
    const node = spin && model ? model.getObjectByName(spin.node) ?? null : null;
    const last = holder.userData.spinNode as Object3D | undefined;
    if (last && last !== node) {
        last.quaternion.copy(last.userData.spinBase as Quaternion);
        delete holder.userData.spinNode;
    }
    if (!node || !spin) return false;
    node.userData.spinBase ??= node.quaternion.clone();
    holder.userData.spinNode = node;
    node.quaternion.copy(node.userData.spinBase as Quaternion).multiply(new Quaternion().setFromAxisAngle(SPIN_AXES[spin.axis], angle));
    return true;
}

/** A sprite a model replaces. uniforms: its zoomed-out side colour, which the model takes too (modelOverlay.ts). */
export interface HullSprite { mesh: Object3D; uniforms?: OverlaySource & { opacity?: { value: number } } }

/**
 * The parts of a ShipIcon (or FlightIcon) this module uses (the ship's class picks its model).
 * A ship has one shipSprite; a fighter flight has none, but one sprite per fighter (fighterSprites),
 * and each fighter gets a model of its own.
 */
export interface ModelledIcon {
    ship: { id?: number; name?: string; phpclass?: string; faction?: string; canvasSize?: number; customization?: ShipCustomization | null };
    mesh: Object3D;
    size: number;
    shipSprite: HullSprite | null;
    fighterSprites?: readonly (HullSprite | undefined)[];
}

/**
 * One fighter of a flight, for the point lookups (systemPoint ... hitPoint): its model is its own,
 * hung off its sprite. The flight's ship gives the class.
 */
export interface FighterModel { ship: ModelledIcon['ship']; fighterSprite: object }

/** What the point lookups take: a ship (its icon), or one fighter of a flight. */
export type ModelOwner = ModelledIcon | FighterModel;

/** The key a model's holder is kept under: a ship's icon, a fighter's sprite (hullsOf). */
const holderKey = (owner: ModelOwner): object => ('fighterSprite' in owner ? owner.fighterSprite : owner);

/**
 * One model's place: the sprite it replaces and what the model hangs off. A ship's hangs off the
 * icon and turns with the sprite; a fighter's hangs off its sprite (the flight's formation and
 * facing move and turn the sprites), so it goes where that fighter is drawn.
 */
interface Hull { key: object; sprite: HullSprite; parent: Object3D; fighter: boolean }

/**
 * What a ship's camo is random by (modelCamo.ts): its name, else its id, else its class's name - so two ships of
 * the same name wear the same camo, and a ship keeps its camo in every game it is given that name in.
 */
/**
 * A ship's settings with its player's customization on top (playerEditable.ts: the lobby's Appearance; the server let
 * through only what ships.json lets a player set): its own material colours over the class's, and its symbols' fields
 * over a shown symbol's (a symbol the class hides stays hidden; a number outside the sheet is left out), and its pearl
 * skin's colours over the class's (a nose or a layer the class does not have stays without).
 */
export function withCustomization(settings: ModelSettings | null, given: ShipCustomization | null | undefined): ModelSettings | null {
    if (!settings || !given) return settings;
    const customization = parseCustomization(given);
    if (customizationEmpty(customization)) return settings;
    const decal = { ...settings.decal };
    for (const [name, fields] of Object.entries(customization.decal ?? {})) {
        const shown = decal[name];
        if (!shown) continue;
        decal[name] = {
            ...shown,
            ...(fields.symbol !== undefined && fields.symbol < shown.grid * shown.grid ? { symbol: fields.symbol } : {}),
            ...(fields.colour !== undefined ? { colour: fields.colour } : {}),
            ...(fields.clear !== undefined ? { clear: fields.clear } : {})
        };
    }
    // a pearl skin's colours (modelPearl.ts): its nose's (if it has one), its blotch layers' by index
    const pearl = { ...settings.pearl };
    for (const [name, fields] of Object.entries(customization.decal ?? {})) {
        const shown = pearl[name];
        if (!shown || (fields.pearlNose === undefined && fields.pearlBlotches === undefined)) continue;
        pearl[name] = {
            ...shown,
            nose: shown.nose && fields.pearlNose ? { ...shown.nose, colour: fields.pearlNose } : shown.nose,
            blotches: shown.blotches.map((b, i) => ({ ...b, colour: fields.pearlBlotches?.[String(i)] ?? b.colour }))
        };
    }
    return { ...settings, materials: { ...settings.materials, ...customization.materials }, decal, pearl };
}

/** A hull's seed for its camo and its pearl blotches: its ship's (camoSeed), a fighter's place in its flight after it. */
function pearlSeed(icon: ModelledIcon, hull: Hull): string {
    return camoSeed(icon.ship) + (hull.fighter ? '/' + (icon.fighterSprites ?? []).indexOf(hull.sprite) : '');
}

export function camoSeed(ship: ModelledIcon['ship']): string {
    if (ship.name) return 'name:' + ship.name;
    if (ship.id !== undefined && ship.id !== null && String(ship.id) !== '') return 'id:' + String(ship.id);
    return 'class:' + (ship.phpclass ?? '');
}

function hullsOf(icon: ModelledIcon): Hull[] {
    if (icon.shipSprite) return [{ key: icon, sprite: icon.shipSprite, parent: icon.mesh, fighter: false }];
    return (icon.fighterSprites ?? []).filter((sprite): sprite is HullSprite => Boolean(sprite))
        .map((sprite) => ({ key: sprite, sprite, parent: sprite.mesh, fighter: true }));
}

/**
 * A fighter's sway in the cinematic replay, as a missile's weave (missile3D.ts): through its move it strays from its
 * flight's line, side to side and a little up and down, banking into it - nothing at the start or the end of the move,
 * each fighter its own (seeded by the flight and its place in it). FIGHTER_SWAY: how far, sideways and up, in lengths of
 * the fighter; FIGHTER_SWAYS: how many times it sways through a move; FIGHTER_BANK: its bank at the most (radians).
 */
export const FIGHTER_SWAY = [0.35, 0.15] as const;
export const FIGHTER_SWAYS = 2;
export const FIGHTER_BANK = 0.45;

function swayFighter(holder: Object3D, progress: number | undefined, flight: number, index: number): void {
    const turn = holder.children[0];
    if (!turn) return;
    if (progress === undefined || progress <= 0 || progress >= 1) {
        turn.position.set(0, 0, 0);
        turn.rotation.x = 0;
        return;
    }
    // the same fighter sways the same way every time (a hash of the flight and the fighter)
    const phase = (k: number) => {
        const x = Math.sin(flight * 12.9898 + index * 78.233 + k * 37.719) * 43758.5453;
        return (x - Math.floor(x)) * Math.PI * 2;
    };
    const box = holder.userData.modelBox as Box3 | undefined;
    const length = box ? Math.max(box.max.x - box.min.x, box.max.y - box.min.y) : 1;
    const envelope = Math.sin(Math.PI * progress);
    const w = Math.PI * 2 * FIGHTER_SWAYS * progress;
    const side = 0.75 * Math.sin(w + phase(0)) + 0.25 * Math.sin(2.5 * w + phase(1));
    const up = 0.75 * Math.sin(1.3 * w + phase(2)) + 0.25 * Math.sin(3.1 * w + phase(3));
    // the holder's frame: the prow along x, port along y, up z
    turn.position.set(0, FIGHTER_SWAY[0] * length * envelope * side, FIGHTER_SWAY[1] * length * envelope * up);
    // banking into the turn: the sideways sway's change, its steepest the most
    turn.rotation.x = -FIGHTER_BANK * envelope * Math.cos(w + phase(0)); // heading port: port wing down
}

/**
 * Shows or hides the sprite a model replaces. A ship's sprite is hidden outright (nothing else in the
 * client hides it). A fighter's visibility is the flight's own (FlightIcon hides destroyed fighters,
 * and the model, its child, goes with it), so the sprite is only left out of the drawing: off
 * layer 0, which the cameras draw, while its children stay on it.
 */
function showSprite(hull: Hull, shown: boolean): void {
    if (!hull.fighter) hull.sprite.mesh.visible = shown;
    else if (shown) hull.sprite.mesh.layers.enable(0);
    else hull.sprite.mesh.layers.disable(0);
}

/**
 * The image width the model is fitted to: the ship's art (canvasSize, of which the image is half), as
 * the ship editor shows it, so a class's scale means the same size in both. A flight's icon is smaller
 * than its art, so this is not icon.size for fighters.
 */
function imageWidthOf(icon: ModelledIcon): number {
    return (icon.ship.canvasSize ?? icon.size) / 2;
}

export type ModelLoader = (path: string) => Promise<Object3D>;

/** Loads a .glb with three's GLTFLoader (fetched relative to the page, like imagePath). */
export const loadGltf: ModelLoader = async (path) => {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const response = await fetchModel(path);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    // files the .glb names (textures beside it) are found relative to it
    const base = new URL(path, document.baseURI).href.replace(/[^/]*$/, '');
    const gltf = await new GLTFLoader().parseAsync(await response.arrayBuffer(), base);
    shareSources(gltf.scene, gltf.parser as unknown as GltfParserLike, base);
    return gltf.scene;
};

/** The pictures of the models loaded so far, by their address: one Source each (shareSources). */
const sharedSources = new Map<string, Texture['source']>();

/** What shareSources reads of GLTFLoader's parser: the file's JSON and which texture came from which entry. */
interface GltfParserLike {
    json: { textures?: { source?: number }[]; images?: { uri?: string }[] };
    associations: Map<object, { textures?: number }>;
}

/**
 * Models in files of their own (.gltf) that name the same picture beside them (img/3d/narn/narn.png) share it:
 * each picture's address keeps the first Source loaded from it, and every later texture from that address is
 * given it in place of its own. A texture keeps its own settings (wrap, colour space, flip...); the renderer
 * uploads one GPU copy per Source and settings, so models using a picture the same way hold it once, and one
 * using it otherwise still gets its own, correct copy. A picture inside a .glb has no address: not shared.
 */
function shareSources(model: Object3D, parser: GltfParserLike, base: string): void {
    model.traverse((object) => {
        for (const material of modelMaterialsOf(object)) {
            for (const value of Object.values(material)) {
                const texture = value as Texture | null;
                if (!texture?.isTexture) continue;
                const index = parser.associations.get(texture)?.textures;
                const image = index === undefined ? undefined : parser.json.textures?.[index]?.source;
                const uri = image === undefined ? undefined : parser.json.images?.[image]?.uri;
                if (!uri || uri.startsWith('data:')) continue;
                const address = new URL(uri, base).href;
                const shared = sharedSources.get(address);
                if (!shared) sharedSources.set(address, texture.source);
                else if (texture.source !== shared) {
                    texture.source = shared;
                    texture.needsUpdate = true;
                }
            }
        }
    });
}
const modelMaterialsOf = (object: Object3D): Material[] => {
    const material = (object as Mesh).material as Material | Material[] | undefined;
    return Array.isArray(material) ? material : material ? [material] : [];
};

/**
 * The .glb, asked again of the server every time (an unchanged file is a short "not modified"): the
 * server sends no cache rules, so the browser would keep showing an old export for a while.
 */
export function fetchModel(path: string, fetcher: typeof fetch = fetch): Promise<Response> {
    return fetcher(path, { cache: 'no-cache' });
}

/**
 * Wraps a loaded model so that, with the holder scaled by userData.fit, it is
 * `imageWidth * FIT_TO_IMAGE * modelScale` long, centred on the origin and its nose along +x.
 */
export function fitModel(model: Object3D, imageWidth: number, modelScale = DEFAULT_MODEL_SCALE): Group {
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const scale = (imageWidth * FIT_TO_IMAGE * modelScale) / Math.max(size.x, size.y, 1e-6);
    // inner: centre the model; turn: nose (+y) to +x
    model.position.set(-centre.x, -centre.y, -centre.z);
    const turn = new Group();
    turn.rotation.z = -Math.PI / 2;
    turn.add(model);
    const holder = new Group();
    holder.userData.fit = scale;
    // the model's extent in its own frame (the .glb's: Blender's, Z up), for the ship editor
    holder.userData.modelBox = box.clone();
    holder.add(turn);
    prepareParts(holder);
    // one-sided: Blender exports every material double-sided (its Backface Culling is off by default), so the back
    // faces of the symbol decals, set just above the hull, showed through and fought with it. Set here, on the loaded
    // model: the ships' clones and coloured copies take it with them.
    holder.traverse((object) => {
        const material = (object as Mesh).material as Material | Material[] | undefined;
        for (const m of Array.isArray(material) ? material : material ? [material] : []) m.side = FrontSide;
    });
    return holder;
}

/**
 * A procedural model (asteroids3D.ts) as a holder: already in game units round the unit, x along its facing - so
 * its fit is 1 and nothing is turned or centred. Its parts prepared as a fitted model's (prepareParts).
 */
export function holdProcedural(model: Object3D): Group {
    const holder = new Group();
    holder.userData.fit = 1;
    holder.userData.modelBox = new Box3().setFromObject(model);
    holder.add(model);
    prepareParts(holder);
    return holder;
}

/** A model's parts drawn as the models are: on their layer, shadowed, in the transparent pass, cavity-shaded. */
function prepareParts(holder: Object3D): void {
    holder.traverse((object) => {
        object.userData.renderLayer = MODEL_LAYER;
        object.userData.solid3D = true;
        object.castShadow = true;
        object.receiveShadow = true;
        object.layers.enable(CAVITY_LAYER); // the cavity pre-pass draws the models alone (modelCavity.ts)
        // three draws every opaque object before any transparent one, whatever the renderOrder, and
        // the board (hex grid included) is transparent and drawn without a depth test: an opaque
        // model would be painted over by it. Fully opaque, but in the transparent pass, it is
        // drawn in renderOrder, after the board.
        const material = (object as Mesh).material as Material | Material[] | undefined;
        for (const m of Array.isArray(material) ? material : material ? [material] : []) {
            // a material the .glb marks opaque (alphaMode OPAQUE; not BLEND, which GLTFLoader makes
            // transparent, nor MASK, which gets an alphaTest) stays solid in the transparent pass:
            // its texture's see-through parts show its base colour (TEXTURE_OVER_BASE). Read before
            // the first patch: the clones share the materials, which are transparent from then on.
            if (!m.userData.cavity) m.userData.textureOverBase = !m.transparent && m.alphaTest === 0;
            m.transparent = true;
            patchCavity(m); // ridges brightened, grooves darkened
        }
    });
}

/** Whether an object is drawn in the scene: in it, and it and everything it hangs off visible. */
function onBoard(object: Object3D, scene: Object3D): boolean {
    for (let o: Object3D | null = object; o; o = o.parent) {
        if (!o.visible) return false;
        if (o === scene) return true;
    }
    return false;
}

/** Whether an icon is near enough the view's centre to be seen (the shadow map's reach); no focus: yes. */
function inView(mesh: Object3D, focus?: ShadowFocus): boolean {
    return !focus || Math.hypot(mesh.position.x - focus.x, mesh.position.y - focus.y) <= focus.radius;
}

/** A hit is drawn this far (world units) out from the hull towards the shooter, so the impact sits on it, not in it. */
export const HIT_STANDOFF = 1;
/** A hull hit with no system position: this many random aims inside the model before falling back to its middle. */
export const HULL_AIMS = 8;
/** Random aims for a hull hit stay in this share of the model's extent round its middle (its corners are often empty). */
export const HULL_AIM_SHARE = 0.5;

const raycaster = new Raycaster();

/**
 * The first hull face on the way from `from` to `aim` (world), pulled back towards `from` by
 * HIT_STANDOFF; null if the way to the aim crosses none (a little past it allowed: a point on the hull).
 */
export function firstHullHit(model: Object3D, from: Vector3, aim: Vector3): Vector3 | null {
    const direction = aim.clone().sub(from);
    const distance = direction.length();
    if (distance === 0) return null;
    direction.divideScalar(distance);
    raycaster.set(from, direction);
    raycaster.far = distance + HIT_STANDOFF;
    const hit = raycaster.intersectObject(model, true).find((h) => (h.object as Mesh).isMesh);
    return hit ? hit.point.clone().addScaledVector(direction, -Math.min(HIT_STANDOFF, hit.distance)) : null;
}

/** Each ship's model holder, kept on the icon so a rebuilt icon starts without one. */
const holders = new WeakMap<object, Group>();
/** How far (game units) each stacked ship is raised above its own height (stack()). */
const lifts = new WeakMap<object, number>();

/** How far a hovered ship's model turns to its side's colour (0..1; zoomed out, more if the zoom gives more). */
export const HOVER_OVERLAY_ALPHA = 0.5;

/** The space between two ships stacked in one hex (game units). */
export const STACK_GAP = 4;
/** What is left of a jump in a ship's place in a stack eases out: ms to get about two thirds of the way. */
export const STACK_EASE_MS = 150;
/** Every ship counts as at least this half thick in a stack (game units): a flat flight still shows. */
export const STACK_MIN_HALF = 7;
/** A ship this near its hex's centre (game units) is fully in the hex's stack... */
export const STACK_REACH_NEAR = 36;
/** ...and from this far (the next hex's centre: sqrt(3) * HEX_SIZE 50) not at all. */
export const STACK_REACH_FAR = 86.6;

/** A ship's place for stacking: where it is, and the hexes (key and centre) it starts and ends its move in. */
export interface StackPlace {
    x: number; y: number; hexes: readonly { key: string; x: number; y: number }[];
    /**
     * The cinematic replay (all moves at once): how far through its move it is (0..1). Given (on any ship), the stack
     * goes from the turn's start (each ship in its `start` hex) to its end (in its `end` hex), each ship's height
     * eased from one to the other as it moves - no dip in mid-move, no stacking on the way (stack()).
     */
    progress?: number;
    /** The hex it starts the turn in (its key); null: not on the board then (deployed, launched or jumped in this turn). */
    start?: string | null;
    /** The hex it ends the turn in; null: gone by then (destroyed, jumped out or docked this turn). */
    end?: string | null;
}

/** How far two ships share a stack (0..1): both near the centre of a hex they share, eased in and out. */
export function sharing(a: StackPlace, b: StackPlace): number {
    let weight = 0;
    for (const hex of a.hexes) {
        if (!b.hexes.some((other) => other.key === hex.key)) continue;
        const near = (place: StackPlace) => {
            const t = MathUtils.clamp((STACK_REACH_FAR - Math.hypot(place.x - hex.x, place.y - hex.y)) / (STACK_REACH_FAR - STACK_REACH_NEAR), 0, 1);
            return t * t * (3 - 2 * t);
        };
        weight = Math.max(weight, Math.min(near(a), near(b)));
    }
    return weight;
}

/** One ship (or flight) in a hex's stack: its models, its own height and its models' half thickness. */
interface StackMember { icon: ModelledIcon; holders: Group[]; height: number; half: number }

/**
 * The stack with every ship in one hex (hexOf: its key, null for a ship not there), lowest first in `sorted`: each
 * ship's lift over its own height (only those in a hex). Each next one in a hex at least its own height and clear of
 * the one below (as ShipModels3D.stack).
 */
function stackLifts(sorted: readonly StackMember[], hexOf: (member: StackMember) => string | null): Map<StackMember, number> {
    const lifts = new Map<StackMember, number>();
    const top = new Map<string, { z: number; half: number }>();
    for (const member of sorted) {
        const hex = hexOf(member);
        if (hex === null) continue;
        const half = Math.max(member.half, STACK_MIN_HALF);
        const below = top.get(hex);
        const z = below ? Math.max(member.height, below.z + below.half + STACK_GAP + half) : member.height;
        top.set(hex, { z, half });
        lifts.set(member, z - member.height);
    }
    return lifts;
}

export class ShipModels3D {
    private readonly models = new Map<string, Promise<Object3D | null>>();
    private readonly loaded = new Map<string, Object3D | null>();
    private readonly colouredModels = new Map<string, Object3D>();
    private lit = false;
    /** Whether the last sync, in 3D, had a spinning part in view (the board should keep drawing). */
    spinningInView = false;
    private catalogAsked = false;
    private sun: DirectionalLight | null = null;
    private rim: DirectionalLight | null = null;
    private ambient: AmbientLight | null = null;
    private cavity: ModelCavity | null = null;
    private bloom: ModelBloom | null = null;
    /** The map picture's colour for the rim light; null until sampled, or if it is too dark. */
    private backgroundTint: number | null = null;
    /**
     * A multi-hex asteroid's hexes (asteroids3D.ts 'body'): their centres in the unit's own frame (x along its facing,
     * its own hex at 0, 0), game units. Without it (or null for a unit), the hexes are guessed from hexOffsets.
     */
    terrainHexes: ((icon: ModelledIcon) => { x: number; y: number }[] | null) | null = null;
    /** Where an icon is and the hexes it starts and ends its move in; without it, ships do not stack (stack()). */
    stackPlace: ((icon: ModelledIcon) => StackPlace) | null = null;
    /** The ship whose model is under the mouse (webglScene): it shows its side's colour (HOVER_OVERLAY_ALPHA). */
    hovered: ModelledIcon | null = null;
    /** Which of two ships in a hex stands lower (negative: a): the one there first. Without it, by ship id. */
    stackOrder: ((a: ModelledIcon, b: ModelledIcon) => number) | null = null;
    /** The models drawn at the last sync, in 3D (pick()). */
    private drawn: Group[] = [];
    private lastStackTime: number | null = null;
    /**
     * Models drawn away from their place (the replay's hangar launch, hangarLaunch3D.ts), by the fighter's
     * sprite: given where the model would be drawn (its world matrix), where to draw it instead (null: there).
     * Applied at the end of each sync, after the stacking.
     */
    readonly placements = new Map<object, (normal: Matrix4) => Matrix4 | null>();

    /**
     * onLoaded: called when a model has arrived (the board should repaint).
     * renderer: for the environment map that gives the models' metal something to reflect.
     * sampleTint: the sky's colour for the rim light (sampleSkyTint) (null = keep RIM_COLOR).
     * catalog: which class has which model (img/3d/ships.json), loaded on the first sync.
     */
    constructor(private readonly onLoaded: () => void, private readonly renderer: WebGLRenderer | null = null,
        private readonly load: ModelLoader = loadGltf,
        private readonly sampleTint: () => Promise<number | null> = sampleSkyTint,
        private readonly catalog: ShipModelCatalog = shipModelCatalog) { }

    /**
     * Brings every icon's model in line with the view, before each render: in 3D a ship with a
     * loaded model shows it instead of its sprite; in 2D (or until the model is in) the sprite shows.
     * boardZScale: the scene's z scale (the 3D view presses the board flat).
     * focus: the part of the board in view, which the sun's shadow map covers.
     */
    sync(icons: readonly ModelledIcon[], view3D: boolean, scene: Scene, boardZScale: number, focus?: ShadowFocus, time = performance.now()): void {
        this.spinningInView = false;
        sparkTime.value = time / 1000;
        if (!this.catalog.loaded && !this.catalogAsked) {
            this.catalogAsked = true;
            void this.catalog.load().then(() => this.onLoaded());
        }
        const stacked: StackMember[] = [];
        this.drawn = [];
        for (const icon of icons) {
            const settings = withCustomization(this.catalog.settingsFor(icon.ship.phpclass, icon.ship.faction) ?? null, icon.ship.customization);
            let member: StackMember | null = null;
            // the cinematic replay: how far through its move a flight is, for its fighters' sway (swayFighter)
            let flightProgress: number | undefined | null = null;
            let fighter = 0;
            for (const hull of hullsOf(icon)) {
                const holder = this.syncHull(icon, hull, settings, view3D, scene, boardZScale);
                if (hull.fighter) {
                    if (flightProgress === null) flightProgress = view3D ? this.stackPlace?.(icon).progress : undefined;
                    if (holder) swayFighter(holder, flightProgress, icon.ship.id ?? 0, fighter);
                    fighter++;
                }
                if (!holder || !view3D) continue;
                const spin = settings?.spin ?? null;
                const turning = applySpin(holder, spin, spin ? spinAngle(spin, time, icon.ship.id) : 0);
                if (turning && spin!.rpm !== 0 && inView(icon.mesh, focus)) this.spinningInView = true;
                // a damaged ship's embers drift and sparks flicker (modelDamage.ts): the board keeps drawing as for a spin
                if (holder.userData.damageAnimated && holder.visible && inView(icon.mesh, focus)) this.spinningInView = true;
                // a field of asteroids' rocks tumble (asteroids3D.ts)
                if (holder.userData.path?.startsWith?.(PROCEDURAL_PREFIX) && tumbleAsteroids(holder, time) && inView(icon.mesh, focus)) this.spinningInView = true;
                // only what is on the board: a ship destroyed in an earlier turn has its icon taken off it
                if (!holder.visible || !onBoard(icon.mesh, scene)) continue;
                holder.userData.icon = icon;
                this.drawn.push(holder);
                const iconScale = icon.mesh.scale.x || 1;
                const box = holder.userData.modelBox as Box3;
                const half = (box.max.z - box.min.z) / 2 * (holder.userData.fit as number) * settings!.scale * iconScale;
                member ??= { icon, holders: [], height: settings!.height * iconScale, half: 0 };
                member.holders.push(holder);
                member.half = Math.max(member.half, half);
            }
            // a ship that has jumped out (the replay's ReplayAnimationStrategy.animateJump: `departed`) has left its hex
            if (member && !(icon as { departed?: boolean }).departed) stacked.push(member);
        }
        if (view3D) this.stack(stacked, boardZScale, time);
        if (view3D) this.place();
        // after the loop: the first model to arrive is what adds the sun
        if (this.sun) this.aimSun(this.sun, boardZScale, focus);
        if (this.rim) this.aimRim(this.rim, boardZScale, focus);
    }

    /**
     * Ships sharing a hex stand one above the other, so their models do not run into each other: in
     * the order they came into the hex (stackOrder) from the bottom, each next one at least its own
     * height and clear of the one below (STACK_GAP between them; every ship at least STACK_MIN_HALF
     * half thick, so a flat flight still shows in the stack).
     *
     * Smooth while ships move (the replay): how far a ship is raised over another grows with how close
     * both are to a hex they share at the start or the end of their move (stackPlace), eased in and
     * out (smoothstep) from STACK_REACH_FAR off its centre (the next hex's centre) in to
     * STACK_REACH_NEAR (as far as a ship is set off the centre in a crowded hex). A ship heading for an
     * occupied hex starts to climb as it leaves the hex before, one leaving a stack sinks as it goes;
     * in mid-move ships do not stack, they pass through each other. Any jump left (a stack
     * reordered) eases out over STACK_EASE_MS.
     */
    private stack(members: StackMember[], boardZScale: number, time: number): void {
        const placeOf = this.stackPlace;
        const targets = new Map<StackMember, number>();
        const placed = placeOf ? new Map(members.map((member) => [member, placeOf(member.icon)] as const)) : null;
        if (placed && members.length > 1 && [...placed.values()].some((place) => place.progress !== undefined)) {
            // the cinematic replay: the turn's starting stack eased into its ending one, each ship by its own move
            const order = this.stackOrder ?? ((a: ModelledIcon, b: ModelledIcon) => (a.ship.id ?? 0) - (b.ship.id ?? 0));
            const sorted = [...members].sort((a, b) => order(a.icon, b.icon));
            const from = stackLifts(sorted, (member) => placed.get(member)!.start ?? null);
            const to = stackLifts(sorted, (member) => placed.get(member)!.end ?? null);
            for (const member of sorted) {
                // not there at the start (or gone by the end): as at the other end
                const start = from.get(member) ?? to.get(member) ?? 0;
                const end = to.get(member) ?? start;
                const t = MathUtils.clamp(placed.get(member)!.progress ?? 1, 0, 1);
                const lift = start + (end - start) * t * t * (3 - 2 * t);
                if (lift > 0) targets.set(member, lift);
            }
        } else if (placeOf && members.length > 1) {
            const order = this.stackOrder ?? ((a: ModelledIcon, b: ModelledIcon) => (a.ship.id ?? 0) - (b.ship.id ?? 0));
            const sorted = [...members].sort((a, b) => order(a.icon, b.icon));
            const places = new Map(sorted.map((member) => [member, placeOf(member.icon)] as const));
            const z = new Map<StackMember, number>();
            for (let j = 0; j < sorted.length; j++) {
                const upper = sorted[j]!;
                const half = Math.max(upper.half, STACK_MIN_HALF);
                let at = upper.height;
                for (let i = 0; i < j; i++) {
                    const lower = sorted[i]!;
                    const weight = sharing(places.get(lower)!, places.get(upper)!);
                    if (weight <= 0) continue;
                    const clear = z.get(lower)! + Math.max(lower.half, STACK_MIN_HALF) + STACK_GAP + half;
                    at = Math.max(at, upper.height + weight * Math.max(0, clear - upper.height));
                }
                z.set(upper, at);
                if (at > upper.height) targets.set(upper, at - upper.height);
            }
        }
        const dt = this.lastStackTime === null ? Infinity : Math.max(0, time - this.lastStackTime);
        this.lastStackTime = time;
        const ease = 1 - Math.exp(-dt / STACK_EASE_MS);
        let settling = false;
        for (const member of members) {
            const target = targets.get(member) ?? 0;
            const was = lifts.get(member.icon);
            let lift = was === undefined ? target : was + (target - was) * ease;
            if (Math.abs(target - lift) < 0.05) lift = target; else settling = true;
            if (lift === 0) lifts.delete(member.icon); else lifts.set(member.icon, lift);
            for (const holder of member.holders) holder.position.z += lift / boardZScale;
        }
        if (settling) this.onLoaded(); // keep drawing until the stack has settled
    }

    /** The placements (see placements): each such model's matrix set outright, as its world matrix is to be. */
    private place(): void {
        for (const [key, placement] of this.placements) {
            const holder = holders.get(key);
            const parent = holder?.parent;
            if (!holder?.visible || !parent) continue;
            holder.updateMatrix();
            parent.updateWorldMatrix(true, false);
            const world = placement(new Matrix4().multiplyMatrices(parent.matrixWorld, holder.matrix));
            if (!world) continue;
            holder.matrix.copy(parent.matrixWorld).invert().multiply(world);
            holder.matrixAutoUpdate = false;
            holder.matrixWorldNeedsUpdate = true;
        }
    }

    /**
     * The ship whose model is under a point of the 3D view (ndc: -1..1 across the canvas), nearest
     * the camera first; null if none. As last drawn (sync).
     */
    pick(camera: PerspectiveCamera, ndc: { x: number; y: number }): ModelledIcon | null {
        if (this.drawn.length === 0) return null;
        raycaster.setFromCamera(new Vector2(ndc.x, ndc.y), camera);
        raycaster.near = 0;
        raycaster.far = Infinity;
        for (const hit of raycaster.intersectObjects(this.drawn, true)) {
            let object: Object3D | null = hit.object;
            let visible = true;
            let icon: ModelledIcon | undefined;
            for (; object; object = object.parent) {
                if (!object.visible) { visible = false; break; }
                icon ??= object.userData.icon as ModelledIcon | undefined;
            }
            if (visible && icon) return icon;
        }
        return null;
    }

    /** One model (a ship's, or one fighter's of a flight) brought in line with the view. */
    private syncHull(icon: ModelledIcon, hull: Hull, settings: ModelSettings | null, view3D: boolean, scene: Scene, boardZScale: number): Group | undefined {
        let holder = holders.get(hull.key);
        // a procedural asteroid is rebuilt when the look changes (the editor's sliders)
        const asteroid = asteroidKindOf(settings?.path);
        // a player's customization is part of the model's look: a changed one (the Appearance window) builds it again
        const look = (icon.ship.customization ? '#' + JSON.stringify(icon.ship.customization) : '')
            // and so is its damage (modelDamage.ts: soot, sparks), a ship's own; a fighter shows none
            + (hull.fighter ? '' : damageKey(modelDamageOf(icon)));
        const shown = hull.fighter ? undefined : modelDamageOf(icon);
        const damage = damageShows(shown) ? shown : null;
        // which materials are pearl and their blotch layers (modelPearl.ts) too: compiled in; the rest changes in place
        const path = asteroid ? settings!.path + '@' + asteroidLook.version : settings ? settings.path + look + '|pearl:' + pearlShapeKey(settings.pearl) : undefined;
        if (holder && holder.userData.path !== path) {
            // the class's model was changed (or taken away): the image until the new one is in
            hull.parent.remove(holder);
            holders.delete(hull.key);
            showSprite(hull, true);
            holder = undefined;
        }
        if (!settings) return undefined;
        if (view3D && !holder) {
            const model = asteroid ? this.asteroid(icon, asteroid, settings.height, hull.sprite.uniforms?.overlayColor?.value)
                : this.coloured(settings.path, settings.materials, settings.palette, hull.sprite.uniforms?.overlayColor?.value, hull.fighter, damage !== null, settings.pearl);
            if (model) {
                holder = asteroid ? holdProcedural(model) : fitModel(model.clone(true), imageWidthOf(icon), DEFAULT_MODEL_SCALE);
                // the ship's own pearl materials (modelPearl.ts), its blotches by its seed: before the damage's copies
                if (!asteroid) seedPearls(holder, pearlSeed(icon, hull));
                if (damage && !asteroid) {
                    const size = (holder.userData.modelBox as Box3).getSize(new Vector3());
                    applyDamage(holder, damage, camoSeed(icon.ship), Math.max(size.x, size.y, 1e-6), settings.spin?.node);
                }
                holder.userData.path = path;
                holders.set(hull.key, holder);
                hull.parent.add(holder);
                this.light(scene);
            }
        }
        if (!holder) return undefined;
        // the camo (modelCamo.ts): each ship's own, laid again after any change to the settings (the editor)
        if (!asteroid) {
            // the pearl materials' settings (modelPearl.ts), changed in place (the editor)
            const pearlKey = JSON.stringify(settings.pearl ?? {});
            if (holder.userData.pearlKey !== pearlKey) {
                updatePearls(holder, settings.pearl ?? {});
                holder.userData.pearlKey = pearlKey;
            }
            const seed = pearlSeed(icon, hull);
            // texts (modelText.ts): the ship's name, the player's own free texts
            const own: Record<string, string> = {};
            for (const [name, fields] of Object.entries(parseCustomization(icon.ship.customization).decal ?? {})) if (fields.text !== undefined) own[name] = fields.text;
            // the editor's ship has no name: its class's for a preview
            const camoKey = this.catalog.version + '|' + seed + '|' + (icon.ship.name ?? '') + '|' + JSON.stringify(own);
            if (holder.userData.camoKey !== camoKey) {
                seedPearls(holder, seed); // a new name: the blotches move too
                fadeModel(holder, 1, null); // back to the shared materials first (the fade copies again below)
                applyCamo(holder, settings.camo, seed, settings.decal,
                    { settings: settings.text ?? {}, shipName: icon.ship.name || (icon.ship as { shipClass?: string }).shipClass, own, requestRender: this.onLoaded });
                holder.userData.camoKey = camoKey;
            }
        }
        holder.matrixAutoUpdate = true; // a placement (place()) is redone every sync
        // every ship's sprite has the same (it follows the zoom), and every fighter's
        (hull.fighter ? fighterOverlayAlpha : overlayAlpha).value = hull.sprite.uniforms?.overlayAlpha?.value ?? 0;
        // a ship's sprite fades out when it is destroyed or jumps away (shipFadeOut.ts), a fighter's when it is
        // destroyed (ReplayAnimationStrategy.animateFighterLoss): the model with it
        const opacity = hull.sprite.uniforms?.opacity?.value ?? 1;
        holder.visible = view3D && opacity > 0;
        holder.userData.sparkOpacity = opacity; // a damaged ship's sparks fade with it (modelDamage.ts)
        // the ship under the mouse shows its side's colour, as zoomed out
        const zoomOverlay = (hull.fighter ? fighterOverlayAlpha : overlayAlpha).value;
        fadeModel(holder, opacity, view3D && this.hovered === icon ? Math.max(zoomOverlay, HOVER_OVERLAY_ALPHA) : null);
        showSprite(hull, !view3D);
        if (!view3D) return holder;
        // a fighter's sprite does not turn (the flight turns them all); the model's own turn stays 0
        holder.rotation.z = hull.fighter ? 0 : hull.sprite.mesh.rotation.z;
        // a rolled ship turned over round its long axis (modelRoll.ts): on the inner turn node, whose z turns the nose
        // to +x - its x (applied after) is the ship's long axis
        const turn = holder.children[0];
        if (turn && !asteroid) turn.rotation.x = hull.fighter ? 0 : rollOf(icon, icon.ship);
        // world scale: x/y = icon scale * fit; z = scene z * holder z, made to match
        const fit = (holder.userData.fit as number) * settings.scale;
        const iconScale = icon.mesh.scale.x || 1;
        holder.scale.set(fit, fit, fit * iconScale / boardZScale);
        // hover: the icon's mesh is unscaled in z, the scene presses z by boardZScale. The mesh's own z is
        // the 2D view's draw order (ShipIcon raises a hovered or selected ship's): taken back out, so
        // the model stays put
        holder.position.z = settings.height * iconScale / boardZScale - icon.mesh.position.z;
        return holder;
    }

    /**
     * Places the sun along SUN_DIRECTION from the focus, and fits its shadow camera around the view.
     * The sun is in the scene, so the board's pressed z would flatten its height too: z is divided
     * by boardZScale. Without a focus (no 3D camera yet) it shines on the board's origin.
     */
    /**
     * Places the rim light beyond the focus as the camera looks (the camera sits on the other side,
     * CameraRig3D), RIM_ELEVATION above the board, so it shines back toward the camera.
     */
    private aimRim(rim: DirectionalLight, boardZScale: number, focus?: ShadowFocus): void {
        const at = focus ?? { x: 0, y: 0, radius: 1000 };
        const yaw = MathUtils.degToRad(at.yaw ?? 0);
        const elevation = MathUtils.degToRad(RIM_ELEVATION);
        // the camera looks along Rz(yaw) (0, 1) across the board
        const away = { x: -Math.sin(yaw) * Math.cos(elevation), y: Math.cos(yaw) * Math.cos(elevation) };
        const tinted = this.backgroundTint !== null && !isMapBackgroundOff();
        rim.color.set(tinted ? this.backgroundTint! : RIM_COLOR);
        // in a nebula or a storm the fill takes the gas's colour too (its strength stays AMBIENT_INTENSITY)
        this.ambient?.color.set(tinted && skyIsGas() ? this.backgroundTint! : AMBIENT_COLOR);
        rim.target.position.set(at.x, at.y, 0);
        rim.position.set(at.x + away.x * 1000, at.y + away.y * 1000, Math.sin(elevation) * 1000 / boardZScale);
    }

    private aimSun(sun: DirectionalLight, boardZScale: number, focus?: ShadowFocus): void {
        const at = focus ?? { x: 0, y: 0, radius: 1000 };
        const direction = new Vector3(...SUN_DIRECTION).normalize();
        // far enough back that nothing in view (models hover a few tens of units up) is behind it
        const distance = at.radius + 1000;
        sun.target.position.set(at.x, at.y, 0);
        sun.position.set(at.x + direction.x * distance, at.y + direction.y * distance, direction.z * distance / boardZScale);
        const camera = sun.shadow.camera;
        camera.left = camera.bottom = -at.radius;
        camera.right = camera.top = at.radius;
        camera.near = 1;
        camera.far = distance * 2;
        camera.updateProjectionMatrix();
    }

    /**
     * The cavity pre-pass (modelCavity.ts): call just before rendering a 3D frame, after sync().
     * Nothing to do until a model is on the board.
     */
    renderCavity(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
        if (!this.lit) return;
        (this.cavity ??= new ModelCavity()).render(renderer, scene, camera);
    }

    /** The models' glowing parts bloom (modelBloom.ts): call just after rendering a 3D frame. */
    renderBloom(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
        if (!this.lit) return;
        (this.bloom ??= new ModelBloom()).render(renderer, scene, camera);
    }

    /**
     * The icon's model as loaded (the .glb's scene; its own frame is the file's, Blender's, Z up),
     * with its extent in that frame; null until it is in. Something added to it moves, turns and
     * scales with the model (the ship editor's system markers).
     */
    /**
     * Where a system sits on the ship's shown 3D model (its ships.json position), in space's frame:
     * x, y on the board as game coordinates, z the board's own (pressed in 3D: scene.scale.z), so a
     * point at the model's height is high above the board's 0. null: no model shown, no position.
     */
    systemPoint(icon: ModelOwner, systemId: number | string, space: Object3D): Vector3 | null {
        const holder = holders.get(holderKey(icon));
        const model = holder?.children[0]?.children[0];
        if (!holder?.visible || !model) return null;
        const at = this.catalog.systemPosition(icon.ship.phpclass, systemId);
        if (!at) return null;
        model.updateWorldMatrix(true, false);
        space.updateWorldMatrix(true, false);
        return space.worldToLocal(model.localToWorld(new Vector3(at[0], at[1], at[2])));
    }

    /** A ship's or a fighter's shown model (3D view, loaded), or null (a flight as a whole has none). */
    private shown(icon: ModelOwner): { model: Object3D; box: Box3 } | null {
        const holder = holders.get(holderKey(icon));
        const model = holder?.children[0]?.children[0];
        return holder?.visible && model ? { model, box: holder.userData.modelBox as Box3 } : null;
    }

    /** How long the ship's shown model is on the board (game units, its longer side across the board), or null. */
    modelLength(icon: ModelOwner): number | null {
        const shown = this.shown(icon);
        if (!shown) return null;
        shown.model.updateWorldMatrix(true, false);
        const size = shown.box.getSize(new Vector3());
        // the file's frame is Z up: its x and y lie across the board
        return Math.max(size.x, size.y) * shown.model.getWorldScale(new Vector3()).x;
    }

    /** The middle of the ship's shown model, in space's frame (as systemPoint), or null. */
    centrePoint(icon: ModelOwner, space: Object3D): Vector3 | null {
        const shown = this.shown(icon);
        return shown ? this.modelPoint(icon, shown.box.getCenter(new Vector3()), space) : null;
    }

    /** A point in the ship's shown model's own frame, in space's frame (as systemPoint), or null. */
    modelPoint(icon: ModelOwner, local: Vector3, space: Object3D): Vector3 | null {
        const shown = this.shown(icon);
        if (!shown) return null;
        shown.model.updateWorldMatrix(true, false);
        space.updateWorldMatrix(true, false);
        return space.worldToLocal(shown.model.localToWorld(local.clone()));
    }

    /**
     * Where a shot from `from` (space's frame) lands on the ship's shown model, in the model's own
     * frame (modelPoint draws it): aimed at one of systemIds that has a position (picked at random),
     * else at random points inside the model; the first hull face on the way (firstHullHit), so a
     * system inside the hull is hit where the shot goes in. A set position the way does not reach
     * through the hull is hit as it is. null: no model shown. share: how much of the model's extent the
     * random aims spread over (HULL_AIM_SHARE round its middle).
     */
    hitPoint(icon: ModelOwner, systemIds: readonly (number | string)[], from: Vector3, space: Object3D, random: () => number = Math.random, share = HULL_AIM_SHARE): Vector3 | null {
        const shown = this.shown(icon);
        if (!shown) return null;
        const { model, box } = shown;
        model.updateWorldMatrix(true, true);
        space.updateWorldMatrix(true, false);
        const fromWorld = space.localToWorld(from.clone());
        const local = (hit: Vector3) => model.worldToLocal(hit);
        const positions = systemIds.map((id) => this.catalog.systemPosition(icon.ship.phpclass, id))
            .filter((at): at is [number, number, number] => at !== null);
        if (positions.length) {
            const at = positions[Math.min(positions.length - 1, Math.floor(random() * positions.length))]!;
            const aim = new Vector3(at[0], at[1], at[2]);
            const hit = firstHullHit(model, fromWorld, model.localToWorld(aim.clone()));
            return hit ? local(hit) : aim;
        }
        const centre = box.getCenter(new Vector3());
        const size = box.getSize(new Vector3()).multiplyScalar(share);
        for (let i = 0; i < HULL_AIMS; i++) {
            const aim = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiply(size).add(centre);
            const hit = firstHullHit(model, fromWorld, model.localToWorld(aim));
            if (hit) return local(hit);
        }
        const hit = firstHullHit(model, fromWorld, model.localToWorld(centre.clone()));
        return hit ? local(hit) : centre;
    }

    modelOf(icon: ModelledIcon): { model: Object3D; box: Box3 } | null {
        const holder = holders.get(icon);
        const model = holder?.children[0]?.children[0];
        return holder && model ? { model, box: holder.userData.modelBox as Box3 } : null;
    }

    /** Frees the cavity pass's texture; the scene and its lights go with whoever drops them. */
    dispose(): void {
        this.cavity?.dispose();
        this.bloom?.dispose();
        this.bloom = null;
        this.cavity = null;
    }

    /**
     * The model at path in a class's colours: a copy with materials of its own, one per model,
     * colours, side colour and ship / fighter (modelOverlay.ts), which that class's ships on that side clone
     * (sharing its materials). The loaded .glb itself is
     * never drawn, so its materials stay as the file has them.
     */
    private coloured(path: string, materials: Record<string, string>, palette: Record<string, string>, side?: Color, fighter = false, own = false,
        pearl: Readonly<Record<string, PearlSettings>> = {}): Object3D | null {
        const model = this.get(path);
        if (!model) return null;
        if (own) {
            // a damaged ship's (modelDamage.ts): materials of its own, for its soot's uniforms
            const copy = ownMaterials(model);
            applyPearl(copy, pearl); // its pearl materials (modelPearl.ts): before its colours
            applyColours(copy, materials, palette);
            for (const material of modelMaterials(copy)) if (side) setOverlayColour(material, side);
            return copy;
        }
        const sideKey = side ? side.getHexString() : '';
        const key = path + JSON.stringify(Object.entries(materials).sort()) + JSON.stringify(Object.entries(palette).sort()) + sideKey + (fighter ? '/fighter' : '') + JSON.stringify(pearl);
        let copy = this.colouredModels.get(key);
        if (!copy) {
            copy = ownMaterials(model);
            applyPearl(copy, pearl);
            applyColours(copy, materials, palette);
            for (const material of modelMaterials(copy)) {
                if (side) setOverlayColour(material, side);
                // a fighter's fade to its side's colour is its own (modelOverlay.ts)
                if (fighter) material.userData.fighter = true;
            }
            this.colouredModels.set(key, copy);
        }
        return copy;
    }

    /**
     * A procedural asteroid for the unit (asteroids3D.ts), seeded by its id, in its side's colour when zoomed out.
     * Raised so nothing of it dips under the board (its middle `height` over it, game units): its lowest point
     * at least ASTEROID_CLEARANCE over the board - a tumbling rock's by its bounding sphere, so it stays clear turning.
     * A moon instead sits with its middle on the board, the hex grid cutting through it (webglScene.setView3D).
     */
    private asteroid(icon: ModelledIcon, kind: AsteroidKind, height: number, side?: Color): Object3D {
        const hexes = kind === 'body' || kind === 'moon' ? this.terrainHexes?.(icon) ?? guessHexes(icon) : undefined;
        const model = buildAsteroids(kind, Number(icon.ship.id) || 1, hexes, lookFor(icon.ship.phpclass));
        if (kind === 'moon') {
            model.position.z = -height;
            if (side) for (const material of modelMaterials(model)) setOverlayColour(material, side);
            return model;
        }
        let lowest = Infinity;
        model.updateMatrixWorld(true);
        model.traverse((object) => {
            const geometry = (object as Mesh).geometry;
            if (!geometry) return;
            if (object.userData.tumble) {
                geometry.computeBoundingSphere();
                lowest = Math.min(lowest, object.position.z - geometry.boundingSphere!.radius);
            } else {
                lowest = Math.min(lowest, new Box3().setFromObject(object).min.z);
            }
        });
        if (Number.isFinite(lowest)) model.position.z = Math.max(0, ASTEROID_CLEARANCE - height - lowest);
        if (side) for (const material of modelMaterials(model)) setOverlayColour(material, side);
        return model;
    }

    /** The loaded model for path, or null while it loads (or if it failed); starts the load. */
    private get(path: string): Object3D | null {
        if (!this.models.has(path)) {
            this.models.set(path, this.load(path).then((model) => {
                this.loaded.set(path, model);
                this.onLoaded();
                return model;
            }, (error: unknown) => {
                console.warn('3D model failed to load: ' + path, error);
                this.loaded.set(path, null);
                return null;
            }));
        }
        return this.loaded.get(path) ?? null;
    }

    /** Lights the models, once: the sun, a faint fill and a dim environment to reflect. */
    private light(scene: Scene): void {
        if (this.lit) return;
        this.lit = true;
        const sun = new DirectionalLight(SUN_COLOR, SUN_INTENSITY);
        sun.name = 'sun';
        sun.castShadow = true;
        sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
        sun.shadow.bias = SHADOW_BIAS;
        sun.shadow.normalBias = SHADOW_NORMAL_BIAS;
        // the sun shines at its target; in the scene so it is pressed and moved with the board
        sun.target = new Object3D();
        sun.target.name = 'sunTarget';
        this.sun = sun; // aimSun() places both, each sync
        const ambient = new AmbientLight(AMBIENT_COLOR, AMBIENT_INTENSITY);
        this.ambient = ambient; // aimRim() colours it too, each sync
        ambient.name = 'ambient';
        const rim = new DirectionalLight(RIM_COLOR, RIM_INTENSITY);
        rim.name = 'rim';
        rim.target = new Object3D();
        rim.target.name = 'rimTarget';
        this.rim = rim; // aimRim() places both and colours it, each sync
        void this.sampleTint().then((tint) => {
            this.backgroundTint = tint;
            this.onLoaded(); // repaint in the new colour
        });
        scene.add(ambient, sun, sun.target, rim, rim.target);
        if (this.renderer) {
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = PCFShadowMap; // hard-edged, filtered: a harsh sun
        }
        if (this.renderer) {
            void import('three/examples/jsm/environments/RoomEnvironment.js').then(({ RoomEnvironment }) => {
                const pmrem = new PMREMGenerator(this.renderer!);
                scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
                scene.environmentIntensity = ENVIRONMENT_INTENSITY;
                pmrem.dispose();
                this.onLoaded();
            });
        }
    }
}

/**
 * A multi-hex asteroid's hexes without the game's help (the ship editor, and round ones: Huge): its own and its hexOffsets', as at facing 0
 * on an even row - x along the facing, a hex row 75 down (y negative: the board's y is up), odd rows half a hex on.
 */
function guessHexes(icon: ModelledIcon): { x: number; y: number }[] {
    const ship = icon.ship as { hexOffsets?: { q: number; r: number }[]; Huge?: number | string };
    const offsets = ship.hexOffsets ?? [];
    // a round one (a moon: Huge, no hexOffsets) covers the hexes within Huge of its own
    const huge = Number(ship.Huge) || 0;
    if (!offsets.length && huge > 0) {
        const disc: { x: number; y: number }[] = [];
        for (let q = -huge; q <= huge; q++) {
            for (let r = Math.max(-huge, -q - huge); r <= Math.min(huge, -q + huge); r++) disc.push({ x: (q + r / 2) * HEX_WIDTH, y: -r * HEX_ROW });
        }
        return disc;
    }
    const centre = (q: number, r: number) => ({ x: (q + (Math.abs(r) % 2) * 0.5) * HEX_WIDTH, y: -r * HEX_ROW });
    return [{ x: 0, y: 0 }, ...offsets.map((o) => centre(Number(o.q), Number(o.r)))];
}

/** How far over the board an asteroid's or a moon's lowest point stays at least (game units). */
const ASTEROID_CLEARANCE = 4;

/** A hex's width (flat side to flat side) and its rows' spacing, game units (HEX_SIZE 50). */
const HEX_WIDTH = 50 * Math.sqrt(3);
const HEX_ROW = 75;
