// Port of client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js (published
// as window.AllWeaponFireAgainstShipAnimation). Replays every shot fired at one ship: grouped by
// shooter and weapon, in resolution order, with a camera pan, log entries, projectiles, explosions,
// floating destroyed/critical texts and sounds.
//
// ⚠️ RANDOMNESS ORDER IS BEHAVIOUR. It re-seeds the shared stream (Math.seedrandom(fire.id)) once per
// fire (getShotTargetVariance no longer re-seeds: ts-client-fixes), and draws from it in between; the port keeps every
// Math.random / Math.seedrandom call in the legacy order. Shots are grouped by
// weapon.constructor.name, so class names matter (see keepNames in vite.client-ts.config.mjs).
//
// weaponManager, shipManager, combatLog, Structure (a legacy system class), the effects,
// CameraPositionAnimation, FireAnimationHelper, gamedata and applyReplayPlaybackRate are read from
// window at call time. Oddities kept as they behave are listed in TYPESCRIPT_CLIENT_REFACTOR.md.
import { emitterMeshes, raiseMeshes } from '../../weaponOrigin3D';
import { coordinateConverter } from '../../../lib/coordinateConverter';
import { inheritLegacyConstructor, legacyPrototype } from '../../../legacyCompat';
import { mathlib } from '../../../mathlib';
import { Offset } from '../../../model/hexagon/Offset';
import type { Point } from '../../../types/geometry';
import type { ThreeObject } from '../../../types/three';
import type { AnimationConstructor, MovementAnimations, ReplayPiece } from './Animation';
import type { DestroyedName } from './effects/SystemDestroyedEffect';
import type { GameData } from '../../../types/gamedata';
import type { Ship } from '../../../model/ship';
import type { DisplayedDamage, FireOrder, IncomingFire } from '../../../types/entries';
import { firstOf, itemAt, lastOf, valueAt } from '../../../model/accessors';
import type { ShipIconContainer } from '../../icon/ShipIconContainer';
import type { ShipIcon } from '../../icon/ShipIcon';
import { clearStartTime, lineBlocked, type BlockingCircle } from './clearShot';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type SeededMath = Math & { seedrandom(seed?: unknown): unknown };

function seedrandom(seed: unknown): void {
    (Math as SeededMath).seedrandom(seed);
}

/** `damage.system instanceof Structure`, with Structure still a legacy global. */
function isStructure(system: unknown): boolean {
    return system instanceof (window as Any).Structure;
}

type LogAnimation = InstanceType<Window['LogAnimation']>;
type DamageIndex = ReturnType<Window['weaponManager']['buildDamageIndex']>;
type SystemDestroyedEffect = InstanceType<Window['SystemDestroyedEffect']>;
type SectionLoss = ReturnType<SystemDestroyedEffect['getSectionLosses']>[number];
type HexPosition = Parameters<typeof coordinateConverter.fromHexToGame>[0];

/** A floating crit or fighter-dropout name (getSystemNamesCriticals / getSystemNamesDisengaged). */
interface CritName {
    name: string;
    shipid: number | string; // the damaged system's ship, or the target flight's fire-order targetid
    systemid: number | string;
}

interface FireOpts {
    fireOrderFilter?: (entry: IncomingFire) => boolean;
    skipCamera?: boolean;
    skipLog?: boolean;
    damageIndex?: DamageIndex;
    shiftedTo?: Record<string, { position: HexPosition }> | null;
    simultaneous?: boolean;
    /** simultaneous: the shots start at random within this long (ms) of the animation's time; default SIMULTANEOUS_FIRE_SPREAD. */
    simultaneousSpread?: number;
    /** simultaneous: the ballistics' spread instead (launched early); each leaves from its shooter as it is then, not its launch hex. */
    ballisticSpread?: number;
    /** simultaneous: when the movement ends (replay time, ms): a shot blocked by terrain all through its spread starts then -
     *  the end positions are the ones the fire was declared from, so its line of sight is clear (clearShot.ts). */
    movementEndTime?: number;
}

/** The simultaneous replay: a laser beam's duration (ms; LaserEffect's default 2000), its fades unchanged. */
const CINEMATIC_LASER_DURATION = 1000;

/** The simultaneous replay's animations (their options): kept off the animation, whose own fields the comparison tests read. */
const cinematic = new WeakMap<object, FireOpts>();

/** The simultaneous replay: every shot at the ship starts within this long of the others (ms), at random. */
export const SIMULTANEOUS_FIRE_SPREAD = 600;

export function createAllWeaponFireAgainstShipAnimation(Animation: AnimationConstructor) {

    /* opts (all optional):
     *   fireOrderFilter - predicate on a mapped incoming-fire entry. Lets a caller draw only
     *                     PART of what is coming at this ship, so the same ship can appear in
     *                     two passes without either pass drawing the other's shots twice. Used
     *                     by the multi-target volley pass in ReplayAnimationStrategy.
     *   skipCamera      - suppress this animation's own pan (and the 1.3s it adds to the
     *                     duration). For a caller that is animating several ships at once and
     *                     therefore has to own a single shared camera move itself: N live pans
     *                     all call webglScene.moveCameraTo every frame, and the last one in the
     *                     animation array simply wins.
     *   skipLog         - add no log entry of its own: the caller logs these orders itself (the
     *                     grouped replay pass prints a whole kind as ONE entry - combatLog.logGroupedEntry).
     *   damageIndex     - shared reverse damage map, see getAllFireOrdersForDisplayingAgainst.
     *   shiftedTo       - Pre-Firing only: ship id -> {position} for units a forced move has already
     *                     shifted earlier in the replay (a Gravity Well's pull, ReplayAnimationStrategy
     *                     Pass 0). They are drawn there, not where their own movement ended.
     *   simultaneous    - the simultaneous replay (replaySettings.ts): every shooter's weapons fire at
     *                     about the same time (each at random within SIMULTANEOUS_FIRE_SPREAD of the
     *                     start), not one shooter and weapon after another.
     */
    class AllWeaponFireAgainstShipAnimation extends Animation {
        declare gamedata: GameData;
        declare ship: Ship;
        declare shipIcon: ShipIcon;
        declare shipIconContainer: ShipIconContainer;
        declare particleEmitterContainer: ThreeObject;
        declare time: number;
        declare duration: number;
        declare scene: ThreeObject;
        declare movementAnimations: MovementAnimations;
        declare logAnimation: LogAnimation;
        declare prefire: boolean;
        declare shiftedTo: Record<string, { position: HexPosition }> | null;
        declare incomingFire: IncomingFire[][];
        declare animations: ReplayPiece[];
        declare systemDestroyedEffect: SystemDestroyedEffect;

        constructor(ship: Ship, shipIconContainer: ShipIconContainer, particleEmitterContainer: ThreeObject, gamedata: GameData, time: number, scene: ThreeObject, movementAnimations: MovementAnimations, logAnimation: LogAnimation, prefire = false, opts: FireOpts = {}) {
            super();

            this.gamedata = gamedata;
            this.ship = ship;
            this.shipIcon = shipIconContainer.getByShip(ship);
            this.shipIconContainer = shipIconContainer;
            this.particleEmitterContainer = particleEmitterContainer;
            this.time = time || 0;
            this.duration = 0;
            this.scene = scene;
            this.movementAnimations = movementAnimations;
            this.logAnimation = logAnimation;
            this.prefire = prefire;
            this.shiftedTo = opts.shiftedTo || null;

            let incomingFire;
            if (!prefire) {
                incomingFire = window.weaponManager.getAllFireOrdersForDisplayingAgainst(ship, opts.damageIndex);
            } else {
                incomingFire = window.weaponManager.getAllPreFireOrdersForDisplayingAgainst(ship);
            }

            if (opts.fireOrderFilter) {
                incomingFire = incomingFire.filter(opts.fireOrderFilter);
            }

            this.incomingFire = groupByShipAndWeapon(incomingFire);
            this.animations = [];

            if (this.incomingFire.length === 0) {
                return;
            }

            this.systemDestroyedEffect = new window.SystemDestroyedEffect(scene);
            this.animations.push(this.systemDestroyedEffect);

            if (!opts.skipCamera) {
                const cameraAnimation = new window.CameraPositionAnimation(getShipPositionAtTime.call(this, this.shipIconContainer.getByShip(ship), this.time), this.time);
                this.animations.push(cameraAnimation);
                this.duration += cameraAnimation.getDuration();
            }

            const simultaneous = Boolean(opts.simultaneous);
            if (simultaneous) cinematic.set(this, opts);
            const spread = opts.simultaneousSpread ?? SIMULTANEOUS_FIRE_SPREAD;
            let together = 0; // simultaneous: the longest group, all starting at once
            this.incomingFire.forEach(function (this: AllWeaponFireAgainstShipAnimation, group: IncomingFire[]) {

                let extraTime = 0;

                if (!opts.skipLog) {
                    this.logAnimation.addLogEntryFire(group.map(function (entry) {
                        return entry.fireOrder;
                    }), this.time + this.duration);
                }

                const durations = group.map(function (this: AllWeaponFireAgainstShipAnimation, fire: IncomingFire) {
                    const ballistic = simultaneous && fire.weapon.ballistic && opts.ballisticSpread !== undefined;
                    extraTime = simultaneous ? Math.random() * (ballistic ? opts.ballisticSpread! : spread) : extraTime + Math.random() * 100 + 300;
                    // TS only (3d-renderer): fired during the movement, a shot may cross a moon or an asteroid that is
                    // between the two ships at that moment - then another moment of its spread with a clear line
                    // (clearShot.ts). No random draw is added: the stream is as it was.
                    if (simultaneous && !ballistic) {
                        const atEnd = opts.movementEndTime !== undefined ? Math.max(0, opts.movementEndTime - (this.time + this.duration)) : undefined;
                        extraTime = clearStartTime(extraTime, spread, (at) => shotClear.call(this, fire, at), atEnd);
                    }
                    return buildFireAnimations.call(this, fire, extraTime) + extraTime;
                }, this);

                const longest = durations.reduce(function (longest, current) {
                    if (current > longest) {
                        return current;
                    }
                    return longest;
                }, 0);
                if (simultaneous) together = Math.max(together, longest);
                else this.duration += longest;
            }, this);
            this.duration += together;

            this.duration += 1000;
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back: unknown, paused: unknown): void {
            this.animations.forEach(function (animation) {
                animation.render(now, total, last, delta, zoom, back, paused);
            });
        }

        getDuration(): number {
            return this.duration;
        }

        override cleanUp(): void {
            this.animations.forEach(function (animation) {
                animation.cleanUp();
            });
        }

        //[{ shipId, location, time }] for every section this animation shows being shot off.
        getSectionLosses(): SectionLoss[] {
            return this.systemDestroyedEffect ? this.systemDestroyedEffect.getSectionLosses() : [];
        }

        //[{ shipId, systemId, time }] for every fighter this animation shows destroyed.
        getCraftLosses(): ReturnType<SystemDestroyedEffect['getCraftLosses']> {
            return this.systemDestroyedEffect ? this.systemDestroyedEffect.getCraftLosses() : [];
        }
    }

    inheritLegacyConstructor(AllWeaponFireAgainstShipAnimation);
    legacyPrototype(AllWeaponFireAgainstShipAnimation, ['render', 'getDuration', 'cleanUp', 'getSectionLosses', 'getCraftLosses']);

    function groupByShipAndWeapon(incomingFire: IncomingFire[]): IncomingFire[][] {
        const grouped: Record<string, IncomingFire[]> = {};

        incomingFire.forEach(function (fire) {
            const key = fire.shooter.id + "-" + fire.weapon.constructor.name + "-" + fire.firingMode + '-' // called shots stay with the rest of the weapon's shots: grouped by the target ship, not the called system (user, 2026-12-16; legacy's split read an empty fire.calledid and never ran)
                + window.combatLog.logKindKey(fire.fireOrder, fire.shooter); //and log lines of different kinds - see combatLog.STANDALONE_LOG_KINDS
            if (grouped[key]) {
                grouped[key].push(fire);
            } else {
                grouped[key] = [fire];
            }
        });

        //can't sort main array directly...
        const groupedKeys = Object.keys(grouped);
        groupedKeys.sort(function (a, b) {
            //compare first object in both groups - every group should contain only fire by one shooter from one weapon, and by default at one target
            const obj1 = firstOf(valueAt(grouped, a));
            const obj2 = firstOf(valueAt(grouped, b));
            //Marcin Sawicki September 2019: use actual firing resolution order if possible! Same weapons firing at same target should have consecutive resolution more or less
            if (obj1.fireOrder.resolutionOrder > obj2.fireOrder.resolutionOrder) { //shots resolved earlier displayed earlier
                return 1;
            } else if (obj1.fireOrder.resolutionOrder < obj2.fireOrder.resolutionOrder) {
                return -1;
            }
            else if (obj1.shooter.flight && !obj2.shooter.flight) { //fighters after ships
                return 1;
            } else if (!obj1.shooter.flight && obj2.shooter.flight) { //fighters after ships
                return -1;
            } else if (obj1.weapon.priority !== obj2.weapon.priority) {
                return obj1.weapon.priority - obj2.weapon.priority;
            }
            else {
                let val = obj1.shooter.id - obj2.shooter.id;
                if (val == 0) val = (obj1.id as number) - (obj2.id as number); // resolved orders carry the server's numeric id
                return val;
            }
        });
        return groupedKeys.map(function (key) {
            return grouped[key]!;
        });
    }

    function buildFireAnimations(this: AllWeaponFireAgainstShipAnimation, incomingFire: IncomingFire, extraStartTime: number): number {

        const timeInterval = 50;

        seedrandom(incomingFire.id);

        let duration = 0;

        const shots = incomingFire.shots;
        let hits = incomingFire.hits;
        const misses = shots - hits;

        let firstMisses = Math.round(Math.random() * misses);
        let lastMisses = misses - firstMisses;

        let shotsFired = 0;

        let systemsDestroyed = getAmountOfSystemsDestroyed(incomingFire);
        let structuresDestroyed = getAmountOfStructuresDestroyed(incomingFire);

        while (firstMisses--) {
            duration = addAnimation.call(this, incomingFire, duration, false, timeInterval * shotsFired + extraStartTime, shotsFired);
            shotsFired++;
        }

        let destroyedNames = getSystemNamesDestroyed(incomingFire);
        // Fighter dropouts ride the same orange 'crit' channel as system criticals.
        let criticalNames: CritName[] = getSystemNamesCriticals(incomingFire).concat(getSystemNamesDisengaged(incomingFire));

        for (const i in criticalNames) {
            const crit = itemAt(criticalNames, i);
            if (!window.combatLog.critAnimations[crit.shipid]) {
                window.combatLog.critAnimations[crit.shipid] = [];
            }
            if (!(window.combatLog.critAnimations[crit.shipid] as Array<number | string>).includes(crit.systemid)) { // set just above
                (window.combatLog.critAnimations[crit.shipid] as Array<number | string>).push(crit.systemid);
            }
        }

        while (hits--) {
            const damageData = divideDamage(systemsDestroyed, structuresDestroyed, hits);
            systemsDestroyed = damageData.systemsDestroyed;
            structuresDestroyed = damageData.structuresDestroyed;
            const damage = damageData.damage;

            const picked = destroyedNames;
            const critNames = criticalNames;
            destroyedNames = [];
            criticalNames = [];

            duration = addAnimation.call(this, incomingFire, duration, true, timeInterval * shotsFired + extraStartTime, shotsFired, damage, picked, critNames);
            shotsFired++;
        }

        while (lastMisses--) {
            duration = addAnimation.call(this, incomingFire, duration, false, timeInterval * shotsFired + extraStartTime, shotsFired);
            shotsFired++;
        }

        return timeInterval * shotsFired + duration;
    }

    function addAnimation(this: AllWeaponFireAgainstShipAnimation, incomingFire: IncomingFire, duration: number, hit: boolean, time: number, shotsFired: number, damage?: number, damagedNames?: DestroyedName[], critNames?: CritName[]): number {
        const animation = buildAnimation.call(this, incomingFire, hit, time, shotsFired, damage, damagedNames, critNames);


        if (duration < animation.getDuration()) {
            duration = animation.getDuration();
        }

        this.animations.push(animation);
        return duration;
    }

    /** The damage classes of a ship's own events (see buildAnimation), and the time each takes in the replay (ms). */
    const SELF_EVENTS = new Set(['HyperspaceJump', 'JumpVortex', 'JumpVortexExit', 'JumpFailure', 'ContainmentBreach', 'SelfDestruct']);
    const SELF_EVENT_MS = 500;

    function buildAnimation(this: AllWeaponFireAgainstShipAnimation, incomingFire: IncomingFire, hit: boolean, time: number, shotsFired: number, damage?: number, damagedNames?: DestroyedName[], critNames?: CritName[]) {
        const THREE = window.THREE;
        const gamedata = window.gamedata;
        const shipManager = window.shipManager;

        const startTime = this.time + this.duration + time;
        const weapon = incomingFire.weapon;

        // a ship's own event recorded as a fire order of its RammingAttack system (a "trail": a missile):
        // its jump, its vortex opening, a reactor breach, a self-destruct. No shot: only the names of
        // what it destroyed float up (the jump, the vortex and the blast have their own animations)
        if (SELF_EVENTS.has(String(incomingFire.fireOrder.damageclass))) {
            if (hit && damagedNames && this.systemDestroyedEffect) {
                this.systemDestroyedEffect.add(getShipPositionAtTime.call(this, this.shipIcon, startTime), damagedNames, startTime);
            }
            return { render: function () {}, getDuration: function () { return SELF_EVENT_MS; }, cleanUp: function () {} };
        }

        //Some multi-mode weapons needs their current values adjusted, so borrowing some code from changeFiringMode()
        if (!mathlib.arrayIsEmpty(weapon.animationExplosionScaleArray)) weapon.animationExplosionScale = weapon.animationExplosionScaleArray[incomingFire.firingMode];
        if (!mathlib.arrayIsEmpty(weapon.noProjectileArray)) weapon.noProjectile = weapon.noProjectileArray[incomingFire.firingMode];

        const animationType = weapon.animationArray[incomingFire.firingMode] || weapon.animation;
        // (Computed but unused in the legacy code - the colour comes from weapon.animationColor below.)
        void (weapon.animationColorArray[incomingFire.firingMode] || weapon.animationColor);
        let startLocationTime = startTime;
        let fromLaunchHex = false;
        // the simultaneous replay launches ballistics during the movement, from the shooter as it is then
        const launchedLive = cinematic.get(this)?.ballisticSpread !== undefined;
        if (weapon.ballistic && !launchedLive && (!weapon.hasSpecialLaunchHexCalculation && incomingFire.fireOrder.targetid !== incomingFire.fireOrder.shooterid)) {//Some weapons target own ship e.g. Shield Reinforcement)) {
            startLocationTime = 0;
            fromLaunchHex = true;
        }

        let weaponOrigin;
        if (weapon.hasSpecialLaunchHexCalculation) {	//Weapons like proximity laser use a paired launcher weapon to originate the shot from somewhere OTHER than shooter.
            weaponOrigin = coordinateConverter.fromHexToGame(new Offset(firstOf(weapon.fireOrders).x as number, firstOf(weapon.fireOrders).y as number));//First fire order for Prox. laser is hextargeted, use this as origin.
        } else if (weapon.specialPosNoLauncher && incomingFire.fireOrder.targetid != -1) { //BL Launcher - So that Mine comes from hex it lands in.
            // ts-client-fixes: the order being animated, as the server's BallisticMineLauncher::getFiringHex (missile.php) -
            // only the mine's attack (targetid != -1) leaves from the landing hex. Legacy read targetid off the fireOrders ARRAY
            // (undefined != -1: always true).
            weaponOrigin = coordinateConverter.fromHexToGame(new Offset(firstOf(weapon.fireOrders).x as number, firstOf(weapon.fireOrders).y as number));
        } else if (shipManager.isHiddenUnit(incomingFire.shooter)) {
            //The Dust Zone's unit is parked far off the map; the dust is all round the unit it struck. From the
            //parking hex a trail ran ~23s (MissileEffect: distance / speed) - from here it is a brief impact.
            weaponOrigin = getShipPositionAtTime.call(this, this.shipIcon, startTime);
        } else if (fromLaunchHex) {
            //A ballistic leaves from its LAUNCH hex, where the movement animation starts (time 0) - before any of the
            //turn's movement, so before any forced move too. The forced-move positions in getShipPositionAtTime below
            //are for a ship as it stands later in the turn: they drew a pulled ship's missiles from the dragged-to hex.
            weaponOrigin = window.FireAnimationHelper.getShipPositionAtTime(this.shipIconContainer.getByShip(incomingFire.shooter), 0, this.movementAnimations);
        } else { //Everything else
            weaponOrigin = getShipPositionAtTime.call(this, this.shipIconContainer.getByShip(incomingFire.shooter), startLocationTime);
        }
        //We don't want any explosions when this fireOrder type gets animated.  Separate animation at end of turn will show jump.
        //JumpVortex (JUMP_POINTS_PLAN.md Stage 6) is the same shape: a log line wearing a fire
        //order's clothes, with the jump point's own swirl played separately by
        //ReplayAnimationStrategy.animateVortexLifecycle.
        //⚠️ JumpVortexExit is its BLUE twin (HYPERSPACE_IMPROVEMENTS_PLAN.md Item 1) and every site
        //that names one must name the other - they differ only in the log colour they earn.
        if (incomingFire.fireOrder.damageclass == "HyperspaceJump" || incomingFire.fireOrder.damageclass == "JumpVortex"
            || incomingFire.fireOrder.damageclass == "JumpVortexExit") {
            damage = 0;
            hit = false;
        }

        //Standardise color method and let noProjectile marker work here too - DK 01/25
        let color;
        let hasParticle = true; //Extra variable for Bolt Effect, to remove particle if needed e.g. rammingAttack
        if (weapon.noProjectile || incomingFire.fireOrder.damageclass == 'graviticShear' || incomingFire.fireOrder.damageclass == 'graviticPull') { //Some weapon like Spark Field shouldn't have projectiles - DK - 4 Jan 24
            color = new THREE.Color(0); // a comma expression in the legacy code: (0 / 255, 0 / 255, 0 / 255) === 0
            hasParticle = false;
        } else {
            color = new THREE.Color(
                itemAt(weapon.animationColor, 0) / 255,
                itemAt(weapon.animationColor, 1) / 255,
                itemAt(weapon.animationColor, 2) / 255
            );
        }

        // GraviticMine pull/shear should show only an explosion (no projectile launch animation or sound).
        if (incomingFire.fireOrder.damageclass === 'graviticPull' || incomingFire.fireOrder.damageclass === 'graviticShear') {
            const pullTargetPos = getShotTargetVariance(getShipPositionAtTime.call(this, this.shipIcon, startTime), incomingFire, shotsFired);
            const pullDuration = 1000;
            const glowExplosion = new window.Explosion(this.particleEmitterContainer, {
                size: 50 * weapon.animationExplosionScale,
                position: pullTargetPos,
                type: "glow",
                color: color,
                time: startTime
            });
            let damageExplosion: InstanceType<Window['Explosion']> | null = null;
            if (damage) {
                damageExplosion = new window.Explosion(this.particleEmitterContainer, {
                    size: 12 * damage + 12,
                    position: pullTargetPos,
                    type: ["gas", "pillar"][Math.round(Math.random() * 2)],
                    time: startTime
                });
            }

            if (hit && damagedNames && this.systemDestroyedEffect) {
                this.systemDestroyedEffect.add(pullTargetPos, damagedNames, startTime);
            }
            if (hit && critNames && this.systemDestroyedEffect) {
                this.systemDestroyedEffect.add(pullTargetPos, critNames, startTime, 'crit');
            }

            const TorpedoEffect = window.TorpedoEffect;
            if (typeof TorpedoEffect !== 'undefined' && !TorpedoEffect.cachedExplosionAudio) {
                TorpedoEffect.cachedExplosionAudio = new Audio("client/renderer/animationStrategy/animation/sound/ExplosionAudio.mp3");
            }

            const pullSoundVolume = 0.1;

            return {
                playedPullSound: false,
                render: function (this: { playedPullSound: boolean }, now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown) {
                    if ((total as number) >= startTime && !this.playedPullSound && gamedata.playAudio && !paused && !back) {
                        try {
                            const TorpedoEffect = window.TorpedoEffect;
                            if (typeof TorpedoEffect !== 'undefined' && TorpedoEffect.cachedExplosionAudio) {
                                const explosionSound = TorpedoEffect.cachedExplosionAudio.cloneNode(true) as HTMLAudioElement;
                                explosionSound.volume = pullSoundVolume;
                                explosionSound.currentTime = 0;
                                window.applyReplayPlaybackRate(explosionSound);
                                explosionSound.play().catch(function () { });
                            }
                            this.playedPullSound = true;
                        } catch (e) {
                            console.warn("GraviticMine explosion sound failed:", e);
                        }
                    }
                },
                getDuration: function () { return pullDuration; },
                cleanUp: function () {
                    glowExplosion.cleanUp();
                    if (damageExplosion) damageExplosion.cleanUp();
                }
            };
        }

        // 3D (BoltEffect, bolt3DFlight.ts): from the weapon's point on the shooter's model to the hit on the
        // target's - at a damaged system with a position, structure never (a structure hit is anywhere on the hull)
        const hitSystems = incomingFire.damagesCaused.filter((d) => !isStructure(d.system)).map((d) => d.system.id);
        const bolt3D = { shooterIcon: this.shipIconContainer.getByShip(incomingFire.shooter), weaponId: weapon.id, targetIcon: this.shipIcon, hitSystems };

        switch (animationType) {
            case "laser": {
                const _laser = new window.LaserEffect(weapon, weaponOrigin, this.shipIconContainer.getByShip(incomingFire.shooter), getShipPositionAtTime.call(this, this.shipIcon, startLocationTime), this.scene, {
                    size: 100 * weapon.animationExplosionScale,
                    color: color,
                    hit: hit,
                    time: startTime,
                    damage: damage,
                    damagedNames: damagedNames,
                    critNames: critNames,
                    systemDestroyedEffect: this.systemDestroyedEffect,
                    // 3D: the hit lands on the target's model (weaponOrigin3D.ts ModelImpact), at a damaged
                    // system with a position - structure never: a structure hit is anywhere on the hull
                    targetIcon: this.shipIcon,
                    hitSystems,
                    // the simultaneous replay: the beam lasts half as long (its fades as they are)
                    ...(cinematic.has(this) ? { duration: CINEMATIC_LASER_DURATION } : {})
                });
                const sparksAt = getShipPositionAtTime.call(this, this.shipIcon, startTime);
                const _laserSparks = hit ? new window.ImpactSparksEffect(this.scene, {
                    position: sparksAt,
                    color: color,
                    time: startTime
                }) : null;
                let sparksRaised = false;
                return {
                    render: function (now: number, total: number, last: number, delta: number, zoom: unknown, back: unknown, paused: unknown) {
                        _laser.render(now, total, last, delta, zoom, back, paused);
                        // 3D: the sparks go where the beam meets the hull (their particles sit at sparksAt)
                        const impact = _laser.impactAt;
                        if (_laserSparks && (impact || sparksRaised)) {
                            sparksRaised = Boolean(impact);
                            _laserSparks.emitterContainer.setPosition(impact ? { x: impact.x - sparksAt.x, y: impact.y - sparksAt.y, z: impact.z } : { x: 0, y: 0 });
                            raiseMeshes(emitterMeshes(_laserSparks.emitterContainer), sparksRaised);
                        }
                        if (_laserSparks) _laserSparks.render(now, total, last, delta, zoom, back, paused);
                    },
                    getDuration: function () { return _laser.getDuration(); },
                    cleanUp: function () {
                        _laser.cleanUp();
                        if (_laserSparks) _laserSparks.cleanUp();
                    }
                };
            }
            // Legacy: `case "ball":` handled a ProximityMine and otherwise FELL THROUGH into
            // `case "torpedo":`. TS forbids fall-through, so the two share one case here.
            case "ball":
            case "torpedo":
                if (animationType === "ball" && weapon.name === "ProximityMine") {
                    const targetPos = getShotTargetVariance(getShipPositionAtTime.call(this, this.shipIcon, startTime), incomingFire, shotsFired);
                    const duration = 1000;
                    const explosion = new window.Explosion(this.particleEmitterContainer, {
                        size: 60 * weapon.animationExplosionScale,
                        position: weaponOrigin,
                        type: "emp",
                        color: color,
                        time: startTime
                    });

                    if (hit && damagedNames && this.systemDestroyedEffect) {
                        this.systemDestroyedEffect.add(targetPos, damagedNames, startTime + 500);
                    }
                    if (hit && critNames && this.systemDestroyedEffect) {
                        this.systemDestroyedEffect.add(targetPos, critNames, startTime + 500, 'crit');
                    }

                    const soundVolume = 0.1;
                    const TorpedoEffect = window.TorpedoEffect;
                    if (typeof TorpedoEffect !== 'undefined' && !TorpedoEffect.cachedExplosionAudio) {
                        TorpedoEffect.cachedExplosionAudio = new Audio("client/renderer/animationStrategy/animation/sound/ExplosionAudio.mp3");
                    }

                    return {
                        playedImpactSound: false,
                        render: function (this: { playedImpactSound: boolean }, now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown) {
                            explosion.render(now, total, last, delta, zoom, back, paused);
                            if ((total as number) >= startTime && !this.playedImpactSound && gamedata.playAudio && !paused && !back) {
                                try {
                                    const TorpedoEffect = window.TorpedoEffect;
                                    if (typeof TorpedoEffect !== 'undefined' && TorpedoEffect.cachedExplosionAudio) {
                                        const explosionSound = TorpedoEffect.cachedExplosionAudio.cloneNode(true) as HTMLAudioElement;
                                        explosionSound.volume = soundVolume;
                                        explosionSound.currentTime = 0;
                                        window.applyReplayPlaybackRate(explosionSound);
                                        explosionSound.play().catch(function () { });
                                    }
                                    this.playedImpactSound = true;
                                } catch (e) {
                                    console.warn("Mine explosion sound failed:", e);
                                }
                            }
                        },
                        getDuration: function () { return duration; },
                        cleanUp: function () { explosion.cleanUp(); }
                    };
                }
                // Other weapons using ball/torpedo
                return new window.TorpedoEffect(this.particleEmitterContainer, {
                    size: 150 * weapon.animationExplosionScale,
                    origin: weaponOrigin,
                    target: getShotTargetVariance(getShipPositionAtTime.call(this, this.shipIcon, startTime), incomingFire, shotsFired),
                    color: color,
                    hit: hit,
                    damage: damage,
                    time: startTime,
                    damagedNames: damagedNames,
                    critNames: critNames,
                    systemDestroyedEffect: this.systemDestroyedEffect,
                    ...bolt3D // 3D (torpedo3D.ts): from and to the models
                });
            //case "beam": //Marcin Sawicki: to me, beam would be the same as laser - calling this animation "bolt" instead! No actual in game change, "beam" will still lead here by "default" option
            case "bolt":
                return new window.BoltEffect(this.particleEmitterContainer, {
                    size: 300 * weapon.animationExplosionScale,
                    origin: weaponOrigin,
                    target: getShotTargetVariance(getShipPositionAtTime.call(this, this.shipIcon, startTime), incomingFire, shotsFired),
                    color: color,
                    hit: hit,
                    damage: damage,
                    time: startTime,
                    damagedNames: damagedNames,
                    critNames: critNames,
                    hasParticle: hasParticle,
                    systemDestroyedEffect: this.systemDestroyedEffect,
                    ...bolt3D
                });
            case "trail":
                return new window.MissileEffect(this.particleEmitterContainer, {
                    size: 300 * weapon.animationExplosionScale,
                    origin: weaponOrigin,
                    target: getShotTargetVariance(getShipPositionAtTime.call(this, this.shipIcon, startTime), incomingFire, shotsFired),
                    color: color,
                    hit: hit,
                    damage: damage,
                    time: startTime,
                    damagedNames: damagedNames,
                    critNames: critNames,
                    hasParticle: hasParticle,
                    systemDestroyedEffect: this.systemDestroyedEffect,
                    // 3D (missile3DFlight.ts): from and to the models; where the target will be when it arrives
                    ...bolt3D,
                    targetAt: (at: number) => getShipPositionAtTime.call(this, this.shipIcon, at)
                });
            default:
                return new window.BoltEffect(this.particleEmitterContainer, {
                    size: 300 * weapon.animationExplosionScale,
                    origin: weaponOrigin,
                    target: getShotTargetVariance(getShipPositionAtTime.call(this, this.shipIcon, startTime), incomingFire, shotsFired),
                    color: color,
                    hit: hit,
                    damage: damage,
                    time: startTime,
                    damagedNames: damagedNames,
                    critNames: critNames,
                    hasParticle: hasParticle,
                    systemDestroyedEffect: this.systemDestroyedEffect,
                    ...bolt3D
                });
        }
    }

    function getSystemNamesDestroyed(incomingFire: IncomingFire): DestroyedName[] | undefined {
        if (incomingFire.fireOrder.damageclass === "HyperspaceJump" || incomingFire.fireOrder.damageclass === "JumpVortex"
            || incomingFire.fireOrder.damageclass === "JumpVortexExit") {   //the blue twin - see the note above
            return; // Return nothing if "HyperspaceJump", we don't want the text showing Primary Structure to show.
        }

        return incomingFire.damagesCaused.filter((damage) => damage.destroyed)
            .map((damage) => ({
                name: window.shipManager.systems.getDisplayName(damage.system),
                structure: isStructure(damage.system),
                section: getLostSection(damage, incomingFire),
                craft: getLostCraft(damage, incomingFire)
            }));
    }

    /* A destroyed NON-primary structure block is a section torn off the hull art
       (ShipIcon.setLostSections). Tagging it on the floating-text entry lets SystemDestroyedEffect
       note WHEN that text pops - the moment the killing shot lands - and the replay drops the section
       off the icon at exactly that moment (ReplayAnimationStrategy.animateSectionLoss, which reads it
       back through getSectionLosses). */
    function getLostSection(damage: DisplayedDamage, incomingFire: IncomingFire): { shipId: unknown; location: unknown } | null {
        if (!isStructure(damage.system) || damage.system.location == 0) return null;
        return {
            shipId: damage.system.ship ? damage.system.ship.id : incomingFire.fireOrder.targetid,
            location: damage.system.location
        };
    }

    /* A destroyed fighter of a flight: tagged like a section, so the replay fades it out when its text pops. */
    function getLostCraft(damage: DisplayedDamage, incomingFire: IncomingFire): { shipId: unknown; systemId: unknown } | null {
        const ship = (damage.system.ship ?? window.gamedata.getShip(incomingFire.fireOrder.targetid)) as { id?: unknown; flight?: unknown } | null | undefined;
        if (!ship || !ship.flight) return null;
        return { shipId: ship.id, systemId: damage.system.id };
    }

    function getSystemNamesCriticals(incomingFire: IncomingFire): CritName[] {
        const shipManager = window.shipManager;
        const turn = incomingFire.fireOrder.turn;

        const critSystemsRaw = incomingFire.damagesCaused
            // Absorption entries (Thirdspace / Thought / Trek shield projections, Shadow diffuser
            // tendrils) are now linked to their fire order so the combat log can report them,
            // which also brings them into damagesCaused. Those systems carry no ordinary
            // criticals, so keep them out of the floating crit names.
            .filter((damage) =>
                damage.damageclass !== "ThirdspaceShield"
                && damage.damageclass !== "ThoughtShield"
                && damage.damageclass !== "TrekShieldProjection"
                && damage.damageclass !== "TrekShieldFtr"
                && damage.damageclass !== "Tendril"
                && damage.damageclass !== "TendrilFtr"
            )
            .filter((damage) =>
                shipManager.criticals.sufferedCritThisTurn(damage.system, turn)
            )
            .filter((damage) => {
                if (!damage.system.ship) return false; // skip fighters
                const shown = window.combatLog.critAnimations[damage.system.ship.id] || [];
                return !shown.includes(damage.system.id);
            })
            .map((damage) => ({
                name: shipManager.systems.getDisplayName(damage.system),
                shipid: damage.system.ship.id,
                systemid: damage.system.id
            }));

        // --- NEW: remove duplicates inside this single incomingFire processing ---
        const unique: CritName[] = [];
        const seen = new Set<string>();

        for (const crit of critSystemsRaw) {
            const key = crit.shipid + "-" + crit.systemid;
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(crit);
            }
        }

        return unique;
    }

    // Fighter dropouts. Fighter craft are subsystems of a FighterFlight and have
    // no .ship back-reference, so getSystemNamesCriticals skips them. A craft that
    // took enough damage to DROP OUT gets a DisengagedFighter crit this turn; surface
    // those as orange floating text (same 'crit' channel as system criticals) keyed
    // on the target flight (fireOrder.targetid) instead of the missing system.ship.id.
    function getSystemNamesDisengaged(incomingFire: IncomingFire): CritName[] {
        const shipManager = window.shipManager;
        const turn = incomingFire.fireOrder.turn;
        const flightid = incomingFire.fireOrder.targetid;

        const dropouts = incomingFire.damagesCaused
            .filter((damage) =>
                !damage.system.ship &&
                shipManager.criticals.sufferedCritThisTurn(damage.system, turn) &&
                shipManager.criticals.hasCriticalOnTurn(damage.system, "DisengagedFighter", turn)
            )
            .filter((damage) => {
                const shown = window.combatLog.critAnimations[flightid] || [];
                return !shown.includes(damage.system.id);
            })
            .map((damage) => ({
                name: shipManager.systems.getDisplayName(damage.system),
                shipid: flightid,
                systemid: damage.system.id
            }));

        const unique: CritName[] = [];
        const seen = new Set<string>();
        for (const drop of dropouts) {
            const key = drop.shipid + "-" + drop.systemid;
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(drop);
            }
        }

        return unique;
    }

    /** How long after its start a shot's line is checked again (ms): a bolt is still on its way while the ships move. */
    const CLEAR_SHOT_FLIGHT_MS = 400;

    /** The cinematic replay: is a shot started `extra` ms into this animation clear of terrain, at its start and a moment later? */
    function shotClear(this: AllWeaponFireAgainstShipAnimation, fire: IncomingFire, extra: number): boolean {
        const shooter = this.shipIconContainer.getByShip(fire.shooter);
        if (!shooter) return true;
        const start = this.time + this.duration + extra;
        return [start, start + CLEAR_SHOT_FLIGHT_MS].every((at) => !lineBlocked(
            getShipPositionAtTime.call(this, shooter, at), getShipPositionAtTime.call(this, this.shipIcon, at), terrainCircles.call(this, at, [shooter, this.shipIcon])));
    }

    /** Where the board's line-of-sight-blocking terrain is at `at` (game units), as circles over its hexes: a moon's (or any round terrain's)
     *  Huge radius, a multi-hex asteroid's hexOffsets turned to its facing (weaponManager.getVortexHexBlock's footprint),
     *  moved along with the unit if it drifts. The shooter and the target are left out (shooting at an asteroid). */
    function terrainCircles(this: AllWeaponFireAgainstShipAnimation, at: number, leaveOut: ShipIcon[]): BlockingCircle[] {
        const circles: BlockingCircle[] = [];
        const hex = coordinateConverter.getHexDistance();
        // only what blocks line of sight: the server's blocked hexes (moons, asteroids; not dust clouds or meteor swarms)
        const blocked = new Set((window.gamedata?.blockedHexes || []).map((h: { q: number; r: number }) => h.q + ',' + h.r));
        if (blocked.size === 0) return circles;
        for (const icon of this.shipIconContainer.getArray()) {
            const ship = icon.ship as Ship;
            if (!ship || leaveOut.includes(icon) || !window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) continue;
            if (window.shipManager.isDestroyed(ship)) continue;
            const at0 = window.shipManager.getShipPosition(ship);
            if (!blocked.has(at0.q + ',' + at0.r)) continue;
            const now = getShipPositionAtTime.call(this, icon, at);
            if (ship.hexOffsets && ship.hexOffsets.length > 0) {
                const position = window.shipManager.getShipPosition(ship);
                const home = coordinateConverter.fromHexToGame(position);
                const facing = window.shipManager.movement.getLastCommitedMove(ship)?.facing || 0;
                for (const h of [position, ...ship.hexOffsets.map((offset) => mathlib.getRotatedHex(position, offset, facing))]) {
                    const centre = coordinateConverter.fromHexToGame(h);
                    circles.push({ x: now.x + centre.x - home.x, y: now.y + centre.y - home.y, r: hex / 2 });
                }
            } else {
                circles.push({ x: now.x, y: now.y, r: hex * ((ship.Huge || 0) + 0.5) });
            }
        }
        return circles;
    }

    function getShipPositionAtTime(this: AllWeaponFireAgainstShipAnimation, icon: ShipIcon, time: number): Point {
        if (!this.prefire && icon.preFireMovements && icon.preFireMovements.length > 0) {
            const lastMove = lastOf(icon.preFireMovements);
            return coordinateConverter.fromHexToGame(lastMove.position);
        }
        if (this.shiftedTo && this.shiftedTo[icon.shipId]) {
            return coordinateConverter.fromHexToGame(this.shiftedTo[icon.shipId]!.position);
        }
        return window.FireAnimationHelper.getShipPositionAtTime(icon, time, this.movementAnimations);
    }

    // ts-client-fixes: draws from the stream buildFireAnimations seeded with the fire's id. Legacy re-seeded it here on every
    // call, so every shot of a volley got the same scatter (only stretched by shotsFired); a replay of the same fire still
    // scatters the same way, as the seed is per fire.
    function getShotTargetVariance(target: Point, incomingFire: IncomingFire, shotsFired: number): Point {
        void incomingFire; // kept in the signature: every caller passes it

        const start = {
            x: target.x + Math.random() * 30 - 15,
            y: target.y + Math.random() * 30 - 15
        };

        start.x += (Math.random() * 10 - 5) * shotsFired;
        start.y += (Math.random() * 10 - 5) * shotsFired;

        return start;
    }

    function getAmountOfSystemsDestroyed(incomingFire: IncomingFire): number {
        return incomingFire.damagesCaused.filter(function (damage) {
            return !isStructure(damage.system);
        }).reduce(function (amount: number, damage) {
            return amount + (damage.destroyed ? 1 : 0);
        }, 0);
    }

    function getAmountOfStructuresDestroyed(incomingFire: IncomingFire): number {
        return incomingFire.damagesCaused.filter(function (damage) {
            return isStructure(damage.system);
        }).reduce(function (amount: number, damage) {
            return amount + (damage.destroyed ? 1 : 0);
        }, 0);
    }

    function divideDamage(systemsDestroyed: number, structuresDestroyed: number, hits: number): { systemsDestroyed: number; structuresDestroyed: number; damage: number } {

        if (hits < systemsDestroyed || hits < structuresDestroyed) {
            return {
                systemsDestroyed: 0,
                structuresDestroyed: 0,
                damage: systemsDestroyed + structuresDestroyed * 2
            };
        }

        const systems = Math.round(Math.random() * systemsDestroyed);
        const structure = Math.round(Math.random() * structuresDestroyed);

        return {
            systemsDestroyed: systemsDestroyed - systems,
            structuresDestroyed: structuresDestroyed - structure,
            damage: systems + structure * 2
        };
    }

    return AllWeaponFireAgainstShipAnimation;
}
