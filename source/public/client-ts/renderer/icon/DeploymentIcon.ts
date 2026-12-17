// Port of client/renderer/icon/DeploymentIcon.js (published as window.DeploymentIcon). A deployment
// zone on the map: a coloured box with a border, optionally with stencil-cut holes (enemy zones
// inside it). BoxSprite and PlainSprite are read from window at call time.
import { legacyPrototype } from '../../legacyCompat';
import type { Point } from '../../types/geometry';
import type { SpriteSize, ThreeObject } from '../../types/three';

export interface Hole { size: SpriteSize; position: Point }

export class DeploymentIcon {
    declare z: number;
    declare mesh: ThreeObject;
    declare size: SpriteSize;
    declare color: ThreeObject;
    declare opacity: number;

    constructor(position: Point, size: SpriteSize, type: string, scene: ThreeObject, avail: unknown, holes?: Hole[]) {
        const THREE = window.THREE;
        this.z = -2;
        this.mesh = null;
        this.size = size;
        this.color = getColorByType(type);
        this.opacity = 0.5;
        if (type == "terrain") {
            this.opacity = 0.3;
        } else if (type == "ally") {
            this.opacity = 0.35;
        }

        this.mesh = new THREE.Object3D();
        this.mesh.position.x = position.x;
        this.mesh.position.y = position.y;
        this.mesh.renderDepth = 10;

        const lineWidth = 10;

        if (holes && holes.length > 0) {
            // Use Stencil Buffer to flawlessly cut holes in the mesh (ignores Earcut topology limits)
            const stencilGroup = new THREE.Group();
            this.mesh.add(stencilGroup);

            holes.forEach(function (this: DeploymentIcon, hole: Hole) {
                const hw = hole.size.width;
                const hh = hole.size.height;
                const hx = hole.position.x - position.x;
                const hy = hole.position.y - position.y;

                const enemyColor = getColorByType("enemy");

                // 1. Stencil write mask and red fill
                const holeGeom = new THREE.PlaneGeometry(hw, hh);
                const holeMat = new THREE.MeshBasicMaterial({
                    color: enemyColor,
                    transparent: true,
                    opacity: this.opacity * 0.5,
                    colorWrite: true,
                    depthWrite: false,
                    stencilWrite: true,
                    stencilRef: 1,
                    stencilFunc: THREE.AlwaysStencilFunc,
                    stencilZPass: THREE.ReplaceStencilOp
                });
                const holeMesh = new THREE.Mesh(holeGeom, holeMat);
                holeMesh.position.set(hx, hy, 0);
                holeMesh.userData.renderLayer = -1; // Render hole masks before the map (renderer/drawOrder.ts turns it into renderOrder)
                stencilGroup.add(holeMesh);
            }.bind(this));

            // 3. Draw the main map, but only where stencil == 0 (outside the holes)
            const plainGeom = new THREE.PlaneGeometry(size.width + lineWidth, size.height + lineWidth);
            const plainMat = new THREE.MeshBasicMaterial({
                color: this.color,
                transparent: true,
                opacity: this.opacity * 0.5,
                stencilWrite: true,
                stencilRef: 0,
                stencilFunc: THREE.EqualStencilFunc
            });
            const plainMesh = new THREE.Mesh(plainGeom, plainMat);
            plainMesh.position.z = this.z;
            this.mesh.add(plainMesh);

            // Apply stencil to the main border so it gets cut by holes
            const outerBorder = new window.BoxSprite(size, lineWidth, this.z, this.color, this.opacity);
            outerBorder.mesh.material.stencilWrite = true;
            outerBorder.mesh.material.stencilRef = 0;
            outerBorder.mesh.material.stencilFunc = THREE.EqualStencilFunc;
            this.mesh.add(outerBorder.mesh);

            // Draw borders around each hole, bounded by the valid area (stencil == 0)
            holes.forEach(function (this: DeploymentIcon, hole: Hole) {
                const hSize = {
                    width: hole.size.width + lineWidth,
                    height: hole.size.height + lineWidth
                };
                const enemyColor = getColorByType("enemy");
                const holeBorder = new window.BoxSprite(hSize, lineWidth, this.z, enemyColor, this.opacity);
                holeBorder.mesh.position.set(hole.position.x - position.x, hole.position.y - position.y, 0);
                holeBorder.mesh.material.stencilWrite = true;
                holeBorder.mesh.material.stencilRef = 0;
                holeBorder.mesh.material.stencilFunc = THREE.EqualStencilFunc;
                this.mesh.add(holeBorder.mesh);
            }.bind(this));
        } else {
            const borders = new window.BoxSprite(size, lineWidth, this.z, this.color, this.opacity);
            this.mesh.add(borders.mesh);

            const plain = new window.PlainSprite({ width: size.width + lineWidth, height: size.height + lineWidth }, this.z, this.color, this.opacity * 0.5, avail);
            this.mesh.add(plain.mesh);
        }

        scene.add(this.mesh);
        this.hide();
    }

    hide(): void {
        this.mesh.visible = false;
    }

    show(): void {
        this.mesh.visible = true;
    }
}

legacyPrototype(DeploymentIcon, ['hide', 'show']);

function getColorByType(type: string): ThreeObject {
    const THREE = window.THREE;
    if (type == "own") {
        return new THREE.Color(160 / 255, 250 / 255, 100 / 255).convertSRGBToLinear();
    } else if (type == "ally") {
        return new THREE.Color(100 / 255, 170 / 255, 250 / 255).convertSRGBToLinear();
    } else if (type == "terrain") {
        return new THREE.Color(255 / 255, 255 / 255, 255 / 255).convertSRGBToLinear();
    } else if (type == "mine") {
        return new THREE.Color(200 / 255, 250 / 255, 160 / 255).convertSRGBToLinear(); // Paler green
    } else {
        return new THREE.Color(250 / 255, 100 / 255, 100 / 255).convertSRGBToLinear();
    }
}
