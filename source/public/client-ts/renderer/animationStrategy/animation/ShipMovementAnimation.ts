// Port of client/renderer/animationStrategy/animation/ShipMovementAnimation.js (published as
// window.ShipMovementAnimation). Moves a ship icon along Bezier curves through its turn's moves,
// turning its facing and heading on the way, with the camera following.
//
// A constructor function, not a class: it sets every field BEFORE calling Animation's constructor
// (at the very end), and keeping it a function keeps that order. gamedata and webglScene are read
// from window at call time. Faithful oddities (see TYPESCRIPT_CLIENT_REFACTOR.md): turnCurve is
// assigned twice (the first is dead), and the legacy debug helper drawRoute (never called) is not
// ported.
import { coordinateConverter } from '../../../lib/coordinateConverter';
import { mathlib } from '../../../mathlib';
import type { Point } from '../../../types/geometry';
import type { ThreeObject, Vector2 } from '../../../types/three';
import type { Animation, AnimationConstructor } from './Animation';
import type { IconMovement, MovementEntry } from '../../../types/entries';
import { firstOf } from '../../../model/accessors';
import { noteRoll, rollInTurn } from '../../modelRoll';
import type { ShipIconContainer } from '../../icon/ShipIconContainer';
import type { ShipIcon } from '../../icon/ShipIcon';
import type { Offset } from '../../../model/hexagon/Offset';

/** Where a replayed hex move turns from: the previous icon movement, or turn 1's start built from `oldFacings`. */
interface TurnStart {
    position: IconMovement['position'];
    facing: number;
    heading: number | undefined;
    turn: number;
}

interface HexAnimation {
    move: IconMovement;
    curve: ThreeObject;
    turnAngle: number;
    startAngle: number;
    endAngle: number;
    headingTurnAngle: number;
    headingStartAngle: number;
    headingEndAngle: number;
    length: number;
    /** Its share of the move's time: its length, or for a turn in place (no length) PIVOT_SPAN_PER_DEGREE per degree turned. */
    span: number;
}

/** A turn in place takes as long as moving this far per degree (a 60 degree pivot: about half a hex). */
export const PIVOT_SPAN_PER_DEGREE = 0.7;
/** A turn starts this much of the move (game units, as span) before its hex step, and ends this much after it. */
export const TURN_LEAD = 45;
export const TURN_TRAIL = 15;

interface TurnData { turnAngle: number; startAngle: number; endAngle: number }

export interface ShipMovementAnimation extends Animation {
    shipIcon: ShipIcon;
    turn: number;
    shipIconContainer: ShipIconContainer;
    detachMoveToSkipUntil: MovementEntry | null;
    hasPriorSyncedAnimation: boolean;
    hexAnimations: HexAnimation[];
    totalCurveLength: number;
    /** The hex animations' spans added up: what the move's time is shared out by. */
    totalSpan: number;
    duration: number;
    time: number;
    turnCurve: ThreeObject;
    endPause: number;
    cameraFollow: boolean;
    getPositionAndFacingAtTime(time: number): { position: Point; facing: number; heading: number };
    getStartPosition(): Point;
    getLength(): number;
    setDuration(duration: number): void;
    getDuration(): number;
    setTime(time: number): void;
}

export interface ShipMovementAnimationConstructor {
    new (shipIcon: ShipIcon, turn: number, shipIconContainer: ShipIconContainer, detachMoveToSkipUntil?: MovementEntry | null): ShipMovementAnimation;
    prototype: ShipMovementAnimation;
}

export function createShipMovementAnimation(Animation: AnimationConstructor): ShipMovementAnimationConstructor {

    const ShipMovementAnimation = function ShipMovementAnimation(this: ShipMovementAnimation, shipIcon: ShipIcon, turn: number, shipIconContainer: ShipIconContainer, detachMoveToSkipUntil?: MovementEntry | null) {
        const THREE = window.THREE;
        this.shipIcon = shipIcon;
        this.turn = turn;
        this.shipIconContainer = shipIconContainer;
        this.detachMoveToSkipUntil = detachMoveToSkipUntil || null;
        this.hasPriorSyncedAnimation = shipIcon.hasPriorSyncedAnimation || false;
        this.hexAnimations = buildCurves.call(this, this.shipIcon, this.turn);
        this.totalCurveLength = calculateTotalCurveLength(this.hexAnimations);
        this.totalSpan = this.hexAnimations.reduce(function (total, animation) { return total + animation.span; }, 0);
        this.duration = 5000;
        this.time = 0;

        // Assigned twice in the legacy code; the first curve is never used (kept for the same
        // THREE construction sequence).
        this.turnCurve = new THREE.CubicBezierCurve(new THREE.Vector2(0, 0), new THREE.Vector2(0.75, 0), new THREE.Vector2(0, 0.75), new THREE.Vector2(1, 1));

        // A turn within a hex eases in and out (the legacy curve, (0.25, 0.25) and (0.75, 0.75), turned evenly).
        this.turnCurve = new THREE.CubicBezierCurve(new THREE.Vector2(0, 0), new THREE.Vector2(0.42, 0), new THREE.Vector2(0.58, 1), new THREE.Vector2(1, 1));

        this.endPause = 0;
        this.cameraFollow = true;

        Animation.call(this);
    } as unknown as ShipMovementAnimationConstructor;

    ShipMovementAnimation.prototype = Object.create(Animation.prototype);

    ShipMovementAnimation.prototype.update = function (): void { };

    ShipMovementAnimation.prototype.stop = function (this: ShipMovementAnimation): void {
        Animation.prototype.stop.call(this);
    };

    ShipMovementAnimation.prototype.cleanUp = function (): void {
    };

    ShipMovementAnimation.prototype.render = function (this: ShipMovementAnimation, now: number, total: number, last: number, delta: number, zoom: unknown, back: unknown, paused?: unknown): void {
        const t = total as number;

        if (this.hasPriorSyncedAnimation && t < this.time) {
            return;
        }

        const positionAndFacing = this.getPositionAndFacingAtTime(t);

        // 3D: the model rolled as the turn opened; one that rolls this turn turns over through its move, eased (modelRoll.ts)
        const roll = rollInTurn(this.shipIcon.ship, this.turn);
        {
            const progress = this.duration > 0 ? Math.min(Math.max((t - this.time) / this.duration, 0), 1) : (t >= this.time ? 1 : 0);
            noteRoll(this.shipIcon, (roll.start ? Math.PI : 0) + (roll.flips ? Math.PI * easeInOut(progress) : 0));
        }

        this.shipIcon.setPosition(positionAndFacing.position);
        this.shipIcon.setFacing(-positionAndFacing.facing);
        if (positionAndFacing.heading !== undefined) {
            this.shipIcon.setHeading(-positionAndFacing.heading);
        }

        if (this.cameraFollow && t > this.time && t < this.time + this.duration + this.endPause && !paused) {
            window.webglScene.moveCameraTo(positionAndFacing.position);
        }
    };

    ShipMovementAnimation.prototype.getPositionAndFacingAtTime = function (this: ShipMovementAnimation, time: number) {

        if (this.hexAnimations.length === 0) {
            const move = this.shipIcon.getLastMovement();
            return {
                position: coordinateConverter.fromHexToGame(move.position),
                facing: mathlib.hexFacingToAngle(move.facing),
                heading: mathlib.hexFacingToAngle(move.heading)
            };
        }

        let totalDone = (time - this.time) / this.duration;
        if (totalDone > 1) {
            totalDone = 1;
        }

        if (totalDone < 0) {
            totalDone = 0;
        }

        // The whole move eases in and out: the ship gathers speed and slows to a stop (legacy: even speed)
        totalDone = easeInOut(totalDone);

        const animationAndCompletition = findAnimation.call(this, totalDone);
        const animation = animationAndCompletition.animation!;
        const done = animationAndCompletition.done;

        const position = animation.curve.getPoint(done);
        // Turns follow the whole move, not only their hex step: each starts TURN_LEAD before its step and ends
        // TURN_TRAIL after it, eased in and out; overlapping turns add up (legacy: within the step, turnCurve).
        const along = this.totalSpan * totalDone;
        const facing = mathlib.addToDirection(this.hexAnimations[0]!.startAngle, turnedBy(this.hexAnimations, along, this.totalSpan, 'turnAngle'));
        const heading = mathlib.addToDirection(this.hexAnimations[0]!.headingStartAngle, turnedBy(this.hexAnimations, along, this.totalSpan, 'headingTurnAngle'));

        return { position: position, facing: facing, heading: heading };
    };

    ShipMovementAnimation.prototype.getStartPosition = function (this: ShipMovementAnimation): Point {
        if (this.hexAnimations.length === 0) {
            const move = this.shipIcon.getLastMovement();
            return coordinateConverter.fromHexToGame(move.position);
        }

        return this.hexAnimations[0]!.curve.getPoint(0);
    };

    ShipMovementAnimation.prototype.getLength = function (this: ShipMovementAnimation): number {
        return this.hexAnimations.length;
    };

    ShipMovementAnimation.prototype.setDuration = function (this: ShipMovementAnimation, duration: number): void {
        this.duration = duration;
    };

    ShipMovementAnimation.prototype.getDuration = function (this: ShipMovementAnimation): number {
        return this.duration + this.endPause;
    };

    ShipMovementAnimation.prototype.setTime = function (this: ShipMovementAnimation, time: number): void {
        this.time = time;
    };

    /** How far (degrees) the steps' turns have gone when the move is `along` (span) through; each eased over its widened window. */
    function turnedBy(steps: HexAnimation[], along: number, total: number, key: 'turnAngle' | 'headingTurnAngle'): number {
        let turned = 0;
        let stepStart = 0;
        for (const step of steps) {
            const stepEnd = stepStart + step.span;
            const angle = step[key];
            if (angle) {
                const from = Math.max(0, stepStart - TURN_LEAD);
                const to = Math.min(total, stepEnd + TURN_TRAIL);
                const progress = to > from ? Math.min(1, Math.max(0, (along - from) / (to - from))) : (along >= stepEnd ? 1 : 0);
                turned += angle * easeInOut(progress);
            }
            stepStart = stepEnd;
        }
        return turned;
    }

    /** Sine ease-in-out of a 0..1 progress. */
    function easeInOut(progress: number): number {
        return 0.5 - 0.5 * Math.cos(Math.PI * progress);
    }

    function findAnimation(this: ShipMovementAnimation, totalDone: number): { animation: HexAnimation | null; done: number } {
        // shared out by span, so a turn in place takes time too (legacy: by length, a pivot took none)
        let length = this.totalSpan * totalDone;
        const result: { animation: HexAnimation | null; done: number } = {
            animation: null,
            done: 0
        };

        const current = this.hexAnimations.find(function (animation) {
            if (length <= animation.span) {
                return true;
            }

            length -= animation.span;
            return false;
        });

        if (!current) {
            result.animation = this.hexAnimations[this.hexAnimations.length - 1]!;
            result.done = 1;
            return result;
        }

        // --- FIX: handle zero-length animations safely ---
        if (current.span <= 0) {
            result.animation = current;
            result.done = 0;     // A zero-length animation is always "at the start"
            return result;
        }

        const done = length / current.span;
        result.animation = current;
        result.done = isFinite(done) ? done : 0;
        return result;
    }

    function buildCurves(this: ShipMovementAnimation, shipIcon: ShipIcon, turn: number): HexAnimation[] {
        let moves = shipIcon.getMovementsReplay(turn);

        // If detachMoveToSkipUntil is provided, only animate from the detach point onward
        if (this.detachMoveToSkipUntil) {
            let detachIndex = -1;
            const targetPos = this.detachMoveToSkipUntil.position;
            for (const [di, move] of moves.entries()) {
                if (move.position.q === targetPos.q && move.position.r === targetPos.r) {
                    detachIndex = di;
                    break;
                }
            }
            if (detachIndex >= 0) {
                moves = moves.slice(detachIndex);
            }
        }

        // Filter out moves that don't actually change anything
        moves = moves.filter(function (move, i, arr) {
            const prev = i > 0 ? arr[i - 1] : null;

            // If no previous, always keep the first
            if (!prev) return true;

            const posChanged = !prev.position.equals(move.position); // assumes .equals() exists for Offset
            const facingChanged = prev.facing !== move.facing;
            const headingChanged = prev.heading !== move.heading;

            return posChanged || facingChanged || headingChanged;
        });

        //Seems to rule out speed 0 units form being animated mainly.
        if (moves.length <= 1) {
            if (window.gamedata.turn == 1 && moves.length == 1) { //Turn 1 needs a special case so that Speed 0 pivots etc aren't skipped.
                if (firstOf(moves).oldFacings.length == 0) {
                    return [];
                }
            } else {
                return [];
            }
        }

        return moves.map(function (this: ShipMovementAnimation, move, i) {
            let start;

            if (i === 0) {
                if (turn === 1 && Array.isArray(move.oldFacings) && move.oldFacings.length > 0) {
                    // For Turn 1 only → synthesize a "start" from oldFacings/oldHeadings
                    start = {
                        position: move.position,
                        facing: firstOf(move.oldFacings),
                        heading: (Array.isArray(move.oldHeadings) && move.oldHeadings.length > 0)
                            ? firstOf(move.oldHeadings)
                            : undefined,
                        turn: 0
                    };
                } else {
                    // For Turn ≥ 2, getMovementsReplay already gave us the last prev-turn move
                    start = moves[i - 1] || null;
                }
            } else {
                start = moves[i - 1];
            }

            const next = moves[i + 1] ? moves[i + 1] : null;

            const movementPoints = getMovementPoints.call(
                this,
                move.position,
                next ? next.position : null,
                start ? start.position : null
            );

            const curve = buildCurve(
                movementPoints.start,
                movementPoints.end,
                movementPoints.control
            );

            const turnData = calculateTurn(start, move);
            const headingTurnData = calculateHeadingTurn(start, move);
            const length = calculateCurveLength(curve);

            return {
                move: move,
                curve: curve,
                turnAngle: turnData.turnAngle,
                startAngle: turnData.startAngle,
                endAngle: turnData.endAngle,
                headingTurnAngle: headingTurnData.turnAngle,
                headingStartAngle: headingTurnData.startAngle,
                headingEndAngle: headingTurnData.endAngle,
                length: length,
                span: length > 0 ? length : PIVOT_SPAN_PER_DEGREE * Math.max(Math.abs(turnData.turnAngle), Math.abs(headingTurnData.turnAngle))
            };
        }, this);
    }

    function calculateCurveLength(curve: ThreeObject): number {
        let start = curve.getPoint(0);
        let distance = 0;

        for (let i = 0; i <= 100; i++) {
            const end = curve.getPoint(i / 100);
            distance += mathlib.distance(start, end);
            start = end;
        }

        return distance;
    }

    function calculateTurn(startMove: TurnStart | null | undefined, endMove: IconMovement): TurnData {

        const endFacing = endMove.facing;
        const angleNew = mathlib.hexFacingToAngle(endFacing);

        if (!startMove) {
            return { turnAngle: 0, startAngle: angleNew, endAngle: angleNew };
        }

        const startFacing = startMove.facing;
        const angleOld = mathlib.hexFacingToAngle(startFacing);
        const turn = 0;

        if (startFacing === endFacing) {
            return { turnAngle: turn, startAngle: angleOld, endAngle: angleNew };
        }

        return { turnAngle: buildTurn(endMove, startFacing), startAngle: angleOld, endAngle: angleNew };
    }

    // Heading equivalent of calculateTurn: drives the direction-of-movement sprite.
    // Mirrors the facing logic (including multi-pivot oldHeadings) so the heading
    // arrow animates in replay instead of freezing at its pre-replay value.
    function calculateHeadingTurn(startMove: TurnStart | null | undefined, endMove: IconMovement): TurnData {

        const endHeading = endMove.heading;
        const angleNew = mathlib.hexFacingToAngle(endHeading);

        if (!startMove || startMove.heading === undefined) {
            return { turnAngle: 0, startAngle: angleNew, endAngle: angleNew };
        }

        const startHeading = startMove.heading;
        const angleOld = mathlib.hexFacingToAngle(startHeading);

        if (startHeading === endHeading) {
            return { turnAngle: 0, startAngle: angleOld, endAngle: angleNew };
        }

        return {
            turnAngle: buildDirectionTurn(startHeading, endMove.oldHeadings, endHeading),
            startAngle: angleOld,
            endAngle: angleNew
        };
    }

    function buildTurn(endMove: IconMovement, startFacing: number): number {
        return buildDirectionTurn(startFacing, endMove.oldFacings, endMove.facing);
    }

    // Accumulates the signed shortest-path turn across a sequence
    // start → oldDirections... → end. Shared by facing and heading so both
    // animate identically through multi-pivot manoeuvres.
    function buildDirectionTurn(startDirection: number, oldDirections: unknown, endDirection: number): number {

        const sequence: number[] = [startDirection];

        if (Array.isArray(oldDirections) && oldDirections.length > 0) {
            sequence.push(...oldDirections);
        }

        sequence.push(endDirection);

        let totalTurn = 0;
        let lastDirection: number | null = null;

        sequence.forEach(function (direction) {
            if (lastDirection === null) {
                lastDirection = direction;
                return;
            }

            const angleLast = mathlib.hexFacingToAngle(lastDirection);
            const angleNew = mathlib.hexFacingToAngle(direction);

            const right = mathlib.getAngleBetween(angleLast, angleNew, true);
            const left = mathlib.getAngleBetween(angleLast, angleNew, false);

            totalTurn += Math.abs(right) < Math.abs(left) ? right : left;

            lastDirection = direction;
        });

        return totalTurn;
    }

    function getMovementPoints(this: ShipMovementAnimation, currentHex: Offset, nextHex: Offset | null, lastHex: Offset | null): { start: Point; end: Point; control: Point } {

        let start: Point, end: Point, control: Point;

        let controlBetween = 0;

        if (lastHex) {
            start = mathlib.getPointBetween(coordinateConverter.fromHexToGame(lastHex), coordinateConverter.fromHexToGame(currentHex), 0.5);
        } else {
            controlBetween = 0.5;
            start = coordinateConverter.fromHexToGame(currentHex);
        }

        if (nextHex) {
            end = mathlib.getPointBetween(coordinateConverter.fromHexToGame(currentHex), coordinateConverter.fromHexToGame(nextHex), 0.5);
        } else {
            controlBetween = 0.5;
            end = coordinateConverter.fromHexToGame(currentHex);

            // If start and end would be identical, nudge end slightly to give curve length
            if (!lastHex || lastHex.equals(currentHex)) {
                end = { x: end.x + 0.001, y: end.y + 0.001 };
            }

            const offset = this.shipIconContainer.getHexOffset(this.shipIcon);
            if (offset) {
                end.x += offset.x;
                end.y += offset.y;
            }
        }

        if (controlBetween > 0) {
            control = mathlib.getPointBetween(start, end, controlBetween);
        } else {
            control = coordinateConverter.fromHexToGame(currentHex);
        }

        return { start: start, end: end, control: control };
    }

    function buildCurve(start: Point, end: Point, control: Point): ThreeObject {
        const THREE = window.THREE;
        return new THREE.QuadraticBezierCurve(new THREE.Vector3(start.x, start.y) as unknown as Vector2, new THREE.Vector3(control.x, control.y) as unknown as Vector2, new THREE.Vector3(end.x, end.y) as unknown as Vector2); // TYPE-ODDITY: three's 2D curve takes Vector2; FV passes Vector3s (z 0), it reads only x and y
    }

    function calculateTotalCurveLength(hexAnimations: HexAnimation[]): number {
        return hexAnimations.reduce(function (total, animation) {
            return total + animation.length;
        }, 0);
    }

    return ShipMovementAnimation;
}
