// Port of client/renderer/animationStrategy/animation/StarParticle.js (published as
// window.StarParticle). BaseParticle's twin for the (switched-off) starfield: no fades, velocity or
// acceleration; parallax and twinkle (sine) data instead.
import { legacyPrototype } from '../../../legacyCompat';
import { mathlib } from '../../../mathlib';
import type { ThreeObject } from '../../../types/three';
import { changeAttribute, changePackedAttribute, type ParticleTextures } from './BaseParticle';

export class StarParticle {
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
        this.setPosition({ x: 0, y: 0 });
        this.setColor(new window.THREE.Color(0, 0, 0));
        this.setOpacity(0.0);
        this.setSize(0.0);
        this.setSizeChange(0.0);
        this.setAngle(0.0);
        this.setAngleChange(0.0);
        this.setActivationTime(0.0);
        this.setTexture(this.texture.glow);
        this.setParallaxFactor(0.0);
        this.setSineFrequency(0.0);
        this.setSineAmplitude(1);

        return this;
    }

    setTexture(tex: number): this {
        changePackedAttribute(this.geometry, this.index, 'timeTextureData', 3, 1, tex);

        return this;
    }

    setParallaxFactor(parallaxFactor: number): this {
        changePackedAttribute(this.geometry, this.index, 'starData', 3, 0, -1.0 + parallaxFactor);
        return this;
    }

    setSineFrequency(sineFrequency: number): this {
        changePackedAttribute(this.geometry, this.index, 'starData', 3, 1, sineFrequency);
        return this;
    }

    setSineAmplitude(sineAmplitude: number): this {
        changePackedAttribute(this.geometry, this.index, 'starData', 3, 2, sineAmplitude);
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

    setPosition(pos: { x: number; y: number; z?: number }): this {
        changeAttribute(this.geometry, this.index, 'position', [pos.x, pos.y, pos.z || 0]);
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

    deactivate(): this {
        this.setInitialValues();
        return this;
    }

    setActivationTime(gameTime: number): this {
        changePackedAttribute(this.geometry, this.index, 'timeTextureData', 3, 0, gameTime);
        return this;
    }
}

StarParticle.prototype.texture = {
    gas: 0,
    bolt: 1,
    glow: 2,
    ring: 3,
    starLine: 4
};

legacyPrototype(StarParticle, [
    'texture', 'create', 'setInitialValues', 'setTexture', 'setParallaxFactor', 'setSineFrequency', 'setSineAmplitude',
    'setSize', 'setSizeChange', 'setColor', 'setOpacity', 'setPosition', 'setAngle', 'setAngleChange', 'deactivate',
    'setActivationTime'
]);
