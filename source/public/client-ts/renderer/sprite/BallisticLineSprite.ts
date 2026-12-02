// Port of client/renderer/sprite/BallisticLineSprite.js (published as window.BallisticLineSprite).
// A ballistic's path, drawn as a row of arrows. Standalone: not a webglSprite.
import { legacyPrototype } from '../../legacyCompat';
import { mathlib } from '../../mathlib';
import type { BufferGeometry, ColorRepresentation, LineBasicMaterial, Mesh, MeshBasicMaterial, ThreeObject } from '../../types/three';

interface LinePoint { x: number; y: number; z?: number }

export function createBallisticLineSprite() {

    class BallisticLineSprite {
        declare z: number;
        declare mesh: ThreeObject;
        declare start: LinePoint;
        declare end: LinePoint;
        declare width: number;
        declare color: ColorRepresentation | undefined;
        declare opacity: number;
        declare arrowCount: number;
        declare arrowSpacing: number;

        constructor(start: LinePoint, end: LinePoint, lineWidth: number, z?: number, color?: ColorRepresentation, opacity?: number, args?: object) {
            const THREE = window.THREE;
            if (!args) {
                args = {};
            }

            this.z = z || 3;
            this.mesh = new THREE.Object3D(); // Use Object3D to group arrows
            this.start = start;
            this.end = end;
            this.width = lineWidth;

            this.color = color;
            this.opacity = opacity as number;

            // Check for zero-length line
            if (start.x === end.x && start.y === end.y && start.z === end.z) {
                this.arrowCount = 0; // No arrows to create
                return;
            }

            this.arrowCount = 8; // Number of arrows in the series (adjustable)
            this.arrowSpacing = mathlib.distance(start, end) / this.arrowCount; // Space between arrows

            // Create the series of arrows
            for (let i = 0; i < this.arrowCount; i++) {
                const arrow = this.createArrow(start, end, i);
                if (arrow) {
                    this.mesh.add(arrow); // Add the arrow to the group
                }
            }

            this.setLineWidth(lineWidth);
        }

        // Create an individual arrow at a specific position along the line
        createArrow(start: LinePoint, end: LinePoint, index: number): ThreeObject {
            const THREE = window.THREE;
            // Calculate the position of the arrow
            const position = mathlib.getPointBetween(start, end, index / this.arrowCount, true);

            // Create an ArrowHelper for the arrow
            const arrow = new THREE.ArrowHelper(
                new THREE.Vector3(end.x - start.x, end.y - start.y, 0).normalize(), // Direction vector
                new THREE.Vector3(position.x, position.y, this.z), // Arrow position (z depends on this.z)
                this.arrowSpacing, // Length of the arrow
                this.color, // Arrow color
                this.width * 2, // Head length (adjustable for visual impact)
                this.width * 1.8 // Head width (adjustable for visual impact)
            );

            // Modify the arrow material's opacity
            (arrow.line.material as LineBasicMaterial).transparent = true; // TYPE-ODDITY: ArrowHelper's line and cone (children[1], also arrow.cone) are typed with three's generic material
            (arrow.line.material as LineBasicMaterial).opacity = this.opacity;
            (arrow.children[1] as Mesh<BufferGeometry, MeshBasicMaterial>).material.transparent = true;     //Cause issues with other render if I try to make arrows transparent
            (arrow.children[1] as Mesh<BufferGeometry, MeshBasicMaterial>).material.opacity = this.opacity;

            return arrow;
        }

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        setLineWidth(lineWidth: number): void {
            // Optionally, you can scale the arrows here if needed
        }

        hide(): this {
            this.mesh.visible = false;
            return this;
        }

        show(): this {
            this.mesh.visible = true;
            return this;
        }

        setPosition(pos: { x: number; y: number }): this {
            this.mesh.position.x = pos.x;
            this.mesh.position.y = pos.y;
            this.mesh.position.z = this.z;
            return this;
        }

        destroy(): void {
            // Dispose of each arrow's material
            this.mesh.children.forEach((arrow: ThreeObject) => {
                // Check if the arrow has a line (which is the actual 3D object rendered)
                if (arrow.line && arrow.line.material) {
                    arrow.line.material.dispose(); // Dispose the material of the line
                }
            });
        }
    }

    legacyPrototype(BallisticLineSprite, ['createArrow', 'setLineWidth', 'hide', 'show', 'setPosition', 'destroy']);

    return BallisticLineSprite;
}
