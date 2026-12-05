// 3D view: a ship's model fades as its sprite does. The replay fades a destroyed (or jumped-out)
// ship's sprite to nothing (shipFadeOut.ts, ShipIcon.setOpacity); the model takes the same opacity
// (ShipModels3D.syncHull): hidden at 0, see-through on the way.
//
// A class's ships share their materials, so a fading ship gets copies of its own for the fade
// (keeping the cavity and side-colour patches: modelCavity.ts), dropped again once it is back to full.

import type { Material, Mesh, Object3D } from 'three';

interface Faded { mesh: Mesh; material: Material | Material[] }

/** A copy of a model material that draws as it does (Material.clone leaves the shader patches behind). */
function fadeCopy(material: Material): Material {
    const copy = material.clone();
    copy.onBeforeCompile = material.onBeforeCompile;
    copy.customProgramCacheKey = material.customProgramCacheKey;
    copy.userData.fadeBase = material.opacity;
    copy.transparent = true;
    return copy;
}

const materialsOf = (m: Material | Material[]): Material[] => (Array.isArray(m) ? m : [m]);

/** Gives the holder's model this opacity (0..1): its own see-through copies below 1, the shared materials back at 1. */
export function fadeModel(holder: Object3D, opacity: number): void {
    let faded = holder.userData.faded as Faded[] | undefined;
    if (opacity >= 1) {
        if (!faded) return;
        for (const { mesh, material } of faded) {
            for (const copy of materialsOf(mesh.material)) copy.dispose();
            mesh.material = material;
        }
        delete holder.userData.faded;
        return;
    }
    if (!faded) {
        faded = [];
        holder.traverse((object) => {
            const mesh = object as Mesh;
            if (!mesh.isMesh) return;
            faded!.push({ mesh, material: mesh.material });
            mesh.material = Array.isArray(mesh.material) ? mesh.material.map(fadeCopy) : fadeCopy(mesh.material);
        });
        holder.userData.faded = faded;
    }
    for (const { mesh } of faded) {
        for (const copy of materialsOf(mesh.material)) copy.opacity = (copy.userData.fadeBase as number) * Math.max(0, opacity);
    }
}
