// Port of client/renderer/sprite/LineSprite.js (published as window.LineSprite).
// A straight line drawn as a scaled, rotated plane. Standalone: not a webglSprite.
import { legacyPrototype } from '../../legacyCompat';
import { hideMesh, setMeshPositionWithZ, showMesh } from './meshSprite';
import { mathlib } from '../../mathlib';
import type { Point } from '../../types/geometry';
import type { Blending, ColorRepresentation, ThreeObject } from '../../types/three';

export function createLineSprite() {

    class LineSprite {
        declare z: number;
        declare mesh: ThreeObject;
        declare start: Point;
        declare end: Point;
        declare color: ColorRepresentation | undefined;
        declare opacity: number;
        declare geometry: ThreeObject;
        declare material: ThreeObject;

        constructor(start: Point, end: Point, lineWidth: number, z?: number, color?: ColorRepresentation, opacity?: number, args?: { texture?: ThreeObject; blending?: Blending }) {
            const THREE = window.THREE;
            if (!args) {
                args = {};
            }

            this.z = z || 0;
            this.mesh = null;
            this.start = start;
            this.end = end;

            this.color = color;
            this.opacity = opacity as number;

            this.geometry = new THREE.PlaneGeometry(1, 1, 1, 1);
            this.material = new THREE.MeshBasicMaterial({
                color: this.color,
                transparent: true,
                opacity: this.opacity,
                map: args.texture || null,
                blending: args.blending || THREE.NormalBlending
            });

            this.mesh = new THREE.Mesh(this.geometry, this.material);

            this.setStartAndEnd(start, end);

            this.setLineWidth(lineWidth);
        }

        setStartAndEnd(start: Point, end: Point): void {

            const width = mathlib.distance(start, end);
            const position = mathlib.getPointBetween(start, end, 0.5, true);
            this.setPosition(position);
            this.mesh.scale.x = width;
            this.mesh.rotation.z = -mathlib.degreeToRadian(mathlib.getCompassHeadingOfPoint(start, end));
        }

        multiplyOpacity(m: number): void {
            this.material.opacity = this.opacity * m;
        }

        setLineWidth(lineWidth: number): void {
            this.mesh.scale.y = lineWidth;
        }

        hide(): this {
            return hideMesh(this);
        }

        show(): this {
            return showMesh(this);
        }

        setPosition(pos: Point): this {
            return setMeshPositionWithZ(this, pos);
        }

        destroy(): void {
            this.mesh.material.dispose();
        }

        setFacing(facing: number): void {
            this.mesh.rotation.z = mathlib.degreeToRadian(facing);
        }
    }

    legacyPrototype(LineSprite, ['setStartAndEnd', 'multiplyOpacity', 'setLineWidth', 'hide', 'show', 'setPosition', 'destroy', 'setFacing']);

    return LineSprite;
}
