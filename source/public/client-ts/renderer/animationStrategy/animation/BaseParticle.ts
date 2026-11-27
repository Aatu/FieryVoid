// Port of client/renderer/animationStrategy/animation/BaseParticle.js (published as
// window.BaseParticle). A cursor over one particle's slots in an emitter's packed attributes:
// create(index) points it at a particle, and the setters write that particle's values.
import { legacyPrototype } from '../../../legacyCompat';
import { mathlib } from '../../../mathlib';
import type { ThreeObject } from '../../../types/three';

export interface ParticleTextures { gas: number; bolt: number; glow: number; ring: number; starLine: number }

export class BaseParticle {
    declare material: ThreeObject;
    declare geometry: ThreeObject;
    declare index: number;
    /** Texture atlas slots, on the prototype as in the legacy file. */
    declare texture: ParticleTextures;

    constructor(material: ThreeObject, geometry: ThreeObject) {
        this.material = material;
        this.geometry = geometry;
        this.index = 0;
    }

    create(index: number): this {
        this.index = index;
        return this;
    }

    setInitialValues(): this {
        const THREE = window.THREE;
        this.setPosition({ x: 0, y: 0 });
        this.setColor(new THREE.Color(0, 0, 0));
        this.setOpacity(0.0);
        this.setFadeIn(0.0, 0.0);
        this.setFadeOut(0.0, 0.0);
        this.setSize(0.0);
        this.setSizeChange(0.0);
        this.setAngle(0.0);
        this.setAngleChange(0.0);
        this.setActivationTime(0.0);
        this.setVelocity(new THREE.Vector3(0, 0, 0));
        this.setAcceleration(new THREE.Vector3(0, 0, 0));
        this.setTexture(this.texture.glow);

        return this;
    }

    setTexture(tex: number): this {
        changePackedAttribute(this.geometry, this.index, 'timeTextureData', 3, 1, tex);
        return this;
    }

    setSize(size: number): this {
        changePackedAttribute(this.geometry, this.index, 'sizeAngleData', 4, 0, size);
        return this;
    }

    setSizeChange(size: number): this {
        changePackedAttribute(this.geometry, this.index, 'sizeAngleData', 4, 1, size);
        return this;
    }

    setColor(color: { r: number; g: number; b: number }): this {
        changeAttribute(this.geometry, this.index, 'color', [color.r, color.g, color.b]);
        return this;
    }

    setOpacity(opacity: number): this {
        changePackedAttribute(this.geometry, this.index, 'timeTextureData', 3, 2, opacity);
        return this;
    }

    // The legacy file meant to default `speed` to 1000, but its test
    // (`!(typeof speed) === "undefined"`) is always false, so it never did. Ported as it behaves.
    setFadeIn(time: number, speed?: number): this {
        changePackedAttribute(this.geometry, this.index, 'fadeData', 4, 0, time);
        changePackedAttribute(this.geometry, this.index, 'fadeData', 4, 1, speed);
        return this;
    }

    // Same never-applied default as setFadeIn.
    setFadeOut(time: number, speed?: number): this {
        changePackedAttribute(this.geometry, this.index, 'fadeData', 4, 2, time);
        changePackedAttribute(this.geometry, this.index, 'fadeData', 4, 3, speed);
        return this;
    }

    setPosition(pos: { x: number; y: number }): this {
        changeAttribute(this.geometry, this.index, 'position', [pos.x, pos.y, 0]);
        return this;
    }

    setAngle(angle: number): this {
        changePackedAttribute(this.geometry, this.index, 'sizeAngleData', 4, 2, mathlib.degreeToRadian(angle));
        return this;
    }

    setAngleChange(angle: number): this {
        changePackedAttribute(this.geometry, this.index, 'sizeAngleData', 4, 3, mathlib.degreeToRadian(angle));
        return this;
    }

    setVelocity(velocity: { x: number; y: number }): this {
        changeAttribute(this.geometry, this.index, 'velocity', [velocity.x, velocity.y, 0]);
        return this;
    }

    setAcceleration(acceleration: { x: number; y: number }): this {
        changeAttribute(this.geometry, this.index, 'acceleration', [acceleration.x, acceleration.y, 0]);
        return this;
    }

    deactivate(): this {
        this.setInitialValues();
        return this;
    }

    setActivationTime(gameTime: number): this {
        changePackedAttribute(this.geometry, this.index, 'timeTextureData', 3, 0, gameTime);
        return this;
    }
}

BaseParticle.prototype.texture = {
    gas: 0,
    bolt: 1,
    glow: 2,
    ring: 3,
    starLine: 4
};

legacyPrototype(BaseParticle, [
    'texture', 'create', 'setInitialValues', 'setTexture', 'setSize', 'setSizeChange', 'setColor', 'setOpacity',
    'setFadeIn', 'setFadeOut', 'setPosition', 'setAngle', 'setAngleChange', 'setVelocity', 'setAcceleration',
    'deactivate', 'setActivationTime'
]);

/** Write a whole per-particle value (e.g. the 3 position floats) into an attribute array. */
export function changeAttribute(geometry: ThreeObject, index: number, key: string, values: number[]): void {
    values = ([] as number[]).concat(values);

    const target = geometry.attributes[key].array;

    values.forEach(function (value, i) {
        target[index * values.length + i] = value;
    });

    geometry.attributes[key].needsUpdate = true;
}

/** Write one component of a packed per-particle value. */
export function changePackedAttribute(geometry: ThreeObject, index: number, key: string, componentCount: number, offset: number, value: unknown): void {
    const target = geometry.attributes[key].array;
    target[index * componentCount + offset] = value;
    geometry.attributes[key].needsUpdate = true;
}
