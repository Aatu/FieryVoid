// 3D view: a text label (TextSprite) that faces the player and floats over the game, not flat on
// the board under the ships - SystemDestroyedEffect's "FORWARD STRUCTURE" and the like.
//
// The board's scene is pressed flat (scene.scale.z), which would squash a plane turned up towards the
// camera. So in 3D the text's mesh moves into a holder that undoes the pressing; there it takes the
// camera's turn (facing it, upright with the screen), stands TEXT_HEIGHT_3D over the board at its
// point, and rises along the screen's up. OVERLAY_LAYER draws it after everything, without depth
// testing (drawOrder.ts), so nothing hides it. Back in 2D the mesh returns to where it was, flat.
import { Group, Quaternion, Vector3, type Object3D } from 'three';
import { OVERLAY_LAYER } from './drawOrder';

/** How high over the board a text floats in 3D (world units, unpressed): over the ship models. */
export const TEXT_HEIGHT_3D = 40;

/** What this reads of window.webglScene. */
export interface TextScene {
    view3D?: unknown;
    scene?: Object3D;
    rig3D?: { camera: Object3D };
}

const holders = new WeakMap<Object3D, Group>();

/**
 * In 3D, places the text's mesh facing the camera over `at` (board x, y), risen `rise` game units up
 * the screen, and returns true; otherwise puts it back flat (the caller places it the 2D way) and
 * returns false.
 */
export function placeText3D(mesh: Object3D, at: { x: number; y: number }, rise: number, page: TextScene | undefined): boolean {
    const scene = page?.scene;
    const camera = page?.rig3D?.camera;
    if (page?.view3D !== true || !scene || !camera) {
        flatten(mesh);
        return false;
    }
    let holder = holders.get(mesh);
    if (!holder) {
        holder = new Group();
        holders.set(mesh, holder);
    }
    if (mesh.parent !== holder) {
        (mesh.parent ?? scene).add(holder);
        holder.add(mesh);
    }
    const zScale = scene.scale.z;
    holder.scale.set(1, 1, 1 / zScale);
    const turn = camera.getWorldQuaternion(new Quaternion());
    const up = new Vector3(0, 1, 0).applyQuaternion(turn).multiplyScalar(rise);
    holder.position.set(at.x + up.x, at.y + up.y, (TEXT_HEIGHT_3D + up.z) / zScale);
    mesh.position.set(0, 0, 0);
    mesh.quaternion.copy(turn);
    mesh.userData.renderLayer = OVERLAY_LAYER;
    return true;
}

/** Back on the board: the mesh where its holder was, unturned, in the board's own order. */
function flatten(mesh: Object3D): void {
    const holder = holders.get(mesh);
    if (!holder) return;
    holders.delete(mesh);
    holder.parent?.add(mesh);
    holder.removeFromParent();
    mesh.quaternion.identity();
    delete mesh.userData.renderLayer;
}

/** The text's end: its holder goes with it (the caller removes the mesh). */
export function releaseText3D(mesh: Object3D): void {
    const holder = holders.get(mesh);
    if (!holder) return;
    holders.delete(mesh);
    mesh.removeFromParent();
    holder.removeFromParent();
}
