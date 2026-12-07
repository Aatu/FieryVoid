// 3D view: a ship's model fades as its sprite does. The replay fades a destroyed (or jumped-out)
// ship's sprite to nothing (shipFadeOut.ts, ShipIcon.setOpacity); the model takes the same opacity
// (ShipModels3D.syncHull): hidden at 0, see-through on the way.
//
// A class's ships share their materials, so a fading ship gets copies of its own for the fade
// (keeping the cavity and side-colour patches: modelCavity.ts), dropped again once it is back to full.
// The same copies give a ship a side-colour strength of its own (overlay: a hovered ship shows its
// side's colour, ShipModels3D): the shared one (modelOverlay.ts) is for every ship alike.

import type { Material, Mesh, Object3D } from 'three';
import { fighterOverlayAlpha, overlayAlpha } from './modelOverlay';

interface Faded { mesh: Mesh; material: Material | Material[] }

/** A copy of a model material that draws as it does (Material.clone leaves the shader patches behind), its side-colour strength overlay. */
function fadeCopy(material: Material, overlay: { value: number }): Material {
    const copy = material.clone();
    const patch = material.onBeforeCompile;
    copy.onBeforeCompile = (shader, renderer) => {
        patch.call(copy, shader, renderer);
        if (shader.uniforms.modelOverlayAlpha) shader.uniforms.modelOverlayAlpha = overlay;
    };
    copy.customProgramCacheKey = material.customProgramCacheKey;
    copy.userData.fadeBase = material.opacity;
    copy.transparent = true;
    return copy;
}

const materialsOf = (m: Material | Material[]): Material[] => (Array.isArray(m) ? m : [m]);

/**
 * Gives the holder's model this opacity (0..1) and, if overlay is given, that side-colour strength (0..1)
 * of its own: its own see-through copies while either applies, the shared materials once neither does.
 */
export function fadeModel(holder: Object3D, opacity: number, overlay: number | null = null): void {
    let faded = holder.userData.faded as Faded[] | undefined;
    if (opacity >= 1 && overlay === null) {
        if (!faded) return;
        for (const { mesh, material } of faded) {
            for (const copy of materialsOf(mesh.material)) copy.dispose();
            mesh.material = material;
        }
        delete holder.userData.faded;
        return;
    }
    const own = (holder.userData.overlay ??= { value: 0 }) as { value: number };
    if (!faded) {
        faded = [];
        holder.traverse((object) => {
            const mesh = object as Mesh;
            if (!mesh.isMesh) return;
            faded!.push({ mesh, material: mesh.material });
            const copy = (m: Material) => fadeCopy(m, own);
            mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material);
        });
        holder.userData.faded = faded;
    }
    own.value = overlay ?? sharedOverlay(holder);
    for (const { mesh } of faded) {
        for (const copy of materialsOf(mesh.material)) copy.opacity = (copy.userData.fadeBase as number) * Math.max(0, opacity);
    }
}

/** The shared side-colour strength the holder's model would have (its materials are fighters' or ships'). */
function sharedOverlay(holder: Object3D): number {
    let fighter = false;
    holder.traverse((object) => {
        const material = (object as Mesh).material as Material | Material[] | undefined;
        if (material && materialsOf(material).some((m) => m.userData.fighter)) fighter = true;
    });
    return (fighter ? fighterOverlayAlpha : overlayAlpha).value;
}
