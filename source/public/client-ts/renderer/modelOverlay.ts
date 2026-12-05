// 3D view: zoomed out, a ship model turns into its side's colour, as its 2D sprite does (the sprite
// shader's overlayColor / overlayAlpha in shaders.php: ShipIconContainer fades it in from zoom 2 to 3,
// gamedata.getShipOverlayColor picks mine / ally / enemy / team / terrain). The model takes its ship's
// sprite's values, so the two views agree at every zoom.
//
// - colour: per material. Ships of one class on different sides need different colours, so
//   ShipModels3D makes one copy of a class's materials per side colour (setOverlayColour on the copy).
// - alpha: the same for every ship (it follows the zoom), so one uniform shared by every material;
//   fighters have one of their own (they turn at a closer zoom), picked by the material's userData.fighter.
//   three uploads a material's uniforms at least once a frame, which is all a value that changes only
//   between frames needs (a per-draw change would not reach the models' MeshStandardMaterials).
import { Color, type Material } from 'three';

/** What a ship's sprite holds (webglSprite's uniforms); colours in three's linear working space. */
export interface OverlaySource {
    overlayColor?: { value: Color };
    overlayAlpha?: { value: number };
}

/** Shared by every patched ship material: how far the ships have turned to their side's colour. */
export const overlayAlpha = { value: 0 };
/**
 * The same for fighters' materials (userData.fighter): flights turn at a closer zoom than ships
 * (ShipIconContainer's FIGHTER_OVERLAY_ZOOM_SHARE).
 */
export const fighterOverlayAlpha = { value: 0 };

export const OVERLAY_DECLARATIONS = /* glsl */ `
uniform vec3 modelOverlayColor;
uniform float modelOverlayAlpha;
`;

/** As the sprite: the lit colour mixed toward the side's colour (before the output conversion). */
export const OVERLAY_APPLY = /* glsl */ `
outgoingLight = mix(outgoingLight, modelOverlayColor, modelOverlayAlpha);
`;

/** The material's own colour uniform (black until setOverlayColour). */
export function overlayColourUniform(material: Material): { value: Color } {
    return (material.userData.overlayColour ??= { value: new Color(0, 0, 0) }) as { value: Color };
}

/** The uniforms a patched material's shader gets. */
export function overlayUniformsOf(material: Material): Record<string, { value: unknown }> {
    return { modelOverlayColor: overlayColourUniform(material), modelOverlayAlpha: material.userData.fighter ? fighterOverlayAlpha : overlayAlpha };
}

/** Gives a material its side's colour. */
export function setOverlayColour(material: Material, colour: Color): void {
    overlayColourUniform(material).value.copy(colour);
}
