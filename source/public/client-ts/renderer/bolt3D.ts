// 3D view: a bolt (BoltEffect) as a solid shape in space. The 2D bolt is a particle, a square turned on
// the screen, which only lines up with its flight when looked at from straight above. In 3D a bolt is
// two crossed, double-sided planes carrying the same bolt picture, both along the flight: seen from
// ahead, a +. From any side one of them shows the streak.
//
// The flight runs from the weapon's point on the shooter's model to the hit's point on the target's
// model (weaponOrigin3D.ts), or from and to the board where there is no model; a miss flies on past
// its aim, at the target's height. Timing and fading are the 2D bolt's (setUpFlight, the effect shader).
import {
    AdditiveBlending, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3,
    type Color, type Object3D, type Texture
} from 'three';
import { TextureLoader } from 'three';
import { RAISED_EFFECT_LAYER } from './drawOrder';
import type { BoardPoint } from './weaponOrigin3D';

/** The effect particles' picture atlas (ParticleEmitter.ts): 8 x 8 cells, the bolt in cell 1 of the top row. */
export const EFFECT_ATLAS = 'img/effect/effectTextures1024.png';
export const ATLAS_CELLS = 8;
export const BOLT_CELL = 1;
/** The board z effects are drawn at (ParticleEmitter's mesh z): a bolt's end without a model is there. */
export const BOARD_EFFECT_Z = 201;

let boltPicture: Texture | null = null;

/** The bolt's cell of the atlas, as a texture of its own (loaded once). */
export function boltTexture(load: (url: string) => Texture = (url) => new TextureLoader().load(url)): Texture {
    if (!boltPicture) {
        boltPicture = load(EFFECT_ATLAS);
        boltPicture.colorSpace = SRGBColorSpace;
        boltPicture.repeat.set(1 / ATLAS_CELLS, 1 / ATLAS_CELLS);
        // the top row: textures are flipped (flipY), so it is the top of v
        boltPicture.offset.set(BOLT_CELL / ATLAS_CELLS, 1 - 1 / ATLAS_CELLS);
    }
    return boltPicture;
}

const plane = new PlaneGeometry(1, 1);

/** One crossed pair: size game units square, the streak along +x (its bright head forward), ahead by `ahead`. */
function crossedPair(size: number, color: Color | { r: number; g: number; b: number }, ahead: number, texture: Texture): Mesh[] {
    return [0, Math.PI / 2].map((roll) => {
        const material = new MeshBasicMaterial({
            map: texture, color: color as Color, transparent: true, opacity: 0, side: DoubleSide,
            blending: AdditiveBlending, depthWrite: false
        });
        const mesh = new Mesh(plane, material);
        mesh.scale.set(size, size, 1);
        mesh.position.x = ahead;
        mesh.rotation.x = roll; // the second stands up: the two cross along x
        mesh.userData.solid3D = true; // drawn with the models, depth-tested (drawOrder.ts)
        mesh.userData.renderLayer = RAISED_EFFECT_LAYER;
        return mesh;
    });
}

/** The bolt's part: its size, colour and how far ahead of the head's middle (the white core of hasParticle). */
export interface BoltPart { size: number; color: Color | { r: number; g: number; b: number }; ahead?: number }

/** The direction (world: the board's z unpressed by boardZScale) a flight goes, unit length. */
export function worldDirection(from: BoardPoint, to: BoardPoint, boardZScale: number): Vector3 {
    const direction = new Vector3(to.x - from.x, to.y - from.y, (to.z - from.z) * boardZScale);
    return direction.lengthSq() > 0 ? direction.normalize() : new Vector3(1, 0, 0);
}

/**
 * A turn that points +x along direction, keeping +y level (the first plane lies flat for a level
 * flight, the second stands up). Straight up or down: +y along the board's y.
 */
export function alongDirection(direction: Vector3): Matrix4 {
    const side = new Vector3().crossVectors(new Vector3(0, 0, 1), direction);
    if (side.lengthSq() < 1e-12) side.set(0, 1, 0);
    side.normalize();
    const top = new Vector3().crossVectors(direction, side).normalize();
    return new Matrix4().makeBasis(direction, side, top);
}

/** The 2D bolt's opacity at time t (the effect shader): fades in from time, out after time + duration; gone after. */
export function boltOpacity(t: number, time: number, duration: number, fadeIn: number, fadeOut: number): number {
    if (t < time) return 0;
    const end = time + duration;
    if (t > end + fadeOut) return 0;
    let opacity = fadeIn > 0 ? Math.min(1, (t - time) / fadeIn) : 1;
    if (fadeOut > 0 && t > end) opacity *= 1 - Math.min(1, (t - end) / fadeOut);
    return opacity;
}

/** A bolt in the 3D view: its crossed planes, placed along a flight. */
export class Bolt3D {
    /** At the bolt's point (the board's frame), its z scale undoing the board's, so the turn inside is the world's. */
    readonly root = new Group();
    private readonly turn = new Group();
    readonly meshes: Mesh[];

    constructor(parts: readonly BoltPart[], texture: Texture = boltTexture()) {
        this.meshes = parts.flatMap((part) => crossedPair(part.size, part.color, part.ahead ?? 0, texture));
        this.turn.add(...this.meshes);
        this.root.add(this.turn);
        this.root.visible = false;
    }

    /** Puts the bolt at `at` (board frame) heading `direction` (world), at an opacity (0: hidden). */
    place(at: BoardPoint, direction: Vector3, boardZScale: number, opacity: number): void {
        this.root.visible = opacity > 0;
        if (!this.root.visible) return;
        this.root.position.set(at.x, at.y, at.z);
        this.root.scale.set(1, 1, 1 / boardZScale);
        this.turn.quaternion.setFromRotationMatrix(alongDirection(direction));
        for (const mesh of this.meshes) (mesh.material as MeshBasicMaterial).opacity = opacity;
    }

    addTo(parent: Object3D): void { parent.add(this.root); }

    dispose(): void {
        this.root.removeFromParent();
        for (const mesh of this.meshes) (mesh.material as MeshBasicMaterial).dispose();
    }
}

/** A flight in the board's frame: start, and where it is at the end of its duration. */
export interface Flight3D { start: BoardPoint; end: BoardPoint }

/** The point a share u (0 start, 1 end) of the way along a flight. */
export function flightPoint(flight: Flight3D, u: number): BoardPoint {
    return {
        x: flight.start.x + (flight.end.x - flight.start.x) * u,
        y: flight.start.y + (flight.end.y - flight.start.y) * u,
        z: flight.start.z + (flight.end.z - flight.start.z) * u
    };
}

/**
 * A miss's flight: from start towards aim (on the board, raised to aimZ) and on, as far over the board
 * as the 2D bolt flies (length).
 */
export function missFlight(start: BoardPoint, aim: { x: number; y: number }, aimZ: number, length: number): Flight3D {
    const level = Math.hypot(aim.x - start.x, aim.y - start.y);
    const k = level > 0 ? length / level : 0;
    return { start, end: { x: start.x + (aim.x - start.x) * k, y: start.y + (aim.y - start.y) * k, z: start.z + (aimZ - start.z) * k } };
}
