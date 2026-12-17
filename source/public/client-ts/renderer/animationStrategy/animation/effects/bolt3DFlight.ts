// BoltEffect in the 3D view (renderer/bolt3D.ts): the 2D particles hidden, the bolt drawn as crossed
// planes from the weapon to the hit, and the hit's explosion particles moved from the board to the
// hit on the target's model. Back in 2D everything is as the 2D effect drew it.
//
// The state lives here, by effect, not on the effect: the comparison tests read an effect's own fields.
import type { Object3D } from 'three';
import { BOARD_EFFECT_Z, Bolt3D, boltOpacity, flightPoint, missFlight, worldDirection, type BoltPart, type Flight3D } from '../../../bolt3D';
import { ModelImpact, systemOrigin3D, type BoardPoint, type OriginScene } from '../../../weaponOrigin3D';
import { boltSize, type ProjectileFlight } from './projectile';

/** What flies: a Bolt3D by default, or another head placed the same way (torpedo3D.ts). */
export interface Head3D {
    readonly root: Object3D;
    addTo(parent: Object3D): void;
    place(at: BoardPoint, direction: ReturnType<typeof worldDirection>, boardZScale: number, opacity: number): void;
    dispose(): void;
    /** A head that changes with time by itself (a torpedo's spin). */
    spin?(total: number): void;
}

/** A launch further than this (game units) from the shooter as it is now: from the launch hex (a ballistic, launched at the turn's start). */
export const LAUNCH_SLACK = 30;

/** What AllWeaponFireAgainstShipAnimation tells a bolt for the 3D view. */
export interface Bolt3DArgs {
    shooterIcon?: unknown;
    weaponId?: number | string;
    targetIcon?: unknown;
    /** The systems the shot damaged, structure left out (weaponOrigin3D.ts ModelImpact). */
    hitSystems?: readonly (number | string)[];
}

/** A particle of the 2D bolt (projectile.ts ParticleSlot): the emitter's shared particle object, pointed at index to change it. */
export interface ParticleSlot { particle: { create(index: number): { setOpacity(opacity: number): unknown } }; index: number }

export const setOpacity = (slot: ParticleSlot, opacity: number) => slot.particle.create(slot.index).setOpacity(opacity);
export interface Reserved { emitter: { particleGeometry: { attributes: { position: { array: Float32Array; needsUpdate: boolean } } } }; indexes: number[] }
interface Pool { emitters?: { emitter: Reserved['emitter']; reservations: { indexes: number[] }[] }[] }

interface State {
    args: Bolt3DArgs;
    /** The 2D bolt's particles (head, and the white core), hidden in 3D. */
    particles: ParticleSlot[];
    /** Their opacity in 2D. */
    opacity: number;
    /** The hit explosion's particles, moved to the hit in 3D by `shift`. */
    explosions: Reserved[];
    shift: [number, number, number] | null;
    impact: ModelImpact | null;
    flight: Flight3D | null;
    bolt: Head3D | null;
    /** Makes the head (a Bolt3D of the effect's parts, unless given). */
    head: ((effect: BoltFlight) => Head3D) | null;
    in3D: boolean;
}

const states = new WeakMap<object, State>();

const pageScene = () => (window as unknown as { webglScene?: OriginScene }).webglScene;

/** The pool's reservations now, to tell later which ones a step added (newReservations). */
export function reservationsOf(pool: unknown): Set<object> {
    return new Set(((pool as Pool | null)?.emitters ?? []).flatMap((entry) => entry.reservations));
}

/** The reservations the pool gained since `before`, each with its emitter. */
export function newReservations(pool: unknown, before: Set<object>): Reserved[] {
    return ((pool as Pool | null)?.emitters ?? []).flatMap((entry) =>
        entry.reservations.filter((r) => !before.has(r)).map((r) => ({ emitter: entry.emitter, indexes: r.indexes })));
}

/** Starts following a bolt for the 3D view (nothing to do without anything to aim from or at). */
export function watchBolt3D(effect: object, args: Bolt3DArgs, particles: ParticleSlot[], explosions: Reserved[], opacity = 1,
    head: ((effect: BoltFlight) => Head3D) | null = null): void {
    if (args.shooterIcon === undefined && args.targetIcon === undefined) return;
    states.set(effect, { args, particles, opacity, explosions, shift: null, impact: null, flight: null, bolt: null, head, in3D: false });
}

/** Moves the explosion particles by delta (board frame; z against the emitter's own). */
export function shiftExplosions(explosions: readonly Reserved[], delta: readonly number[], sign: number): void {
    for (const { emitter, indexes } of explosions) {
        const position = emitter.particleGeometry.attributes.position;
        for (const i of indexes) {
            for (let k = 0; k < 3; k++) position.array[i * 3 + k] = position.array[i * 3 + k]! + sign * delta[k]!;
        }
        position.needsUpdate = true;
    }
}

export type BoltFlight = ProjectileFlight & { hasParticle?: unknown };

/** The flight in the board's frame, from where the shot leaves to its hit (or past its aim, a miss). */
function flightOf(effect: BoltFlight, state: State, page: OriginScene): Flight3D {
    let start: BoardPoint = systemOrigin3D(state.args.shooterIcon, state.args.weaponId, page)
        ?? { x: effect.origin.x, y: effect.origin.y, z: BOARD_EFFECT_Z };
    // a ballistic launched from where the shooter was at the turn's start: from there, at the weapon's height
    if (Math.hypot(start.x - effect.origin.x, start.y - effect.origin.y) > LAUNCH_SLACK) start = { x: effect.origin.x, y: effect.origin.y, z: start.z };
    if (effect.hit) {
        state.impact ??= new ModelImpact(state.args.targetIcon, state.args.hitSystems ?? []);
        const end = state.impact.point(start, page) ?? { x: effect.target.x, y: effect.target.y, z: BOARD_EFFECT_Z };
        return { start, end };
    }
    // a miss flies on past its aim, at the target's height
    const aimZ = systemOrigin3D(state.args.targetIcon, undefined, page)?.z ?? start.z;
    return missFlight(start, effect.target, aimZ, effect.duration * effect.speed);
}

/** The bolt's parts as the 2D effect makes them (createBoltProjectile). */
function partsOf(effect: BoltFlight): BoltPart[] {
    const size = boltSize(effect);
    const parts: BoltPart[] = [{ size, color: effect.color as BoltPart['color'] }];
    if (effect.hasParticle) parts.push({ size: size / 2, color: { r: 1, g: 1, b: 1 }, ahead: size / 4.5 });
    return parts;
}

/** Each frame, after the 2D render: in 3D, the crossed-plane bolt instead of the particles. */
export function renderBolt3D(effect: BoltFlight, total: number, page: OriginScene | undefined = pageScene()): void {
    const state = states.get(effect);
    if (!state) return;
    const scene = page?.view3D === true ? page.scene as Object3D | undefined : undefined;
    if (!scene || !page) {
        if (state.in3D) {
            state.in3D = false;
            for (const slot of state.particles) setOpacity(slot, state.opacity);
            if (state.shift) shiftExplosions(state.explosions, state.shift, -1);
            state.shift = null;
            if (state.bolt) state.bolt.root.visible = false;
        }
        return;
    }
    if (!state.in3D) {
        state.in3D = true;
        for (const slot of state.particles) setOpacity(slot, 0);
    }
    if (total < effect.time) {
        if (state.bolt) state.bolt.root.visible = false;
        return;
    }
    state.flight ??= flightOf(effect, state, page);
    if (effect.hit) {
        // a hit follows its spot on the target's hull as the target moves (the simultaneous replay fires
        // during the movement); while the model is gone (fading out) the last spot stays
        const now = state.impact?.point(state.flight.start, page);
        if (now) state.flight.end = now;
        // the explosion where the bolt lands; z against the emitter's own (the board's effect z)
        const end = state.flight.end;
        const shift: [number, number, number] = [end.x - effect.target.x, end.y - effect.target.y, end.z - BOARD_EFFECT_Z];
        if (!state.shift || shift.some((v, k) => Math.abs(v - state.shift![k]!) > 1e-6)) {
            if (state.shift) shiftExplosions(state.explosions, state.shift, -1);
            state.shift = shift;
            shiftExplosions(state.explosions, shift, 1);
        }
    }
    if (!state.bolt) {
        state.bolt = state.head ? state.head(effect) : new Bolt3D(partsOf(effect));
        state.bolt.addTo(scene);
    }
    const zScale = scene.scale.z;
    const u = effect.duration > 0 ? (total - effect.time) / effect.duration : 1;
    const opacity = boltOpacity(total, effect.time, effect.duration, effect.fadeInSpeed, effect.fadeOutSpeed);
    state.bolt.spin?.(total);
    state.bolt.place(flightPoint(state.flight, u), worldDirection(state.flight.start, state.flight.end, zScale), zScale, opacity);
}

/** The effect's end: its 3D bolt goes. */
export function cleanUpBolt3D(effect: object): void {
    const state = states.get(effect);
    state?.bolt?.dispose();
    if (state) state.bolt = null;
}

/** For tests: the bolt drawn for an effect, if any. */
export function bolt3DOf(effect: object): Bolt3D | null {
    const head = states.get(effect)?.bolt ?? null;
    return head instanceof Bolt3D ? head : null;
}

