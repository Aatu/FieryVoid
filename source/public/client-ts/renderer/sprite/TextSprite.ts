// Port of client/renderer/sprite/TextSprite.js (published as window.TextSprite).
// A text label drawn to a canvas texture on a plane. Standalone: not a webglSprite.
import { abstractCanvas } from '../../lib/AbstractCanvas';
import { legacyPrototype } from '../../legacyCompat';
import type { Point } from '../../types/geometry';
import type { ThreeObject } from '../../types/three';

export function createTextSprite() {

    const TEXTURE_SIZE = 256;

    class TextSprite {
        declare z: number;
        declare color: string;
        declare fontSize: string;
        declare font: string;
        declare material: ThreeObject;
        declare mesh: ThreeObject;

        constructor(text: string, color?: string, z?: number, args?: { size?: number; fontSize?: string; font?: string }) {
            const THREE = window.THREE;
            if (!args) {
                args = {};
            }

            this.z = z || 0;

            const size = args.size || TEXTURE_SIZE;

            this.color = color || "rgba(255,255,255,1)";

            this.fontSize = args.fontSize || '32px';
            this.font = args.font || 'Arial Black';

            const canvas = abstractCanvas.create(size, size);
            const context = canvas.getContext("2d")!;
            context.save();
            context.fillStyle = this.color;
            context.font = this.fontSize + " " + this.font;
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.shadowOffsetX = 0;
            context.shadowOffsetY = 0;

            context.shadowColor = "rgba(0,0,0,1)";

            context.shadowBlur = 8;
            context.fillText(text, Math.round(size / 2), Math.round(size / 2));
            context.restore();

            const geometry = new THREE.PlaneGeometry(size, size, 1, 1);

            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.needsUpdate = true;

            this.material = new THREE.MeshBasicMaterial({
                map: texture,
                transparent: true
            });

            this.mesh = new THREE.Mesh(geometry, this.material);
        }

        setScale(width: number, height: number): void {
            this.mesh.scale.set(width, height, 1);
        }

        hide(): this {
            this.mesh.visible = false;
            return this;
        }

        show(): this {
            this.mesh.visible = true;
            return this;
        }

        setOpacity(opacity: number): void {
            this.material.opacity = opacity;
        }

        setPosition(pos: Point): this {
            this.mesh.position.x = pos.x;
            this.mesh.position.y = pos.y;
            this.mesh.position.z = this.z;
            return this;
        }

        destroy(): void {
            this.mesh.material.dispose();
        }
    }

    legacyPrototype(TextSprite, ['setScale', 'hide', 'show', 'setOpacity', 'setPosition', 'destroy']);

    return TextSprite;
}
