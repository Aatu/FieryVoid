// Port of client/renderer/animationStrategy/animation/effects/ImpactSparksEffect.js (published as
// window.ImpactSparksEffect). A short burst of sparks at an impact point, in its own small particle
// pool. Not an Animation. ParticleEmitterContainer and BaseParticle are read from window at call
// time.
import { scatterIn3D } from '../../../particleStreaks3D';
import { legacyPrototype } from '../../../../legacyCompat';
import { mathlib } from '../../../../mathlib';
import type { ThreeObject } from '../../../../types/three';

export class ImpactSparksEffect {
    declare position: { x: number; y: number };
    declare time: number;
    declare color: ThreeObject;
    declare emitterContainer: ThreeObject;

    constructor(scene: ThreeObject, args?: { position?: { x: number; y: number }; time?: number; color?: ThreeObject }) {
        args = args || {};
        this.position = args.position || { x: 0, y: 0 };
        this.time = args.time || 0;
        this.color = args.color || new window.THREE.Color(1, 1, 1);
        this.emitterContainer = new window.ParticleEmitterContainer(scene, 30);
        this.spawnSparks();
    }

    spawnSparks(): void {
        const scale = 1.0; //Maybe change
        const sparkColor = new window.THREE.Color(
            Math.min(1, this.color.r * scale),
            Math.min(1, this.color.g * scale),
            Math.min(1, this.color.b * scale)
        );

        let amount = Math.floor(Math.random() * 8) + 8; // 8-15 particles
        const t = this.time;

        while (amount--) {
            const particle = this.emitterContainer.getParticle(this);
            const angle = Math.random() * 360;
            const speed = Math.random() * 0.045 + 0.045;  // ~0.045-0.09 game units/ms
            const velocity = mathlib.getPointInDirection(speed, -angle, 0, 0, true);
            const size = Math.random() * 10 + 10;          // 10-20
            const fadeOutDelay = Math.random() * 100;       // stagger fade start
            const duration = Math.random() * 150 + 250;    // 250-400ms

            particle
                .setSize(size)
                .setOpacity(Math.random() * 0.4 + 0.6)
                .setFadeIn(t, 20)
                .setFadeOut(t + fadeOutDelay, duration)
                .setColor(sparkColor)
                .setPosition({ x: this.position.x, y: this.position.y })
                .setVelocity(velocity)
                .setAngle(angle)
                .setTexture(window.BaseParticle.prototype.texture.bolt)
                .setActivationTime(t);
            scatterIn3D(particle); // 3D: flies off at a random tilt (particleStreaks3D.ts)
        }
    }

    render(now: number, total: number, last: number, delta: number, zoom: unknown, back: unknown, paused: unknown): void {
        this.emitterContainer.render(now, total, last, delta, zoom, back, paused);
    }

    cleanUp(): void {
        this.emitterContainer.cleanUp();
    }
}

legacyPrototype(ImpactSparksEffect, ['spawnSparks', 'render', 'cleanUp']);
