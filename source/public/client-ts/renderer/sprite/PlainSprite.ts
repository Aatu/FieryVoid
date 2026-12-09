// Port of client/renderer/sprite/PlainSprite.js (published as window.PlainSprite).
// A flat coloured plane, optionally labelled "Turn N". Like BoxSprite it inherits webglSprite's
// methods without running its constructor, so it stays a constructor function.
import { inheritLegacyConstructor, legacyPrototype } from '../../legacyCompat';
import type { ColorRepresentation, SpriteSize, ThreeObject } from '../../types/three';
import type { WebglSpriteClass } from './webglSprite';

export function createPlainSprite(webglSprite: WebglSpriteClass) {

    interface PlainSprite extends InstanceType<WebglSpriteClass> {
        addTextSprite(avail: number): void;
    }
    interface PlainSpriteConstructor {
        new (size: SpriteSize, z?: number, color?: ColorRepresentation, opacity?: number, avail?: unknown): PlainSprite;
        prototype: PlainSprite;
    }

    const PlainSprite = function PlainSprite(this: PlainSprite, size: SpriteSize, z?: number, color?: ColorRepresentation, opacity?: number, avail?: unknown) {
        this.z = z || 0;
        this.size = size;

        // Create the colored plane mesh exactly as before
        this.mesh = createPlane.call(this, size, color, opacity);

        // If avail is provided, create and add a text sprite on top
        if (typeof avail === 'number' && avail > 1) {
            this.addTextSprite(avail);
        }
    } as unknown as PlainSpriteConstructor;

    PlainSprite.prototype = Object.create(webglSprite.prototype);

    function createPlane(this: PlainSprite, size: SpriteSize, color: ColorRepresentation | undefined, opacity: number | undefined): ThreeObject {
        const THREE = window.THREE;
        const mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(size.width, size.height, 1, 1),
            new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity })
        );
        mesh.position.z = this.z;
        return mesh;
    }

    PlainSprite.prototype.addTextSprite = function (this: PlainSprite, avail: number): void {
        const THREE = window.THREE;
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        const ctx = canvas.getContext('2d')!;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("Turn " + avail, canvas.width / 2, canvas.height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        // LinearFilter never samples mipmaps; three r169+ would still build them.
        texture.generateMipmaps = false;
        texture.needsUpdate = true;

        const material = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            opacity: 0.15,
            depthTest: false,
            depthWrite: false
        });

        const sprite = new THREE.Sprite(material);

        const zoneAspect = this.size.width / this.size.height;
        const textAspect = canvas.width / canvas.height; // 2

        const maxWidth = this.size.width * 0.8;
        const maxHeight = this.size.height * 0.8;

        let scaleX: number, scaleY: number;
        if (zoneAspect > textAspect) {
            // Limit by height
            scaleY = maxHeight;
            scaleX = scaleY * textAspect;
        } else {
            // Limit by width
            scaleX = maxWidth;
            scaleY = scaleX / textAspect;
        }

        sprite.scale.set(scaleX, scaleY, 1);
        sprite.position.set(0, 0, this.z - 0.01);

        this.mesh.add(sprite);
    };

    inheritLegacyConstructor(PlainSprite);
    legacyPrototype(PlainSprite, ['addTextSprite']);

    return PlainSprite;
}
