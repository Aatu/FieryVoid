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

/** Larger than any z the board uses (the 2D camera clips at ±1000). */
export const LAYER_STEP = 10000;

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
        const layer = (object.userData.renderLayer as number | undefined) ?? 0;
        object.renderOrder = layer * LAYER_STEP + z / boardZScale;
        // 3D ship models (shipModels3D.ts) are solid: they keep their depth test
        if (!object.userData.solid3D) setBoardDepthTest(object, flatBoard);
    });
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
