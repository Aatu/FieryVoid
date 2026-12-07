// 3D view: a laser beam (LaserEffect) as a solid shape in space, as a bolt is (bolt3D.ts). The 2D beam is
// a flat strip on the board (LineSprite), which from the side or tilted up to a model thins to a line.
// In 3D each of its layers (the coloured halo, the white core) is two crossed, double-sided planes
// along the beam, carrying the same picture: seen end on, a +; from any side, one of them shows it.
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type Color, type Object3D, type Texture } from 'three';
import { RAISED_EFFECT_LAYER } from './drawOrder';
import { alongDirection, worldDirection } from './bolt3D';
import type { BoardPoint } from './weaponOrigin3D';

/** One layer of a beam: its picture, colour, width (game units) and opacity at full. */
export interface BeamLayer { texture: Texture | null; color: Color; width: number; opacity: number }

const plane = new PlaneGeometry(1, 1);

/** A laser beam in the 3D view: per layer, a crossed pair of planes along it. */
export class Beam3D {
    /** At the beam's middle (the board's frame), its z scale undoing the board's, so the turn inside is the world's. */
    readonly root = new Group();
    private readonly turn = new Group();
    readonly meshes: Mesh[];

    constructor(readonly layers: readonly BeamLayer[]) {
        this.meshes = layers.flatMap((layer) => [0, Math.PI / 2].map((roll) => {
            const mesh = new Mesh(plane, new MeshBasicMaterial({
                map: layer.texture, color: layer.color, transparent: true, opacity: 0, side: DoubleSide,
                blending: AdditiveBlending, depthWrite: false
            }));
            mesh.rotation.x = roll; // the second stands up: the two cross along x
            mesh.userData.layer = layer;
            mesh.userData.solid3D = true; // drawn with the models, depth-tested (drawOrder.ts)
            mesh.userData.renderLayer = RAISED_EFFECT_LAYER;
            return mesh;
        }));
        this.turn.add(...this.meshes);
        this.root.add(this.turn);
        this.root.visible = false;
    }

    /** Runs the beam from start to end (board frame) at an opacity (0, or not a number: hidden). */
    place(start: BoardPoint, end: BoardPoint, boardZScale: number, opacity: number): void {
        this.root.visible = opacity > 0;
        if (!this.root.visible) return;
        this.root.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2);
        this.root.scale.set(1, 1, 1 / boardZScale);
        const length = new Vector3(end.x - start.x, end.y - start.y, (end.z - start.z) * boardZScale).length();
        this.turn.quaternion.setFromRotationMatrix(alongDirection(worldDirection(start, end, boardZScale)));
        for (const mesh of this.meshes) {
            const layer = mesh.userData.layer as BeamLayer;
            mesh.scale.set(length, layer.width, 1);
            (mesh.material as MeshBasicMaterial).opacity = layer.opacity * opacity;
        }
    }

    addTo(parent: Object3D): void { parent.add(this.root); }

    dispose(): void {
        this.root.removeFromParent();
        for (const mesh of this.meshes) (mesh.material as MeshBasicMaterial).dispose();
    }
}
