// Port of client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js (published as
// window.HexTargetedWeaponFireAnimation). Replays hex-targeted (ballistic) fire: a camera pan, a
// torpedo or blink shot, and an EMP burst on a hit.
//
// A constructor function, not a class: it inherits Animation's methods but never runs Animation's
// constructor (so it has no `active` field), which a class can't express. weaponManager,
// shipManager, CameraPositionAnimation, FireAnimationHelper, the effects and ThoughtWave (a legacy
// weapon class) are read from window at call time.
//
// Faithful oddities (see TYPESCRIPT_CLIENT_REFACTOR.md): it cycles weapon.changeFiringMode() until
// the fired mode is current (bounded, and the weapon's own mode is restored once the shot is built), and
// its no-projectile colour is `new THREE.Color((0 / 255, 0 / 255, 0 / 255))` - a comma expression.
import { coordinateConverter } from '../../../lib/coordinateConverter';
import { Offset } from '../../../model/hexagon/Offset';
import { itemAt } from '../../../model/accessors';
import type { ThreeObject } from '../../../types/three';
import type { Animation, AnimationConstructor } from './Animation';
import type { ShipIconContainer } from '../../icon/ShipIconContainer';
import type { MovementAnimations } from './Animation';
import type { HexTargetedFire } from '../../../types/entries';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type LogAnimation = InstanceType<Window['LogAnimation']>;

/** skipCamera / skipLog: for the grouped replay pass (plans/GROUPED_REPLAY_EFFECTS_PLAN.md), which plays a whole kind
 *  at once with no camera move and logs it as ONE entry itself (combatLog.logGroupedEntry). */
export interface HexTargetedFireOpts {
    skipCamera?: boolean;
    skipLog?: boolean;
    /** The simultaneous replay: every shot launched at random within this many ms of the start (each from its shooter as it is then). */
    launchSpread?: number;
}

export interface HexTargetedWeaponFireAnimation extends Animation {
    duration: number;
    time: number;
    animations: Animation[];
    shipIconContainer: ShipIconContainer;
    movementAnimations: MovementAnimations;
    particleEmitterContainer: ThreeObject;
    turn: number;
    logAnimation: LogAnimation;
    allFire: HexTargetedFire[];
    getDuration(): number;
}

export interface HexTargetedWeaponFireAnimationConstructor {
    new (time: number, movementAnimations: MovementAnimations, shipIconContainer: ShipIconContainer, turn: number, particleEmitterContainer: ThreeObject, logAnimation: LogAnimation, fires?: HexTargetedFire[], opts?: HexTargetedFireOpts): HexTargetedWeaponFireAnimation;
    prototype: HexTargetedWeaponFireAnimation;
}

/** The simultaneous replay's animations: the spread their shots are launched within (kept off the animation, whose own fields the comparison tests read). */
const launchSpreads = new WeakMap<object, number>();

export function createHexTargetedWeaponFireAnimation(Animation: AnimationConstructor): HexTargetedWeaponFireAnimationConstructor {

    const HexTargetedWeaponFireAnimation = function HexTargetedWeaponFireAnimation(this: HexTargetedWeaponFireAnimation, time: number, movementAnimations: MovementAnimations, shipIconContainer: ShipIconContainer, turn: number, particleEmitterContainer: ThreeObject, logAnimation: LogAnimation, fires?: HexTargetedFire[], opts?: HexTargetedFireOpts) {

        this.duration = 0;
        const options = opts || {}; //kept out of the instance: its own keys are compared with the legacy animation's
        this.time = time || 0;
        this.animations = [];
        this.shipIconContainer = shipIconContainer;
        this.movementAnimations = movementAnimations;
        this.particleEmitterContainer = particleEmitterContainer;
        this.turn = turn;
        this.logAnimation = logAnimation;

        // 🔧 Use the provided fires (per ship) if given, else fall back to global.
        this.allFire = fires || window.weaponManager.getAllHexTargetedBallistics();

        const launchSpread = options.launchSpread;
        if (launchSpread !== undefined) {
            // the simultaneous replay: every shot launched at random within launchSpread of the start, together
            // rather than one after another, each from its shooter as it is then (buildAnimation)
            launchSpreads.set(this, launchSpread);
            let longest = 0;
            this.allFire.forEach(function (this: HexTargetedWeaponFireAnimation, fire: HexTargetedFire) {
                const at = this.time + Math.random() * launchSpread;
                if (!options.skipLog) this.logAnimation.addLogEntryFire(fire.fireOrder, at);
                longest = Math.max(longest, at - this.time + buildAnimation.call(this, fire, at, options));
            }, this);
            this.duration = longest;
            return;
        }
        this.allFire.forEach(function (this: HexTargetedWeaponFireAnimation, fire: HexTargetedFire) {
            if (!options.skipLog) this.logAnimation.addLogEntryFire(fire.fireOrder, this.time + this.duration);
            this.duration += buildAnimation.call(this, fire, this.duration + this.time, options);
        }, this);
    } as unknown as HexTargetedWeaponFireAnimationConstructor;

    HexTargetedWeaponFireAnimation.prototype = Object.create(Animation.prototype);

    HexTargetedWeaponFireAnimation.prototype.render = function (this: HexTargetedWeaponFireAnimation, now: number, total: number, last: number, delta: number, zoom: unknown, back: unknown, paused: unknown): void {
        this.animations.forEach(function (animation) {
            animation.render(now, total, last, delta, zoom, back, paused);
        });
    };

    HexTargetedWeaponFireAnimation.prototype.getDuration = function (this: HexTargetedWeaponFireAnimation): number {
        return this.duration;
    };

    HexTargetedWeaponFireAnimation.prototype.cleanUp = function (this: HexTargetedWeaponFireAnimation): void {
        this.animations.forEach(function (animation) {
            animation.cleanUp();
        });
    };

    function buildAnimation(this: HexTargetedWeaponFireAnimation, fire: HexTargetedFire, time: number, opts: HexTargetedFireOpts): number {
        const THREE = window.THREE;

        const weapon = fire.weapon;
        const shooter = fire.shooter;
        if (window.shipManager.shouldBeHidden(shooter)) return 0;
        // no shot at all (a jump engine opening a vortex: the vortex forming is its own animation)
        if (weapon.animation === 'none') return 0;

        const icon = this.shipIconContainer.getByShip(shooter);
        // the simultaneous replay launches a ballistic from its shooter as it is then, not from its launch hex
        const startPosition = launchSpreads.has(this) && weapon.ballistic
            ? window.FireAnimationHelper.getShipPositionAtTime(icon, time, this.movementAnimations)
            : window.FireAnimationHelper.getShipPositionForFiring(icon, time, this.movementAnimations, weapon, this.turn, fire.fireOrder);
        // ts-client-fixes: a null x skips the conversion (new Offset(null, y) threw on null.q, crashing the replay) and reaches the guard below.
        let endPosition = fire.fireOrder.x === null ? null
            : coordinateConverter.fromHexToGame(new Offset(fire.fireOrder.x as number, fire.fireOrder.y as number));

        // Guard: some fire orders (e.g. CaptorMine) store null for x/y because they are
        // not truly hex-targeted. Fall back to startPosition — the mine fires at a target
        // in its own hex, so this is the correct position anyway.
        if (!endPosition || isNaN(endPosition.x) || isNaN(endPosition.y)) {
            endPosition = startPosition;
        }

        // Abort entirely if we still have no valid positions (prevents NaN geometry crash).
        if (!startPosition || isNaN(startPosition.x) || isNaN(startPosition.y)) return 0;
        if (!endPosition || isNaN(endPosition.x) || isNaN(endPosition.y)) return 0;

        const modeIteration = fire.fireOrder.firingMode; //change weapons data to reflect mode actually used - DK - 6 Jan 24
        // ts-client-fixes: the cycle below switches the LIVE weapon into the fired mode so its per-mode data (animation, colour,
        // explosion size, noProjectile) is read for this shot; it goes back to the mode it was in once the shot is built.
        const modeBefore = weapon.firingMode;
        if (modeIteration != weapon.firingMode) {
            // ts-client-fixes: bounded by one full cycle of the declared modes, as combatLog's copy of this loop already is.
            // Legacy looped until the mode matched, freezing the replay when it never did (a mode the weapon doesn't declare).
            let modeGuard = weapon.firingModes ? Object.keys(weapon.firingModes).length : 1;
            while (modeIteration != weapon.firingMode && modeGuard-- > 0) { //will loop until correct mode is found
                weapon.changeFiringMode();
            }
        }

        let color;
        if (weapon.noProjectile) { //Some weapon like Spark Field shouldn't have projectiles - DK - 4 Jan 24
            // A comma expression in the legacy code: this is new THREE.Color(0).
            color = new THREE.Color(0);
        } else {
            color = new THREE.Color(itemAt(weapon.animationColor, 0) / 255, itemAt(weapon.animationColor, 1) / 255, itemAt(weapon.animationColor, 2) / 255);
        }

        let hit;
        if (weapon.specialPosNoLauncher) {
            hit = true;
        } else {
            hit = fire.fireOrder.shotshit !== 0;
        }

        let shot = null;

        if (!opts.skipCamera) {
            const cameraAnimation = new window.CameraPositionAnimation(endPosition, time);
            this.animations.push(cameraAnimation);
        }

        switch (weapon.animation) {
            //Could insert new animation/audio here for hex targeted weapons.
            case 'blink':
                shot = new window.BlinkEffect(this.particleEmitterContainer, {
                    size: 20 * weapon.animationExplosionScale,
                    origin: startPosition,
                    target: endPosition,
                    color: color,
                    hit: hit,
                    damage: 0,
                    time: time
                });
                break;
            case 'ball':
            default:
                shot = new window.TorpedoEffect(this.particleEmitterContainer, {
                    size: 20 * weapon.animationExplosionScale,
                    origin: startPosition,
                    target: endPosition,
                    color: color,
                    hit: hit,
                    damage: 0,
                    time: time,
                    // 3D (torpedo3D.ts): from the weapon on the shooter's model to the hex
                    shooterIcon: icon,
                    weaponId: weapon.id
                });
                break;
        }

        let duration = shot.getDuration();

        this.animations.push(shot);
        if (hit || weapon instanceof (window as Any).ThoughtWave) {
            const explosion = new window.Explosion(this.particleEmitterContainer, {
                size: 60 * weapon.animationExplosionScale,
                position: endPosition,
                type: "emp",
                color: new THREE.Color(itemAt(weapon.animationColor, 0) / 255, itemAt(weapon.animationColor, 1) / 255, itemAt(weapon.animationColor, 2) / 255), //Always use weapon colour - DK - 4 Jan 24
                time: time + shot.getDuration()
            });
            this.animations.push(explosion);
            duration += 1000;
        }

        // ts-client-fixes: every value the effects need is copied into them above; put the weapon back in its own mode
        // (same bounded cycle), so replaying the live turn no longer leaves the player's weapon in the fired mode.
        let restoreGuard = weapon.firingModes ? Object.keys(weapon.firingModes).length : 1;
        while (modeBefore != weapon.firingMode && restoreGuard-- > 0) weapon.changeFiringMode();

        return duration;
    }

    return HexTargetedWeaponFireAnimation;
}
