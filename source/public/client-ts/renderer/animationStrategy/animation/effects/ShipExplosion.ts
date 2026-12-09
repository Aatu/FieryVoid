// Port of client/renderer/animationStrategy/animation/effects/ShipExplosion.js (published as
// window.ShipExplosion). A ship blowing up: a few overlapping Explosions. Not an Animation itself.
import { legacyPrototype } from '../../../../legacyCompat';
import type { ThreeObject } from '../../../../types/three';

export class ShipExplosion {
    declare time: number;
    declare position: { x: number; y: number };
    declare emitterContainer: ThreeObject;

    constructor(emitterContainer: ThreeObject, args?: { time?: number; position: { x: number; y: number } }) {
        if (!args) {
            args = {} as { position: { x: number; y: number } };
        }

        this.time = args.time || 0;
        this.position = args.position;
        this.emitterContainer = emitterContainer;

        const Explosion = window.Explosion;

        // --- Explosion particle effects ---
        new Explosion(this.emitterContainer, {
            size: 80,
            position: this.position,
            type: "gas",
            time: this.time + 2000
        });

        new Explosion(this.emitterContainer, {
            size: 200,
            position: this.position,
            type: "glow",
            time: this.time + 2000
        });

        let amount = Math.round(Math.random() * 5) + 2;

        while (amount--) {
            new Explosion(this.emitterContainer, {
                size: (Math.random() * 2 + 1) * 12,
                position: {
                    x: this.position.x + Math.random() * 30 - 15,
                    y: this.position.y + Math.random() * 30 - 15
                },
                type: ["gas", "pillar"][Math.round(Math.random() * 2)],
                time: this.time + Math.random() * 2000
            });
        }

    }

    getDuration(): number {
        return 4000;
    }
}

legacyPrototype(ShipExplosion, ['getDuration']);
