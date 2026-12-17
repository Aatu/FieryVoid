// Shared code of the four projectile effects (BoltEffect, MissileEffect, TorpedoEffect, BlinkEffect).
// Plain functions rather than a base class, so each effect keeps its legacy prototype chain.
// Explosion, BaseParticle, gamedata and applyReplayPlaybackRate are read from window at call time.
import { mathlib } from '../../../../mathlib';
import type { ThreeObject } from '../../../../types/three';
import type { ParticleAnimation } from '../ParticleAnimation';
import type { ProjectileArgs } from './BoltEffect';
import { replaySettings } from '../../../replaySettings';

/** The flight state every projectile effect sets up in its constructor. */
export interface ProjectileFlight extends ParticleAnimation {
    time: number;
    hit: boolean;
    speed: number;
    origin: { x: number; y: number };
    target: { x: number; y: number };
    damage: number;
    size: number;
    angle: number;
    speedVector: { x: number; y: number };
    duration: number;
    fadeInSpeed: number;
    fadeOutSpeed: number;
}

/** A projectile's speed when its args give none (game units per ms). */
export const DEFAULT_PROJECTILE_SPEED = 1.6;

/**
 * Bolts (BoltEffect) only, both views - tweak here:
 * - speed: against the default speed (0.5: half as fast, so twice as long in flight);
 * - simultaneousSpeed: on top of speed, in the simultaneous replay (replaySettings.ts) only;
 * - size: the bolt against its weapon's size (300 x animationExplosionScale); the hit's explosion keeps that size.
 * (The comparison tests set speed and size to 1: the legacy bolt.)
 */
export const boltScale = { speed: 0.5, simultaneousSpeed: 1, size: 0.5 };

/** A bolt's speed from its weapon's (or the default): by boltScale.speed, and slower again in the simultaneous replay. */
export const boltSpeed = (speed: number | undefined): number =>
    (speed || DEFAULT_PROJECTILE_SPEED) * boltScale.speed * (replaySettings.simultaneous ? boltScale.simultaneousSpeed : 1);

/** Missiles (MissileEffect), both views and both replays: their speed against the default (2/3: 50% slower, half as long again in flight). */
export const MISSILE_SPEED_SCALE = 2 / 3;

/** A missile's speed from its weapon's (or the default), by MISSILE_SPEED_SCALE. */
export const missileSpeed = (speed: number | undefined): number => (speed || DEFAULT_PROJECTILE_SPEED) * MISSILE_SPEED_SCALE;

/** A bolt's drawn size (its head; the core is half that): its weapon's size by boltScale.size. */
export const boltSize = (effect: { size: number }): number => effect.size * boltScale.size;

/** Time, speed, heading and duration from the args (a miss flies 50-150 further). */
export function setUpFlight(effect: ProjectileFlight, args: ProjectileArgs): void {
    effect.time = args.time || 0;
    effect.hit = args.hit || false;
    effect.speed = args.speed || DEFAULT_PROJECTILE_SPEED;
    effect.color = args.color || new window.THREE.Color(0, 0, 0);
    effect.origin = args.origin;
    effect.target = { x: args.target.x, y: args.target.y };
    effect.damage = args.damage || 0;
    effect.size = args.size || 100;
    effect.angle = -mathlib.getCompassHeadingOfPoint(effect.origin, effect.target);

    let distance = mathlib.distance(effect.origin, effect.target);
    if (!effect.hit) {
        distance += Math.random() * 100 + 50;
    }
    effect.speedVector = mathlib.getPointInDirection(effect.speed, -effect.angle, 0, 0, true);
    effect.duration = distance / effect.speed;

    effect.fadeInSpeed = 25;
    effect.fadeOutSpeed = effect.hit ? 0 : 1000;
}

/** On a hit: arrive 25 ms early, with a glow (size / glowDivisor) and, if it did damage, gas or a pillar. */
export function addHitExplosions(effect: ProjectileFlight, args: ProjectileArgs, glowDivisor: number): void {
    if (effect.hit) {
        effect.duration -= 25;

        new window.Explosion(effect.emitterContainer, {
            size: effect.size / glowDivisor,
            position: effect.target,
            type: "glow",
            color: args.color,
            time: effect.time + effect.duration
        });

        if (effect.damage) {
            new window.Explosion(effect.emitterContainer, {
                size: 12 * effect.damage + 12,
                position: effect.target,
                type: ["gas", "pillar"][Math.round(Math.random() * 2)],
                time: effect.time + effect.duration
            });
        }
    }
}

/** Plays a copy of a cached sound; true if it started (the effect then marks it played). */
export function playSoundCopy(audio: HTMLAudioElement | undefined, volume: number, failure: string): boolean {
    try {
        const sound = audio!.cloneNode(true) as HTMLAudioElement;
        sound.volume = volume;
        sound.currentTime = 0;
        window.applyReplayPlaybackRate(sound);
        sound.play().catch(() => { });
        return true;
    } catch (e) {
        console.warn(failure, e);
        return false;
    }
}

/** BoltEffect's and MissileEffect's head: one bolt particle facing the flight (returned: the 3D view hides it). */
export function createBoltParticle(effect: ProjectileFlight, size: number, color: unknown, position: { x: number; y: number }): ThreeObject {
    const particle = effect.emitterContainer.getParticle(effect);
    particle
        .setSize(size)
        .setFadeIn(effect.time, effect.fadeInSpeed)
        .setFadeOut(effect.time + effect.duration, effect.fadeOutSpeed)
        .setOpacity(1.0)
        .setActivationTime(effect.time)
        .setVelocity(effect.speedVector)
        .setPosition(position)
        .setTexture(window.BaseParticle.prototype.texture.bolt)
        .setColor(color)
        .setAngle(effect.angle);
    return particle;
}

/**
 * A particle as it was handed out: the emitter's particle object is shared (ParticleEmitter.getParticle
 * points one flyweight at each new index), so a later step reaches this one through create(index).
 */
export interface ParticleSlot { particle: ThreeObject; index: number }

/** BoltEffect's and MissileEffect's whole projectile, size big (the effect's own by default): the head, and an optional smaller white one just ahead of it (returned, as slots). */
export function createBoltProjectile(effect: ProjectileFlight & { hasParticle: unknown }, size = effect.size): ParticleSlot[] {
    const slot = (particle: ThreeObject): ParticleSlot => ({ particle, index: particle.index as number });
    const slots = [slot(createBoltParticle(effect, size, effect.color, effect.origin))];
    if (effect.hasParticle) {
        slots.push(slot(createBoltParticle(
            effect,
            size / 2,
            { r: 1, g: 1, b: 1 },
            mathlib.getPointInDirection(size / 4.5, -effect.angle, effect.origin.x, effect.origin.y, true)
        )));
    }
    return slots;
}

/** The sound state of an effect with a launch and an impact sound. */
export interface ProjectileSounds extends ProjectileFlight {
    soundVolume: number;
    playedLaunchSound: boolean;
    playedImpactSound: boolean;
}

/** BoltEffect's and MissileEffect's render(): the particles, then the launch sound once the flight starts
    and, on a hit, the impact sound 50 ms before it lands; neither while paused or stepping back. */
export function renderBoltSounds(effect: ProjectileSounds, launchAudio: HTMLAudioElement | undefined, impactAudio: HTMLAudioElement | undefined, name: string,
    now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
    if (effect.emitterContainer && effect.emitterContainer.render) {
        effect.emitterContainer.render(now, total, last, delta, zoom, back, paused);
    }

    if (window.gamedata.playAudio && !effect.playedLaunchSound && (total as number) >= effect.time && !paused && !back) {
        if (playSoundCopy(launchAudio, effect.soundVolume, name + " launch sound failed:")) {
            effect.playedLaunchSound = true;
        }
    }

    if (window.gamedata.playAudio && effect.hit && !effect.playedImpactSound && (total as number) >= effect.time + effect.duration - 50 && !paused && !back) {
        if (playSoundCopy(impactAudio, effect.soundVolume, name + " impact sound failed:")) {
            effect.playedImpactSound = true;
        }
    }
}

/** A particle of the glowing ball, for the 3D view (torpedo3D.ts GlowPart, its picture a texture index of BaseParticle's). */
export interface GlowParticle { slot: ParticleSlot; size: number; opacity: number; texture: number; angle: number; angleChange: number }

/**
 * TorpedoEffect's and BlinkEffect's glowing ball: 5-7 spinning bolt pairs around two glows. Returned: its
 * particles, as given (degrees), for the 3D view (the 2D effect does not use them).
 */
export function createGlowParticles(effect: ProjectileFlight, size: number, color: unknown, position: { x: number; y: number }): GlowParticle[] {
    const texture = window.BaseParticle.prototype.texture;
    const made: GlowParticle[] = [];
    const keep = (particle: ThreeObject, size: number, opacity: number, picture: number, angle: number, angleChange: number) =>
        made.push({ slot: { particle, index: particle.index as number }, size, opacity, texture: picture, angle, angleChange });
    let particle;
    let amount = Math.ceil(Math.random() * 3) + 4;
    while (amount--) {
        const angle = Math.random() * 360;
        particle = effect.emitterContainer.getParticle(effect);
        particle.setSize(size * 0.5).setFadeIn(effect.time, effect.fadeInSpeed).setFadeOut(effect.time + effect.duration, effect.fadeOutSpeed).setOpacity(0.3).setActivationTime(effect.time).setVelocity(effect.speedVector).setPosition(position).setTexture(texture.bolt).setColor(color).setAngle(angle).setAngleChange(0.4);
        keep(particle, size * 0.5, 0.3, texture.bolt, angle, 0.4);

        particle = effect.emitterContainer.getParticle(effect);
        particle.setSize(size * 1.2).setFadeIn(effect.time, effect.fadeInSpeed).setFadeOut(effect.time + effect.duration, effect.fadeOutSpeed).setOpacity(0.2).setActivationTime(effect.time).setVelocity(effect.speedVector).setPosition(position).setTexture(texture.bolt).setColor(color).setAngle(angle).setAngleChange(0.4);
        keep(particle, size * 1.2, 0.2, texture.bolt, angle, 0.4);
    }

    particle = effect.emitterContainer.getParticle(effect);
    particle.setSize(size).setFadeIn(effect.time, effect.fadeInSpeed).setFadeOut(effect.time + effect.duration, effect.fadeOutSpeed).setOpacity(0.5).setActivationTime(effect.time).setVelocity(effect.speedVector).setPosition(position).setTexture(texture.glow).setColor(color);
    keep(particle, size, 0.5, texture.glow, 0, 0);

    particle = effect.emitterContainer.getParticle(effect);
    particle.setSize(size / 4).setFadeIn(effect.time, effect.fadeInSpeed).setFadeOut(effect.time + effect.duration, effect.fadeOutSpeed).setOpacity(1.0).setActivationTime(effect.time).setVelocity(effect.speedVector).setPosition(position).setTexture(texture.glow).setColor(color);
    keep(particle, size / 4, 1, texture.glow, 0, 0);
    return made;
}
