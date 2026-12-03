// The show/hide/setPosition bodies shared by webglSprite and the standalone mesh sprites
// (LineSprite, TextSprite, BallisticLineSprite). Each class keeps its own prototype methods
// (published shape unchanged); they just call these. webglSprite's setPosition leaves z alone,
// so it doesn't use setMeshPositionWithZ.
import type { ThreeObject } from '../../types/three';

interface MeshSprite { mesh: ThreeObject }

export function hideMesh<T extends MeshSprite>(sprite: T): T {
    sprite.mesh.visible = false;
    return sprite;
}

export function showMesh<T extends MeshSprite>(sprite: T): T {
    sprite.mesh.visible = true;
    return sprite;
}

/** Puts the mesh at pos.x/pos.y and at the sprite's own z. */
export function setMeshPositionWithZ<T extends MeshSprite & { z: number }>(sprite: T, pos: { x: number; y: number }): T {
    sprite.mesh.position.x = pos.x;
    sprite.mesh.position.y = pos.y;
    sprite.mesh.position.z = sprite.z;
    return sprite;
}
