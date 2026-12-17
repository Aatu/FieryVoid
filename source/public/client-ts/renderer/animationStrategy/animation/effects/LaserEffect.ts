// Port of client/renderer/animationStrategy/animation/effects/LaserEffect.js (published as
// window.LaserEffect). A pulsing laser beam (two LineSprite layers plus round end caps), with an
// impact explosion and a sound that fades out with the beam. ShipIcon, LineSprite,
// ParticleEmitterContainer, Explosion, gamedata and applyReplayPlaybackRate are read from window
// at call time, like the legacy bare globals.
import { inheritLegacyConstructor, legacyPrototype } from '../../../../legacyCompat';
import { mathlib } from '../../../../mathlib';
import type { Point } from '../../../../types/geometry';
import type { ThreeObject } from '../../../../types/three';
import type { DestroyedName } from './SystemDestroyedEffect';
import type { AnimationConstructor } from '../Animation';
import type { Weapon } from '../../../../model/shipSystem';
import type { ShipIcon } from '../../../icon/ShipIcon';
import { ModelImpact, emitterMeshes, raiseMeshes, systemOrigin3D, type BoardPoint } from '../../../weaponOrigin3D';
import type { LineEnd } from '../../../sprite/LineSprite';
import { Beam3D } from '../../../beam3D';
import type { Object3D } from 'three';

/** 3D: a missing beam reaches this many times as far as its target (the 2D one: about 2.5 times). */
export const MISS_BEAM_REACH = 10;
/** A miss's aim (where the target was) and the target's icon: in 3D its beam goes on at the target's height. */
const missAims = new WeakMap<object, { aim: Point; targetIcon: unknown }>();
/** 3D view: each laser's model points as last found: its weapon's, its hit's, its miss's aim (getStartAndEnd). */
const keptEnds = new WeakMap<object, { start?: BoardPoint; impact?: BoardPoint; aim?: BoardPoint }>();
/** 3D view: each laser's crossed-plane beam (placeBeam3D). */
const beams = new WeakMap<object, Beam3D>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type LineSprite = InstanceType<Window['LineSprite']>;

/** LaserEffect's options (AllWeaponFireAgainstShipAnimation.buildAnimation passes them). */
interface LaserArgs {
    time?: number;
    duration?: number;
    hit?: boolean;
    color?: ThreeObject;
    damage?: number;
    size?: number;
    soundVolume?: number;
    damagedNames?: DestroyedName[];
    critNames?: DestroyedName[];
    systemDestroyedEffect?: InstanceType<Window['SystemDestroyedEffect']>;
    /** 3D: the target's icon, whose model a hit lands on (ModelImpact). */
    targetIcon?: unknown;
    /** 3D: the systems the shot damaged, structure left out; a hit lands on one with a position, else anywhere on the hull. */
    hitSystems?: readonly (number | string)[];
}

export function createLaserEffect(Animation: AnimationConstructor) {

    class LaserEffect extends Animation {
        declare static cachedTexture: ThreeObject;
        declare static cachedCapTexture: ThreeObject;
        declare static cachedAudio: HTMLAudioElement | undefined;

        declare time: number;
        declare duration: number;
        declare hit: boolean;
        declare color: ThreeObject;
        declare shooter: ShipIcon;
        declare startOffset: Point;
        declare weapon: Weapon;
        declare weaponOrigin: Point;
        declare damage: number;
        declare size: number;
        declare target: Point; // the only caller passes a point; legacy still tests `instanceof ShipIcon` (render, getStartAndEnd)
        declare scene: ThreeObject;
        declare fadeInSpeed: number;
        declare fadeOutSpeed: number;
        declare pulsatingFactor: number;
        declare offsetVelocity: Point;
        declare lasers: LineSprite[];
        declare startCaps: ThreeObject[];
        declare endCaps: ThreeObject[];
        declare particleEmitter: InstanceType<Window['ParticleEmitterContainer']>;
        declare playedSound: boolean;
        /** 3D: which ends are up off the board (1 start, 2 end; setRaised). */
        declare raised: number;
        /** 3D: where a hit lands on the target's model. */
        declare impact: ModelImpact;
        /** 3D: the hit's point on the target's model as last drawn (board frame), or null. */
        declare impactAt: BoardPoint | null;
        declare soundVolume: number;
        declare laserSound: HTMLAudioElement | null | undefined;

        constructor(weapon: Weapon, weaponOrigin: Point, shooter: ShipIcon, target: Point, scene: ThreeObject, args?: LaserArgs) {
            super();
            const THREE = window.THREE;

            args = args || {};

            this.time = args.time || 0;
            this.duration = args.duration || 2000;
            this.hit = args.hit || false;
            this.color = args.color || new THREE.Color(0, 0, 0);
            this.shooter = shooter;
            this.startOffset = {
                x: Math.random() * 8 - 4,
                y: Math.random() * 8 - 4
            };
            this.weapon = weapon;
            this.weaponOrigin = weaponOrigin;
            this.damage = args.damage || 0;
            this.size = args.size || 10;
            this.target = target;
            // only set when there is one: the comparison tests read the effect's own fields
            if (this.hit && args.targetIcon) this.impact = new ModelImpact(args.targetIcon, args.hitSystems ?? []);

            if (!this.hit) {
                const targetPos = this.target instanceof window.ShipIcon ? this.target.getPosition() : this.target;
                this.target = mathlib.getPointBetween(this.weaponOrigin, targetPos, Math.random() * 0.1 + 2.5);
                missAims.set(this, { aim: { x: targetPos.x, y: targetPos.y }, targetIcon: args.targetIcon });
            }

            this.scene = scene;
            this.fadeInSpeed = Math.random() * 250;
            this.fadeOutSpeed = Math.random() * 500 + 500;
            this.pulsatingFactor = Math.random() * 100 + 100;

            const offsetVelocityFactor = this.hit ? 1 : 3;
            this.offsetVelocity = {
                x: Math.random() * 0.01 * offsetVelocityFactor - 0.005 * offsetVelocityFactor,
                y: Math.random() * 0.01 * offsetVelocityFactor - 0.005 * offsetVelocityFactor
            };

            // Cache laser texture once per session (previously re-loaded per shot).
            if (!LaserEffect.cachedTexture) {
                LaserEffect.cachedTexture = new THREE.TextureLoader().load("img/effect/laser19.png");
                LaserEffect.cachedTexture.colorSpace = THREE.SRGBColorSpace;
            }

            const haloIntensity = 1.0;
            const coreIntensity = 1.0;
            const haloOpacity = 1.0;
            const coreOpacity = 0.5; //Maybe change to 0.1

            // --- Laser meshes ---
            // Thin beam body; round end-caps are added separately so the beam has
            // a stadium/capsule silhouette rather than a long oblong rectangle.
            const beamWidth = Math.max(2, Math.ceil(this.size * 0.15));
            const haloWidth = Math.max(3, Math.ceil(this.size * 0.1));
            this.lasers = [
                createLaser.call(this, this.color, haloOpacity, haloWidth, haloIntensity),
                createLaser.call(this, new THREE.Color(1, 1, 1), coreOpacity, beamWidth, coreIntensity)
            ];

            this.lasers.forEach(laser => {
                laser.multiplyOpacity(0);
                this.scene.add(laser.mesh);
            });

            // --- Round end-caps (one per layer, per end) ---
            this.startCaps = [
                createCap(this.color, haloOpacity, haloWidth, haloIntensity),
                createCap(new THREE.Color(1, 1, 1), coreOpacity, beamWidth, coreIntensity)
            ];
            this.endCaps = [
                createCap(this.color, haloOpacity, haloWidth, haloIntensity),
                createCap(new THREE.Color(1, 1, 1), coreOpacity, beamWidth, coreIntensity)
            ];
            this.startCaps.forEach(cap => this.scene.add(cap));
            this.endCaps.forEach(cap => this.scene.add(cap));

            // --- Particle emitter ---
            this.particleEmitter = new window.ParticleEmitterContainer(scene, 200);

            if (this.hit) {
                new window.Explosion(this.particleEmitter, {
                    size: 22,
                    position: { x: 0, y: 0 },
                    type: "glow",
                    color: args.color,
                    time: this.time,
                    duration: this.duration
                });

                let amount = this.damage;
                while (amount--) {
                    new window.Explosion(this.particleEmitter, {
                        size: 22,
                        position: { x: 0, y: 0 },
                        type: ["gas", "pillar"][Math.round(Math.random())],
                        time: this.time + Math.random() * this.duration
                    });
                }
            }

            if (args.systemDestroyedEffect) {
                args.systemDestroyedEffect.add(this.target, args.damagedNames, this.time + Math.random() * this.duration);
                args.systemDestroyedEffect.add(this.target, args.critNames, this.time + Math.random() * this.duration, 'crit');
            }

            // --- Cached laser sound setup ---
            if (!LaserEffect.cachedAudio) {
                LaserEffect.cachedAudio = new Audio("client/renderer/animationStrategy/animation/sound/LaserAudio1.mp3");
                LaserEffect.cachedAudio.volume = 0.1;
                LaserEffect.cachedAudio.preload = "auto";
            }

            this.playedSound = false; // flag so we only play once
            this.soundVolume = args.soundVolume !== undefined ? args.soundVolume : LaserEffect.cachedAudio.volume;
        }

        override cleanUp(): void {
            this.lasers.forEach(laser => this.scene.remove(laser.mesh));
            this.startCaps.forEach(cap => this.scene.remove(cap));
            this.endCaps.forEach(cap => this.scene.remove(cap));
            this.particleEmitter.cleanUp();
            beams.get(this)?.dispose();
            beams.delete(this);
        }

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        override render(now: number, total: number, last: number, delta: number, zoom: unknown, _back: unknown, _paused: unknown): void {
            const t = total as number;
            this.particleEmitter.render(now, total, last, delta, zoom);

            // --- Play sound exactly when the laser starts ---
            if (window.gamedata.playAudio && !this.playedSound && t >= this.time && !document.hidden) {
                try {
                    this.laserSound = LaserEffect.cachedAudio!.cloneNode(true) as HTMLAudioElement;
                    this.laserSound.volume = this.soundVolume;
                    this.laserSound.currentTime = 0;
                    window.applyReplayPlaybackRate(this.laserSound);
                    this.laserSound.play().catch(() => { });
                    this.playedSound = true;
                } catch (e) {
                    console.warn("Laser sound playback failed:", e);
                }
            }

            // --- Stop sound with fade-out when the laser visual finishes ---
            if (this.laserSound && t > this.time + this.duration + this.fadeOutSpeed) {
                const sound = this.laserSound;
                this.laserSound = null;

                const fadeDuration = 300; // milliseconds
                const fadeSteps = 10;
                const fadeStep = sound.volume / fadeSteps;
                const fadeInterval = fadeDuration / fadeSteps;

                let currentStep = 0;
                const fadeOutTimer = setInterval(() => {
                    if (currentStep++ >= fadeSteps) {
                        clearInterval(fadeOutTimer);
                        sound.pause();
                        sound.currentTime = 0;
                    } else {
                        sound.volume = Math.max(0, sound.volume - fadeStep);
                    }
                }, fadeInterval);
            }

            let opacity: number | undefined;
            let fadeoutFactor = 0;

            if (t < this.time + this.fadeInSpeed) {
                opacity = (t - this.time) / this.fadeInSpeed;
            } else if (t < this.time + this.duration) {
                opacity = 1;
            } else if (t < this.time + this.duration + this.fadeOutSpeed) {
                fadeoutFactor = (t - (this.time + this.duration)) / this.fadeOutSpeed;
                opacity = 1 - fadeoutFactor;
            }

            const pulseFrequency = this.pulsatingFactor - this.pulsatingFactor * 0.9 * fadeoutFactor;
            const pulseIntensity = 0.001 * (10 * fadeoutFactor + 1);
            const pulse = 1 - (t % pulseFrequency) * pulseIntensity;

            // Past the fade-out, opacity is still undefined here, so this is NaN - as in the legacy code.
            opacity = (opacity as number) * pulse;

            const elapsedTime = t - this.time;
            const startAndEnd = getStartAndEnd.call(this, {
                x: this.offsetVelocity.x * elapsedTime,
                y: this.offsetVelocity.y * elapsedTime
            }, t >= this.time);

            this.particleEmitter.setPosition(startAndEnd.end);
            setRaised(this, startAndEnd.start.z !== undefined, startAndEnd.end.z !== undefined);
            if (this.impact) this.impactAt = startAndEnd.end.z !== undefined ? startAndEnd.end as BoardPoint : null;

            this.lasers.forEach(laser => {
                laser.multiplyOpacity(opacity);
                laser.setStartAndEnd(startAndEnd.start, startAndEnd.end);
            });
            placeBeam3D(this, startAndEnd.start, startAndEnd.end, opacity);

            this.startCaps.forEach(cap => {
                cap.position.x = startAndEnd.start.x;
                cap.position.y = startAndEnd.start.y;
                if (startAndEnd.start.z !== undefined) cap.position.z = startAndEnd.start.z;
                else if (cap.position.z !== 201) cap.position.z = 201; // back from a 3D start
                cap.material.opacity = cap.userData.baseOpacity * (opacity as number);
            });
            // 3D: a miss has no glow where it ends (far off, it hit nothing)
            const endGlow = !(missAims.has(this) && startAndEnd.end.z !== undefined);
            this.endCaps.forEach(cap => {
                cap.visible = endGlow;
                cap.position.x = startAndEnd.end.x;
                cap.position.y = startAndEnd.end.y;
                if (startAndEnd.end.z !== undefined) cap.position.z = startAndEnd.end.z;
                else if (cap.position.z !== 201) cap.position.z = 201; // back from a 3D end
                cap.material.opacity = cap.userData.baseOpacity * (opacity as number);
            });
        }

        getDuration(): number {
            return this.duration + this.fadeOutSpeed;
        }
    }

    inheritLegacyConstructor(LaserEffect);
    legacyPrototype(LaserEffect, ['cleanUp', 'render', 'getDuration']);

    /**
     * 3D: what rises off the board is drawn with the models (raiseMeshes): the beam if either end is
     * up, the start caps with the start, the end caps and the impact's explosion with the end. On the
     * board's own layer, drawn before the models and without a depth test, the hull painted over it.
     * Back to the board's way when flat.
     */
    function setRaised(effect: LaserEffect, start: boolean, end: boolean): void {
        const state = (start ? 1 : 0) + (end ? 2 : 0);
        if ((effect.raised ?? 0) === state) return;
        effect.raised = state;
        raiseMeshes(effect.lasers.map((laser) => laser.mesh), state !== 0);
        raiseMeshes(effect.startCaps, start);
        raiseMeshes([...effect.endCaps, ...emitterMeshes(effect.particleEmitter as never)], end);
    }

    /**
     * 3D view: the beam drawn as crossed planes (Beam3D) in place of the flat strips, from the same ends
     * (an end without a model at the board's effect z); back in 2D the strips again. Kept beside the
     * effect, not on it: the comparison tests read the effect's own fields.
     */
    function placeBeam3D(effect: LaserEffect, start: LineEnd, end: LineEnd, opacity: number): void {
        const page = (window as unknown as { webglScene?: { view3D?: boolean; scene?: Object3D } }).webglScene;
        const scene = page?.view3D === true ? page.scene : undefined;
        let beam = beams.get(effect);
        if (!scene) {
            if (beam?.root.visible || effect.lasers[0]?.mesh.visible === false) {
                if (beam) beam.root.visible = false;
                effect.lasers.forEach(laser => { laser.mesh.visible = true; });
            }
            return;
        }
        if (!beam) {
            beam = new Beam3D(effect.lasers.map(laser => ({
                texture: laser.material.map, color: laser.material.color, width: laser.mesh.scale.y, opacity: laser.opacity
            })));
            beam.addTo(scene);
            beams.set(effect, beam);
        }
        effect.lasers.forEach(laser => { laser.mesh.visible = false; });
        const at = (p: LineEnd) => ({ x: p.x, y: p.y, z: p.z ?? 201 });
        beam.place(at(start), at(end), scene.scale.z, opacity);
    }

    function createLaser(this: LaserEffect, color: ThreeObject, opacity: number, width: number, intensity: number): LineSprite {
        const startAndEnd = getStartAndEnd.call(this);
        return new window.LineSprite(startAndEnd.start, startAndEnd.end, width, 201, color, opacity, {
            blending: window.THREE.AdditiveBlending,
            texture: LaserEffect.cachedTexture,
            intensity: intensity || 1.0
        } as Any);
    }

    // Programmatic radial-gradient texture for the round end-caps. Cached on
    // the LaserEffect function object so all shots share one upload.
    function getCapTexture(): ThreeObject {
        if (!LaserEffect.cachedCapTexture) {
            const px = 64;
            const canvas = document.createElement('canvas');
            canvas.width = px;
            canvas.height = px;
            const ctx = canvas.getContext('2d')!;
            const grad = ctx.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
            grad.addColorStop(0.0, 'rgba(255,255,255,1)');
            grad.addColorStop(0.5, 'rgba(255,255,255,0.6)');
            grad.addColorStop(1.0, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, px, px);
            LaserEffect.cachedCapTexture = new window.THREE.CanvasTexture(canvas);
            LaserEffect.cachedCapTexture.colorSpace = window.THREE.SRGBColorSpace;
        }
        return LaserEffect.cachedCapTexture;
    }

    function createCap(color: ThreeObject, baseOpacity: number, size: number, intensity: number): ThreeObject {
        const THREE = window.THREE;
        const matColor = (intensity && intensity !== 1.0)
            ? new THREE.Color().copy(color).multiplyScalar(intensity)
            : color;
        const material = new THREE.MeshBasicMaterial({
            color: matColor,
            transparent: true,
            opacity: 0,
            map: getCapTexture(),
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
        mesh.scale.set(size, size, 1);
        mesh.position.z = 201;
        mesh.userData = { baseOpacity: baseOpacity };
        return mesh;
    }

    /** live: the shot is under way (its hit may be placed on the target's model: by then the ships stand where they fire). */
    function getStartAndEnd(this: LaserEffect, offsetVelocity?: Point, live = false): { start: LineEnd; end: LineEnd } {
        offsetVelocity = offsetVelocity || { x: 0, y: 0 };

        const endPosition = this.target instanceof window.ShipIcon ? this.target.getPosition() : this.target;
        // 3D: the model points last found, kept while the view stays 3D: a model fading out (its ship destroyed
        // while the beams still shine: the simultaneous replay) has none, and the beam would drop to the board
        const in3D = (window as unknown as { webglScene?: { view3D?: boolean } }).webglScene?.view3D === true;
        let kept = keptEnds.get(this);
        if (!kept) keptEnds.set(this, kept = {});
        const origin3D = this.weapon.hasSpecialLaunchHexCalculation ? null : systemOrigin3D(this.shooter, this.weapon.id);
        if (origin3D) kept.start = origin3D;
        // 3D view: from the weapon's point on the model, if the ship editor set one
        const start = this.weapon.hasSpecialLaunchHexCalculation
            ? this.weaponOrigin
            : origin3D ?? (in3D ? kept.start : undefined) ?? {
                x: this.shooter.getPosition().x + this.startOffset.x,
                y: this.shooter.getPosition().y + this.startOffset.y
            };

        // 3D: a hit lands on the target's model, where it stays (no drift)
        let impact = live && this.impact ? this.impact.point({ x: start.x, y: start.y, z: (start as LineEnd).z ?? 201 }) : null;
        if (impact) kept.impact = impact;
        else if (live && this.impact && in3D) impact = kept.impact ?? null;
        if (impact) return { start, end: impact };

        const end: LineEnd = { x: endPosition.x + offsetVelocity.x, y: endPosition.y + offsetVelocity.y };

        // 3D: a miss goes on past its aim at the target's height, as a bolt's does (bolt3DFlight missFlight):
        // the beam rises or falls from the weapon to the target model's middle as it passes, and on along that
        // line, MISS_BEAM_REACH times as far as the target is (through the 2D miss point, its drift kept)
        const miss = missAims.get(this);
        let aimAt = miss ? systemOrigin3D(miss.targetIcon, undefined) : null;
        if (aimAt) kept.aim = aimAt;
        else if (miss && in3D) aimAt = kept.aim ?? null;
        if (miss && aimAt) {
            const startZ = (start as LineEnd).z ?? 201;
            const toAim = Math.hypot(miss.aim.x - start.x, miss.aim.y - start.y);
            const toEnd = Math.hypot(end.x - start.x, end.y - start.y);
            if (toEnd > 0) {
                const stretch = MISS_BEAM_REACH * toAim / toEnd;
                end.x = start.x + (end.x - start.x) * stretch;
                end.y = start.y + (end.y - start.y) * stretch;
            }
            const k = toAim > 0 ? Math.hypot(end.x - start.x, end.y - start.y) / toAim : 0;
            end.z = startZ + (aimAt.z - startZ) * k;
        }

        return { start, end };
    }

    return LaserEffect;
}
