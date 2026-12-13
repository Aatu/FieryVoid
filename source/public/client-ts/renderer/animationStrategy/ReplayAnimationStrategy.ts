// Port of client/renderer/animationStrategy/ReplayAnimationStrategy.js (published as
// window.ReplayAnimationStrategy). Builds a turn's replay as one timeline of animations: terrain
// drift, movement (attached pods synced to their hosts), pre-fire weapons and pulls, hex-targeted
// fire, multi-target volleys, per-ship incoming fire, jump vortices forming and closing, ship
// destruction and jumps, and sections coming off the hull art.
//
// A class (its parent is ported, and it calls it first). Its legacy prototype is
// `Object.create(AnimationStrategy.prototype)` with no constructor reset, so an instance's
// `constructor` is AnimationStrategy. The other animation classes, gamedata, shipManager,
// weaponManager, damageManager, ShipIcon and hexagon are read from window at call time.
//
// ⚠️ createReplayAnimationStrategy(BuiltinAnimation) is the legacy IIFE. That file loads BEFORE
// animation/Animation.js, so at load time `Animation` was the BROWSER'S built-in Web Animations
// constructor, and the three helper animations below took their prototypes from it, not from the
// game's Animation (their constructors still call the game's, which is window.Animation by then).
// The loader passes in whatever window.Animation is at that point, so the port does the same.
// See TYPESCRIPT_CLIENT_REFACTOR.md.
import { inheritLegacyConstructor, legacyPrototype } from '../../legacyCompat';
import { mathlib } from '../../mathlib';
import type { ThreeObject } from '../../types/three';
import { AnimationStrategy } from './AnimationStrategy';
import type { Ship } from '../../model/ship';
import type { Weapon } from '../../model/shipSystem';
import type { FireOrder, IncomingFire, MovementEntry } from '../../types/entries';
import type { GameData } from '../../types/gamedata';
import { getSystemArray, lastOf } from '../../model/accessors';
import type { ShipMovementAnimation } from './animation/ShipMovementAnimation';
import type { Animation, AnimationConstructor } from './animation/Animation';
import type { ParticleEmitterContainer } from './animation/ParticleEmitterContainer';
import type { FlightIcon } from '../icon/FlightIcon';
import type { ShipIcon } from '../icon/ShipIcon';
import type { ShipIconContainer } from '../icon/ShipIconContainer';
import type { BallisticIconContainer } from '../icon/BallisticIconContainer';
import type { Offset } from '../../model/hexagon/Offset';
import type { Point } from '../../types/geometry';
import type { HexTargetedFire } from '../../types/entries';
import { GROUPED_REPLAY_KINDS, groupedKindOf, type GroupedReplayKind, type GroupedReplayWhen } from '../../groupedReplayKinds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type LogAnimation = InstanceType<Window['LogAnimation']>;
type DamageIndex = ReturnType<Window['weaponManager']['buildDamageIndex']>;

/** Where a unit stands at one end of a pre-fire move or a drift: built from a movement entry or an icon record
 *  (an Offset), or a drift's raw movement entry itself (a plain HexCoord). */
interface MoveState {
    position: Offset | MovementEntry['position'];
    facing: number;
    heading: number;
}

/** PreFireMovementAnimation: one icon from one movement state to another, in its own time window. */
interface PreFireMovementAnimation extends Animation {
    shipIcon: ShipIcon;
    startState: MoveState;
    endState: MoveState;
    time: number;
    duration: number;
    getDuration(): number;
    setTime(time: number): void;
    render(now: number, total: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown): void;
}
interface PreFireMovementAnimationConstructor {
    new (shipIcon: ShipIcon, startState: MoveState, endState: MoveState, startTime: number, duration: number): PreFireMovementAnimation;
    (this: PreFireMovementAnimation, shipIcon: ShipIcon, startState: MoveState, endState: MoveState, startTime: number, duration: number): void;
    prototype: PreFireMovementAnimation;
}

/** TerrainDriftAnimation: a PreFireMovementAnimation that also carries the field's terrain hexes. */
interface TerrainDriftAnimation extends PreFireMovementAnimation {
    ballisticIconContainer: BallisticIconContainer | null;
}
interface TerrainDriftAnimationConstructor {
    new (shipIcon: ShipIcon, startState: MoveState, endState: MoveState, startTime: number, duration: number, ballisticIconContainer: BallisticIconContainer | null): TerrainDriftAnimation;
    prototype: TerrainDriftAnimation;
}

/** SyncedIconAnimation: an attached pod's icon riding its host's movement animation. */
interface SyncedIconAnimation extends Animation {
    shipIcon: ShipIcon;
    hostAnimation: ShipMovementAnimation;
    detachMove: MovementEntry | null | undefined;
    detachFraction: number;
    duration: number;
    time: number;
    getDuration(): number;
    setTime(time: number): void;
    render(now: number, total: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown): void;
    getPositionAndFacingAtTime(time: number): { position: Point; facing: number; heading: number };
}
interface SyncedIconAnimationConstructor {
    new (shipIcon: ShipIcon, hostAnimation: ShipMovementAnimation, detachMove: MovementEntry | null | undefined): SyncedIconAnimation;
    prototype: SyncedIconAnimation;
}

/** One multi-target volley (collectVolleys): a shooter's volley-animated weapon and the orders it fired this turn. */
interface Volley {
    shooter: Ship;
    weapon: Weapon;
    orderIds: Set<string>;
    targetIds: Set<string>;
    hex: Offset | null; // the Shredder's aim point, from its aiming order
}

/** This turn's orders of each grouped replay kind (collectGroupedEffects), and every id they claim from the normal passes. */
interface GroupedEffects {
    kinds: { kind: GroupedReplayKind; orders: FireOrder[]; hexFires: HexTargetedFire[] }[];
    handledIds: Set<string>;
}

/** A section a fire animation shows destroyed (AllWeaponFireAgainstShipAnimation.getSectionLosses). */
interface SectionLoss {
    shipId: number;
    location: number;
    time: number;
}

export function createReplayAnimationStrategy(BuiltinAnimation: AnimationConstructor) {

    interface ReplayAnimationStrategy {
        ballisticIconContainer: BallisticIconContainer | null;
        gamedata: GameData;
        emitterContainer: ParticleEmitterContainer;
        scene: ThreeObject;
        movementAnimations: Record<string, ShipMovementAnimation | SyncedIconAnimation>;
        moveHexDuration: number;
        moveAnimationDuration: number;
        type: number;
        currentTime: number;
        endTime: number | null; // null until activate builds the timeline
        movementPhaseStartTime: number | null; // the same
        firingPhaseStartTime: number | null; // the same
        isDone(): boolean;
        toFiringPhase(): this;
        toMovementPhase(): this;
    }



    //ballisticIcons (optional): the BallisticIconContainer, so a drifting field's white terrain hexes can travel with it (animateTerrainDrift)
    // (Legacy: `AnimationStrategy.call(this)` with no arguments, then its own fields.)
    class ReplayAnimationStrategy extends AnimationStrategy {
        declare static type: { INFORMATIVE: number; PHASE: number; ALL: number };

        constructor(gamedata: GameData, shipIcons: ShipIconContainer, scene: ThreeObject, type?: number, ballisticIcons?: BallisticIconContainer) {
        super();
        this.shipIconContainer = shipIcons;
        this.ballisticIconContainer = ballisticIcons || null;
        this.gamedata = gamedata;
        this.turn = gamedata.turn;
        this.emitterContainer = new window.ParticleEmitterContainer(scene);
        this.animations.push(this.emitterContainer);
        this.emitterContainer.start();
        this.scene = scene;

        this.movementAnimations = {};

        this.moveHexDuration = 400;
        this.moveAnimationDuration = 2500;
        this.type = type || ReplayAnimationStrategy.type.INFORMATIVE;

        this.currentTime = 0;
        this.endTime = null;

        this.movementPhaseStartTime = null;
        this.firingPhaseStartTime = null;
        }
    }

    ReplayAnimationStrategy.type = {
        INFORMATIVE: 1,
        PHASE: 2,
        ALL: 3
    };


    ReplayAnimationStrategy.prototype.activate = function (this: ReplayAnimationStrategy) {
        buildAnimations.call(this);
        return this;
    };

    ReplayAnimationStrategy.prototype.deactivate = function (this: ReplayAnimationStrategy, scene: ThreeObject) {
        this.animations.forEach(function (animation) {
            animation.cleanUp(scene);
        });

        this.emitterContainer.cleanUp();

        this.gamedata.ships.forEach(function (this: ReplayAnimationStrategy, ship: Ship) {
            // Guard: gamedata is a singleton mutated in place by parseServerData,
            // so by the time deactivate runs the ship list may include new units
            // (e.g. flights/mines launched in a Pre-Turn Orders phase the local
            // player skipped) whose icons haven't been built yet.
            let icon = this.shipIconContainer.getByShip(ship);
            if (icon) {
                icon.show();
            }
        }, this);

        return this;
    };

    /* DONE IS PER DIRECTION. A replay that has played to its end sits PAST endTime, and one
       rewound to its start sits BELOW 0 - and the next Play/Rewind starts from exactly there,
       because fastSeek re-baselines the clock so the first frame moves it by 0. A direction-blind
       test therefore answered "done" on that first frame and ReplayPhaseStrategy.render paused
       it again at once: Rewind did nothing from the end, and Play nothing from a full rewind.
       Only the edge you are travelling TOWARDS can finish the replay. (Paused reads as forward -
       pause() clears goingBack - and a paused replay re-pausing is harmless.) */
    ReplayAnimationStrategy.prototype.isDone = function (this: ReplayAnimationStrategy) {
        if (this.goingBack) {
            return this.totalAnimationTime < 0;
        }
        return (this.endTime as number) < this.totalAnimationTime; // TYPE-ODDITY: null before activate (null < n compares as 0)
    };

    ReplayAnimationStrategy.prototype.update = function (this: ReplayAnimationStrategy) {
        return this;
    };

    ReplayAnimationStrategy.prototype.toFiringPhase = function (this: ReplayAnimationStrategy) {
        this.goToTime(this.firingPhaseStartTime as number)
        return this;
    };

    ReplayAnimationStrategy.prototype.toMovementPhase = function (this: ReplayAnimationStrategy) {
        this.goToTime(this.movementPhaseStartTime as number)
        return this;
    };

    function buildAnimations(this: ReplayAnimationStrategy) {

        let time = 0;
        let logAnimation = new window.LogAnimation();
        this.animations.push(logAnimation);
        let grouped = collectGroupedEffects.call(this);

        this.movementPhaseStartTime = time;
        // The turn-start grouped kinds (EM Storm: "at the start of each turn") open the replay, before any unit moves
        time = animateGroupedEffects.call(this, time, logAnimation, grouped, 'turnStart', {});
        time = animateMovement.call(this, time);
        this.firingPhaseStartTime = time;
        time = animateWeaponPreFire.call(this, time, logAnimation, grouped);
        time = animateWeaponFire.call(this, time, logAnimation, grouped);
        time = animateVortexLifecycle.call(this, time);
        time = animateShipDestruction.call(this, time, logAnimation);
        time += 100;

        this.endTime = time;
    }

    /* DRIFTING TERRAIN (server: TerrainDrift) - every asteroid and meteor swarm that drifted at the start of this turn
       moves its one hex here, all of them at once and before any unit's own movement, as it happened. Each is then
       marked done so the per-unit loop gives it no slot or camera pan of its own: with a whole field drifting that
       would be a pan per rock. Played from the raw rows - the row before the 'drift' row is where the field stood, even
       when that was its 'start' row, which the icon's movement list leaves out.
       ⚠️ A field that STAYED put has a 'drift' row in its own hex (the server writes one every turn) and gets an animation
       too - a still one. Taking a unit out of the loop takes away the one thing that places its icon in a replay: a
       field that stayed on turn 2 kept the hex the live turn-3 board had left it on, a hex away from its white outline
       (user report, game 4552). The drift step only takes time when something actually moved. */
    function animateTerrainDrift(this: ReplayAnimationStrategy, time: number, animatedShips: Record<string, boolean>) {
        let turn = this.turn;
        let drifts: { ship: Ship; from: MovementEntry; to: MovementEntry; moved: boolean }[] = [];
        this.gamedata.ships.forEach(function (ship: Ship) {
            let moves = ship.movement || [];
            for (const [i, move] of moves.entries()) {
                if (i === 0) continue; // the loop starts at the second move
                if (move.type === 'drift' && move.turn === turn) {
                    animatedShips[ship.id] = true;
                    let from = moves[i - 1]!, to = move; // i >= 1, so the previous move exists
                    let moved = from.position.q !== to.position.q || from.position.r !== to.position.r || from.heading !== to.heading;
                    drifts.push({ ship: ship, from: from, to: to, moved: moved });
                    break;
                }
            }
        });
        if (drifts.length === 0) return time;

        let informative = this.type === ReplayAnimationStrategy.type.INFORMATIVE;
        let duration = informative ? this.moveHexDuration * 2 : this.moveAnimationDuration;
        drifts.forEach(function (this: ReplayAnimationStrategy, drift) {
            let icon = this.shipIconContainer.getByShip(drift.ship);
            if (!icon) return;
            this.animations.push(new TerrainDriftAnimation(icon, drift.from, drift.to, time, duration, this.ballisticIconContainer));
        }, this);

        let anyMoved = drifts.some(function (drift) { return drift.moved; });
        return (informative && anyMoved) ? time + duration : time;
    }

    function animateMovement(this: ReplayAnimationStrategy, time: number) {
        let animatedShips: Record<string, boolean> = {}; // Track ships already fully processed
        time = animateTerrainDrift.call(this, time, animatedShips);

        // Helper: get host ID from this ship's raw movement orders
        let self = this;
        let getShipMovementsThisTurn = function (ship: Ship) {
            if (!ship.movement) return [];
            return ship.movement.filter(function (m) { return m.turn === self.turn; });
        };

        let getHostIdFromMovements = function (ship: Ship) {
            let moves = getShipMovementsThisTurn(ship);
            for (const move of moves) {
                if (move.type === 'attached' || move.type === 'detach') {
                    return move.value;
                }
            }
            return null;
        };

        // Helper: check for detach order
        let hasDetachOrder = function (ship: Ship) {
            return getShipMovementsThisTurn(ship).some(function (m) { return m.type === 'detach'; });
        };

        // Helper: get the detach move object (raw)
        let getDetachMove = function (ship: Ship) {
            return getShipMovementsThisTurn(ship).find(function (m) { return m.type === 'detach'; });
        };

        this.gamedata.ships.forEach(function (this: ReplayAnimationStrategy, ship: Ship, index: number) {
            if (animatedShips[ship.id]) return;

            // Detect attachment from movement orders (ship.attached is cleared by server after detach)
            let hostIdFromMoves = getHostIdFromMovements(ship);
            let isDetachingPodAfterHost = false;

            if (hostIdFromMoves) {
                let isAttachedAtStart = Object.keys(ship.attached || {}).length > 0;
                if (!isAttachedAtStart) {
                    // It attached mid-turn (e.g. Grappling Claw). Treat as independent ship for this turn.
                    hostIdFromMoves = null;
                } else {
                    let host = this.gamedata.getShip(hostIdFromMoves);
                    if (host) {
                        let hostIndex = this.gamedata.ships.indexOf(host);
                        let detached = hasDetachOrder(ship);

                        if (!detached) {
                            // Permanently attached this turn - fully handled by host's slot
                            return;
                        }

                        if (index > hostIndex) {
                            // Pod detaches and its initiative is AFTER the host.
                            // The host's slot already created a SyncedIconAnimation for it.
                            // Now we create its independent post-detach animation.
                            isDetachingPodAfterHost = true;
                        }
                        // If index < hostIndex: pod detaches but moves BEFORE host.
                        // Falls through normally to animate all its moves independently.
                    }
                }
            }

            // Build the group: the ship itself, plus any pods to sync
            let group = [ship];
            let podsToSync: { ship: Ship; detaches: boolean }[] = [];

            if (!isDetachingPodAfterHost) {
                // Find pods attached to this ship via their movement orders
                this.gamedata.ships.forEach(function (otherShip: Ship) {
                    if (animatedShips[otherShip.id] || otherShip.id === ship.id) return;

                    let otherHostId = getHostIdFromMovements(otherShip);
                    if (otherHostId && otherHostId == ship.id) {
                        let isOtherAttachedAtStart = Object.keys(otherShip.attached || {}).length > 0;
                        if (isOtherAttachedAtStart) {
                            let otherDetaches = hasDetachOrder(otherShip);
                            podsToSync.push({ ship: otherShip, detaches: otherDetaches });
                        }
                    }
                });
            }


            let maxDuration = 0;
            let groupAnimations: { ship: Ship; animation: ShipMovementAnimation | SyncedIconAnimation }[] = [];
            let startPosition = null as Point | null; // cast, not annotation: both are set inside the forEach callback below, which narrowing can't follow
            let hostAnimation = null as ShipMovementAnimation | null;

            // First pass: create movement animations for the group
            group.forEach(function (this: ReplayAnimationStrategy, member) {
                // Filter out undetected stealth ships
                if (!window.gamedata.isMyorMyTeamShip(member)) {
                    if (member.trueStealth && !window.shipManager.isDetected(member)) {
                        if (!window.weaponManager.shipHasFiringOrder(member)) {
                            animatedShips[member.id] = true;
                            return;
                        }
                    }
                }

                // A unit launched at the END of this turn spent it aboard its carrier (see
                // shipManager.shouldBeHidden). Its launch 'deploy' row would otherwise give it a
                // movement, panning the camera to an empty hex.
                if (member.hangarLaunchTurn != null && member.hangarLaunchTurn >= this.turn) {
                    animatedShips[member.id] = true;
                    return;
                }

                let icon = this.shipIconContainer.getByShip(member);
                let detachMove = isDetachingPodAfterHost ? getDetachMove(member) : null;
                let animation = new window.ShipMovementAnimation(icon, this.turn, this.shipIconContainer, detachMove);
                setMovementAnimationDuration.call(this, animation);

                animation.cameraFollow = false;

                if (member.id === ship.id) {
                    hostAnimation = animation;
                }

                if (animation.getLength() > 0) {
                    if (!startPosition || member.id === ship.id) {
                        startPosition = animation.getStartPosition();
                        animation.cameraFollow = true;
                    }
                    maxDuration = Math.max(maxDuration, animation.getDuration());
                }

                groupAnimations.push({ ship: member, animation: animation });
                animatedShips[member.id] = true;
            }, this);

            // Create synced animations for attached pods
            if (hostAnimation && podsToSync.length > 0) {
                podsToSync.forEach(function (this: ReplayAnimationStrategy, entry) {
                    let podIcon = this.shipIconContainer.getByShip(entry.ship);
                    let detachMove = entry.detaches ? getDetachMove(entry.ship) : null;
                    let syncedAnim = new SyncedIconAnimation(podIcon, hostAnimation as ShipMovementAnimation, detachMove); // set: checked just above, outside this callback

                    groupAnimations.push({ ship: entry.ship, animation: syncedAnim });

                    if (entry.detaches) {
                        // Pod will get its own independent animation at its own initiative slot
                        podIcon.hasPriorSyncedAnimation = true;
                    } else {
                        // Permanently attached - no independent animation needed
                        animatedShips[entry.ship.id] = true;
                    }
                }, this);
            }

            // Add camera pan if needed
            if (startPosition) {
                let cameraAnimation = new window.CameraPositionAnimation(startPosition, time, 0);
                this.animations.push(cameraAnimation);
                time += cameraAnimation.getDuration();
            }

            // Second pass: set the correct start time (after camera pan)
            groupAnimations.forEach(function (this: ReplayAnimationStrategy, entry) {
                entry.animation.setTime(time);
                this.animations.push(entry.animation);
                this.movementAnimations[entry.ship.id] = entry.animation;
            }, this);

            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time += maxDuration;
            }

        }, this);

        return time;
    }


    /* ⭐ GROUPED REPLAY EFFECTS (plans/GROUPED_REPLAY_EFFECTS_PLAN.md, groupedReplayKinds.ts).
     *
     * This turn's orders of each grouped kind - EM Storm, Dust, Defensive Plasma Web - and the ids they claim. The
     * filters mirror the normal passes' (this turn, resolved, not terrain return damage, a type those passes draw), so
     * an id claimed here is always one a normal pass would otherwise have drawn. A hex shot is claimed only when
     * getAllHexTargetedBallistics offers it (it hides some shooters' hex orders from enemies), so the grouped pass
     * never draws one the normal pass would have kept hidden. */
    function collectGroupedEffects(this: ReplayAnimationStrategy): GroupedEffects {
        let byKind = new Map<GroupedReplayKind, GroupedEffects['kinds'][number]>();
        let handledIds = new Set<string>();
        let hexById = new Map<string, HexTargetedFire>();
        window.weaponManager.getAllHexTargetedBallistics().forEach(function (f) {
            if (f && f.fireOrder) hexById.set(String(f.fireOrder.id), f);
        });

        this.gamedata.ships.forEach(function (this: ReplayAnimationStrategy, shooter: Ship) {
            window.weaponManager.getAllFireOrders(shooter).forEach(function (this: ReplayAnimationStrategy, fire: FireOrder) {
                if (fire.turn != this.turn) return;
                if (fire.type !== 'normal' && fire.type !== 'ballistic' && fire.type !== 'prefiring') return;
                if (!window.weaponManager.isResolvedFireOrder(fire)) return;
                if (window.weaponManager.isTerrainReturnDamage(fire)) return;

                let weapon = window.shipManager.systems.getSystem(shooter, fire.weaponid) as Weapon | null;
                let kind = groupedKindOf(fire, shooter, weapon);
                if (!kind) return;

                let hexFire = hexById.get(String(fire.id));
                if (kind.style === 'hexShot' && !hexFire) return;

                if (!byKind.has(kind)) byKind.set(kind, { kind: kind, orders: [], hexFires: [] });
                let group = byKind.get(kind) as GroupedEffects['kinds'][number]; // set just above
                group.orders.push(fire);
                if (kind.style === 'hexShot') group.hexFires.push(hexFire as HexTargetedFire); // checked above
                handledIds.add(String(fire.id));
            }, this);
        }, this);

        return {
            kinds: GROUPED_REPLAY_KINDS.filter(function (kind) { return byKind.has(kind); }).map(function (kind) { return byKind.get(kind)!; }),
            handledIds: handledIds
        };
    }

    // The least time a grouped kind holds the replay for, so its log entry can be read; also an EM flash's length.
    let GROUPED_MIN_DURATION = 1500;

    /* Plays each grouped kind of one `when` ONCE: every unit of the kind at the same start time, no camera move, and ONE
     * log entry (combatLog.logGroupedEntry) a moment after the kind starts. Kinds play back to back in GROUPED_REPLAY_KINDS
     * order. Called twice: 'turnStart' before animateMovement, 'firing' as Pre-Fire Pass 0b.
     * ⚠️ Each kind's log entry gets its own time (+1, +2... past its start): LogAnimation silently drops the second of
     * two entries sharing a time, and outside INFORMATIVE replays the kinds do not advance the clock.
     * pulledTo: units a Gravity Well dragged in Pass 0 - struck, and flashed, where the drag left them ('firing' only). */
    function animateGroupedEffects(this: ReplayAnimationStrategy, time: number, logAnimation: LogAnimation, grouped: GroupedEffects, when: GroupedReplayWhen, pulledTo: Record<string, MoveState>) {
        let shipList: Ship[] = [];
        this.gamedata.ships.forEach(function (shp) { shipList.push(shp); });
        let damageIndex: DamageIndex | null = null;
        let kinds = grouped.kinds.filter(function (group) { return (group.kind.when || 'firing') === when; });

        kinds.forEach(function (this: ReplayAnimationStrategy, group, index: number) {
            let kind = group.kind;
            let start = time;
            let duration = GROUPED_MIN_DURATION;
            let ids = new Set(group.orders.map(function (fire) { return String(fire.id); }));
            let targetIds = new Set(group.orders.map(function (fire) { return String(fire.targetid); }));
            let targets = shipList.filter(function (ship) { return targetIds.has(String(ship.id)); });

            logAnimation.addLogEntryGrouped(kind, window.combatLog.groupByShipAndWeapon(group.orders), start + 1 + index);

            if (kind.style === 'impact') {
                if (!damageIndex) damageIndex = window.weaponManager.buildDamageIndex(this.gamedata.ships);
                targets.forEach(function (this: ReplayAnimationStrategy, ship: Ship) {
                    let againstShip = group.orders.filter(function (fire) { return String(fire.targetid) === String(ship.id); });
                    [true, false].forEach(function (this: ReplayAnimationStrategy, prefire: boolean) {
                        let any = againstShip.some(function (fire) { return (fire.type === 'prefiring') === prefire; });
                        if (!any) return;
                        let animation = new window.AllWeaponFireAgainstShipAnimation(
                            ship, this.shipIconContainer, this.emitterContainer, this.gamedata, start, this.scene,
                            this.movementAnimations, logAnimation, prefire,
                            {
                                damageIndex: prefire ? undefined : damageIndex as DamageIndex,
                                skipCamera: true,
                                skipLog: true,
                                shiftedTo: prefire ? pulledTo : null,
                                fireOrderFilter: function (fire: IncomingFire) { return ids.has(String(fire.id)); }
                            }
                        );
                        this.animations.push(animation);
                        duration = Math.max(duration, animation.getDuration());
                    }, this);
                }, this);
            } else if (kind.style === 'flash') {
                let rgb = kind.color || [255, 255, 255];
                let color = new window.THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
                targets.forEach(function (this: ReplayAnimationStrategy, ship: Ship) {
                    if (window.shipManager.shouldBeHidden(ship)) return; //never place a flash on a unit this viewer cannot see
                    let icon = this.shipIconContainer.getByShip(ship);
                    if (!icon) return;
                    let position = when === 'turnStart'
                        ? startOfTurnPosition.call(this, icon)
                        : pulledTo[ship.id]
                        ? window.coordinateConverter.fromHexToGame((pulledTo[ship.id] as MoveState).position as Offset) // checked just above
                        : window.FireAnimationHelper.getShipPositionAtTime(icon, start, this.movementAnimations);
                    if (!position || isNaN(position.x) || isNaN(position.y)) return;
                    this.animations.push(new window.Explosion(this.emitterContainer, {
                        size: 40,
                        position: position,
                        type: 'emp',
                        color: color,
                        time: start,
                        duration: GROUPED_MIN_DURATION
                    }));
                }, this);
            } else if (kind.style === 'hexShot') {
                group.hexFires.forEach(function (this: ReplayAnimationStrategy, fire: HexTargetedFire) {
                    let animation = new window.HexTargetedWeaponFireAnimation(
                        start, this.movementAnimations, this.shipIconContainer, this.turn, this.emitterContainer, logAnimation,
                        [fire], { skipCamera: true, skipLog: true }
                    );
                    this.animations.push(animation);
                    duration = Math.max(duration, animation.getDuration());
                }, this);
            }

            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time += duration;
            }
        }, this);

        return time;
    }

    /* Where a unit stood before this turn's movement, for a 'turnStart' kind: this.movementAnimations is still empty
       then. A movement animation asked about a moment before it starts answers its start position - the same place
       the replay shows the unit until its own move begins - so build one for the unit and ask it (building one only
       works out its curves). */
    function startOfTurnPosition(this: ReplayAnimationStrategy, icon: ShipIcon): Point {
        let probe = new window.ShipMovementAnimation(icon, this.turn, this.shipIconContainer);
        return probe.getPositionAndFacingAtTime(-1).position;
    }

    function animateWeaponPreFire(this: ReplayAnimationStrategy, time: number, logAnimation: LogAnimation, grouped: GroupedEffects) {
        let shipList: Ship[] = [];
        this.gamedata.ships.forEach(function (shp) { shipList.push(shp); });

        shipList.sort(function (a, b) {
            if (a.flight && !b.flight) return -1;
            if (!a.flight && b.flight) return 1;
            if (a.pointCost > b.pointCost) return 1;
            if (a.pointCost < b.pointCost) return -1;
            return 0;
        });

        // Per-ship map of movement IDs already animated (to avoid duplicates across passes)
        let handledMovementsByShip: Record<string, MovementEntry['id'][]> = {};

        /* Pass 0: GRAVITY WELL PULLS (GRAVITY_WELL_PLAN.md). The pull happens as Movement closes, before any
           Pre-Firing weapon, so it plays first: each pulled unit's log line, then its drag. pulledTo keeps where the
           drag left it, because everything after this reads positions from the movement animation, which stops where
           the unit's OWN movement ended: Passes 1 and 2 start a later forced move from it, and Pass 2 plays the hits
           there - so a unit dragged into the well is struck in the well's hex, after the drag. */
        let pulledTo: Record<string, MoveState> = {};
        let isGravityPull = function (fire: IncomingFire) {
            return fire.fireOrder && fire.fireOrder.damageclass === 'GravityWellPull';
        };

        shipList.forEach(function (this: ReplayAnimationStrategy, ship) {
            let icon = this.shipIconContainer.getByShip(ship);
            if (!icon || !icon.preFireMovements) return;
            let pulls = icon.preFireMovements.filter(function (m) { return m.type === 'gravity'; });
            if (pulls.length === 0) return;

            let startBase = icon.getEndMovementOnTurn(this.turn) || icon.getLastMovementOnTurn(this.turn);
            if (!startBase) return;

            let lineAnimation = new window.AllWeaponFireAgainstShipAnimation(
                ship,
                this.shipIconContainer,
                this.emitterContainer,
                this.gamedata,
                time,
                this.scene,
                this.movementAnimations,
                logAnimation,
                true,
                { fireOrderFilter: isGravityPull }
            );
            this.animations.push(lineAnimation);

            let pullMoveTime = time + lineAnimation.getDuration();
            let currentStartState = {
                position: new window.hexagon.Offset(startBase.position),
                facing: startBase.facing,
                heading: startBase.heading
            };
            handledMovementsByShip[ship.id] = handledMovementsByShip[ship.id] || [];

            pulls.forEach(function (this: ReplayAnimationStrategy, movement: MovementEntry) {
                let endState = {
                    position: new window.hexagon.Offset(movement.position),
                    facing: movement.facing,
                    heading: movement.heading
                };
                let pullAnimation = new PreFireMovementAnimation(icon, currentStartState, endState, pullMoveTime, this.moveHexDuration);
                this.animations.push(pullAnimation);
                if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                    pullMoveTime += pullAnimation.getDuration();
                }
                currentStartState = endState;
                (handledMovementsByShip[ship.id] as MovementEntry['id'][]).push(movement.id); // set above
            }, this);

            pulledTo[ship.id] = currentStartState;

            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time = pullMoveTime;
            }
        }, this);

        // Pass 0b: the firing GROUPED kinds (Dust, Defensive Plasma Web...), each once for every unit. After the pulls,
        // so a dragged unit is struck where the drag left it; before every other shot, so they open the firing section.
        // (The turn-start kinds - EM Storm - played before movement: buildAnimations.)
        time = animateGroupedEffects.call(this, time, logAnimation, grouped, 'firing', pulledTo);

        // Pass 1: Hex Targeted PreFire (always first, matching animateWeaponFire ordering)
        let allHexBallistics = window.weaponManager.getAllHexTargetedBallistics().filter(function (f) {
            return !(f && f.fireOrder && grouped.handledIds.has(String(f.fireOrder.id)));
        });
        // Track which hex fire order IDs are handled in prefire so animateWeaponFire can skip them
        let handledHexFireOrderIds: Record<string, boolean> = {};

        /* Every fire order id in play, so isOwnHexPreFireMove below can tell a movement.value
           that REFERENCES a fire order from one that merely happens to hold a number. */
        let allFireOrderIds = new Set<string>();
        this.gamedata.ships.forEach(function (shp) {
            window.weaponManager.getAllFireOrders(shp).forEach(function (f) {
                allFireOrderIds.add(String(f.id));
            });
        });

        /* Does this preFire movement belong to Pass 1 - i.e. was it caused by one of the
           shooting ship's OWN hex-targeted preFire orders?

           The guard this replaces exists to leave a move caused by ANOTHER ship's per-target
           effect (a GraviticMine pulling its own launcher) to Pass 2, so the explosion plays
           before the move. That intent is right, but movement.value is not the reliable key it
           looks like, and self-displacement weapons stopped moving their sprite as a result:

             - tac_shipmovement.value is varchar(100), so it reaches the client as a STRING,
               while tac_fireorder.id is int(11) and arrives as a NUMBER. The old test used
               Array.indexOf, which compares with ===, so the id path matched NOTHING. Pass 2
               compares with == and was unaffected - which is exactly why mine pulls and
               augmenter shifts kept working while hex-targeted self-jumps stopped.
             - Transverse Drive and Warp Drive (MicroJumpSystem) do not put a fire order id in
               value at all. doTransverseJump/doWarpJump store the jump DISTANCE, so no id
               comparison of any kind can match them.

           So: when value really does name a fire order, keep the original rule (ours only if
           that order is one of this ship's own hex-targeted ones) - now string-normalised so it
           can actually match. When value names no fire order, it is not a reference, and we fall
           back to what is always true of a self-jump: the ship ended up in the hex its own
           hex-targeted order was aimed at. Both jump weapons rewrite fireOrder.x/y when the jump
           deviates, so the destination stays authoritative.

           Gating the hex fallback on "value is not a fire-order reference" is what keeps it from
           re-stealing the case the guard was added for: a GraviticMine pull carries a real fire
           order id, and a launcher dragged into the very hex it lobbed the mine at would
           otherwise match on destination. tac_fireorder.x/y are varchar too, hence Number() on
           both sides rather than hexagon.Offset.equals, which compares with ===. */
        let isOwnHexPreFireMove = function (movement: MovementEntry, ownHexOrders: FireOrder[]) {
            let value = String(movement.value);

            if (allFireOrderIds.has(value)) {
                return ownHexOrders.some(function (order) {
                    return String(order.id) === value;
                });
            }

            let destQ = Number(movement.position ? movement.position.q : NaN);
            let destR = Number(movement.position ? movement.position.r : NaN);
            if (!isFinite(destQ) || !isFinite(destR)) return false;

            return ownHexOrders.some(function (order) {
                return Number(order.x) === destQ && Number(order.y) === destR;
            });
        };

        shipList.forEach(function (this: ReplayAnimationStrategy, ship) {
            let firesForThisShip = allHexBallistics.filter(function (f) {
                return f && (f.shooter === ship || (f.shooter as Ship | Ship['id']) === ship.id); // TYPE-ODDITY: shooter is always the Ship, so the id test never matches
            });

            // Accept "prefiring" type, or "ballistic" with preFires weapon (e.g. GraviticMine):
            // the DB may not persist the type promotion from "ballistic" → "prefiring".
            let hexes = firesForThisShip.filter((f) => f.fireOrder?.type == "prefiring" || (f.fireOrder?.type == "ballistic" && f.weapon?.preFires));

            if (hexes.length > 0) {
                let hexAnim = new window.HexTargetedWeaponFireAnimation(
                    time,
                    this.movementAnimations,
                    this.shipIconContainer,
                    this.turn,
                    this.emitterContainer,
                    logAnimation,
                    hexes
                );

                this.animations.push(hexAnim);

                let hexAnimEndTime = time + hexAnim.getDuration();
                let hexPreFireMoveTime = hexAnimEndTime;

                // Hex-targeted preFire orders cause the shooting ship to teleport/move.
                // If this ship has preFire movements, animate them after the hex animation.
                let shooterIcon = this.shipIconContainer.getByShip(ship);
                if (shooterIcon && shooterIcon.preFireMovements && shooterIcon.preFireMovements.length > 0) {
                    // Get the starting state for this ship (end of normal movement on this turn - or of a Gravity Well's pull, Pass 0)
                    let startBase = pulledTo[ship.id] || shooterIcon.getEndMovementOnTurn(this.turn);
                    if (!startBase) {
                        startBase = shooterIcon.getLastMovementOnTurn(this.turn);
                    }
                    if (startBase) {
                        let currentStartState = {
                            position: new window.hexagon.Offset(startBase.position),
                            facing: startBase.facing,
                            heading: startBase.heading
                        };

                        if (!handledMovementsByShip[ship.id]) {
                            handledMovementsByShip[ship.id] = [];
                        }

                        // Only animate preFire moves caused by THIS ship's own hex-targeted
                        // weapons (e.g. self-displacement like Transverse Drive / Warp Drive).
                        // Moves caused by another ship's per-target effect — e.g. a GraviticMine
                        // pulling its own launcher — are left to Pass 2 so the explosion against
                        // the moved ship plays before the move (matching the behaviour seen for
                        // non-launcher pulled ships). See isOwnHexPreFireMove for why this is not
                        // the plain movement.value/fireOrder.id comparison it looks like it
                        // should be.
                        let ownHexOrders = hexes.map(function (h) { return h.fireOrder; })
                            .filter(function (order: FireOrder) { return order; });

                        for (const movement of shooterIcon.preFireMovements) {

                            if (!isOwnHexPreFireMove(movement, ownHexOrders)) {
                                continue;
                            }

                            let endState = {
                                position: new window.hexagon.Offset(movement.position),
                                facing: movement.facing,
                                heading: movement.heading
                            };

                            let preFireMoveAnimation = new PreFireMovementAnimation(
                                shooterIcon,
                                currentStartState,
                                endState,
                                hexPreFireMoveTime,
                                this.moveHexDuration * 1.5 // Short but visible
                            );

                            this.animations.push(preFireMoveAnimation);

                            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                                hexPreFireMoveTime += preFireMoveAnimation.getDuration();
                            }

                            currentStartState = endState;
                            (handledMovementsByShip[ship.id] as MovementEntry['id'][]).push(movement.id); // set above
                        }
                    }
                }

                if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                    time = Math.max(hexAnimEndTime, hexPreFireMoveTime);
                }
            }

        }, this);

        // Pass 2: Incoming Direct PreFire (Standard Exchanges)
        shipList.forEach(function (this: ReplayAnimationStrategy, ship) {
            let handledMovements = handledMovementsByShip[ship.id] || [];
            let perShipAnimation = new window.AllWeaponFireAgainstShipAnimation(
                ship,
                this.shipIconContainer,
                this.emitterContainer,
                this.gamedata,
                time,
                this.scene,
                this.movementAnimations,
                logAnimation,
                true,
                {
                    //a pulled unit's pull line already played in Pass 0, and it is struck where the pull left it;
                    //a grouped kind's orders already played in Pass 0b
                    fireOrderFilter: function (fire: IncomingFire) {
                        if (grouped.handledIds.has(String(fire.id))) return false;
                        return !(pulledTo[ship.id] && isGravityPull(fire));
                    },
                    shiftedTo: pulledTo
                }
            );

            this.animations.push(perShipAnimation);

            let preFireMovements = perShipAnimation.shipIcon.preFireMovements;
            let fireOrders: Any = perShipAnimation.incomingFire; // IncomingFire[][], walked by for...in below (string keys)
            let preFireMoveTime = time + perShipAnimation.getDuration(); // Start after weapon fire animation

            if (preFireMovements.length > 0) {

                // Base starting state is the ship's end-of-movement position on this turn (or where Pass 0's pull left it)
                let startBase = pulledTo[ship.id] || perShipAnimation.shipIcon.getEndMovementOnTurn(this.turn);
                if (!startBase) {
                    startBase = perShipAnimation.shipIcon.getLastMovementOnTurn(this.turn);
                }

                if (startBase) {
                    let currentStartState = {
                        position: new window.hexagon.Offset(startBase.position),
                        facing: startBase.facing,
                        heading: startBase.heading
                    };

                    for (const movement of preFireMovements) { // Look through movements identified as preFire

                        // Skip movements already animated in the hex-targeted pass
                        if (handledMovements.indexOf(movement.id) !== -1) {
                            continue;
                        }

                        // Try to find a matching fire order for this movement.id
                        let scheduled = false;
                        for (let k in fireOrders) {
                            let subOrders = fireOrders[k];
                            for (let l in subOrders) { // Now check through fireorders to see if we can find a matching value.
                                let subOrder = subOrders[l];
                                if (movement.value == subOrder.id) { // In this batch of fireorders against this ship, there is a preFire move. 

                                    let endState = {
                                        position: new window.hexagon.Offset(movement.position),
                                        facing: movement.facing,
                                        heading: movement.heading
                                    };

                                    let preFireMoveAnimation = new PreFireMovementAnimation(
                                        perShipAnimation.shipIcon,
                                        currentStartState,
                                        endState,
                                        preFireMoveTime,
                                        this.moveHexDuration // Short but visible
                                    );

                                    this.animations.push(preFireMoveAnimation);

                                    if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                                        preFireMoveTime += preFireMoveAnimation.getDuration();
                                    }

                                    currentStartState = endState;
                                    scheduled = true;
                                    break;
                                }
                            }
                            if (scheduled) {
                                break;
                            }
                        }
                    }
                }
            }

            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time = Math.max(time + perShipAnimation.getDuration(), preFireMoveTime);
            }

        }, this);

        return time;
    }


    function animateWeaponFire(this: ReplayAnimationStrategy, time: number, logAnimation: LogAnimation, grouped: GroupedEffects) {
        let shipList: Ship[] = [];
        this.gamedata.ships.forEach(function (shp) { shipList.push(shp); });

        shipList.sort(function (a, b) {
            if (a.flight && !b.flight) return -1;
            if (!a.flight && b.flight) return 1;
            if (a.pointCost > b.pointCost) return 1;
            if (a.pointCost < b.pointCost) return -1;
            return 0;
        });

        // Pass 1: Hex Targeted Fire (excluding pre-firing which is handled elsewhere, and the grouped kinds' shots)
        let allHexBallistics = window.weaponManager.getAllHexTargetedBallistics().filter(function (f) {
            return !(f && f.fireOrder && grouped.handledIds.has(String(f.fireOrder.id)));
        });

        shipList.forEach(function (this: ReplayAnimationStrategy, ship) {
            let firesForThisShip = allHexBallistics.filter(function (f) {
                return f && (f.shooter === ship || (f.shooter as Ship | Ship['id']) === ship.id); // TYPE-ODDITY: shooter is always the Ship, so the id test never matches
            });

            // Exclude "prefiring" and preFires "ballistic" — those are handled in animateWeaponPreFire.
            let normals = firesForThisShip.filter((f) => f.fireOrder?.type !== "prefiring" && !(f.fireOrder?.type == "ballistic" && f.weapon?.preFires));

            if (normals.length > 0) {
                let hexAnim = new window.HexTargetedWeaponFireAnimation(
                    time,
                    this.movementAnimations,
                    this.shipIconContainer,
                    this.turn,
                    this.emitterContainer,
                    logAnimation,
                    normals
                );

                this.animations.push(hexAnim);

                if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                    time += hexAnim.getDuration();
                }
            }
        }, this);


        // One reverse damage map for both of the passes below, instead of one full fleet sweep
        // per target per pass (see getAllFireOrdersForDisplayingAgainst). Safe to share: it is
        // built from static replay data that neither pass mutates.
        let damageIndex = window.weaponManager.buildDamageIndex(this.gamedata.ships);

        // Pass 2a: Multi-target volleys (Antimatter Shredder, Hypergraviton Blaster).
        // Runs BEFORE the per-target pass, so a volley opens the exchange as one event rather
        // than being scattered through it. Note that build order also decides which animation
        // claims a given system's floating crit name (window.combatLog.critAnimations is a
        // build-time dedupe), so a system critted by both a volley and ordinary fire now shows
        // its name on the volley.
        let volleys = animateWeaponVolleys.call(this, time, logAnimation, shipList, damageIndex);
        time = volleys.time;

        // Pass 2b: Incoming Direct Fire (Standard Exchanges), minus anything a volley drew.
        shipList.forEach(function (this: ReplayAnimationStrategy, ship) {
            let perShipAnimation = new window.AllWeaponFireAgainstShipAnimation(
                ship,
                this.shipIconContainer,
                this.emitterContainer,
                this.gamedata,
                time,
                this.scene,
                this.movementAnimations,
                logAnimation,
                false,
                {
                    damageIndex: damageIndex,
                    fireOrderFilter: function (fire: IncomingFire) {
                        return !volleys.handledIds.has(String(fire.id)) && !grouped.handledIds.has(String(fire.id));
                    }
                }
            );

            this.animations.push(perShipAnimation);
            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time += perShipAnimation.getDuration();
            }

        }, this);

        return time;
    }

    // Gap between successive victims within one volley.
    let VOLLEY_STAGGER = 400;

    /* Multi-target volleys.
     *
     * A few weapons resolve ONE trigger pull into many separate fire orders against many
     * different ships: the Antimatter Shredder (an area burst - one order per attack per unit
     * within a hex of the aim point) and the Hypergraviton Blaster (a beam that hops from victim
     * to victim, one synthetic order per hop). The per-target pass plays those back one ship at
     * a time, each with its own 1.3s camera pan and 1s tail, so a Shredder catching five units
     * costs something like fourteen seconds of replay to show a single instant.
     *
     * This pass pulls a volley's orders out of the per-target pass and plays them as one event:
     * a single camera move, then the per-ship animations overlapped on a short stagger.
     *
     * Staggered rather than truly simultaneous, deliberately, for three reasons. It keeps each
     * victim's own hit and damage visuals readable instead of piling them into one frame. It
     * reads correctly for the Blaster, whose chain is genuinely sequential - each hop costs 20
     * damage and needs the previous victim dead - so collapsing it to one instant would
     * misrepresent the weapon. And it keeps the combat-log entries at distinct times, which is
     * load-bearing: LogAnimation.calculateDisplay only ever routes an entry with a STRICTLY
     * positive time difference into nextToDisplay, so two entries sharing an identical time
     * would silently drop the second one. (Merging a volley into a single log entry is not an
     * option either - combatLog.logFireOrders reads the target off orders[0] and renders one
     * line for the whole group, so a cross-target group would name only the first victim.)
     *
     * Opting in is the volleyAnimation flag on the client weapon prototype. The whole mechanism
     * is presentational, so nothing changes server-side or in the serialised payload.
     */
    function animateWeaponVolleys(this: ReplayAnimationStrategy, time: number, logAnimation: LogAnimation, shipList: Ship[], damageIndex: DamageIndex) {

        let handledIds = new Set<string>();

        collectVolleys.call(this).forEach(function (this: ReplayAnimationStrategy, volley) {

            // Visit victims in the same order the per-target pass would, so a volley never
            // re-orders units relative to the rest of the exchange.
            let victims = shipList.filter(function (ship) {
                return volley.targetIds.has(String(ship.id));
            });

            // A single-victim volley has nothing to overlap and would only lose its camera pan.
            // Leave it to the per-target pass by not claiming its orders.
            if (victims.length < 2) {
                return;
            }

            volley.orderIds.forEach(function (id) {
                handledIds.add(id);
            });

            let cameraDuration = 0;
            let cameraPosition = getVolleyCameraPosition.call(this, volley, victims, time);
            if (cameraPosition) {
                let cameraAnimation = new window.CameraPositionAnimation(cameraPosition, time);
                this.animations.push(cameraAnimation);
                cameraDuration = cameraAnimation.getDuration();
            }

            let volleyDuration = 0;

            victims.forEach(function (this: ReplayAnimationStrategy, ship: Ship, index: number) {
                let offset = index * VOLLEY_STAGGER;

                let animation = new window.AllWeaponFireAgainstShipAnimation(
                    ship,
                    this.shipIconContainer,
                    this.emitterContainer,
                    this.gamedata,
                    time + cameraDuration + offset,
                    this.scene,
                    this.movementAnimations,
                    logAnimation,
                    false,
                    {
                        damageIndex: damageIndex,
                        skipCamera: true, //one shared pan for the whole volley, above
                        fireOrderFilter: function (fire: IncomingFire) {
                            return volley.orderIds.has(String(fire.id));
                        }
                    }
                );

                this.animations.push(animation);

                // Overlapping, so the volley lasts as long as its LONGEST victim takes to
                // finish - not the sum, which is what the per-target pass charges.
                volleyDuration = Math.max(volleyDuration, offset + animation.getDuration());
            }, this);

            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time += cameraDuration + volleyDuration;
            }

        }, this);

        return { time: time, handledIds: handledIds };
    }

    /* Buckets this turn's fire orders into volleys, one per (shooter, volley-animated weapon).
     * Both weapons that use this fire once per turn, so the weapon id identifies a single
     * trigger pull; a weapon that could fire two volleys in one turn would need a finer key.
     *
     * The type and resolved filters mirror getAllFireOrdersForDisplayingAgainst exactly, so an
     * id claimed here is always an id that pass would otherwise have drawn - a volley can never
     * claim an order and then fail to draw it.
     */
    function collectVolleys(this: ReplayAnimationStrategy) {

        let volleys: Volley[] = [];
        let byKey: Record<string, Volley> = {};

        this.gamedata.ships.forEach(function (this: ReplayAnimationStrategy, shooter: Ship) {

            window.weaponManager.getAllFireOrders(shooter).forEach(function (this: ReplayAnimationStrategy, fireOrder: FireOrder) {

                if (fireOrder.turn != this.turn) return;
                if (fireOrder.type !== "normal" && fireOrder.type !== "ballistic") return;

                let weapon = window.shipManager.systems.getSystem(shooter, fireOrder.weaponid) as Weapon | null;
                if (!weapon || !weapon.volleyAnimation) return;

                let key = shooter.id + "-" + fireOrder.weaponid;
                let volley = byKey[key];
                if (!volley) {
                    volley = {
                        shooter: shooter,
                        weapon: weapon,
                        orderIds: new Set<string>(),
                        targetIds: new Set<string>(),
                        hex: null
                    };
                    byKey[key] = volley;
                    volleys.push(volley);
                }

                if (fireOrder.targetid == -1) {
                    // The aim point rather than a shot at anything. The Shredder's aiming order
                    // is never resolved (AntimatterShredder::fire returns before rolling) so it
                    // is never drawn, but it carries the hex the burst is centred on - which is
                    // exactly where the camera wants to be.
                    if (volley.hex === null) {
                        let q = Number(fireOrder.x);
                        let r = Number(fireOrder.y);
                        // FireOrder.x/y can be null or the literal string "null" - see
                        // weaponManager.damageIndexKey. Number(null) is 0, so null has to be
                        // rejected explicitly rather than left to isFinite.
                        if (fireOrder.x !== null && fireOrder.y !== null && isFinite(q) && isFinite(r)) {
                            volley.hex = new window.hexagon.Offset(q, r);
                        }
                    }
                    return;
                }

                if (!window.weaponManager.isResolvedFireOrder(fireOrder)) return;
                if (window.weaponManager.isTerrainReturnDamage(fireOrder)) return;

                volley.orderIds.add(String(fireOrder.id));
                volley.targetIds.add(String(fireOrder.targetid));

            }, this);

        }, this);

        return volleys;
    }

    /* Where to point the camera for a whole volley. The Shredder centres a burst on a hex and
     * carries it on its aiming order, which is the right anchor - the burst is the event, not
     * any one victim. The Blaster has no hex, so fall back to the first victim: the beam starts
     * there and hops outward from it. */
    function getVolleyCameraPosition(this: ReplayAnimationStrategy, volley: Volley, victims: Ship[], time: number) {

        if (volley.hex) {
            let hexPosition = window.coordinateConverter.fromHexToGame(volley.hex);
            if (hexPosition && !isNaN(hexPosition.x) && !isNaN(hexPosition.y)) {
                return hexPosition;
            }
        }

        let icon = this.shipIconContainer.getByShip(victims[0] as Ship); // at least two victims (animateWeaponVolleys)
        if (!icon) {
            return null;
        }

        // Same rule the per-target pass uses for its own pan: a victim that was displaced by a
        // pre-fire effect is shot at where it ENDED UP, so point at the last pre-fire position
        // rather than at where the movement animation has it.
        if (icon.preFireMovements && icon.preFireMovements.length > 0) {
            let lastMove = lastOf(icon.preFireMovements);
            return window.coordinateConverter.fromHexToGame(lastMove.position);
        }

        return window.FireAnimationHelper.getShipPositionAtTime(icon, time, this.movementAnimations);
    }

    /* ⭐ JUMP_POINTS_PLAN.md Stage 6 - A JUMP POINT FORMING, AND A JUMP POINT COLLAPSING.
     *
     * The ship that GOES through one has had its own animation since the boost-to-jump days
     * (ShipJumpAnimation, below). The jump point itself simply blinked into existence between one
     * turn's replay and the next, which is the least readable moment of the whole feature: the
     * hex is empty for the entire turn it was declared on - deliberately, a forming vortex is a
     * marker, not a unit - and then a vortex is just there.
     *
     * Both ends use the SAME effect the departing ship uses (ShipJumpPoint: a cyan swirl opening
     * out, then a burst), because they are the same event seen from two sides. It plays after the
     * turn's fire and before the destructions, which is where a vortex actually forms and closes -
     * end of turn, after Firing.
     *
     * ⚠️ THE TURNS ARE OFF BY ONE IN BOTH DIRECTIONS, and that is the point:
     *   spawned      == openTurn + 1  -> the FORMING animation belongs to turn spawned - 1
     *   removedTurn  == closeTurn + 1 -> the CLOSING animation belongs to turn removedTurn - 1
     * (JumpEngine::restoreVortexState sets both; see the note there for why each is the FIRST
     * turn its state is true rather than the turn the event happened.)
     *
     * ShipJumpPoint is not an Animation - it has no render() - it just seeds Explosions into the
     * emitterContainer at absolute times, and the container IS in this.animations. So it is
     * constructed and left alone; only the camera pan is pushed. */
    function animateVortexLifecycle(this: ReplayAnimationStrategy, time: number) {
        this.gamedata.ships.forEach(function (this: ReplayAnimationStrategy, vortex: Ship) {
            //EITHER KIND: an exit forms and collapses exactly like an entrance, off the same
            //spawned/removedTurn pair that restoreVortexState writes for both. A replay with no
            //forming animation for the exit would be the least readable moment of the
            //feature - the turn the reinforcements are announced (REINFORCEMENTS_PLAN.md §4).
            if (!window.shipManager.movement.isAnyJumpVortex(vortex)) return;

            let forming = vortex.spawned !== undefined && vortex.spawned !== -1
                && vortex.spawned === this.turn + 1;
            let closing = Boolean(vortex.removed) && vortex.removedTurn != null
                && vortex.removedTurn === this.turn + 1;
            if (!forming && !closing) return;

            //A vortex that never formed at all - the holder's damaged drive failed on the turn it
            //was declared - is born and removed on the same turn. Nothing was ever there to see.
            if (forming && closing) return;

            let move = window.shipManager.movement.getLastCommitedMove(vortex);
            if (!move) return;

            let position = window.coordinateConverter.fromHexToGame(new window.hexagon.Offset(move.position));
            if (!position || isNaN(position.x) || isNaN(position.y)) return;

            this.animations.push(new window.CameraPositionAnimation(position, time));

            /* ⭐ PUSHED INTO this.animations, unlike every other use of this effect, and that is
               what gives it a SOUND (user report 2026-08-25: a jump point forming was silent).
               The particles never needed it - the constructor seeds them into the emitterContainer,
               which is already in the list - but render() is where the audio fires, and nothing
               calls render() on an object the strategy is not holding. ShipJumpPoint now inherits
               Animation so it survives the update/cleanUp sweeps that come with membership. */
            let effect = new window.ShipJumpPoint(this.emitterContainer,
                { time: time, position: position, playSound: true });
            this.animations.push(effect);
            time += effect.getDuration();
        }, this);

        return time;
    }

    function animateShipDestruction(this: ReplayAnimationStrategy, time: number, logAnimation: LogAnimation) {
        let passStart = time; //when a section lost with no shot animated for it comes off - see animateSectionLoss

        this.gamedata.ships.filter(function (this: ReplayAnimationStrategy, ship: Ship) {
//GTS_Triad
//            return shipManager.getTurnDestroyed(ship) === this.turn && !ship.flight && !ship.mine;
			  return window.shipManager.getTurnDestroyed(ship) === this.turn && !ship.flight && !ship.mine && ship.phpclass !== 'spawnHyperspaceWaveform';
        }, this).forEach(function (this: ReplayAnimationStrategy, ship: Ship) {
            let jumped = window.shipManager.hasJumpedNotDestroyed(ship);
            let animation: InstanceType<Window['ShipJumpAnimation']> | InstanceType<Window['ShipDestroyedAnimation']>; // `var` in legacy: declared in both branches below, used after them
            if (jumped) {
                /* A SHADOW HULL JUST FADES OUT - no cyan vortex (user ruling 2026-08-25). The flag
                   is a blueprint property of the Phasing Drive itself (PhasingDrive in
                   baseSystems.php), not a faction-string test, so the four Shadow hulls filed under
                   "Custom Ships" get the same treatment as the 19 under Shadow Association.
                   Absent on every other jump engine in the tree, which reads as the falsy default. */
                let drive = window.shipManager.systems.getSystemByName(ship, "jumpEngine");
                let noJumpPoint = Boolean(drive && drive.noJumpPointAnimation);

                animation = new window.ShipJumpAnimation(time, this.shipIconContainer.getByShip(ship), this.emitterContainer, this.movementAnimations, noJumpPoint);
                logAnimation.addLogEntryDestroyed(ship, time, true);
            } else {
                animation = new window.ShipDestroyedAnimation(time, this.shipIconContainer.getByShip(ship), this.emitterContainer, this.movementAnimations);
                logAnimation.addLogEntryDestroyed(ship, time, false);
            }
            time += animation.getDuration();
            this.animations.push(animation);
        }, this);

        this.gamedata.ships.filter(function (this: ReplayAnimationStrategy, ship: Ship) {
            let turnDestroyed = window.shipManager.getTurnDestroyed(ship);
            let destroyed = window.shipManager.isDestroyed(ship);

            // Hangar Ops: a docked flight is removed=true, which makes
            // isDestroyed() true for ALL turns (ships.js). But a FULL dock only
            // sets the ship-level removed flag — it applies no per-fighter
            // DockedFighter crit — so getTurnDestroyed() returns null and the
            // flight would be hidden on the very turn it docked, suppressing its
            // firing animation in this turn's replay. Treat removedTurn the same
            // way turnDestroyed is treated below: a flight removed THIS turn (or
            // later in replay time) is still on the board for this turn and must
            // stay visible so it can be seen firing before it docks. Only hide it
            // once the replay has advanced past its dock turn.
            //
            // EXCEPT a partial-dock fragment (spawnFragmentFlight): it is born
            // removed=true with spawned == removedTurn == the dock turn. It never
            // existed on the board as its own flight — the craft that docked are
            // already shown firing as part of the SOURCE flight — so a fragment
            // must stay hidden on its spawn/dock turn, otherwise a 3-of-6 dock
            // renders as the surviving flight PLUS a phantom 3-fighter fragment.
            // A genuine flight that docked this turn was spawned earlier, so
            // spawned < removedTurn distinguishes the two.
            let bornAndRemovedSameTurn = ship.spawned !== undefined &&
                ship.spawned !== -1 && ship.removedTurn != null &&
                ship.spawned >= ship.removedTurn;
            let removedFuture = ship.removed && !bornAndRemovedSameTurn &&
                (ship.removedTurn == null || ship.removedTurn >= this.turn);

            // Hide if:
            // - destroyed this or a previous turn
            // - OR is an undetected stealth ship
            return (
                (turnDestroyed !== null && turnDestroyed < this.turn) ||
                (turnDestroyed === null && destroyed && !removedFuture) ||
                (window.shipManager.shouldBeHidden(ship))
            );
        }, this).forEach(function (this: ReplayAnimationStrategy, ship: Ship) {
            this.shipIconContainer.getByShip(ship).hide();
        }, this);

        this.gamedata.ships.filter(function (ship: Ship) {
            return ship.flight;
        }, this).forEach(function (this: ReplayAnimationStrategy, ship: Ship) {
            let fightersToHide = getSystemArray(ship).filter(function (this: ReplayAnimationStrategy, fighter) {
                let turnDestroyed = window.damageManager.getTurnDestroyed(ship, fighter);
                return turnDestroyed !== null && turnDestroyed < this.turn;
            }, this);

            (this.shipIconContainer.getByShip(ship) as FlightIcon).hideFighters(fightersToHide); // flights only (filtered above): their icon is a FlightIcon
        }, this);

        animateSectionLoss.call(this, passStart);

        return time;
    }

    /* Destroyed sections on the hull art (ShipIcon.setLostSections), the hull's equivalent of the
       fighter hiding just above. The replay opens with the sections lost on EARLIER turns already
       torn away; each one lost THIS turn comes off the moment the shot that destroyed it lands - the
       instant its "... STRUCTURE" text pops, which the fire animations already built above recorded
       (AllWeaponFireAgainstShipAnimation.getSectionLosses). A loss no animated shot announces - a
       collision, damage with no fire animation of its own - falls back to fallbackTime, the start of
       the destruction pass. Time-driven rather than set once, so a rewind puts sections back. */
    function animateSectionLoss(this: ReplayAnimationStrategy, fallbackTime: number) {
        let turn = this.turn;

        let shotOff: Record<string, Record<string, number>> = {}; //shipId -> location -> earliest time a fire animation shows it destroyed
        this.animations.forEach(function (animation) {
            if (typeof animation.getSectionLosses !== 'function') return;
            (animation.getSectionLosses() as SectionLoss[]).forEach(function (loss: SectionLoss) { // TYPE-ODDITY: SystemDestroyedEffect types shipId / location unknown; ids and locations here
                let times = shotOff[loss.shipId] || (shotOff[loss.shipId] = {});
                if (times[loss.location] === undefined || loss.time < (times[loss.location] as number)) times[loss.location] = loss.time;
            });
        });

        let entries: { icon: ShipIcon; before: number[]; losses: { location: number; time: number }[]; shown: number }[] = [];

        this.gamedata.ships.forEach(function (this: ReplayAnimationStrategy, ship: Ship) {
            if (ship.flight) return;
            let icon = this.shipIconContainer.getByShip(ship);
            if (!icon) return;

            let before = window.ShipIcon.getLostSections(ship, turn);
            icon.setLostSections(before);

            let times = shotOff[ship.id] || {};
            let losses = window.ShipIcon.getLostSections(ship, turn + 1).filter(function (location) {
                return before.indexOf(location) === -1;
            }).map(function (location) {
                return { location: location, time: times[location] !== undefined ? times[location] : fallbackTime };
            }).sort(function (a, b) { return a.time - b.time; });

            if (losses.length) entries.push({ icon: icon, before: before, losses: losses, shown: 0 });
        }, this);

        if (entries.length === 0) return;

        this.animations.push({
            update: function () { },
            cleanUp: function () { },
            getDuration: function () { return 0; },
            render: function (now: number, total: number) {
                entries.forEach(function (entry) {
                    //losses are in time order, so what is off at `total` is always a leading run of them
                    let shown = 0;
                    while (shown < entry.losses.length && total >= (entry.losses[shown] as SectionLoss).time) shown++; // shown < length
                    if (shown === entry.shown) return;
                    entry.shown = shown;
                    entry.icon.setLostSections(entry.before.concat(entry.losses.slice(0, shown).map(function (loss) {
                        return loss.location;
                    })).sort(function (a, b) { return a - b; }));
                });
            }
        });
    }

    function setMovementAnimationDuration(this: ReplayAnimationStrategy, moveAnimation: ShipMovementAnimation) {
        if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
            moveAnimation.setDuration(moveAnimation.getLength() * this.moveHexDuration);
        } else {
            moveAnimation.setDuration(this.moveAnimationDuration);
        }
    }

    /**
     * Simple, self-contained animation that moves a single ship icon from one
     * movement state to another (both taken from replay movement data).
     *
     * It does NOT alter the underlying per-turn ShipMovementAnimation – it simply
     * overrides position/facing for its own time window, so non-preFire movement
     * animations and other phases remain unaffected.
     */
    const PreFireMovementAnimation = function PreFireMovementAnimation(this: PreFireMovementAnimation, shipIcon: ShipIcon, startState: MoveState, endState: MoveState, startTime: number, duration: number) {
        (window.Animation as unknown as AnimationConstructor).call(this); // window.Animation is the game's by now, not the DOM one the type names

        this.shipIcon = shipIcon;
        this.startState = startState;
        this.endState = endState;
        this.time = startTime || 0;
        this.duration = duration || 400;
    } as unknown as PreFireMovementAnimationConstructor;

    PreFireMovementAnimation.prototype = Object.create(BuiltinAnimation.prototype);

    PreFireMovementAnimation.prototype.getDuration = function (this: PreFireMovementAnimation) {
        return this.duration;
    };

    PreFireMovementAnimation.prototype.setTime = function (this: PreFireMovementAnimation, time: number) {
        this.time = time;
    };

    PreFireMovementAnimation.prototype.render = function (this: PreFireMovementAnimation, now: number, total: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown) {

        // Outside our time window → let other animations control the icon.
        if (total < this.time) {
            return;
        }

        let endTime = this.time + this.duration;

        let t = 1;
        if (endTime > this.time) {
            t = (total - this.time) / (endTime - this.time);
        }

        if (t < 0) t = 0;
        if (t > 1) t = 1;

        // Interpolate position between the two hexes.
        let startPos = window.coordinateConverter.fromHexToGame(this.startState.position);
        let endPos = window.coordinateConverter.fromHexToGame(this.endState.position);
        let pos = mathlib.getPointBetween(startPos, endPos, t);

        // Shortest path interpolation of facing / heading in hex-angle space.
        let startFacingAngle = mathlib.hexFacingToAngle(this.startState.facing);
        let endFacingAngle = mathlib.hexFacingToAngle(this.endState.facing);

        let facingDiff = endFacingAngle - startFacingAngle;
        if (facingDiff > 180) facingDiff -= 360;
        if (facingDiff < -180) facingDiff += 360;

        let facingAngle = startFacingAngle + facingDiff * t;

        let startHeadingAngle = mathlib.hexFacingToAngle(this.startState.heading);
        let endHeadingAngle = mathlib.hexFacingToAngle(this.endState.heading);

        let headingDiff = endHeadingAngle - startHeadingAngle;
        if (headingDiff > 180) headingDiff -= 360;
        if (headingDiff < -180) headingDiff += 360;

        let headingAngle = startHeadingAngle + headingDiff * t;

        this.shipIcon.setPosition(pos);
        this.shipIcon.setFacing(-facingAngle);
        this.shipIcon.setHeading(-headingAngle);
    };

    PreFireMovementAnimation.prototype.cleanUp = function (this: PreFireMovementAnimation, scene: ThreeObject) {
        // No persistent resources to clean up - this animation only manipulates
        // the shipIcon which is managed elsewhere
    };

    /* A drifting field's one hex (animateTerrainDrift): its icon exactly as PreFireMovementAnimation moves it, AND its white
       terrain hexes with it. Those are built by BallisticIconContainer where the drift ENDS, so on their own the replay
       opened with the hexes already a hex ahead of the rock (user report 2026-11-08). They follow the hex CENTRE between
       the two rows, not the icon, which may sit offset in a shared hex. The container puts them back on their own hex
       whenever it next regenerates, so leaving a replay mid-drift leaves nothing displaced. */
    const TerrainDriftAnimation = function TerrainDriftAnimation(this: TerrainDriftAnimation, shipIcon: ShipIcon, startState: MoveState, endState: MoveState, startTime: number, duration: number, ballisticIconContainer: BallisticIconContainer | null) {
        PreFireMovementAnimation.call(this, shipIcon, startState, endState, startTime, duration);
        this.ballisticIconContainer = ballisticIconContainer || null;
    } as unknown as TerrainDriftAnimationConstructor;

    TerrainDriftAnimation.prototype = Object.create(PreFireMovementAnimation.prototype);

    TerrainDriftAnimation.prototype.render = function (this: TerrainDriftAnimation, now: number, total: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown) {
        PreFireMovementAnimation.prototype.render.call(this, now, total, last, delta, zoom, back, paused);
        if (!this.ballisticIconContainer || total < this.time) return; //before its window, as the icon

        let t = this.duration > 0 ? (total - this.time) / this.duration : 1;
        t = Math.max(0, Math.min(1, t));
        let from = window.coordinateConverter.fromHexToGame(this.startState.position);
        let to = window.coordinateConverter.fromHexToGame(this.endState.position);
        this.ballisticIconContainer.placeTerrainOverlay(this.shipIcon.shipId, mathlib.getPointBetween(from, to, t));
    };

    /* //Old version before Pre-Firing - DK Nov 2025
    function animateWeaponFire(time, logAnimation) {
    
        let shipList = [];
        this.gamedata.ships.forEach(function (shp) { shipList.push(shp); });
    
        shipList.sort(function (a, b) {
            if (a.flight && !b.flight) return -1;
            if (!a.flight && b.flight) return 1;
            if (a.pointCost > b.pointCost) return 1;
            if (a.pointCost < b.pointCost) return -1;
            return 0;
        });
    
        let allHexBallistics = weaponManager.getAllHexTargetedBallistics();
    
        shipList.forEach(function (ship) {
            let perShipAnimation = new AllWeaponFireAgainstShipAnimation(
                ship,
                this.shipIconContainer,
                this.emitterContainer,
                this.gamedata,
                time,
                this.scene,
                this.movementAnimations,
                logAnimation
            );
            this.animations.push(perShipAnimation);
    
            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time += perShipAnimation.getDuration();
            }
    
            // 🔧 filter only this ship’s ballistics
            let firesForThisShip = allHexBallistics.filter(function (f) {
                return f && (f.shooter === ship || f.shooter === ship.id);
            });
    
            if (firesForThisShip.length > 0) {
                let hexAnim = new HexTargetedWeaponFireAnimation(
                    time,
                    this.movementAnimations,
                    this.shipIconContainer,
                    this.turn,
                    this.emitterContainer,
                    logAnimation,
                    firesForThisShip   // ✅ pass per-ship fires
                );
    
                this.animations.push(hexAnim);
    
                if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                    time += hexAnim.getDuration();
                }
            }
    
        }, this);
    
        return time;
    }
    */

    /* //Even OLDER version from before Zero changed it I think
    function animateWeaponFire(time, logAnimation) {
        let animation = new HexTargetedWeaponFireAnimation(time, this.movementAnimations, this.shipIconContainer, this.turn, this.emitterContainer, logAnimation);
        this.animations.push(animation);
        if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
            time += animation.getDuration();
        }
        
        //Marcin Sawicki: start with fire at fighters - this will solve most of strange order results!
        let shipList = new Array();
        this.gamedata.ships.forEach(function (shp){
            shipList.push(shp);
        });
        
        //now sort - fighters first!
        shipList.sort(function(a, b){
        if (a.flight && !b.flight){//fighters always before ships
                return -1;
              }else if (!a.flight && b.flight){
                return 1;
              }else if (a.pointCost > b.pointCost){ //less valuable units first
                return 1;
              }else if (a.pointCost < b.pointCost){
                return -1;
              }
              else return 0;
        });
        
        
        
        //this.gamedata.ships.forEach(function (ship, i) 
        shipList.forEach(function (ship, i) {
            let animation = new AllWeaponFireAgainstShipAnimation(ship, this.shipIconContainer, this.emitterContainer, this.gamedata, time, this.scene, this.movementAnimations, logAnimation);
            this.animations.push(animation);

            if (this.type === ReplayAnimationStrategy.type.INFORMATIVE) {
                time += animation.getDuration();
            }
        }, this);

        return time;
    }
    */

    const SyncedIconAnimation = function SyncedIconAnimation(this: SyncedIconAnimation, shipIcon: ShipIcon, hostAnimation: ShipMovementAnimation, detachMove: MovementEntry | null | undefined) {
        (window.Animation as unknown as AnimationConstructor).call(this); // window.Animation is the game's by now, not the DOM one the type names
        this.shipIcon = shipIcon;
        this.hostAnimation = hostAnimation;
        this.detachMove = detachMove;

        // Calculate detach timing as a fraction of host's curve length
        if (detachMove) {
            let hostLengthToDetach = 0;
            let found = false;
            for (let i = 0; i < this.hostAnimation.hexAnimations.length; i++) {
                let hexAnim = this.hostAnimation.hexAnimations[i] as ShipMovementAnimation['hexAnimations'][number]; // i < length
                hostLengthToDetach += hexAnim.length;
                if (hexAnim.move.position.equals(detachMove.position)) {
                    found = true;
                    break;
                }
            }
            if (this.hostAnimation.totalCurveLength > 0 && found) {
                this.detachFraction = hostLengthToDetach / this.hostAnimation.totalCurveLength;
            } else {
                this.detachFraction = 1; // Can't find detach point, sync for entire duration
            }
        } else {
            this.detachFraction = 1; // Permanently synced
        }

        this.duration = this.hostAnimation.getDuration();
        this.time = 0;
    } as unknown as SyncedIconAnimationConstructor;

    SyncedIconAnimation.prototype = Object.create(BuiltinAnimation.prototype);

    SyncedIconAnimation.prototype.getDuration = function (this: SyncedIconAnimation) {
        return this.duration;
    };

    SyncedIconAnimation.prototype.setTime = function (this: SyncedIconAnimation, time: number) {
        this.time = time;
    };

    SyncedIconAnimation.prototype.render = function (this: SyncedIconAnimation, now: number, total: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown) {
        // Compute position using the same math as the host animation
        // (no render-order dependency)
        let hostPosAndFacing = this.getPositionAndFacingAtTime(total);
        this.shipIcon.setPosition(hostPosAndFacing.position);
        this.shipIcon.setFacing(-hostPosAndFacing.facing);
    };

    SyncedIconAnimation.prototype.getPositionAndFacingAtTime = function (this: SyncedIconAnimation, time: number) {
        // For detaching pods, clamp the query time to the detach point
        // so the pod stays at the separation position after detach
        let queryTime = time;
        if (this.detachMove) {
            let detachTime = this.time + this.hostAnimation.duration * this.detachFraction;
            queryTime = Math.min(time, detachTime);
        }

        return this.hostAnimation.getPositionAndFacingAtTime(queryTime);
    };

    SyncedIconAnimation.prototype.cleanUp = function (this: SyncedIconAnimation, scene: ThreeObject) {};

    legacyPrototype(ReplayAnimationStrategy, ['activate', 'deactivate', 'isDone', 'update', 'toFiringPhase', 'toMovementPhase']);
    inheritLegacyConstructor(ReplayAnimationStrategy);

    return ReplayAnimationStrategy;
}
