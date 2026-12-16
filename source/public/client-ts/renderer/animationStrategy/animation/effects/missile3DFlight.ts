// MissileEffect in the 3D view (renderer/missile3D.ts): the 2D missile and its trail of puffs hidden,
// the missile flown through space on a weaving route, its head a bolt, with its smoke ribbon, and the
// hit's explosion moved from the board to the hit on the target's model. Back in 2D everything is as
// the 2D effect drew it. As bolt3DFlight.ts, whose helpers it shares.
//
// A moving target (the simultaneous replay fires during the movement): the route aims at where the hit
// will be when the missile arrives - the hit's spot now, moved as far as the target will move until
// then (targetAt) - so the smoke already laid stays put; near the end the missile bends onto the hit's
// live spot, and the explosion follows it. A miss loses its lock short of its aim (ARC_BREAK) and breaks
// away in a tight loop until the effect's fade-out ends, fading away as it turns.
//
// MISSILE_3D_IN_2D: the same missile in the 2D view too (on the board: from the launch point to the
// 2D hit spot, flat under the top-down camera), instead of the 2D particles. Switching views rebuilds it.
//
// The state lives here, by effect, not on the effect: the comparison tests read an effect's own fields.
import type { Object3D } from 'three';
import { BOARD_EFFECT_Z, missFlight, type BoltPart } from '../../../bolt3D';
import { ARC_BREAK, Missile3D, weaveFor, type Point3 } from '../../../missile3D';
import { ModelImpact, systemOrigin3D, type BoardPoint, type OriginScene } from '../../../weaponOrigin3D';
import { LAUNCH_SLACK, setOpacity, shiftExplosions, type Bolt3DArgs, type ParticleSlot, type Reserved } from './bolt3DFlight';
import { boltSize, type ProjectileFlight } from './projectile';

/** What AllWeaponFireAgainstShipAnimation tells a missile for the 3D view. */
export interface Missile3DArgs extends Bolt3DArgs {
    /** The target's place on the board at a replay time (its movement): where the hit will be when the missile arrives. */
    targetAt?: (time: number) => { x: number; y: number };
}

/** The 3D missile in the 2D view as well (false: the 2D effect's particles there, as legacy). */
export const MISSILE_3D_IN_2D = true;

export { LAUNCH_SLACK } from './bolt3DFlight';

interface State {
    args: Missile3DArgs;
    /** The 2D missile's particles and trail, each with its 2D opacity: hidden in 3D. */
    particles: { slot: ParticleSlot; opacity: number }[];
    explosions: Reserved[];
    shift: [number, number, number] | null;
    impact: ModelImpact | null;
    /** The route's start and end in the board's frame. */
    route: { start: BoardPoint; end: BoardPoint } | null;
    /** The hit's live spot as last found (its model may fade out under it). */
    live: BoardPoint | null;
    missile: Missile3D | null;
    /** The particles are hidden (the missile drawn instead). */
    in3D: boolean;
    /** The view the missile was built for (true: 3D). */
    builtIn3D: boolean;
}

const states = new WeakMap<object, State>();

const pageScene = () => (window as unknown as { webglScene?: OriginScene }).webglScene;

/** Starts following a missile for the 3D view (nothing to do without anything to aim from or at). */
export function watchMissile3D(effect: object, args: Missile3DArgs, particles: { slot: ParticleSlot; opacity: number }[], explosions: Reserved[]): void {
    if (args.shooterIcon === undefined && args.targetIcon === undefined) return;
    states.set(effect, { args, particles, explosions, shift: null, impact: null, route: null, live: null, missile: null, in3D: false, builtIn3D: false });
}

type MissileFlight = ProjectileFlight & { fadeOutSpeed: number };

/** A random source from a number (the same missile weaves the same way every time it is built). */
function seeded(seed: number): () => number {
    let s = Math.floor(Math.abs(seed)) % 2147483647 || 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** The route in the board's frame: from the weapon (or the launch hex) to the hit as it will be on arrival, or past the aim (a miss). */
function routeOf(effect: MissileFlight, state: State, page: OriginScene, now: number): { start: BoardPoint; end: BoardPoint } {
    const args = state.args;
    let start: BoardPoint = systemOrigin3D(args.shooterIcon, args.weaponId, page) ?? { x: effect.origin.x, y: effect.origin.y, z: BOARD_EFFECT_Z };
    if (Math.hypot(start.x - effect.origin.x, start.y - effect.origin.y) > LAUNCH_SLACK) start = { x: effect.origin.x, y: effect.origin.y, z: start.z };
    if (effect.hit) {
        state.impact ??= new ModelImpact(args.targetIcon, args.hitSystems ?? []);
        const live = state.impact.point(start, page) ?? { x: effect.target.x, y: effect.target.y, z: BOARD_EFFECT_Z };
        state.live = live;
        // 2D: the hit is where the 2D effect puts it (its explosion stays there), so no aiming ahead
        if (!args.targetAt || page.view3D !== true) return { start, end: live };
        const later = args.targetAt(effect.time + effect.duration), present = args.targetAt(now);
        return { start, end: { x: live.x + later.x - present.x, y: live.y + later.y - present.y, z: live.z } };
    }
    const aimZ = systemOrigin3D(args.targetIcon, undefined, page)?.z ?? start.z;
    return missFlight(start, effect.target, aimZ, effect.duration * effect.speed);
}

/** The missile's head: a bolt as the weapon would fire it (bolt3DFlight's parts: its colour, and the white core if it has one). */
function headOf(effect: MissileFlight & { hasParticle?: unknown }): BoltPart[] {
    const size = boltSize(effect);
    const parts: BoltPart[] = [{ size, color: effect.color as BoltPart['color'] }];
    if (effect.hasParticle) parts.push({ size: size / 2, color: { r: 1, g: 1, b: 1 }, ahead: size / 4.5 });
    return parts;
}

const toMissileSpace = (p: BoardPoint, zScale: number): Point3 => ({ x: p.x, y: p.y, z: p.z * zScale });

/** Each frame, after the 2D render: in 3D, the flying missile and its smoke instead of the particles. */
export function renderMissile3D(effect: MissileFlight, total: number, page: OriginScene | undefined = pageScene()): void {
    const state = states.get(effect);
    if (!state) return;
    const view3D = page?.view3D === true;
    // not on WebGL 1 (threeWebgl1.ts): the missile is built with the latest three, the board renders with r162
    const scene = view3D || (MISSILE_3D_IN_2D && !window.fvWebgl1) ? page?.scene as Object3D | undefined : undefined;
    if (!scene || !page) {
        if (state.in3D) {
            state.in3D = false;
            for (const { slot, opacity } of state.particles) setOpacity(slot, opacity);
            if (state.shift) shiftExplosions(state.explosions, state.shift, -1);
            state.shift = null;
            if (state.missile) state.missile.hide();
        }
        return;
    }
    if (!state.in3D) {
        state.in3D = true;
        for (const { slot } of state.particles) setOpacity(slot, 0);
    }
    const zScale = scene.scale.z;
    if (state.missile && state.builtIn3D !== view3D) {
        // the view switched: built again for this one
        state.missile.dispose();
        state.missile = null;
        state.impact = null;
        state.live = null;
        if (state.shift) shiftExplosions(state.explosions, state.shift, -1);
        state.shift = null;
    }
    if (total < effect.time && !state.missile) return;
    if (!state.missile) {
        state.route = routeOf(effect, state, page, total);
        const start = toMissileSpace(state.route.start, zScale), end = toMissileSpace(state.route.end, zScale);
        const random = seeded(effect.time * 7919 + effect.origin.x * 31 + effect.origin.y);
        const weave = weaveFor(Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z), random);
        if (!view3D) weave.vertical = 0; // 2D: sideways only (seen from above, up and down only tilts it toward the camera)
        // a miss breaks away short of its aim and loops round until its fade-out ends (missile3D.ts)
        const centre = effect.hit ? null : systemOrigin3D(state.args.targetIcon, undefined, page);
        const routeLength = Math.hypot(state.route.end.x - state.route.start.x, state.route.end.y - state.route.start.y);
        const aimDistance = Math.hypot(effect.target.x - state.route.start.x, effect.target.y - state.route.start.y);
        const arc = effect.hit ? null : {
            from: routeLength > 0 ? ARC_BREAK * Math.min(1, aimDistance / routeLength) : 1,
            after: effect.fadeOutSpeed,
            toward: centre ? toMissileSpace(centre, zScale) : { x: effect.target.x, y: effect.target.y, z: end.z }
        };
        state.missile = new Missile3D(start, end, weave, effect.time, effect.duration, headOf(effect), arc);
        state.missile.addTo(scene);
        state.missile.setDepthTest(view3D);
        state.builtIn3D = view3D;
    }
    let nudge: Point3 | null = null;
    if (effect.hit && state.impact && state.route) {
        // the hit's spot as the target is now (kept while its model is gone)
        const live = state.impact.point(state.route.start, page);
        if (live) state.live = live;
        const at = state.live ?? state.route.end;
        nudge = { x: at.x - state.route.end.x, y: at.y - state.route.end.y, z: (at.z - state.route.end.z) * zScale };
        // the explosion on the hit's spot; z against the emitter's own (the board's effect z)
        const shift: [number, number, number] = [at.x - effect.target.x, at.y - effect.target.y, at.z - BOARD_EFFECT_Z];
        if (!state.shift || shift.some((v, k) => Math.abs(v - state.shift![k]!) > 1e-6)) {
            if (state.shift) shiftExplosions(state.explosions, state.shift, -1);
            state.shift = shift;
            shiftExplosions(state.explosions, shift, 1);
        }
    }
    state.missile.place(total, zScale, effect.fadeOutSpeed, nudge);
}

/** The effect's end: its 3D missile goes. */
export function cleanUpMissile3D(effect: object): void {
    const state = states.get(effect);
    state?.missile?.dispose();
    if (state) state.missile = null;
}

/** For tests: the missile drawn for an effect, if any. */
export function missile3DOf(effect: object): Missile3D | null {
    return states.get(effect)?.missile ?? null;
}
