// Port of client/renderer/sprite/BoxSprite.js (published as window.BoxSprite).
// A hollow rectangle. Inherits webglSprite's methods but never calls its constructor (it builds
// its own mesh), exactly as the legacy file did.
import { inheritLegacyConstructor, legacyPrototype } from '../../legacyCompat';
import type { ColorRepresentation, SpriteSize, ThreeObject } from '../../types/three';
import type { WebglSpriteClass } from './webglSprite';

interface Vec3 { x: number; y: number; z: number }

export function createBoxSprite(webglSprite: WebglSpriteClass) {

    // A legacy-style constructor function: the legacy BoxSprite set up its own fields and mesh
    // WITHOUT running webglSprite's constructor, which an ES class (super() is mandatory) can't
    // express. Its prototype chain is the same as a subclass's.
    interface BoxSprite extends InstanceType<WebglSpriteClass> {
        color: ColorRepresentation | undefined;
        opacity: number;
    }
    interface BoxSpriteConstructor {
        new (size: SpriteSize, lineWidth: number, z?: number, color?: ColorRepresentation, opacity?: number): BoxSprite;
        prototype: BoxSprite;
    }

    const BoxSprite = function BoxSprite(this: BoxSprite, size: SpriteSize, lineWidth: number, z?: number, color?: ColorRepresentation, opacity?: number) {
        this.z = z || 0;
        this.mesh = null;
        this.size = { width: size.width + lineWidth, height: size.height + lineWidth };

        this.color = color;
        this.opacity = opacity as number;

        this.mesh = create.call(this, this.size, lineWidth);
    } as unknown as BoxSpriteConstructor;

    BoxSprite.prototype = Object.create(webglSprite.prototype);
    // Nothing to fix up: Object.create already gives the legacy prototype exactly, inherited
    // `constructor` included. Kept for symmetry with the class-based sprites.
    inheritLegacyConstructor(BoxSprite);
    legacyPrototype(BoxSprite, []);

    function createSide(positions: number[], indices: number[], p1: Vec3, p2: Vec3, p3: Vec3, p4: Vec3, i: number): number {
        positions.push(p1.x, p1.y, p1.z);
        positions.push(p2.x, p2.y, p2.z);
        positions.push(p3.x, p3.y, p3.z);
        positions.push(p4.x, p4.y, p4.z);

        const a = i * 4;

        indices.push(a + 2, a + 1, a);
        indices.push(a + 2, a + 3, a + 1);

        return ++i;
    }

    function create(this: BoxSprite, size: SpriteSize, lineWidth: number): ThreeObject {
        const THREE = window.THREE;
        const width = size.width;
        const height = size.height;

        const geometry = new THREE.BufferGeometry();
        const positions: number[] = [];
        const indices: number[] = [];
        let i = 0;

        i = createSide(positions, indices, new THREE.Vector3(-width / 2, height / 2, 0), new THREE.Vector3(-width / 2 + lineWidth, height / 2, 0), new THREE.Vector3(-width / 2, -height / 2, 0), new THREE.Vector3(-width / 2 + lineWidth, -height / 2, 0), i);

        i = createSide(positions, indices, new THREE.Vector3(width / 2, -height / 2, 0), new THREE.Vector3(width / 2 - lineWidth, -height / 2, 0), new THREE.Vector3(width / 2, height / 2, 0), new THREE.Vector3(width / 2 - lineWidth, height / 2, 0), i);

        i = createSide(positions, indices, new THREE.Vector3(-width / 2, -height / 2, 0), new THREE.Vector3(-width / 2, -height / 2 + lineWidth, 0), new THREE.Vector3(width / 2, -height / 2, 0), new THREE.Vector3(width / 2, -height / 2 + lineWidth, 0), i);

        i = createSide(positions, indices, new THREE.Vector3(width / 2, height / 2, 0), new THREE.Vector3(width / 2, height / 2 - lineWidth, 0), new THREE.Vector3(-width / 2, height / 2, 0), new THREE.Vector3(-width / 2, height / 2 - lineWidth, 0), i);

        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
        geometry.setIndex(indices);
        geometry.computeBoundingSphere();

        this.material = new THREE.MeshBasicMaterial({ color: this.color, transparent: true, opacity: this.opacity });

        const mesh = new THREE.Mesh(geometry, this.material);

        mesh.position.z = this.z;
        return mesh;
    }

    return BoxSprite;
}
