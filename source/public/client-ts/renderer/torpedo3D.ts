// 3D view: a torpedo's glowing ball (TorpedoEffect: projectile.ts createGlowParticles) in space. The 2D
// ball is point particles - glows, and bolt pictures spinning round it - and in 3D the bolt pictures
// became streaks lying on the board (particleStreaks3D.ts). Here each particle is a sprite instead:
// it faces the camera from any angle, so the ball looks the same from every side, the bolt pictures
// spinning in it as in 2D. It flies as a bolt does (bolt3DFlight.ts): from the weapon to the hit on the
// target's model, or past its aim at the target's height.
import { AdditiveBlending, Group, SRGBColorSpace, Sprite, SpriteMaterial, TextureLoader, Vector3, type Color, type Object3D, type Texture } from 'three';
import { ATLAS_CELLS, EFFECT_ATLAS } from './bolt3D';
import { RAISED_EFFECT_LAYER } from './drawOrder';
import type { BoardPoint } from './weaponOrigin3D';

/** One particle of the ball: its size (game units), opacity, picture (an atlas cell of the top row), turn (radians) and spin (radians per ms). */
export interface GlowPart { size: number; opacity: number; cell: number; angle: number; spin: number; color: Color | { r: number; g: number; b: number } }

const cellPictures = new Map<number, Texture>();
/** An atlas cell of the top row as a texture of its own (loaded once). */
function cellTexture(cell: number): Texture {
    let picture = cellPictures.get(cell);
    if (!picture) {
        picture = new TextureLoader().load(EFFECT_ATLAS);
        picture.colorSpace = SRGBColorSpace;
        picture.repeat.set(1 / ATLAS_CELLS, 1 / ATLAS_CELLS);
        picture.offset.set(cell / ATLAS_CELLS, 1 - 1 / ATLAS_CELLS);
        cellPictures.set(cell, picture);
    }
    return picture;
}

/** A torpedo's ball in the 3D view: one camera-facing sprite per particle, spinning as the 2D ones do. */
export class Torpedo3D {
    /** At the ball's point (the board's frame), its z scale undoing the board's. */
    readonly root = new Group();
    private readonly sprites: { sprite: Sprite; part: GlowPart }[];

    /** time: when the ball sets off (its spin counts from then). */
    constructor(parts: readonly GlowPart[], private readonly time: number) {
        this.sprites = parts.map((part) => {
            const material = new SpriteMaterial({
                map: cellTexture(part.cell), color: part.color as Color, transparent: true, opacity: 0,
                blending: AdditiveBlending, depthWrite: false
            });
            const sprite = new Sprite(material);
            sprite.scale.set(part.size, part.size, 1);
            sprite.userData.solid3D = true; // drawn with the models, depth-tested (drawOrder.ts)
            sprite.userData.renderLayer = RAISED_EFFECT_LAYER;
            return { sprite, part };
        });
        this.root.add(...this.sprites.map(({ sprite }) => sprite));
        this.root.visible = false;
    }

    /** Spins the bolt pictures to a time (ms), as the 2D shader turns them (angle + spin x elapsed). */
    spin(total: number): void {
        const elapsed = Math.max(0, total - this.time);
        for (const { sprite, part } of this.sprites) sprite.material.rotation = part.angle + part.spin * elapsed;
    }

    /** Puts the ball at `at` (board frame) at an opacity (0: hidden); the direction does not matter to a ball. */
    place(at: BoardPoint, _direction: Vector3, boardZScale: number, opacity: number): void {
        this.root.visible = opacity > 0;
        if (!this.root.visible) return;
        this.root.position.set(at.x, at.y, at.z);
        this.root.scale.set(1, 1, 1 / boardZScale);
        for (const { sprite, part } of this.sprites) sprite.material.opacity = part.opacity * opacity;
    }

    addTo(parent: Object3D): void { parent.add(this.root); }

    dispose(): void {
        this.root.removeFromParent();
        for (const { sprite } of this.sprites) sprite.material.dispose();
    }
}
