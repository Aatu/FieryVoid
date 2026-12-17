// 3D view, step 1b: draw order carried by renderOrder instead of by z.
//
// The 2D renderer orders what it draws by z: three sorts by renderOrder first and only then by depth,
// and with every renderOrder at 0 the depth (world z, through the top-down orthographic camera)
// decides. A tilted 3D camera turns z into real height and depth into distance from the camera, so
// that order would fall apart. This pass runs before each render and writes the order into
// renderOrder itself:
//
//     renderOrder = layer * LAYER_STEP + boardZ
//
// - boardZ is the z three would sort by: the world z of the geometry's bounding-sphere centre
//   (Mesh / Line / Points) or of the object (Sprite), exactly as WebGLRenderer.projectObject takes it,
//   divided by the board's z scale (1 in 2D; the 3D view may flatten the board).
// - layer is an explicit order that beats z (userData.renderLayer, default 0); DeploymentIcon's
//   stencil masks use -1 to draw before everything.
//
// With the 2D camera the result is the order three already produced: the same comparisons, made one
// key earlier (tests/client/drawOrder.test.ts). Groups are left alone: a Group's renderOrder becomes
// the groupOrder of everything under it.
import { Vector3 } from 'three';
import type { BufferGeometry, Material, Object3D } from 'three';

/**
 * Larger than any z the board uses: the 2D camera clips at ±1000, and in 3D a model's height is in
 * the board's pressed z (25 units over the board is 25000 at BOARD_Z_SCALE 1e-3; ships.json allows
 * up to 1000 units, 1e6), so a layer still beats any height.
 */
export const LAYER_STEP = 1e7;

/** The 3D ship models' layer (shipModels3D.ts). */
export const MODEL_LAYER = 1;
/** 3D: effects that rise off the board (a laser from its weapon's point): drawn after the models, depth-tested against them. */
export const RAISED_EFFECT_LAYER = 2;

/** 3D: texts over the game (SystemDestroyedEffect's, text3D.ts): drawn last, over everything, without depth testing. */
export const OVERLAY_LAYER = 3;

const centre = new Vector3();

type Drawable = Object3D & {
    isMesh?: boolean; isLine?: boolean; isPoints?: boolean; isSprite?: boolean; isGroup?: boolean;
    geometry?: BufferGeometry;
    boundingSphere?: { center: Vector3 } | null;
    computeBoundingSphere?: () => void;
};

/** The world z three sorts this object by, or null if three does not sort it. */
export function sortZ(object: Object3D): number | null {
    const o = object as Drawable;
    if (o.isSprite) return o.matrixWorld.elements[14]!;
    if (!(o.isMesh || o.isLine || o.isPoints) || !o.geometry) return null;
    if (o.boundingSphere !== undefined) {
        // InstancedMesh / BatchedMesh keep their own bounding sphere
        if (o.boundingSphere === null) o.computeBoundingSphere!();
        centre.copy(o.boundingSphere!.center);
    } else {
        if (o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere();
        centre.copy(o.geometry.boundingSphere!.center);
    }
    return centre.applyMatrix4(o.matrixWorld).z;
}

/**
 * Sets renderOrder on everything three will sort under root. Call after root.updateMatrixWorld().
 * boardZScale: the z scale the board is drawn with (1 in 2D), so the order stays the 2D one.
 * flatBoard: the 3D view - materials drawn without depth testing (see setBoardDepthTest).
 */
export function assignDrawOrder(root: Object3D, boardZScale = 1, flatBoard = false): void {
    root.traverseVisible((object) => {
        const z = sortZ(object);
        if (z === null) return;
        // 3D: effect particles (ParticleEmitter) are drawn with the models: a hull hides those behind or under it
        if (object.userData.raiseIn3D) raiseMeshes([object], flatBoard);
        // 3D: board marks drawn through the models (userData.throughModels3D: the hex grid, terrain's hexes) come
        // after them, depth-tested - a moon sunk to the board hides them above it, and they show over its lower half
        const through = flatBoard && Boolean(object.userData.throughModels3D);
        const layer = through ? RAISED_EFFECT_LAYER : (object.userData.renderLayer as number | undefined) ?? 0;
        // userData.afterModel: a model's print over its hull (a text: modelText.ts, see-through, blended over the
        // hull under it): after every solid part whatever its height, still under the next layer (heights stay under 1e6)
        object.renderOrder = layer * LAYER_STEP + z / boardZScale + (object.userData.afterModel ? LAYER_STEP / 2 : 0);
        // 3D ship models (shipModels3D.ts) and what rises off the board with them are solid: they keep
        // (or, raised from the board, get back) their depth test
        setBoardDepthTest(object, flatBoard && !object.userData.solid3D && !through);
        if (object.userData.throughModels3D) setThroughDepthWrite(object, through);
    });
}

/**
 * Effect meshes up off the board (3D) are drawn with the models (drawOrder.ts): after them and
 * depth-tested, so a hull hides only what is behind it; additive light, they write no depth. Back on
 * the board, they go back to the board's way (and their own depthWrite).
 */
export function raiseMeshes(meshes: readonly Object3D[], raised: boolean): void {
    for (const mesh of meshes) {
        const data = mesh.userData;
        if (Boolean(data.solid3D) === raised) continue;
        const material = (mesh as Object3D & { material: { depthWrite: boolean } }).material;
        if (raised) {
            data.solid3D = true;
            data.renderLayer = RAISED_EFFECT_LAYER;
            data.depthWriteFlat = material.depthWrite;
            material.depthWrite = false;
        } else {
            delete data.solid3D;
            delete data.renderLayer;
            material.depthWrite = data.depthWriteFlat as boolean;
            delete data.depthWriteFlat;
        }
    }
}

/**
 * A board mark drawn through the models (3D) writes no depth: the marks lie within a unit of each other on the
 * flattened board, where the depth buffer cannot tell them apart - a moon's hexes over a dust cloud's flickered.
 * Each material's own depthWrite is kept in userData and put back for the 2D view.
 */
function setThroughDepthWrite(object: Object3D, through: boolean): void {
    const material = (object as Object3D & { material?: Material | Material[] }).material;
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) {
        const saved = m.userData.depthWriteBoard as boolean | undefined;
        if (through) {
            if (saved === undefined) m.userData.depthWriteBoard = m.depthWrite;
            m.depthWrite = false;
        } else if (saved !== undefined) {
            m.depthWrite = saved;
            delete m.userData.depthWriteBoard;
        }
    }
}

/**
 * The 3D view draws the flattened board without depth testing: everything lies within a unit of the
 * board plane, where the depth buffer cannot tell layers apart, so renderOrder alone decides. Each
 * material's own depthTest is kept in userData and put back for the 2D view.
 */
function setBoardDepthTest(object: Object3D, flatBoard: boolean): void {
    const material = (object as Object3D & { material?: Material | Material[] }).material;
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) {
        const saved = m.userData.depthTest2D as boolean | undefined;
        if (flatBoard) {
            if (saved === undefined) m.userData.depthTest2D = m.depthTest;
            m.depthTest = false;
        } else if (saved !== undefined) {
            m.depthTest = saved;
            delete m.userData.depthTest2D;
        }
    }
}
