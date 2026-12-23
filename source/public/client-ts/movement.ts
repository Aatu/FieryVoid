// Port of client/movement.js (window.shipManager.movement on game.php and gamelobby.php).
//
// One object literal, as in the legacy file, with the same keys and order (constants such as
// ANTICIPATED_TURN and the mutable chargePicking included). The legacy file assigned it onto the
// shipManager object while loading; the loader in publish.ts does that with createShipMovement().
// Collaborators are read from window at call time.
//
// Ported as it is (TYPESCRIPT_CLIENT_REFACTOR.md): the turn-delay re-check reads the undeclared `last`
// for agile ships, so it throws a ReferenceError there (legacyBareGlobal keeps that).
import { legacyBareGlobal } from './legacyCompat';
import type { HexCoord } from './types/geometry';
import type { Offset } from './model/hexagon/Offset';
import type { Ship } from './model/ship';
import type { ShipSystem, Weapon } from './model/shipSystem';
import type { MovementEntry } from './types/entries';
import type { MoveLockReply } from './moveLock';
import { getLastMove, getMoves, getMovesNewestFirst, getPreviousMove, getRotationMove, getSystemArray, getSystemAt, getThrust, valuesOf } from './model/accessors';
import { nullAsZero } from './serverNumbers';

/** The movement UI's officer icons' states (UI/shipMovement.ts keys their labels by them). */
export type GravRotateState = 'ready' | 'done';
export type ChargeState = 'off' | 'picking' | 'on' | 'locked';
export type RedlineState = 'ready' | 'on' | 'locked' | 'cooling';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type ThrustArray = MovementEntry["requiredThrust"]; // thrust per direction: [any, retro, main, port, stbd]

export function createShipMovement() {
    return {

    getTurnCost: function (ship: Ship) {
        let baseTurnCost = ship.turncost;
        if (ship.hasAttached && Object.keys(ship.hasAttached).length > 0) {
            for (let attachedId in ship.hasAttached) {
                let attachedShip = window.gamedata.getShip(attachedId);
                if (attachedShip && !attachedShip.flight) {
                    baseTurnCost += attachedShip.turncost;
                }
            }
        }
        return Math.round(baseTurnCost * 100) / 100;
    },

    getTurnDelayCost: function (ship: Ship) {
        let baseTurnDelayCost = ship.turndelaycost;
        if (ship.hasAttached && Object.keys(ship.hasAttached).length > 0) {
            for (let attachedId in ship.hasAttached) {
                let attachedShip = window.gamedata.getShip(attachedId);
                if (attachedShip && !attachedShip.flight) {
                    baseTurnDelayCost += attachedShip.turndelaycost;
                }
            }
        }
        return Math.round(baseTurnDelayCost * 100) / 100;
    },

    // What the NEXT speed change this turn costs. An accel/decel cost may carry a fraction (an Expert
    // Navigator's x0.75, OFFICERS_PLAN.md §9.11): "retain all fractions until the full acceleration/
    // deceleration cost has been determined, then round any remainder up" - so a turn's n changes cost
    // ceil(n x cost) together, and the k-th costs ceil(k x cost) - ceil((k-1) x cost): 2, 1, 2, 1... for
    // 1.5. A whole cost comes out as itself. Speed changes are always undone from the LAST row
    // (deleteSpeedChange), so the rows already plotted keep what they cost. Deployment speed is not a row.
    getSpeedChangeCost: function getSpeedChangeCost(ship: Ship) {
        let cost = Number(ship.accelcost) || 0;
        if (cost === Math.floor(cost)) return cost;
        let done = 0;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn == window.gamedata.turn && movement.type == "speedchange") done++;
        }
        //a whole cost x0.75 is always a quarter, exact in floats; the epsilon only guards other fractions
        return Math.ceil((done + 1) * cost - 1e-9) - Math.ceil(done * cost - 1e-9);
    },

    // LCV Rails (B5W §10.1): each LCV docked on a rail makes a turn/turn-delay cost
    // +1 THRUST this turn (a FLAT surcharge on the final turn-cost/turn-delay value,
    // NOT a change to the ship's turncost/turndelaycost rate). E.g. a turn-cost-1
    // carrier at speed 5 normally pays ceil(5*1)=5 thrust to turn; with 4 LCVs
    // docked it pays 5+4=9. The server sends ship.dockedLCVs (count) only when >0.
    getDockedLcvTurnSurcharge: function getDockedLcvTurnSurcharge(ship: Ship) {
        return (ship && ship.dockedLCVs) ? (parseInt(ship.dockedLCVs, 10) || 0) : 0;
    },

    // ELITE / POOR CREW: a FLAT modifier on the delay a turn costs this ship - Elite Crew
    // shortens it by 1 per level (never below 1), Poor Crew lengthens it by 1 per level. It is
    // NOT a change to ship.turndelaycost, which is the RATE the readouts print in parentheses.
    // The server sends ship.crewTurnDelayMod only when it is non-zero (Enhancements::
    // addShipEnhancementsForJSON), so an ordinary hull answers 0 here.
    getCrewTurnDelayModifier: function getCrewTurnDelayModifier(ship: Ship) {
        return (ship && ship.crewTurnDelayMod) ? (parseInt(ship.crewTurnDelayMod, 10) || 0) : 0;
    },

    // The rule itself, in ONE place, because four call sites need it and they do their
    // surrounding arithmetic differently: calculateTurndelay (post-overthrust),
    // calculateTurndelayAtMove (the required-delay seed), and the two readouts that print a
    // turn's delay (UI/ShipTooltip.js and reactJs/shipWindow/ShipNotesPanel.js).
    //
    // The two directions are NOT symmetrical, and that asymmetry is the whole of the rule:
    //  - POOR CREW always adds. "Whenever the ship turns, it adds 1 to turn delay" - even where
    //    overthrust had shortened the turn to nothing, which is the case its own clause covers.
    //  - ELITE CREW only ever reduces a delay that EXISTS, and never past 1. Without the
    //    "turndelay > 0" test a turn already shortened to 0 delay by overthrust would come back
    //    as 1 - the enhancement making the ship worse, which is the bug this guard exists for.
    //
    // Server twin: Movement::calculateTurndelay, where the floor is that function's own
    // pre-existing clamp to 1.
    // OFFICERS_PLAN.md Stage 30 - an Expert Quartermaster's "+10% penalty (round fractions up) to its Turn Delay":
    // one turn's delay (speed x rate, rounded up) with a tenth of it added, rounded up - +1 on a delay of 1-10, +2
    // on 11-20 (user ruling 2026-10-24) - BEFORE overthrust shortens it and Elite / Poor Crew move it, so every
    // caller applies it to the raw delay first. The server publishes the percent while he is aboard, lost or
    // serving (Officers::addForJson -> ship.turnDelayPenalty), to every viewer; any other unit is unchanged.
    // ⚠ MIRROR PAIR with Officers::turnDelayPenalty (PHP), which Movement::calculateTurndelay adds.
    getQuartermasterTurnDelay: function getQuartermasterTurnDelay(ship: Ship, turndelay: number) {
        let pct = (ship && !ship.flight && ship.turnDelayPenalty) ? (parseInt(ship.turnDelayPenalty, 10) || 0) : 0;
        if (!pct || !(turndelay > 0)) return turndelay;
        return turndelay + Math.floor((turndelay * pct + 99) / 100);
    },

    applyCrewTurnDelay: function applyCrewTurnDelay(ship: Ship, turndelay: number) {
        let mod = window.shipManager.movement.getCrewTurnDelayModifier(ship);
        if (mod === 0) return turndelay;
        if (mod > 0) return turndelay + mod;              //Poor Crew
        if (turndelay <= 0) return turndelay;             //Elite Crew cannot create a delay
        return Math.max(1, turndelay + mod);              //Elite Crew, floored at 1
    },

    isManeuverBlockedByAttachment: function (ship: Ship) {
        if (ship.hasAttached && Object.keys(ship.hasAttached).length > 0) {
            for (let attachedId in ship.hasAttached) {
                let attachedShip = window.gamedata.getShip(attachedId);
                // Check if it's a ship (e.g. Grappling Claw attachment) and not a fighter/pod
                if (attachedShip && !attachedShip.flight) {
                    if (attachedShip.shipSizeClass > ship.shipSizeClass) {
                        return true;
                    }
                }
            }
        }
        return false;
    },

    deploy: function deploy(ship: Ship, pos: HexCoord) {

        if (!ship.deploymove) {
            let lm = getLastMove(ship);
            let move = {
                id: -1,
                type: "deploy",
                position: pos,
                xOffset: 0,
                yOffset: 0,
                facing: lm.facing,
                heading: lm.heading,
                speed: lm.speed,
                animating: false,
                animated: true,
                animationtics: 0,
                requiredThrust: Array(null, null, null, null, null),
                assignedThrust: Array(),
                commit: true,
                preturn: false,
                at_initiative: window.shipManager.getIniativeOrder(ship),
                turn: window.gamedata.turn,
                forced: false,
                value: 0
            };

            ship.deploymove = move;
            ship.movement[ship.movement.length] = move;
        } else {
            ship.deploymove.position = pos;
        }

        if (ship.deploymove && ship.osat || ship.deploymove && ship.base) {
            ship.deploymove.speed = 0;
        }

        /* REINFORCEMENTS_PLAN.md STAGE 7 - AN ARRIVAL'S FACING IS THE DOORWAY'S (plan §2.4). A unit
           comes out of a jump point travelling the way the vortex points; it does not get to pick.
           Heading as well as facing, and the two are set together here so nothing downstream has to
           know that this ship was placed differently from any other.

           HERE rather than in DeploymentPhaseStrategy.onHexClicked because there is more than one
           way to place a unit - the hex click, the SelectFromShips "DEPLOY HERE" button, a
           re-placement onto the same hex - and every one of them ends in this function. Speed is
           deliberately untouched: it is the player's to choose (§2.4) and canChangeSpeed already
           allows it during Deployment.

           Set on BOTH branches above, so re-placing keeps the facing rather than only the first
           placement getting it. */
        let arrivalFacing = window.shipManager.movement.getArrivalFacing(ship);
        if (arrivalFacing !== null && ship.deploymove) {
            ship.deploymove.facing = arrivalFacing;
            ship.deploymove.heading = arrivalFacing;
        }
    },

    doDeploymentTurn: function doDeploymentTurn(ship: Ship, right?: boolean) {

        let step = 1;
        if (!right) {
            step = -1;
        }

        let newfacing = window.mathlib.addToHexFacing(ship.deploymove.facing, step);
        let newheading = window.mathlib.addToHexFacing(ship.deploymove.heading, step);

        ship.deploymove.facing = newfacing;
        ship.deploymove.heading = newheading;
    },

    doDeploymentAccel: function doDeploymentAccel(ship: Ship, accel?: boolean) {
        let value: number = 1;
        if (!accel) {
            value = -1;
        }

        let speed = ship.deploymove.speed;
        let newSpeed = speed + value;

        if (newSpeed >= 0 && newSpeed <= 10) { //originally 2-7, changed as people wanted to try scenarios where that was too limiting
            ship.deploymove.speed += value;
        }
    },

    isMovementReady: function isMovementReady(ship: Ship) {
        // Exempt cases are always "ready" regardless of any plotted moves: they are
        // moved by the server, cannot move, or have not deployed yet.
        if (window.shipManager.isDestroyed(ship) ||
            window.gamedata.isTerrain(ship.shipSizeClass, ship.userid) ||
            (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) ||
            window.shipManager.movement.isUncontrolled(ship) ||
            (Object.keys(ship.attached).length !== 0 && !ship.detached)) {
            return true;
        }

        // Otherwise the ship is ready only when it has used all its movement AND has
        // no uncommitted maneuver left dangling. A turn/pivot/roll whose required
        // thrust cannot be satisfied (e.g. its thrusters are destroyed) stays
        // uncommitted, and must block the Commit button so an unpayable maneuver can
        // never be submitted - the player sees the unmet requirement (with the
        // destroyed thruster icons) and has to delete the illegal maneuver first.
        return window.shipManager.movement.getRemainingMovement(ship) == 0 &&
            !window.shipManager.movement.checkHasUncommitted(ship);
    },

    //HK Jamming: a remote-controlled flight that is Uncontrolled this turn is moved by
    //the server (drift), so the player is never prompted for it (treated as movement-ready).
    //Gated on remoteControl (very rare) so ordinary ships short-circuit immediately.
    //Uncontrolled is a oneturn crit placed on turn T (effect T+1): match crit.turn+1 === turn.
    isUncontrolled: function isUncontrolled(ship: Ship) {
        if (!ship.remoteControl || !ship.flight) return false;
        let firstFighter = window.shipManager.systems.getSystem(ship, 1);
        if (!firstFighter || !firstFighter.criticals) return false;
        for (const crit of valuesOf(firstFighter.criticals)) {
            if (crit.phpclass === "Uncontrolled" && (crit.turn + 1) === window.gamedata.turn) return true;
        }
        return false;
    },

    checkHasUncommitted: function checkHasUncommitted(ship: Ship) {

        for (const movement of Object.values(ship.movement || [])) {
            if (movement.commit == false) return true;
        }

        return false;
    },

    hasDeletableMovements: function hasDeletableMovements(ship: Ship) {
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!        

        let lastMove = getLastMove(ship);
        if (lastMove && lastMove.type === "attached") return false; // Mirrored moves are not deletable manually

        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;

            if (window.gamedata.gamephase == 3) {
                if (window.shipManager.movement.isFiringPhaseMove(movement)) {
                    return true;
                }
            } else {
                if (!movement.preturn && !movement.forced && movement.type != "deploy" && movement.type != "attached") return true;
            }
        }

        return false;
    },


    /* MINE_DETECTION_PLAN.md §1.4.1 - is the row deleteMove would remove one the live sweep has made
       FINAL? A step the server has swept for mines cannot be taken back, a mis-click included (D11):
       the unit's committed path must pass through it. The lock is a PREFIX of the turn's rows
       (client/mineSweep.js, T13), so testing the LAST row is the whole test. */
    isLastMoveFinal: function isLastMoveFinal(ship: Ship) {
        return !!(window.mineSweep && window.mineSweep.isLastRowLocked(ship))
            || !!(window.moveLock && window.moveLock.isLastRowLocked(ship)); //a movement lock too (OFFICERS_PLAN.md Stage 31, client/moveLock.js)
    },

    /* The Cancel button and its right-click "undo all" loop. NOT folded into hasDeletableMovements,
       which also answers "has this unit plotted anything" for the initiative list's moved styling
       (gamedata.drawIniGUI) and for canDetach - a fully swept move must still read as moved there.
       A unit in Minesweeping Mode cannot cancel a step into a hex even before it is swept (mineSweep.js). */
    canCancelMove: function canCancelMove(ship: Ship): boolean {
        return window.shipManager.movement.hasDeletableMovements(ship) && !window.shipManager.movement.isLastMoveFinal(ship)
            && !(window.mineSweep && window.mineSweep.isLastRowSweptStep(ship));
    },

    deleteMove: function deleteMove(ship: Ship) {
        let movement = getLastMove(ship);
        if (movement.type == "attached") return; // Cannot delete mirrored moves
        if (window.shipManager.movement.isLastMoveFinal(ship)) return; // Swept for mines - final (MINE_DETECTION_PLAN.md D11)

        if (!movement.preturn && !movement.forced && movement.turn == window.gamedata.turn) {
            if (window.gamedata.gamephase == 3 && !window.shipManager.movement.isFiringPhaseMove(movement)) return;

            if (movement.type == "detach") {
                ship.detached = false;
            }

            // adjust the current turn delay if the new speed changes the turn delay
            //var oldspeed = shipManager.movement.getSpeed(ship);
            window.shipManager.movement.revertAutoThrust(ship);
            ship.movement.splice(ship.movement.length - 1, 1);
            //var speed = shipManager.movement.getSpeed(ship);
            //shipManager.movement.adjustTurnDelay(ship, oldspeed, speed);
            ship.currentturndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);
            //var shipwindow = $(".shipwindow_" + ship.id);
            //shipWindowManager.cancelAssignThrust(ship);
            if (movement.type == "contract") window.shipManager.movement.amendContractValue(ship, -movement.value);//For Contraction, need to amend level.
        }


    },


    deleteSpeedChange: function deleteSpeedChange(ship: Ship, accel?: boolean) {
        if (!window.shipManager.movement.findUndoableSpeedChange(ship, accel)) return false;
        // adjust the current turn delay if the new speed changes the turn delay
        let oldspeed = window.shipManager.movement.getSpeed(ship);
        //console.log("I am going to delete ", movement)
        window.shipManager.movement.revertAutoThrust(ship);
        ship.movement.splice(ship.movement.length - 1, 1);
        let speed = window.shipManager.movement.getSpeed(ship);
        //                            shipManager.movement.adjustTurnDelay(ship, oldspeed, speed);
        ship.currentturndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);
        return true;
    },

    /* Would this arrow take back a speed change ordered this turn (deleteSpeedChange), rather than order a new one? */
    findUndoableSpeedChange: function findUndoableSpeedChange(ship: Ship, accel?: boolean) {
        //It removes the LAST row whichever speed change it matched, so that is the row to test (T13).
        if (window.shipManager.movement.isLastMoveFinal(ship)) return false;
        let curheading = window.shipManager.movement.getLastCommitedMove(ship).heading;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn || movement.type != "speedchange") continue;
            //Only a speed change the PLAYER ordered can be taken back. Engine Shorted's involuntary one (Movement::doStuckEngine) is a
            //PRETURN row whose value is the whole speed gained, not 0 / 1 - it matched the test below for either arrow, so a click
            //removed the ship's last row (that very row, when it was the only one) instead of changing speed with a second engine.
            if (movement.preturn || movement.forced) continue;
            if (movement.value != (accel as unknown) && movement.heading == curheading || movement.value == (accel as unknown) && movement.heading != curheading) { // TYPE-ODDITY: loose compare of the 0 / 1 value with the boolean accel
                return true;
            }
        }
        return false;
    },

    canJink: function canJink(ship: Ship, accel: number) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.isRedlineCooling(ship)) return false; //cooling after a Redline Pilot's afterburners: straight ahead (OFFICERS_PLAN.md Stage 32)
        if (window.shipManager.movement.extendedTurnForbids(ship, 'jink')) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!
        if (!ship.flight && ship.jinkinglimit <= 0) return false;
        if (accel == 0) return true;
        //only adding jink costs thrust (reducing refunds it) - and not an Expert Pilot's free level (OFFICERS_PLAN.md §9.24).
        //A flight's level costs its whole price up front (2 in a nebula); a ship's goes through the thrust panel as before.
        let levelCost = ship.flight ? window.shipManager.movement.jinkLevelCost(ship) : 1;
        if (accel > 0 && !window.shipManager.movement.nextJinkIsFree(ship) && window.shipManager.movement.getRemainingEngineThrust(ship) < levelCost) return false;
        let jinking = window.shipManager.movement.getJinking(ship);
        //Gravitic Augmenter grants forced jink levels (marked forced=true) that the player
        //may not remove: a reduction cannot take the total below that forced floor.
        let floor = window.shipManager.movement.getForcedJinking(ship);
        //Expert Pilots' levels do not count against the jinking limit - a separate term, never ship.jinkinglimit (the fighter's weight class)
        let limit = ship.jinkinglimit + (window.officers ? window.officers.freeJinks(ship) : 0);
        //...and nor does Scout Penetration's extra level, which is paid for as usual (FIGHTER_MISSIONS_PLAN.md D10)
        if (window.fighterMissions) limit += window.fighterMissions.extraJinkLevels(ship);
        if (jinking + accel > limit || jinking + accel < floor) return false;
        return true;
    },

    /* Expert Pilots (OFFICERS_PLAN.md §9.24): a flight's first jinking levels this turn, one per serving pilot, cost no thrust.
       Such a level is a jink row of the player's own (not forced) that takes no thrust; the next one is free while there are
       fewer of those than pilots. CLIENT ONLY - movement.php neither prices nor limits a jink. */
    getFreeJinkRows: function getFreeJinkRows(ship: Ship) {
        let n = 0;
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn != window.gamedata.turn || move.type != "jink" || move.forced) continue;
            if (window.shipManager.movement.jinkThrust(move) === 0) n++;
        }
        return n;
    },

    jinkThrust: function jinkThrust(move: MovementEntry) {
        let total = 0;
        for (let a in move.assignedThrust) total += Number(move.assignedThrust[a]) || 0;
        return total;
    },

    nextJinkIsFree: function nextJinkIsFree(ship: Ship) {
        if (!ship.flight || !window.officers) return false;
        return window.shipManager.movement.getFreeJinkRows(ship) < window.officers.freeJinks(ship);
    },

    /* A FLIGHT's thrust for one jink level: 1 - or 2 in a nebula, unless it is an Ancient's ("Jinking requires 2
       thrust per level", NEBULA_PLAN.md #3). A jinking ship pays its pivot cost a level, times the same
       multiplier (doJink). Client-only, like the jink's price itself; AutomatedMovement::jinkCost prices an HK's. */
    jinkLevelCost: function jinkLevelCost(ship: Ship) {
        return (window.nebula && window.nebula.isActive()) ? window.nebula.jinkCostMultiplier(ship) : 1;
    },

    getJinking: function getJinking(ship: Ship) {
        let j = 0;
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn != window.gamedata.turn) continue;

            if (move.type == "jink") j += move.value as number; // TYPE-ODDITY: value is number | string; jink rows carry numbers
        }
        return j;
    },

    //Sum of jink levels the player cannot remove this turn (Gravitic Augmenter forced jinks,
    //marked forced=true server-side). Acts as the lower bound for reducing jinking.
    getForcedJinking: function getForcedJinking(ship: Ship) {
        let j = 0;
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn != window.gamedata.turn) continue;

            if (move.type == "jink" && move.forced) j += move.value as number;
        }
        return j;
    },

    doJink: function doJink(ship: Ship, accel: number) {
        if (!window.shipManager.movement.canJink(ship, accel)) return;
        let commit = false;
        let requiredThrust: ThrustArray = Array();
        let assignedThrust = Array();
        if (ship.flight) {
            commit = true;
            //an Expert Pilot's free level costs nothing (OFFICERS_PLAN.md §9.24); a nebula doubles the rest (jinkLevelCost)
            let cost = window.shipManager.movement.nextJinkIsFree(ship) ? 0 : window.shipManager.movement.jinkLevelCost(ship);
            requiredThrust[0] = cost;
            assignedThrust[0] = cost;
        } else {
            //this is a ship, not fighter flight! Its pivot cost a level - doubled in a nebula, as a flight's 1 is.
            requiredThrust = Array(nullAsZero(ship.pivotcost) * window.shipManager.movement.jinkLevelCost(ship), 0, 0, 0, 0);
        }
        if (accel < 0) {
            //Never remove a forced jink (Gravitic Augmenter minimum) - only the player's own: the first. On a flight, the first
            //that cost thrust, so the free levels (Expert Pilots) are the ones kept and what is left costs what it would have.
            let remove: Any = -1; // -1, then a for...in key (a string)
            for (const [i, move] of Object.entries(ship.movement || [])) { // string keys, as for...in gave (moveLock.protects receives them)
                if (move.turn != window.gamedata.turn || move.type != "jink" || move.forced) continue;
                if (remove === -1) remove = i;
                if (!ship.flight) break;
                if (window.shipManager.movement.jinkThrust(move) > 0) { remove = i; break; }
            }
            if (remove !== -1 && window.moveLock && window.moveLock.protects(ship, remove)) return; //a locked row stays (OFFICERS_PLAN.md Stage 31)
            if (remove !== -1) ship.movement.splice(remove, 1);
        } else {
            let lm = window.shipManager.movement.getLastCommitedMove(ship);
            ship.movement[ship.movement.length] = {
                id: -1,
                type: "jink",
                position: lm.position,
                xOffset: lm.xOffset,
                yOffset: lm.yOffset,
                facing: lm.facing,
                heading: lm.heading,
                speed: lm.speed,
                animating: false,
                animated: true,
                animationtics: 0,
                requiredThrust: requiredThrust,
                assignedThrust: assignedThrust,
                commit: commit,
                preturn: false,
                at_initiative: window.shipManager.getIniativeOrder(ship),
                turn: window.gamedata.turn,
                forced: false,
                value: accel
            };
            if (!ship.flight) {
                window.shipManager.movement.autoAssignThrust(ship); //pre-fill on open: the thrust panel has no AUTO button
                window.shipManager.movement.updateAssignThrust(ship);
            }
        }
    },

    canRoll: function canRoll(ship: Ship) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, 'roll')) return false;
        if (window.shipManager.movement.isManeuverBlockedByAttachment(ship)) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!         

        if (ship.flight || ship.osat) return false;
        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;
        if (nullAsZero(ship.rollcost) > window.shipManager.movement.getRemainingEngineThrust(ship)) {
            return false;
        }
        let rolling = window.shipManager.movement.isRolling(ship);
        if (!window.shipManager.movement.isRollingForIcon(ship) && rolling) return false; //Started rolling this movement phase, player should cancel instead.
        if (rolling) return true; //rolling ship should be always able to stop...
        if ((!ship.agile) && window.shipManager.movement.hasRolled(ship)) {
            return false;
        }
        if (window.shipManager.movement.isPivoting(ship) != "no" && !ship.gravitic) {
            return false;
        }

        return true;
    },


    canEmergencyRoll: function canEmergencyRoll(ship: Ship) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, 'roll')) return false;
        if (window.shipManager.movement.isManeuverBlockedByAttachment(ship)) return false;
        if (ship.flight || ship.osat) return false;
        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;
        if (nullAsZero(ship.rollcost) > window.shipManager.movement.getRemainingEngineThrust(ship)) {
            return false;
        }
        let rolling = window.shipManager.movement.isRolling(ship);
        if (!window.shipManager.movement.isRollingForIcon(ship) && rolling) return false; //Started rolling this movement phase, player should cancel instead.        	
        if (rolling) return true; //rolling ship should be always able to stop...
        if ((!ship.agile) && window.shipManager.movement.hasRolled(ship)) {
            return false;
        }
        //For emergency rolls ships should be pivoting, and not gravitic!
        if (window.shipManager.movement.isPivoting(ship) == "no") return false;
        if (ship.gravitic) return false;

        return true;
    },


    doRoll: function doRoll(ship: Ship) {
        if (!window.shipManager.movement.canRoll(ship)) return false;
        let lm = getLastMove(ship);
        let requiredThrust: ThrustArray = Array(ship.rollcost, 0, 0, 0, 0);

        ship.movement[ship.movement.length] = {
            id: -1,
            type: "roll",
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset, // ts-client-fixes: legacy wrote lm.xOffset
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: Array(),
            commit: false,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 'thisTurn'
        };
        window.shipManager.movement.autoAssignThrust(ship); //pre-fill on open: the thrust panel has no AUTO button
        window.shipManager.movement.updateAssignThrust(ship);
        ship.rolling = true;

    },


    doEmergencyRoll: function doEmergencyRoll(ship: Ship) {
        if (!window.shipManager.movement.canEmergencyRoll(ship)) return false;
        let lm = getLastMove(ship);
        let requiredThrust: ThrustArray = Array(ship.rollcost, 0, 0, 0, 0);
        ship.movement[ship.movement.length] = {
            id: -1,
            type: "roll",
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset, // ts-client-fixes: legacy wrote lm.xOffset
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: Array(),
            commit: false,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 'emergencyRoll'
        };
        window.shipManager.movement.autoAssignThrust(ship); //pre-fill on open: the thrust panel has no AUTO button
        window.shipManager.movement.updateAssignThrust(ship);
        ship.rolling = true;

    },


    isRolling: function isRolling(ship: Ship) {
        let rolling = false;
        if (ship.agile) return false;
        for (const m of Object.values(ship.movement || [])) {
            if (m.turn != window.gamedata.turn) continue;
            if (m.type == "isRolling") rolling = true;
            if (m.type == "roll" && m.commit) rolling = !rolling;
        }
        if (!rolling && Object.keys(ship.attached).length !== 0 && !ship.detached) {
            let hostId = parseInt(Object.keys(ship.attached)[0] as string);
            let hostShip = window.gamedata.getShip(hostId);
            if (hostShip && !hostShip.agile && !hostShip.flight) {
                for (const hm of Object.values(hostShip.movement || [])) {
                    if (hm.turn != window.gamedata.turn) continue;
                    if (hm.type == "isRolling") rolling = true;
                    if (hm.type == "roll" && hm.commit) rolling = !rolling;
                }
            }
        }
        return rolling;
    },

    //Only difference between this and isRolling() is that this returns 'false' if Roll was initiated on THIS turn!
    isRollingForIcon: function isRollingForIcon(ship: Ship) {
        let rolling = false;
        if (ship.agile) return false;
        for (const m of Object.values(ship.movement || [])) {
            if (m.turn != window.gamedata.turn) continue;
            if (m.value == 'thisTurn' || m.value == 'emergencyRoll') continue;
            if (m.type == "isRolling") rolling = true;
            if (m.type == "roll" && m.commit) rolling = !rolling;
        }
        return rolling;
    },

    isRolled: function isRolled(ship: Ship) {
        let ret = false;
        if (ship.agile) {
            for (const m of Object.values(ship.movement || [])) {
                if (m.type == "isRolled") {
                    ret = true;
                }
                if (m.type == "roll") {
                    ret = !ret;
                }
            }
        } else {
            for (const m of Object.values(ship.movement || [])) {
                if (m.turn != window.gamedata.turn) continue;
                if (m.type == "isRolled") {
                    return true;
                }
            }
            return false;
        }
        return ret;
    },


    hasRolled: function hasRolled(ship: Ship) {
        for (const m of Object.values(ship.movement || [])) {
            if (m.turn != window.gamedata.turn) continue;
            if (m.type == "roll" || m.type == "isRolling") return true;
        }
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) {
            let hostId = parseInt(Object.keys(ship.attached)[0] as string);
            let hostShip = window.gamedata.getShip(hostId);
            if (hostShip && !hostShip.flight) {
                for (const hm of Object.values(hostShip.movement || [])) {
                    if (hm.turn != window.gamedata.turn) continue;
                    if (hm.type == "roll" || hm.type == "isRolling") return true;
                }
            }
        }
        return false;
    },


    canMove: function canMove(ship: Ship) {
        if (window.gamedata.gamephase != 2) return false;
        //'move' is never on the blocked list; this only stops a ship moving before it has completed
        //(or cancelled) the extended turn it owes from last turn.
        if (window.shipManager.movement.extendedTurnForbids(ship, 'move')) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!       

        if (window.shipManager.isDestroyed(ship)) return false;
        return window.shipManager.movement.getRemainingMovement(ship) > 0;
    },


    doMove: function doMove(ship: Ship) {
        if (!window.shipManager.movement.canMove(ship)) return false;
        let lm = getLastMove(ship);
        let lastPosition = getLastMove(ship).position;
        let pos = new (legacyBareGlobal('hexagon')).Offset(lastPosition).getNeighbourAtDirection(lm.heading);
        ship.movement[ship.movement.length] = {
            id: -1,
            type: "move",
            position: pos,
            xOffset: 0,
            yOffset: 0,
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: Array(null, null, null, null, null),
            assignedThrust: Array(),
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 0
        };


    },

    /*just move ahead using all remaining movement*/
    doMoveFully: function doMoveFully(ship: Ship) {
        while (window.shipManager.movement.getRemainingMovement(ship) > 0) {
            if (window.shipManager.movement.doMove(ship) === false) break; // break only on explicit false (prevents infinite loop when canMove() returns false)
        }
    },


    /* ===== JUMPING OUT THROUGH A VORTEX (JUMP_POINTS_PLAN.md Stage 4, sections 2.2 and 2.5) ====
       A unit whose plotted path enters an OPEN vortex hex through the hex side the vortex faces
       may leave the battle there. Ordering it ends that unit's movement immediately - the hexes
       it had left are forfeit - and the server removes it at the end of the Movement phase.

       This is the CLIENT MIRROR of Movement::getJumpOutVortex (source/server/handlers/movement.php),
       which is authoritative and re-runs the same test on the submitted path. The rule is stated
       once in plan section 2.2 and implemented twice; keep the two in step. */

    /* The open jump vortex standing in hex 'pos', or null.

       A vortex is a SpawnJumpPoint terrain unit. It is OPEN from the turn AFTER it was declared
       (JumpEngine::restoreVortexFromNote sets spawned = declaration turn + 1, so on the declaring
       turn there is only the yellow "Jump Point Forming" marker) until the turn after it closes.
       removedTurn is closeTurn + 1 - the first turn the vortex is gone - so a vortex stays usable
       for the whole of the turn it closes on, which is why the closed test is >= and not >. */
    /* Is this unit a jump vortex? One place holds the class name, because two other files ask:
       getVortexInHex below, and getInterestingStuffInPosition in PhaseStrategy, which keeps the
       vortex out of the click/hover sweep entirely. phpclass reaches the client on the STATIC
       blueprint (model/ship.js merges by faction + phpclass), so it is always present. */
    isJumpVortex: function isJumpVortex(unit?: Ship) {
        return !!unit && unit.phpclass === "SpawnJumpPoint";
    },

    /* REINFORCEMENTS_PLAN.md §2.6 - IS THIS THE OTHER KIND OF VORTEX, the blue one units come OUT
       of? A SpawnJumpPointExit. phpclass is set by that class's own constructor and reaches the
       client both on the live payload and on the preloaded blueprint, so this is always answerable.

       ⭐ isJumpVortex ABOVE IS DELIBERATELY LEFT ENTRANCE-ONLY, and must not be widened into a two-value
       test. Its callers do not agree on the verdict: getVortexInHex, getVortexHeldBy and everything
       downstream of them (canJumpOut, the Maintain control, the "already holding a jump point open"
       refusal, the closing-vortex commit warning) are all rules an exit must FAIL, while the
       icon's z-plane, the map overlay colour, the hex-stack sweep and the replay lifecycle animation
       are all things it must MATCH. Widening the one predicate would silently flip the first group.
       Sites that want either kind ask isAnyJumpVortex instead.

       ⚠️⚠️ TWO CLASS NAMES, NOT ONE (Stage 9), and this is the client half of plan trap 23. On the
       server SpawnJumpPointPhaseIn IS a SpawnJumpPointExit - one `instanceof` catches both, for
       free, everywhere. Here the test is a phpclass STRING, so a subclass matches nothing unless it
       is named; leave it out and the phasing doorway stops being a doorway on this side only, which
       surfaces as arrivals with nowhere to stand and a Jump Out button offered on a blue vortex. */
    isJumpVortexExit: function isJumpVortexExit(unit?: Ship) {
        return !!unit
            && (unit.phpclass === "SpawnJumpPointExit" || unit.phpclass === "SpawnJumpPointPhaseIn");
    },

    /* REINFORCEMENTS_PLAN.md STAGE 9 - IS THIS THE DOORWAY THAT IS NEVER DRAWN?

       A Shadow hull (any legacy/PhasingDrive engine) fades in rather than tearing a vortex open, so
       its arrival point is a SpawnJumpPointPhaseIn: the same unit in every rule that matters, with
       no terrain on the map to show for it (user ruling 2026-08-29).

       ⭐ ONE READER THAT MATTERS - shipManager.shouldBeHidden. Everything visual keys off that one
       predicate (the icon, the facing arrow, the hover/click sweep, the hex ship-list, the replay
       lifecycle animation), so suppressing the unit there suppresses it everywhere at once. Adding
       a second `if (isPhaseInVortex)` anywhere else is a sign the suppression is in the wrong place.
       The other reader is the ballistic marker's LABEL, which says REINFORCEMENTS rather than
       "Jump Point Forming" because for a phasing hull nothing is forming. */
    isPhaseInVortex: function isPhaseInVortex(unit?: Ship) {
        return !!unit && unit.phpclass === "SpawnJumpPointPhaseIn";
    },

    /* IS THIS JUMP ENGINE ON THE OLD ONE-CLICK JUMP? (Stage 9.)

       ⚠️ THERE IS NO FLAG TO READ. JumpEngine::$legacyJump is PROTECTED, so json_encode never emits
       it and it reaches neither the payload nor a static blueprint - deliberately, because a public
       default would cost all 776 jump engines in the tree a key each. What markLegacy() leaves
       behind that IS readable is the three properties it flips: ballistic and hextarget cleared
       (and ShipCompactor strips a false key outright, so both read undefined) and range zeroed.

       ⚠️ ALL THREE, and `s.range > 0` rather than `s.range !== 0`: an absent key is undefined, and
       undefined !== 0. The nine engines in the stale uncompacted "Earth Alliance (Custom)"
       blueprint carry none of the three keys, so they read as legacy here - which is the safe way
       round, since the only thing this drives is a marker LABEL.

       Used for exactly one thing since 2026-09-11: whether a "Jump to Hyperspace" boost on this
       engine means the ship is leaving at the end of the turn (shipManager.isJumpingToHyperspace).
       It used to pick the blue exit marker's word; that marker now says "Jump Point" for every
       drive. It is NOT the gate test - a gate's engine passes all three - and it must never be used
       to decide whether an arrival is legal, which is a server rule with no legacy test in it. */
    isLegacyJumpEngine: function isLegacyJumpEngine(system: Weapon) {
        if (!system || system.name !== 'jumpEngine') return false;
        return !system.ballistic || !system.hextarget || !(system.range > 0);
    },

    /* ⭐ DOES THIS UNIT OPEN ITS WAY IN WITH A LEGACY DRIVE? (Ancient special jump drives, the Shadow
       Phasing Drive, BSG / Star Wars / Trek drives.) Such a unit phases in through a doorway of its own
       and opens no jump point, so its manifest may hold only fighters its hangars can take, and those
       arrive docked (user ruling 2026-09-11). Mirror of JumpEngine::isLegacyOpener. A gate is never
       one; a FLIGHT's engines are one level down, on its craft. */
    isLegacyOpener: function isLegacyOpener(unit: Ship): boolean {
        if (!unit || !unit.systems) return false;
        if (typeof window.gamedata !== 'undefined' && typeof window.gamedata.isJumpGate === 'function' && window.gamedata.isJumpGate(unit)) return false;

        for (const system of valuesOf(unit.systems)) {
            if (!system) continue;
            if (unit.flight) {
                for (const sub of valuesOf(system.systems)) {
                    if (sub && sub.name === 'jumpEngine') return window.shipManager.movement.isLegacyJumpEngine(sub as Weapon); // jumpEngine is a Weapon class
                }
                continue;
            }
            if (system.name === 'jumpEngine') return window.shipManager.movement.isLegacyJumpEngine(system as Weapon); // jumpEngine is a Weapon class
        }
        return false;
    },

    /* The legacy-drive opener this unit is booked to arrive INSIDE, or null - a flight, or a ship its
       Docking Bay takes (WALKERS_OF_SIGMA_PLAN.md 3.14b); the manifest admits nothing else onto a legacy
       opener. Mirror of JumpEngine::getLegacyRideHost. Its own doorway (arrivalVia == its own id) is
       not a ride. */
    getLegacyRideHost: function getLegacyRideHost(ship: Ship) {
        if (!ship) return null;
        let via = ship.arrivalVia;
        if (via === null || via === undefined || via == ship.id) return null;

        let opener = window.gamedata.getShip(via);
        return window.shipManager.movement.isLegacyOpener(opener) ? opener : null;
    },

    /* The jump engine taking this unit out of the battle at the end of THIS turn - the one with a
       "Jump to Hyperspace" boost set - or null. Mirror of JumpEngine::getUnitJumpingEngine, and like
       it ⚠️ it descends into EVERY craft of a flight: the boost sits on whichever probe's engine the
       player clicked, not on the sample fighter's. */
    getJumpingOutEngine: function getJumpingOutEngine(ship: Ship) {
        if (!ship || !ship.systems) return null;

        /* Stage H4 - isJumpBoost, not a bare boost test: on an Ancient-charging drive a boost may be
           EXTRA CHARGING, which takes nobody anywhere (JumpEngine::isJumpOutBoost is the server's twin). */
        let isJumping = function (system: ShipSystem) {
            if (!system || system.name !== 'jumpEngine') return false;
            if (typeof system.isJumpBoost === 'function') return system.isJumpBoost();
            return Boolean(window.shipManager.power.getBoost(system));
        };

        for (const system of valuesOf(ship.systems)) {
            if (!system) continue;
            if (ship.flight) {
                for (const sub of valuesOf(system.systems)) {
                    if (isJumping(sub)) return sub;
                }
                continue;
            }
            if (isJumping(system) && !window.shipManager.systems.isDestroyed(ship, system)) return system;
        }

        return null;
    },

    /* ⭐ MAY THIS UNIT NOT FIRE THIS TURN BECAUSE ITS ANCIENT DRIVE IS TAKING IT OUT? (user ruling
       2026-09-11 - JumpEngine::$ancientJump.) Read off the payload flags rather than the class so it
       works on a plain object too. The Walkers' drive is the exception: they may fire. */
    isJumpFireForbidden: function isJumpFireForbidden(ship: Ship) {
        let engine = window.shipManager.movement.getJumpingOutEngine(ship);
        return Boolean(engine && engine.ancientJump && !engine.walkerJump);
    },

    /* Either kind of vortex - for the sites that care that this is a hole in space, not which way
       it points: how deep to draw it, what colour it collapses to when zoomed out, that it must
       stay out of the click/hover sweep, and that it forms and closes on screen. */
    isAnyJumpVortex: function isAnyJumpVortex(unit: Ship): boolean {
        return window.shipManager.movement.isJumpVortex(unit) || window.shipManager.movement.isJumpVortexExit(unit);
    },

    getVortexInHex: function getVortexInHex(pos: HexCoord) {
        for (const unit of Object.values(window.gamedata.ships || [])) {
            if (!window.shipManager.movement.isJumpVortex(unit)) continue;
            if (unit.spawned !== undefined && unit.spawned !== -1 && unit.spawned > window.gamedata.turn) continue; //still forming
            if (unit.removed && unit.removedTurn != null && window.gamedata.turn >= unit.removedTurn) continue; //already closed
            let vortexMove = window.shipManager.movement.getLastCommitedMove(unit);
            if (!vortexMove) continue; //no deploy row yet - nothing to stand in
            let vortexPos = new (legacyBareGlobal('hexagon')).Offset(vortexMove.position);
            if (vortexPos.q == pos.q && vortexPos.r == pos.r) return unit;
        }

        return null;
    },

    /* JUMP_POINTS_PLAN.md Stage 5 - the OPEN vortex this ship is holding open, or null.

       vortexHolderId is stamped on the vortex unit by JumpEngine::restoreVortexState from the
       'Vortex' note's shipid, so it names the ship whose Jump Engine owns the jump point - not
       merely a ship belonging to the same player, which is what a userid comparison would give.
       A player may have several ships with jump engines and only the holder may maintain.

       Returns null on the turn the vortex was DECLARED: getVortexInHex skips a unit that is still
       forming, and a forming vortex cannot be maintained anyway (the opening declaration is that
       turn's declaration). Mirrors JumpEngine::hasOpenVortex on the server. */
    getVortexHeldBy: function getVortexHeldBy(ship: Ship) {
        if (!ship) return null;

        for (const unit of Object.values(window.gamedata.ships || [])) {
            if (!window.shipManager.movement.isJumpVortex(unit)) continue;
            if (unit.vortexHolderId != ship.id) continue;

            //Same open/closed window getVortexInHex applies, asked of the unit we already have.
            if (window.shipManager.movement.getVortexInHex(window.shipManager.getShipPosition(unit)) === unit) return unit;
        }

        return null;
    },

    /* REINFORCEMENTS_PLAN.md STAGE 7 - THE EXIT THIS UNIT ARRIVES THROUGH, or null. The mirror
       of JumpEngine::getArrivalVortex, and the client's whole answer to "where may I put this?".

       ⭐ THE JOIN IS arrivalVia -> vortexHolderId AND BOTH HALVES ALREADY REACH THE CLIENT.
       arrivalVia names the OPENER (the vortex did not exist when the manifest was named), and
       SpawnJumpPoint::stripForJson has sent vortexHolderId since Jump Points Stage 5 - it is what
       getVortexHeldBy above reads. So no new payload field was needed for any of Stage 7.

       ⚠️ A NULL arrivalVia MEANS "ITS OWN DOORWAY", not "unassigned": an opener always comes
       through the exit it opened, and the Stage 6 sweep stamps it from the list of exits
       that formed rather than from a berth. Read as unassigned, the one unit guaranteed a doorway
       would be the one unable to use it.

       ⚠️ isJumpVortexExit, NOT isJumpVortex - the two are deliberately separate predicates and
       an ENTRANCE is never a legal arrival hex (§2.6). The open/closed window is getVortexInHex's,
       repeated here rather than delegated because that helper is entrance-only by design. */
    getArrivalVortex: function getArrivalVortex(ship: Ship): Ship | null {
        if (!window.shipManager.isArrivingReinforcement(ship)) return null;

        let openerId = (ship.arrivalVia === null || ship.arrivalVia === undefined)
            ? ship.id : ship.arrivalVia;

        return window.shipManager.movement.getExitHeldBy(openerId);
    },

    /* REINFORCEMENTS_PLAN.md STAGE 8 - THE OPEN EXIT $holderId's JUMP ENGINE IS HOLDING, or
       null. The exit twin of getVortexHeldBy above, and the body getArrivalVortex was written
       as before a GATE could hold one of these.

       ⭐ IT TAKES AN ID, NOT A SHIP, and that is not a convenience. The two callers ask it of
       different things - an arriving unit's arrivalVia (which is a number off the payload) and a
       gate the Manage Reinforcements menu is deciding whether to list - and every ship object on
       this client is replaced wholesale on each poll that carries ship data, so an id is the only
       stable form of the question ([[REINFORCEMENTS_PLAN.md]] trap 17).

       ⚠️ NOT getVortexHeldBy WITH A WIDER PREDICATE. That one runs its open/closed test by asking
       getVortexInHex, which is ENTRANCE-ONLY by design (see isJumpVortex) and would answer null for
       every exit. The window is therefore repeated here rather than delegated - it is the same
       three lines the server's JumpEngine::getArrivalVortex carries for the same reason.

       ⚠️ vortexHolderId NAMES THE OPENER - a reinforcement's own hull, or the GATE. It is stamped by
       JumpEngine::restoreVortexState from the 'Vortex' note's shipid, so a gate's doorway names the
       gate and a berth on it names the gate too: the join needs nothing new. */
    getExitHeldBy: function getExitHeldBy(holderId?: number | null): Ship | null {
        if (holderId === null || holderId === undefined) return null;

        for (const unit of Object.values(window.gamedata.ships || [])) {
            if (!window.shipManager.movement.isJumpVortexExit(unit)) continue;
            if (unit.vortexHolderId == null) continue;              //no 'Vortex' note - nothing to join on
            if (unit.vortexHolderId != holderId) continue;
            if (unit.spawned !== undefined && unit.spawned !== -1 && unit.spawned > window.gamedata.turn) continue; //still forming
            if (unit.removed && unit.removedTurn != null && window.gamedata.turn >= unit.removedTurn) continue;     //closed
            if (!window.shipManager.movement.getLastCommitedMove(unit)) continue; //no deploy row: no hex, no facing

            return unit;
        }

        return null;
    },

    /* ⭐⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md STAGE H5 - THE BLUE EXIT THIS SHIP IS HOLDING AND MAY
       MAINTAIN, or null. The client mirror of JumpEngine::getHeldExitEngine.

       A ship that came out through its own exit now holds it exactly as it would hold an entrance:
       Maintain keeps it open (without the four-turn cap on a Vorlon), and every turn it is held it can
       bring another wave through. So the Maintain toggle, the "your jump point closes" commit warning
       and the Manage Reinforcements menu all need to find it - and getVortexHeldBy cannot, because it
       is ENTRANCE-ONLY by design (see isJumpVortex). This is the exit half, asked beside it, never
       folded into it.

       NOT for a GATE (a gate runs its programmed hold and has no Maintain), NOT for a phase-in doorway
       (a legacy drive's, one-shot and invisible), and NOT while the ship is still in hyperspace - its
       exit is forming, and the opener has no hex to hold it from. getExitHeldBy supplies the rest of
       the window: formed (spawned <= turn) and not yet closed. */
    getMaintainableExitHeldBy: function getMaintainableExitHeldBy(ship: Ship): Ship | null {
        if (!ship) return null;
        if (typeof window.gamedata.isJumpGate === 'function' && window.gamedata.isJumpGate(ship)) return null;

        /* The exit FIRST, and only then whether the ship is on the board. ⚠️ ORDER IS LOAD-BEARING: this runs
           from JumpEngine.getHeldVortex, which the ship window's system icon asks - in the LOBBY too, where
           there is no game slot and getTurnDeployed throws on playerManager.getSlotById's null (the
           JUMP_GATES_PLAN.md trap 11 shape; user report 2026-09-19, lobby Details on a Vorlon). There are no
           exits in a lobby, so asking for one first never reaches getTurnDeployed there. */
        let exit = window.shipManager.movement.getExitHeldBy(ship.id);
        if (!exit || window.shipManager.movement.isPhaseInVortex(exit)) return null;

        if (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) return null;   //still in hyperspace

        return exit;
    },

    /* The facing an arriving reinforcement is FORCED onto, or null if it has no doorway.

       ⚠️ NOT getVortexEntryDirection. On an ENTRANCE the facing names the mouth a unit crosses inbound,
       so a ship using one travels in the OPPOSITE direction (F+3). On an EXIT the arrow points
       outward - it is the doorway out - and an arriving unit is placed facing the way it points
       (plan §0 / §2.4). Reusing the entrance helper here would drop every wave onto the board facing
       backwards, and would still look plausible on screen. */
    getArrivalFacing: function getArrivalFacing(ship: Ship) {
        let vortex = window.shipManager.movement.getArrivalVortex(ship);
        if (!vortex) return null;

        let move = window.shipManager.movement.getLastCommitedMove(vortex);
        if (!move) return null;

        //isNaN rather than a bare parse: the caller writes this straight onto a MovementOrder, and
        //a NaN facing is not null - it would sail past the "is there a forced facing?" test in
        //deploy() and be submitted, where the server's === would refuse the whole placement.
        let facing = parseInt(move.facing, 10);
        return isNaN(facing) ? null : (((facing % 6) + 6) % 6);
    },

    /* The travel direction a unit must be moving in to enter 'vortex'.

       The facing names the vortex's MOUTH - the doorway into hyperspace - and a unit uses it by
       crossing that side INBOUND, so it has to be travelling in the opposite direction:
       D = (F + 3) % 6. Direction 0 is EAST and increases clockwise on screen. */
    getVortexEntryDirection: function getVortexEntryDirection(vortex: Ship) {
        let move = window.shipManager.movement.getLastCommitedMove(vortex);
        if (!move) return null;
        return (parseInt(move.facing, 10) + 3) % 6;
    },

    /* The direction of the step that last carried 'ship' INTO the hex it is standing in, or null
       if there is no such step.

       Walks BACKWARDS through the whole movement array, earlier turns included, because plan
       section 2.2 judges a unit already sitting in the hex on the last step that put it there. A
       unit with no such step at all - deployed there, a base, something that has never moved -
       returns null and cannot use a vortex. So does a unit that arrived by a relocation rather
       than a step (MicroJumpSystem), because the hex it came from is not a neighbour.

       Reading POSITIONS rather than move TYPES is what makes a sideslip work: a slip enters the
       hex from the side it slipped toward, and that is the direction judged, not the heading. */
    getEntryDirection: function getEntryDirection(ship: Ship) {
        let moves = ship.movement;
        if (!moves || moves.length < 2) return null;

        let here = new (legacyBareGlobal('hexagon')).Offset(getLastMove(ship).position);

        for (let i = moves.length - 1; i > 0; i--) {
            let from = new (legacyBareGlobal('hexagon')).Offset(moves[i - 1]!.position); // in range: i > 0
            if (from.equals(here)) continue; //same hex - keep walking back to the step that entered it

            for (let direction = 0; direction < 6; direction++) {
                if (from.getNeighbourAtDirection(direction).equals(here)) return direction;
            }

            return null; //not a neighbour: the unit was put here, it did not fly in
        }

        return null;
    },

    /* The vortex this unit may leave through right now, or null. Both halves of the rule: it has
       to be standing in an open vortex's hex, and the step that put it there has to have been
       travelling into that vortex's mouth. */
    getUsableVortex: function getUsableVortex(ship: Ship): Ship | null {
        let vortex = window.shipManager.movement.getVortexInHex(window.shipManager.getShipPosition(ship));
        if (!vortex) return null;

        let entry = window.shipManager.movement.getEntryDirection(ship);
        if (entry === null) return null;
        if (entry !== window.shipManager.movement.getVortexEntryDirection(vortex)) return null;

        return vortex;
    },

    /* Has this unit already ordered a jump-out this turn? Read by getRemainingMovement and by
       every manoeuvre gate below, so ordering one really does end the unit's movement. Deleting
       the order (the ordinary cancel-movement button) undoes all of it. */
    hasJumpedOut: function hasJumpedOut(ship: Ship) {
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn == window.gamedata.turn && movement.type == "jumpout") return true;
        }

        return false;
    },

    /* Has this unit COMMITTED a jump-out - i.e. is the order on the board rather than merely
       plotted? The distinction is the movement row's id: a locally plotted order carries -1
       until it is submitted, and after the commit the reloaded gamedata carries its real
       database id.

       That is the moment the unit stops being part of the battle for display purposes. The
       server does not actually remove it until the END of the Movement phase (Movement::
       resolveJumpOuts), but movement is sequential, so without this the hex keeps a ghost in it
       while everyone else takes their turn. Read by shipManager.shouldBeHidden (the sprite) and
       by fleetListManager (the ship's row and its docked flights' rows).

       ⚠️ It only becomes true on a client that has been sent fresh ships, which is NOT the
       moment of the commit: submitTacGamedata answers the POST with a bare {}, and a WAITING
       player's poll is answered with the last_update timestamp alone, so the committing player
       keeps their own order at id -1 until they are activated again or the phase ends. Their own
       sprite therefore lingers a while; every other viewer sees it go as soon as they are served
       the order, which is also when TacGamedata::hideActiveShipMovement stops masking it (once
       that initiative bracket has passed).

       Purely presentational, and self-correcting: the server re-checks the entry rule when the
       phase resolves, so a tampered order that it refuses simply comes back on the next load. */
    hasCommittedJumpOut: function hasCommittedJumpOut(ship: Ship) {
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn == window.gamedata.turn && movement.type == "jumpout" && movement.id > 0) return true;
        }

        return false;
    },

    canJumpOut: function canJumpOut(ship: Ship) {
        if (window.gamedata.gamephase != 2) return false;
        if (!ship || window.shipManager.isDestroyed(ship)) return false;
        if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return false;
        if (ship.mine) return false;
        /* STAGE 6 - FIGHTER FLIGHTS ARE NOW OFFERED IT TOO, closing the Stage 4 gap. They have no
           primary Structure, so Movement::applyJumpOut takes a flight off the board by destroying
           every CRAFT in it with a HyperspaceJump entry instead - see the note there for the three
           records that move one level down. Nothing is needed here beyond removing the block: a
           flight plots movement like anything else, and a DOCKED flight is already refused by the
           isDestroyed test above (a docked flight is removed=true). */
        //An attached pod leaves with its host and never decides for itself (plan section 5 trap 7).
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false;
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, 'jumpout')) return false;
        //An unpayable manoeuvre still dangling would be dropped by the server's thrust validation,
        //taking the path that reached the vortex with it. Make the player resolve it first.
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        //getUsableVortex reads the last committed move; a unit with no movement rows at all has none.
        if (!ship.movement || ship.movement.length === 0) return false;

        return window.shipManager.movement.getUsableVortex(ship) !== null;
    },

    doJumpOut: function doJumpOut(ship: Ship) {
        if (!window.shipManager.movement.canJumpOut(ship)) return false;

        let vortex = window.shipManager.movement.getUsableVortex(ship);
        let lm = getLastMove(ship);

        //Position/facing/heading/speed all copy the move that entered the hex: this order marks
        //the unit as leaving, it does not move it. 'value' carries the vortex id, which is what
        //the server re-validates against (the same field 'detach' uses for its host id).
        ship.movement[ship.movement.length] = {
            id: -1,
            type: "jumpout",
            position: lm.position,
            xOffset: 0,
            yOffset: 0,
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: Array(null, null, null, null, null),
            assignedThrust: Array(),
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: (vortex as Ship).id // canJumpOut checked getUsableVortex is not null
        };

        return true;
    },

    canDetach: function canDetach(ship: Ship) {
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, 'detach')) return false;
        if (Object.keys(ship.attached).length === 0) return false;
        if (window.shipManager.movement.hasDeletableMovements(ship)) return false;
        return true;
    },

    doDetach: function doDetach(ship: Ship) {
        let lm = getLastMove(ship);
        let hostShipId = Object.keys(ship.attached)[0];
        ship.detached = true; //Mark detached this movement.
        let facing = lm.facing;
        if(ship.flight) facing = window.mathlib.addToHexFacing(lm.facing, 3); //Pods always face away from host ship when they detach.    
        
        ship.movement[ship.movement.length] = {
            id: -1,
            type: "detach",
            position: lm.position,
            xOffset: 0,
            yOffset: 0,
            facing: facing, 
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: Array(null, null, null, null, null),
            assignedThrust: Array(),
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: hostShipId as string // TYPE-ODDITY: may be undefined (no host); stored as is
        };
    },



    canSlip: function canSlip(ship: Ship, right?: boolean) {
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.isRedlineCooling(ship)) return false; //cooling after a Redline Pilot's afterburners: straight ahead (OFFICERS_PLAN.md Stage 32)
        if (window.shipManager.movement.extendedTurnForbids(ship, right ? 'slipright' : 'slipleft')) return false;
        if (window.shipManager.movement.isManeuverBlockedByAttachment(ship)) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!         

        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;
        let name = right ? "slipright" : "slipleft";
        let othername = right ? "slipleft" : "slipright";
        let movebetween = true;

        if (window.shipManager.movement.isRolling(ship) && !ship.gravitic) return false;

        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (movement.type == othername || movement.type == name) movebetween = false;
            if (movement.type == "move") movebetween = true;
            if (movement.type == othername) return false;//cannot sideslip if sideslip in opposite direction was already made (eg. can sideslip only in one direction in a turn)
        }
        if (movebetween == false) return false;
        if (!ship.flight && Math.ceil(window.shipManager.movement.getSpeed(ship) / 5) > window.shipManager.movement.getRemainingEngineThrust(ship)) {
            return false;
        }
        if (window.shipManager.movement.getRemainingEngineThrust(ship) == 0) return false;
        if (window.shipManager.movement.getRemainingMovement(ship) < 1) return false;
        //the side thrusters it needs must still be there to carry it
        if (!window.shipManager.movement.canThrustersPay(ship, window.shipManager.movement.getSlipRequirement(ship, right))) return false;
        return true;
    },

    /* A ship's sideslip: speed / 5 (rounded up) through the thrusters on the side away from the slip - a slip to starboard needs
       the port thrusters. A flight's slip costs 1 of its engine thrust. (canSlip, doSlip) */
    getSlipRequirement: function getSlipRequirement(ship: Ship, right?: boolean) {
        let slipcost = Math.ceil(window.shipManager.movement.getSpeed(ship) / 5);
        if (ship.flight) slipcost = 1;
        let requiredThrust: ThrustArray = Array(null, null, null, null, null);
        if (ship.flight) {
            requiredThrust[0] = slipcost;
        } else {
            let reqThrusterName = "stbd";
            if (right) { //slip to Stbd requres Port thruster
                reqThrusterName = "port";
            }
            let requiredThruster = window.shipManager.movement.thrusterDirectionRequired(ship, reqThrusterName, false, true);
            requiredThrust[requiredThruster] = slipcost;
        }
        return requiredThrust;
    },

    doSlip: function doSlip(ship: Ship, right?: boolean) {
        if (!window.shipManager.movement.canSlip(ship, right)) return false;

        let name = right ? "slipright" : "slipleft";
        let lm = getLastMove(ship);
        let newheading = right ? window.mathlib.addToHexFacing(lm.heading, 1) : window.mathlib.addToHexFacing(lm.heading, -1);
        let angle = window.mathlib.hexFacingToAngle(newheading);

        let pos = new (legacyBareGlobal('hexagon')).Offset(lm.position).getNeighbourAtDirection(newheading);

        //var isPivoting = shipManager.movement.isPivoting(ship);

        let requiredThrust: ThrustArray = window.shipManager.movement.getSlipRequirement(ship, right);

        let commit = false;
        let assignedThrust = Array();

        if (ship.flight) {
            commit = true;
            assignedThrust[0] = requiredThrust[0];
        }

        ship.movement[ship.movement.length] = {
            id: -1,
            type: name,
            position: pos,
            xOffset: 0,
            yOffset: 0,
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: assignedThrust,
            commit: commit,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 0
        };

        if (!ship.flight) {
            window.shipManager.movement.autoAssignThrust(ship);
            window.shipManager.movement.updateAssignThrust(ship);
        }


    },

    canRotate: function canRotate(ship: Ship) {
        if (ship.base && (!ship.nonRotating)) {
            if (window.gamedata.gamephase == -1 && window.gamedata.turn == 1 && ship.deploymove) {
                return true;
            }
        } else {
            return false;
        }
    },

    pickRotation: function pickRotation(ship: Ship, right?: boolean) {
        if (right) {
            confirm.confirm("Are you sure you want to set the base' rotation towards port ?", function (response: JQuery.TriggeredEvent) { // TYPE-ODDITY: confirm.confirm passes its OK click's event, so `response` is always truthy
                if (response) {
                    window.shipManager.movement.setRotation(ship, right);
                }
            });
        } else {
            confirm.confirm("Are you sure you want to set the base' rotation towards starboard ?", function (response: JQuery.TriggeredEvent) { // TYPE-ODDITY: confirm.confirm passes its OK click's event, so `response` is always truthy
                if (response) {
                    window.shipManager.movement.setRotation(ship, right);
                }
            });
        }
    },

    setRotation: function setRotation(ship: Ship, right?: boolean) {
        if (right) {
            getRotationMove(ship).value = -1;
        } else {
            getRotationMove(ship).value = 1;
        }
    },

    doRotate: function doRotate(ship: Ship, silent: boolean) {
        if (window.gamedata.turn > 0) {
            let name;
            let step = getRotationMove(ship).value as number; // TYPE-ODDITY: -1 / 1 on a rotation row

            if (step == -1) {
                name = "rotateLeft";
            } else if (step == 1) {
                name = "rotateRight";
            }

            let lm = getLastMove(ship);
            let facing = window.mathlib.addToHexFacing(lm.facing, step);

            ship.movement[ship.movement.length] = {
                id: -1,
                type: name as string, // TYPE-ODDITY: undefined when step is neither -1 nor 1
                position: lm.position,
                xOffset: lm.xOffset,
                yOffset: lm.yOffset,
                facing: facing,
                heading: facing,
                speed: lm.speed,
                animating: false,
                animated: false,
                animationtics: 0,
                requiredThrust: Array(null, null, null, null, null),
                assignedThrust: Array(),
                commit: true,
                preturn: false,
                at_initiative: window.shipManager.getIniativeOrder(ship),
                turn: window.gamedata.turn,
                forced: true,
                value: 0
            };


        }
    },

    isEndingPivot: function isEndingPivot(ship: Ship, right?: boolean) {
        let isPivoting = window.shipManager.movement.isPivoting(ship);
        if (isPivoting == "no") return false;
        if (isPivoting == "left" && !right) return true;
        if (isPivoting == "right" && right) return true;
        return false;
    },


    canPivot: function canPivot(ship: Ship, right?: boolean) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.shipManager.movement.isRedlineCooling(ship)) return false; //cooling after a Redline Pilot's afterburners: straight ahead (OFFICERS_PLAN.md Stage 32)
        if (window.shipManager.movement.extendedTurnForbids(ship, right ? 'pivotright' : 'pivotleft')) return false;
        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.movement.isManeuverBlockedByAttachment(ship)) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!         

        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;
        if (ship.osat && (!ship.flight)) return false;
        let name = right ? "pivotright" : "pivotleft";
        let othername = right ? "pivotleft" : "pivotright";
        if (window.shipManager.movement.isRolling(ship) && !ship.gravitic) return false;
        let hasPivoted = window.shipManager.movement.hasPivoted(ship);
        let hasTurnedIntoPivot = window.shipManager.movement.hasTurnedIntoPivot(ship);//New check to see if ship has ended a pivot this turn by turning into it DK 09.24
        let isPivoting = window.shipManager.movement.isPivoting(ship);
        if (hasTurnedIntoPivot && !ship.agile) return false;//New check to see if ship has ended a pivot this turn by turning into it DK 09.24
        if (hasPivoted.right && isPivoting != "right" && right && !ship.agile) return false;
        if (hasPivoted.left && isPivoting != "left" && !right && !ship.agile) return false;
        if ((right && isPivoting == "left" || !right && isPivoting == "right") && !ship.agile) { // ts-client-fixes: agile ships may start the opposite pivot either way (legacy precedence exempted only right-pivoting ones; user ruling 2026-12-03)
            return false;
        }
        //		if (!shipManager.movement.hasJustTurnedIntoPivot(ship)){ //don't look at thrust available for pivot cancelling IF previous maneuver is turn into pivot. No longer needed.
        if (nullAsZero(ship.pivotcost) > window.shipManager.movement.getRemainingEngineThrust(ship) && window.gamedata.gamephase != 3) return false;
        //		}
        if (ship.flight && window.gamedata.gamephase == 3) {
            if (!legacyBareGlobal('weaponManager').canCombatTurn(ship)) return false;
            //a Redline Pilot's flight pivots without the thrust for it - its fire then at the tripled penalty (OFFICERS_PLAN.md Stage 32)
            if (window.shipManager.movement.getCombatPivotCost(ship) > window.shipManager.movement.getRemainingEngineThrust(ship)
                && !(window.officers && window.officers.mayRedlinePivot(ship))) return false;
        } else if (window.gamedata.gamephase != 2) return false;

        return true;
    },
    /* //No longer needed
        hasJustTurnedIntoPivot: function hasJustTurnedIntoPivot(ship){
            if(shipManager.movement.isOutOfAlignment(ship)) return false; //if ship is out of alignment, then it hasn't just turned into pivot
            if (shipManager.movement.isPivoting(ship) == "no" ) return false; //if it's not pivoting, then theres noting to talk about
            //was last maneuver a turn?
            var lastmove = shipManager.movement.getLastCommitedMove(ship);
            if (lastmove.turn != gamedata.turn) return false;//not this turn
            if ((lastmove.type != 'turnright') && (lastmove.type != 'turnleft')) return false; //not actually a turn ;)
            //ship is pivoting, last maneuver was a turn and it brought ship in alignment - call it turn into pivot!
            return true;
        },
    */
    //New function to check if ship turned into apivot at any point in turn DK 09.24
    hasTurnedIntoPivot: function hasTurnedIntoPivot(ship: Ship) {
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;

            if (movement.value === 'turnIntoPivot') {
                return true;
            }
        }
        return false;
    },


    countCombatPivot: function countCombatPivot(ship: Ship) {
        let c = 0;
        if (ship.flight) { //Just check flights, is now called in FirePhaseStrategy.js - DK 10.24
            for (const move of Object.values(ship.movement || [])) {
                if (move.turn != window.gamedata.turn) continue;
                if (move.value == "combatpivot") c++;
            }
        }
        return c;
    },

    /* The movement orders a unit may give in the Firing phase - a flight's combat pivot or Expert Evader's Evade, a ship's Expert
       Anticipator turn - and so the only rows Cancel can take back there (hasDeletableMovements, deleteMove) and Saved Orders
       keeps (savedOrders.js). */
    isFiringPhaseMove: function isFiringPhaseMove(move: MovementEntry) {
        if (!move) return false;
        if (move.type == "evade") return true;
        if (window.shipManager.movement.isAnticipatedTurn(move)) return true;
        return move.value == "combatpivot" && (move.type == "pivotleft" || move.type == "pivotright");
    },

    /* EXPERT ANTICIPATOR (OFFICERS_PLAN.md Stage 23): after moving, with its turn delay complete and the thrust for it unspent, his
       ship may make ONE turn in the Firing phase - an ordinary turnleft / turnright row (doNormalTurn: heading and facing, thrust
       through the thrusters on the thrust panel), marked ANTICIPATED_TURN. A combat pivot's in all else (user ruling 2026-10-21):
       given before the ship declares direct fire (weaponManager.canCombatTurn), Cancel takes it back, no to-hit penalty, and this
       turn's fire - his and at him - meets the new facing. The turn arrows come from canTurn, which asks canAnticipate.
       ⚠️ MIRROR PAIR with Movement::ANTICIPATED_TURN / isAnticipatedTurn (PHP); the server keeps the row only for a ship whose
       Anticipator serves (Movement::validateMovement). */
    ANTICIPATED_TURN: 'anticipate',
    isAnticipatedTurn: function isAnticipatedTurn(move: MovementEntry) {
        return !!move && (move.type == "turnleft" || move.type == "turnright") && move.value === window.shipManager.movement.ANTICIPATED_TURN;
    },

    hasAnticipated: function hasAnticipated(ship: Ship) {
        for (const move of Object.values(ship.movement || [])) {
            if (move && move.turn == window.gamedata.turn && window.shipManager.movement.isAnticipatedTurn(move)) return true;
        }
        return false;
    },

    canAnticipate: function canAnticipate(ship: Ship) {
        if (window.gamedata.gamephase != 3 || ship.flight) return false;
        if (!(window.officers && window.officers.canAnticipate(ship))) return false;
        if (window.shipManager.movement.hasAnticipated(ship)) return false;
        if (window.shipManager.isDestroyed(ship)) return false;
        if (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) return false;
        return legacyBareGlobal('weaponManager').canCombatTurn(ship);
    },

    /* EXPERT EVADER (OFFICERS_PLAN.md, user request 2026-10-20): Evade is a Firing-phase movement order, like a combat pivot
       and under the same gate (weaponManager.canCombatTurn: before the flight declares direct fire). Once a turn, no thrust;
       the icon hides once it is given, and Cancel takes it back. While it stands the flight's OB is 1 lower
       (officers.pendingEvadeOb, then the server's Officers::applyEvader) and every hit on it does 1 less damage (server only).
       ⚠️ The server keeps the row only for a flight whose Evader serves (Movement::validateMovement). */
    hasEvaded: function hasEvaded(ship: Ship) {
        for (const move of Object.values(ship.movement || [])) {
            if (move && move.type == "evade" && move.turn == window.gamedata.turn) return true;
        }
        return false;
    },

    canEvade: function canEvade(ship: Ship) {
        if (window.gamedata.gamephase != 3 || !ship.flight) return false;
        if (window.shipManager.movement.isRedlineCooling(ship)) return false; //cooling after a Redline Pilot's afterburners (OFFICERS_PLAN.md Stage 32)
        if (!(window.officers && window.officers.canEvade(ship))) return false;
        if (window.shipManager.movement.hasEvaded(ship)) return false;
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.shipManager.isDestroyed(ship)) return false;
        if (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!
        return legacyBareGlobal('weaponManager').canCombatTurn(ship);
    },

    doEvade: function doEvade(ship: Ship) {
        if (!window.shipManager.movement.canEvade(ship)) return false;
        let lm = getLastMove(ship);
        ship.movement[ship.movement.length] = {
            id: -1,
            type: "evade",
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset,
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: [0],
            assignedThrust: [0],
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 0
        };
        return true;
    },

    /* EXPERT GRAVITON CONTROLLER'S ROTATION (OFFICERS_PLAN.md Stage 31): "Once during the scenario, during the Movement Step, the gravitic drive
       can be 'rotated.' ... Roll 1 d6 and rotate the ship to face the resulting direction ... Heading, turn status, and the like are unaffected."
       The Gravitic Rotate icon (UI/shipMovement.js) asks the SERVER (gravRotate.php through moveLock.ask), which rolls the die and answers with a 'gravRotate'
       row - facing die - 1, no thrust, hex, heading and speed kept, value the die - after the rows already plotted, every one of them then
       LOCKED (client/moveLock.js: never cancelled and rolled again, kept on a reload - the user's note). At any point of the move (user ruling
       2026-10-25). That turn every shot of the ship is at -3 (weaponManager.computeShotModifiers, "Gravitic Rotation").
       ⚠️ MIRROR PAIR with Movement::GRAV_ROTATE / hasGravRotated (PHP). */
    GRAV_ROTATE: 'gravRotate',

    //this turn's rotate row, or null
    getGravRotateRow: function getGravRotateRow(ship: Ship) {
        if (!ship || !ship.movement || !window.gamedata) return null;
        for (const move of Object.values(ship.movement || [])) {
            if (move && move.type === window.shipManager.movement.GRAV_ROTATE && move.turn == window.gamedata.turn) return move;
        }
        return null;
    },

    hasGravRotated: function hasGravRotated(ship: Ship) {
        return window.shipManager.movement.getGravRotateRow(ship) !== null;
    },

    canGravRotate: function canGravRotate(ship: Ship) {
        if (!ship || ship.flight || window.gamedata.gamephase != 2 || !ship.gravitic) return false;
        if (!(window.officers && window.officers.canGravRotate(ship))) return false;
        if (window.shipManager.movement.getGravRotateRow(ship)) return false;
        if (window.shipManager.movement.hasJumpedOut(ship) || window.shipManager.isDestroyed(ship)) return false;
        if (Object.keys(ship.attached || {}).length !== 0 && !ship.detached) return false; //riding another unit
        if (window.gamedata.getMyActiveShips().indexOf(ship) === -1) return false;
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        return !(window.moveLock && window.moveLock.inFlight);
    },

    //What the Rotate icon shows: null (none), 'ready' (a click rolls the die) or 'done' (rotated this turn - its label says the die).
    getGravRotateState: function getGravRotateState(ship: Ship): GravRotateState | null {
        if (!ship || window.gamedata.gamephase != 2) return null;
        if (window.shipManager.movement.getGravRotateRow(ship)) return 'done';
        return window.shipManager.movement.canGravRotate(ship) ? 'ready' : null;
    },

    //The icon's click: the server rolls, and its rows come back in place of the unit's (the redraw follows their ShipMovementChanged).
    doGravRotate: function doGravRotate(ship: Ship) {
        if (!window.shipManager.movement.canGravRotate(ship) || !window.moveLock) return false;
        return window.moveLock.ask("gravRotate.php", ship, "ROTATING THE GRAVITIC DRIVE...", function (reply: MoveLockReply) {
            if (window.savedOrders && typeof window.savedOrders.showNotice === "function") {
                window.savedOrders.showNotice("Gravitic drive rotated - the die rolled " + reply.die + ". This turn's fire is at -15%.");
            }
        });
    },

    /* EXPERT WARRIOR'S CHARGE (OFFICERS_PLAN.md Stage 28): "He can 'charge' an opponent by pointing his ship at the target and moving directly
       towards it for his full movement. The 'charge' is declared as this maneuver is performed." Declared with the Charge icon before the
       ship's first step into a hex this turn: click it, then click the enemy unit to charge, one it beat on initiative (the player picks - user ruling 2026-10-23;
       MovementPhaseStrategy.targetShip asks chargePickingFor). That adds a 'charge' row - no thrust, its value the unit's id - which Cancel
       takes back while it is the last row. The server keeps it (Officers::validateCharge) and judges the run when the ship fires
       (Officers::chargeTarget: 4 hexes nearer the target by the end of the move, and beaten on initiative - the path is free, user ruling
       2026-10-24): +2 to hit it. Declaring spends it, whether the run holds or not.
       "His ship can execute one snap turn as though it were agile, at a cost of 1 point less thrust than it should. If the ship is already
       agile, the thrust cost is halved instead": while charging, anywhere in the move, one turn made straight after another turn in the
       same hex - the charge row between them aside - (isChargeSnap) costs 1 less (minimum 1), or half rounded up on an agile ship; its row is
       marked CHARGE_SNAP_TURN, and the turn arrows offering it are drawn in the Charge red (UI/shipMovement.js). CLIENT ONLY, as every turn cost
       is (movement.php recomputes none).
       ⚠️ MIRROR PAIR with Movement::CHARGE / CHARGE_SNAP_TURN (PHP). */
    CHARGE: 'charge',
    CHARGE_SNAP_TURN: 'chargesnap',
    chargePicking: null as number | null, //the id of the unit whose Charge icon waits for an enemy to be clicked

    //this turn's charge row, or null
    getChargeRow: function getChargeRow(ship: Ship) {
        if (!ship || !ship.movement || !window.gamedata) return null;
        for (const move of Object.values(ship.movement || [])) {
            if (move && move.type === window.shipManager.movement.CHARGE && move.turn == window.gamedata.turn) return move;
        }
        return null;
    },

    //has the unit stepped into a hex this turn - a move or a slip, plotted or committed
    hasSteppedThisTurn: function hasSteppedThisTurn(ship: Ship) {
        for (const move of Object.values(ship.movement || [])) {
            if (move && move.turn == window.gamedata.turn && (move.type === "move" || move.type === "slipleft" || move.type === "slipright")) return true;
        }
        return false;
    },

    canCharge: function canCharge(ship: Ship): boolean {
        if (!ship || ship.flight || window.gamedata.gamephase != 2) return false;
        if (!(window.officers && window.officers.canCharge(ship))) return false;
        if (window.shipManager.movement.getChargeRow(ship)) return false;
        if (window.shipManager.movement.hasJumpedOut(ship) || window.shipManager.isDestroyed(ship)) return false;
        if (window.gamedata.getMyActiveShips().indexOf(ship) === -1) return false;
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        if (window.shipManager.movement.hasSteppedThisTurn(ship)) return false;
        return window.shipManager.movement.hasChargeTarget(ship);
    },

    /* What the Charge icon shows: null (none), 'off' (may charge), 'picking' (click an enemy unit), 'on' (charging - Cancel or the icon takes it
       back while it is the last row) or 'locked' (charging, the run begun). */
    getChargeState: function getChargeState(ship: Ship): ChargeState | null {
        if (!ship || window.gamedata.gamephase != 2) return null;
        if (window.shipManager.movement.getChargeRow(ship)) return window.shipManager.movement.hasSteppedThisTurn(ship) ? 'locked' : 'on';
        if (!window.shipManager.movement.canCharge(ship)) {
            if (window.shipManager.movement.chargePicking === ship.id) window.shipManager.movement.chargePicking = null;
            return null;
        }
        return window.shipManager.movement.chargePicking === ship.id ? 'picking' : 'off';
    },

    //The icon's click. Returns whether anything changed.
    toggleCharge: function toggleCharge(ship: Ship) {
        let state = window.shipManager.movement.getChargeState(ship);
        if (state === 'off') {
            window.shipManager.movement.chargePicking = ship.id;
            return true;
        }
        if (state === 'picking') {
            window.shipManager.movement.chargePicking = null;
            return true;
        }
        if (state === 'on' && getLastMove(ship) === window.shipManager.movement.getChargeRow(ship)) {
            window.shipManager.movement.deleteMove(ship);
            return true;
        }
        return false;
    },

    //the unit whose Charge icon waits for a target, if it is this one (MovementPhaseStrategy.targetShip)
    chargePickingFor: function chargePickingFor(ship: Ship) {
        return !!ship && window.shipManager.movement.getChargeState(ship) === 'picking';
    },

    /* The unit wearing the charge crosshair while this ship is the selected one (PhaseStrategy.syncChargeMarker; user request after play test
       4509): in the Movement phase the unit its charge row names - declared, the run not judged yet; in the Firing phase the unit the server
       says the charge holds against (`charged`, his team's) - a charge that broke marks nothing, as it gives nothing. Else null. */
    getChargeMarked: function getChargeMarked(ship: Ship) {
        if (!ship || ship.flight || !window.gamedata) return null;
        let id: number | string | null = null;
        if (window.gamedata.gamephase == 2) {
            let row = window.shipManager.movement.getChargeRow(ship);
            if (row) id = row.value;
        } else if (window.gamedata.gamephase == 3) {
            let entry = window.officers ? window.officers.warriorEntry(ship) : null;
            if (entry && entry.charged !== undefined && entry.charged !== null) id = entry.charged;
        }
        let target = (id !== null && id !== undefined) ? window.gamedata.getShip(id) : null;
        return (target && !window.shipManager.isDestroyed(target)) ? target : null;
    },

    /* an enemy unit he may charge: on the board, seen, not terrain, one he beat on initiative (chargeBeaten) and at least CHARGE_MIN_HEXES
       away - it has moved, so where it stands is where the run is judged, and from nearer he could never close 4 (exactly 4 holds: he may
       end in its hex - user, 2026-10-24). Never offered otherwise (user, game 4511), so no charge - and no snap turn - the server would not
       let hold. */
    isChargeTarget: function isChargeTarget(ship: Ship, target: Ship) {
        if (!ship || !target || target === ship || target.team == ship.team) return false; //loose: team ids drift string/int
        if (window.gamedata.isTerrain(target.shipSizeClass, target.userid)) return false;
        if (window.shipManager.isDestroyed(target) || window.shipManager.getTurnDeployed(target) > window.gamedata.turn) return false;
        if (!window.shipManager.movement.chargeBeaten(ship, target)) return false;
        if (window.shipManager.shouldBeHidden(target)) return false;
        return window.shipManager.getShipPosition(ship).distanceTo(window.shipManager.getShipPosition(target)) >= legacyBareGlobal('officers').CHARGE_MIN_HEXES;
    },

    /* "Must have beaten him in initiative" = the target moved before him. Standard movement: one unit at a time, in hasBetterInitive's order
       (ties to the bonus, then the id). Simultaneous Movement: a whole bracket moves together (`iniative` IS the bracket), so only a unit of a
       LOWER bracket has moved - never one of his own (user, 2026-10-24). ⚠️ MIRROR PAIR with Officers::chargeBeaten (PHP). */
    chargeBeaten: function chargeBeaten(ship: Ship, target: Ship): boolean {
        if (window.gamedata.rules && window.gamedata.rules.initiativeCategories) return ship.iniative > target.iniative;
        return window.shipManager.hasBetterInitive(ship, target) as boolean; // TYPE-ODDITY: hasBetterInitive's last `return 0` is unreachable
    },

    //is there a unit he may charge - no Charge icon without one
    hasChargeTarget: function hasChargeTarget(ship: Ship) {
        return window.gamedata.ships.some(function (target: Ship) {
            return window.shipManager.movement.isChargeTarget(ship, target);
        });
    },

    doCharge: function doCharge(ship: Ship, target: Ship) {
        if (!window.shipManager.movement.canCharge(ship) || !window.shipManager.movement.isChargeTarget(ship, target)) return false;
        let lm = getLastMove(ship);
        ship.movement[ship.movement.length] = {
            id: -1,
            type: window.shipManager.movement.CHARGE,
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset,
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: [0],
            assignedThrust: [], //by thruster id - none (Cancel's revertAutoThrust walks it)
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: target.id
        };
        window.shipManager.movement.chargePicking = null;
        return true;
    },

    /* Is the next turn this ship makes its charge's snap turn: it charges this turn, has not used the snap turn yet, its last order was a turn
       of this turn and the turn delay is not satisfied (on an agile ship, the snap turn it may always make). "As though it were agile" (user,
       play test 4509): the ship turns twice in one hex, the second turn the snap - anywhere in its move (user, 2026-10-24: the charge only has
       to close 4 hexes, so a turn later on is no break). The charge row, which is no move, is passed over: a turn, the charge, then a turn is
       a snap turn as much as the charge, a turn, then a turn is. */
    isChargeSnap: function isChargeSnap(ship: Ship) {
        if (!ship || ship.flight || window.gamedata.gamephase != 2 || !window.shipManager.movement.getChargeRow(ship)) return false;
        let previous: MovementEntry | null = null;
        for (let i = 0; i < ship.movement.length; i++) {
            let move = ship.movement[i];
            if (!move) continue;
            if (move.turn == window.gamedata.turn && window.shipManager.movement.isTurn(move) && move.value === window.shipManager.movement.CHARGE_SNAP_TURN) return false;
            if (move.commit == true && move.type !== window.shipManager.movement.CHARGE) previous = move;
        }
        if (!(previous && previous.turn == window.gamedata.turn && window.shipManager.movement.isTurn(previous))) return false;
        if (window.shipManager.movement.isExtendedTurnCompletion(previous)) return false;
        return window.shipManager.movement.calculateCurrentTurndelay(ship) > 0;
    },

    //...and what it costs: 1 thrust less (never below 1), or half rounded up on an agile ship
    chargeSnapCost: function chargeSnapCost(ship: Ship, cost: number) {
        return ship.agile ? Math.max(1, Math.ceil(cost / 2)) : Math.max(1, cost - 1);
    },

    /* REDLINE PILOT'S AFTERBURNERS (OFFICERS_PLAN.md Stage 32): "Redline Pilots may use their afterburners above and beyond their usual tolerances.
       If this is done, the fight increases its thrust by 50% on the current turn (round any fractions down). However, the flight is not permitted
       to maneuver on the following turn (it must proceed straight ahead at its current speed) while the engines cool off." Ordered with the Redline
       icon (UI/shipMovement.js) as the flight's FIRST order of the Movement phase (the user's note: then there is no thrust to give back): a
       'redline' row - no thrust, at the flight's hex - that getRemainingEngineThrust adds officers.redlineThrustBonus for, and that Cancel or the
       icon takes back while it is still the last row. The next turn the flight is COOLING (isRedlineCooling): every manoeuvre gate refuses it -
       turn, slip, pivot, speed change and jink, and in the Firing phase the combat pivot and Evade (user ruling 2026-10-25). The server keeps
       the row (Officers::validateRedline) and refuses a cooling commit that manoeuvres.
       ⚠️ MIRROR PAIR with Movement::REDLINE / hasRedlined (PHP). */
    REDLINE: 'redline',

    //the flight's 'redline' row on `turn` (default: this one), or null
    getRedlineRow: function getRedlineRow(ship: Ship, turn?: number) {
        if (!ship || !ship.movement || !window.gamedata) return null;
        if (turn === undefined) turn = window.gamedata.turn;
        for (const move of Object.values(ship.movement || [])) {
            if (move && move.type === window.shipManager.movement.REDLINE && move.turn == turn) return move;
        }
        return null;
    },

    //it burned last turn, so this turn it flies straight ahead at its speed - whatever became of him. ⚠️ MIRROR PAIR with Officers::isCoolingDown (PHP).
    isRedlineCooling: function isRedlineCooling(ship: Ship) {
        return !!(ship && ship.flight && window.gamedata && window.shipManager.movement.getRedlineRow(ship, window.gamedata.turn - 1));
    },

    /* Has the unit ordered anything this turn - a row of its own, not one the turn made itself (preturn, forced, its start, a deployment, a host's
       mirrored move). ⚠️ MIRROR PAIR with Movement::isOrderedRow (PHP). */
    hasOrderedThisTurn: function hasOrderedThisTurn(ship: Ship) {
        for (const move of Object.values(ship.movement || [])) {
            if (!move || move.turn != window.gamedata.turn || move.preturn || move.forced) continue;
            if (move.type !== 'start' && move.type !== 'deploy' && move.type !== 'attached') return true;
        }
        return false;
    },

    canRedline: function canRedline(ship: Ship) {
        if (!ship || !ship.flight || window.gamedata.gamephase != 2) return false;
        if (!(window.officers && window.officers.canRedline(ship))) return false;
        if (window.shipManager.movement.getRedlineRow(ship) || window.shipManager.movement.isRedlineCooling(ship)) return false;
        if (window.shipManager.movement.hasJumpedOut(ship) || window.shipManager.isDestroyed(ship)) return false;
        if (Object.keys(ship.attached || {}).length !== 0 && !ship.detached) return false; //riding another unit
        if (window.gamedata.getMyActiveShips().indexOf(ship) === -1) return false;
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        return !window.shipManager.movement.hasOrderedThisTurn(ship);
    },

    /* What the Redline icon shows: null (none), 'ready' (may burn - its first order), 'on' (burning: the icon or Cancel takes it back while it is
       the last row), 'locked' (burning, moves plotted after it) or 'cooling' (burned last turn: straight ahead this turn - the owner's only). */
    getRedlineState: function getRedlineState(ship: Ship): RedlineState | null {
        if (!ship || !ship.flight || window.gamedata.gamephase != 2) return null;
        let row = window.shipManager.movement.getRedlineRow(ship);
        if (row) return getLastMove(ship) === row ? 'on' : 'locked';
        if (window.shipManager.movement.isRedlineCooling(ship)) return (typeof window.gamedata.isMyShip === 'function' && window.gamedata.isMyShip(ship)) ? 'cooling' : null;
        return window.shipManager.movement.canRedline(ship) ? 'ready' : null;
    },

    //The icon's click: burn (with its notice, and on the phase's first burn the clip), or take the burn back while it is the last row. Returns whether anything changed.
    toggleRedline: function toggleRedline(ship: Ship) {
        let state = window.shipManager.movement.getRedlineState(ship);
        if (state === 'ready') {
            if (!window.shipManager.movement.doRedline(ship)) return false;
            if (window.officers) window.officers.redlineBurnFeedback(ship);
            return true;
        }
        if (state === 'on') {
            window.shipManager.movement.deleteMove(ship);
            return true;
        }
        return false;
    },

    doRedline: function doRedline(ship: Ship) {
        if (!window.shipManager.movement.canRedline(ship)) return false;
        let lm = getLastMove(ship);
        ship.movement[ship.movement.length] = {
            id: -1,
            type: window.shipManager.movement.REDLINE,
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset,
            facing: lm.facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: [0],
            assignedThrust: [], //by thruster id - none (Cancel's revertAutoThrust walks it)
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 0
        };
        return true;
    },

    /* What a flight's combat pivot (Firing phase) costs: 1.5 x its pivot cost, rounded up - halved, rounded up, by
       an Expert Coordinator (officers.combatPivotCost). The cost canPivot checks, doPivot puts on the row and the
       map tooltip quotes. */
    getCombatPivotCost: function getCombatPivotCost(ship: Ship) {
        let cost = Math.ceil(nullAsZero(ship.pivotcost) * 1.5);
        return window.officers ? window.officers.combatPivotCost(ship, cost) : cost;
    },

    /* How far this turn's combat pivots have turned the flight, in hex sides, rights against lefts (every flight
       is agile, so each row is one 60-degree step the way it names). ⚠️ MIRROR PAIR with
       Movement::getCombatPivotRotation (PHP). */
    getCombatPivotRotation: function getCombatPivotRotation(ship: Ship) {
        let net = 0;
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn != window.gamedata.turn || move.value != "combatpivot") continue;
            if (move.type == "pivotright") net++;
            else if (move.type == "pivotleft") net--;
        }
        return Math.abs(net);
    },


    doPivot: function doPivot(ship: Ship, right?: boolean) {
        if (!window.shipManager.movement.canPivot(ship, right)) return false;
        let lm = getLastMove(ship);
        let name;
        let newfacing = lm.facing;
        let step = 1;
        let pivoting = window.shipManager.movement.isPivoting(ship);
        let pivotcost = ship.pivotcost;


        //		if (shipManager.movement.hasJustTurnedIntoPivot(ship)){ //just after turning into pivot - cancelling pivot is free! No longer needed.
        //			pivotcost = 0;
        //		}

        let value: number | string = 0;
        if (window.gamedata.gamephase == 3) {
            pivotcost = window.shipManager.movement.getCombatPivotCost(ship); //2 for fighters, 3 for shuttles
            value = "combatpivot";
        }
        if (pivoting != "no") {
            right = !right;
        }
        name = "pivotright";
        if (!right) {
            step = -1;
            name = "pivotleft";
        }
        let commit = false;
        let assignedThrust = Array();
        let requiredThrust: ThrustArray = Array();
        if (ship.flight) {
            commit = true;
            requiredThrust[0] = pivotcost;
            /* A Redline Pilot's combat pivot without the thrust for it pays what is left, and the row keeps the full cost asked - which is
               how isRedlinePivot (and Movement::isRedlinePivot) know its fire takes the tripled penalty (OFFICERS_PLAN.md Stage 32). */
            assignedThrust[0] = window.gamedata.gamephase == 3
                ? Math.min(nullAsZero(pivotcost), Math.max(0, window.shipManager.movement.getRemainingEngineThrust(ship))) : pivotcost;
        } else {
            let side = Math.floor(nullAsZero(pivotcost) / 2);
            let rear = Math.floor(nullAsZero(pivotcost) / 2);
            let any = nullAsZero(ship.pivotcost) % 2;
            requiredThrust = Array(any, rear, rear, side, side); //actually, rear and side requirements are always the same...
        }
        if (pivoting == "no") newfacing = window.mathlib.addToHexFacing(lm.facing, step);

        ship.movement[ship.movement.length] = {
            id: -1,
            type: name,
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset,
            facing: newfacing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: assignedThrust,
            commit: commit,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: value
        };

        if (!ship.flight) {
            window.shipManager.movement.updateAssignThrust(ship);
        }


    },

    doForcedPivot: function doForcedPivot(ship: Ship, silent: boolean) {
        let pivoting = window.shipManager.movement.isPivoting(ship);
        if (pivoting == "no") return;

        let name = "pivotright";
        let step = 1;

        if (pivoting == "left") {
            // Legacy re-declared these with `var` (same binding); as `let` they would shadow the outer ones.
            name = "pivotleft";
            step = -1;
        }

        let lm = getLastMove(ship);
        let facing = window.mathlib.addToHexFacing(lm.facing, step);

        let alreadyDone = ship.movement.some(function (inspectedMovement) {
            return inspectedMovement.turn === window.gamedata.turn && inspectedMovement.type === name && inspectedMovement.forced === true;
        });

        if (alreadyDone) {
            return;
        }

        ship.movement[ship.movement.length] = {
            id: -1,
            type: name,
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset,
            facing: facing,
            heading: lm.heading,
            speed: lm.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: Array(null, null, null, null, null),
            assignedThrust: Array(),
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: true,
            value: 0
        };


    },

    isPivoting: function isPivoting(ship: Ship) {
        let pivoting = "no";
        if (ship.agile) return pivoting;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (movement.commit == false) continue;
            if (movement.type == "isPivotingLeft") pivoting = "left";
            if (movement.type == "isPivotingRight") pivoting = "right";
            if (movement.type == "pivotright" && pivoting == "no" && movement.preturn == false) {
                pivoting = "right";
            }
            if (movement.type == "pivotleft" && pivoting == "no" && movement.preturn == false) {
                pivoting = "left";
            }
            if (movement.type == "pivotright" && pivoting == "left" && movement.preturn == false) {
                pivoting = "no";
            }
            if (movement.type == "pivotleft" && pivoting == "right" && movement.preturn == false) {
                pivoting = "no";
            }

            //New check to see if ship turned into a pivot this turn, and therefore is not pivoting anymore! DK 09.24
            if (movement.value === 'turnIntoPivot') pivoting = "no";

        }
        if (pivoting === "no" && Object.keys(ship.attached).length !== 0 && !ship.detached) {
            let hostId = parseInt(Object.keys(ship.attached)[0] as string);
            let hostShip = window.gamedata.getShip(hostId);
            if (hostShip && !hostShip.agile && !hostShip.flight) {
                for (const hm of Object.values(hostShip.movement || [])) {
                    if (hm.turn != window.gamedata.turn) continue;
                    if (hm.commit == false) continue;
                    if (hm.type == "isPivotingLeft") pivoting = "left";
                    if (hm.type == "isPivotingRight") pivoting = "right";
                    if (hm.type == "pivotright" && pivoting == "no" && hm.preturn == false) pivoting = "right";
                    if (hm.type == "pivotleft" && pivoting == "no" && hm.preturn == false) pivoting = "left";
                    if (hm.type == "pivotright" && pivoting == "left" && hm.preturn == false) pivoting = "no";
                    if (hm.type == "pivotleft" && pivoting == "right" && hm.preturn == false) pivoting = "no";
                    if (hm.value === 'turnIntoPivot') pivoting = "no";
                }
            }
        }
        return pivoting;
    },

    isHalfPhased: function isHalfPhased(ship: Ship) {
        let toReturn = false;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (movement.commit == false) continue;
            if (movement.type == "halfPhase") {
                toReturn = true;
                break;
            }
        }
        return toReturn;
    },

    //Shadow ships ability! here it will rely on halfPhaseThrust attribute non-zero value to recognize the ability.
    canHalfPhase: function canHalfPhase(ship: Ship) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (ship.halfPhaseThrust == 0) return false; //ship is not capable of half phasing
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, 'halfPhase')) return false;
        if (window.shipManager.movement.isHalfPhased(ship)) return false;

        //needs to have appropriate thrust left 
        if (ship.halfPhaseThrust > window.shipManager.movement.getRemainingEngineThrust(ship)) return false;

        //needs enabled and undamaged jump drive
        let dmg = 0;
        let phasedrive = window.shipManager.systems.getSystemByName(ship, "jumpEngine"); //assume it's phase drive, as it's on phase-capable ship!
        if (phasedrive) {
            //full health?
            dmg = window.damageManager.getDamage(ship, phasedrive);
            if (dmg > 0) return false;
            //powered?
            if (window.shipManager.power.isOffline(ship, phasedrive)) return false;
        } else return false;//no phase drive!

        //needs two undamaged BioThrusters
        let countFreshBiothrusters = 0;
        for (const biothruster of valuesOf(ship.systems)) {
            if (biothruster.name == 'BioThruster') {
                dmg = window.damageManager.getDamage(ship, biothruster);
                if (dmg == 0) countFreshBiothrusters++;
                if (countFreshBiothrusters >= 2) break; //no point in looping through further systems!
            }
        }
        if (countFreshBiothrusters < 2) return false;

        return true; //no indication to the contrary found
    },


    doHalfPhase: function doNormalTurn(ship: Ship) {
        let requiredThrust: ThrustArray = Array(0, 0, ship.halfPhaseThrust, 0, 0); //all through main thrusters - irrelevant really for BioThrusters!
        let lastMovement = getLastMove(ship);

        let name;
        let newfacing;
        let newheading;
        let step = 1;

        let commit = false;
        let assignedThrust = Array();

        name = "halfPhase";

        ship.movement[ship.movement.length] = {
            id: -1,
            type: name,
            position: lastMovement.position,
            xOffset: lastMovement.xOffset,
            yOffset: lastMovement.yOffset,
            facing: lastMovement.facing,
            heading: lastMovement.heading,
            speed: lastMovement.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: assignedThrust,
            commit: commit,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 0
        };

        if (!ship.flight) {
            window.shipManager.movement.autoAssignThrust(ship);
            window.shipManager.movement.updateAssignThrust(ship);
        }
    },



    canContract: function canContract(this: { getContraction(ship: Ship): number }, ship: Ship, value: number) { // this: shipManager.movement
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, 'contract')) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!         

        let canContract = false;
        let contraction = 0;
        for (const system of valuesOf(ship.systems)) {
            if (system.hasOwnProperty('contraction')) {
                canContract = true;
                contraction = system.contraction as number; // TYPE-ODDITY: set on the engines this handles
                break;
            }
        }

        if (canContract == false) return false;

        let remThrust = window.shipManager.movement.getRemainingEngineThrust(ship);
        let speed = window.shipManager.movement.getSpeed(ship);
        let contractCostBase = Math.round(speed * window.shipManager.movement.getTurnCost(ship)); //turn cost should be 1.33
        let contractCost = Math.max(2, contractCostBase); //Minimum of 2 thrust

        if (value == 1 && contractCost > remThrust) return false;//Not enough thrust to contract. 
        if (value == -1 && this.getContraction(ship) == 0) return false;

        return true;
    },

    getContraction: function getContraction(ship: Ship) {
        let contraction = 0;

        for (const move of Object.values(ship.movement || [])) {

            if (move.turn != window.gamedata.turn) continue;

            if (move.type == "contract") {
                contraction += move.value as number;//Will +1 depending on Contraction.
            }
        }

        return contraction;
    },

    doContraction: function doContraction(ship: Ship, value: number) {
        if (!window.shipManager.movement.canContract(ship, value)) return;

        let remThrust = window.shipManager.movement.getRemainingEngineThrust(ship);
        let speed = window.shipManager.movement.getSpeed(ship);
        let contractCostBase = Math.round(speed * window.shipManager.movement.getTurnCost(ship)); //turn cost should be 1.33
        let contractCost = Math.max(2, contractCostBase);	//Minimum of 2 thrust        	

        let lastMovement = getLastMove(ship);

        let commit = false;
        let assignedThrust = Array();
        let requiredThrust: ThrustArray = Array(contractCost, 0, 0, 0, 0);

        let lm = window.shipManager.movement.getLastCommitedMove(ship);

        if (value < 0) {//Check if the decrease cancels an increase this turn, in which case just refund.
            for (const [i, move] of Object.entries(ship.movement || [])) { // string keys, as for...in gave (moveLock.protects receives them)
                if (move.turn != window.gamedata.turn) continue;

                if (move.type == "contract") {
                    if (window.moveLock && window.moveLock.protects(ship, i)) return; //a locked row stays (OFFICERS_PLAN.md Stage 31)
                    ship.movement.splice(Number(i), 1); // splice converts the key the same way
                    window.shipManager.movement.amendContractValue(ship, value);
                    break;
                }
            }
        } else {

            ship.movement[ship.movement.length] = {
                id: -1,
                type: "contract",
                position: lm.position,
                xOffset: lm.xOffset,
                yOffset: lm.yOffset,
                facing: lm.facing,
                heading: lm.heading,
                speed: lm.speed,
                animating: false,
                animated: true,
                animationtics: 0,
                requiredThrust: requiredThrust,
                assignedThrust: assignedThrust,
                commit: commit,
                preturn: false,
                at_initiative: window.shipManager.getIniativeOrder(ship),
                turn: window.gamedata.turn,
                forced: false,
                value: value
            };

            window.shipManager.movement.autoAssignThrust(ship); //pre-fill on open: the thrust panel has no AUTO button
            window.shipManager.movement.updateAssignThrust(ship);
        }

    },


    amendContractValue: function amendContractValue(ship: Ship, value: number) {

        let mindriderEngine: ShipSystem | null = null;

        for (const engineSystem of valuesOf(ship.systems)) {
            if (engineSystem.hasOwnProperty('contraction')) {
                (engineSystem.contraction as number) += value; // only on systems that have it (hasOwnProperty above)
                if ((engineSystem.contraction as number) <= 0) engineSystem.contraction = 0;
                //Now update ship stats/Engine tooltip	
                ship.forwardDefense -= value;
                ship.sideDefense -= value;
                engineSystem.data['Contraction Level'] = engineSystem.contraction;
                //And store Engine system for next part.				    
                mindriderEngine = engineSystem;
                break;
            }
        }

        if (mindriderEngine) {
            // Calculate the new armour boost based on multiples of 3
            let newArmourBoost = Math.floor((mindriderEngine.contraction as number) / 3);

            for (const system of valuesOf(ship.systems)) {

                if (system instanceof legacyBareGlobal('ThoughtShield')) {
                    // Adjust ThoughtShield health
                    (system.currentHealth as number) += value;
                } else {
                    // Adjust armour based on the change in contraction
                    if (system.armour === undefined) continue; // Skip systems without armour property
                    let currentBoost = system._armourBoost || 0; // Track previous boost
                    (system.armour as number) -= currentBoost; // Remove previous boost (a ship system: armour is a number)
                    (system.armour as number) += newArmourBoost; // Apply new boost
                    system._armourBoost = newArmourBoost; // Store the current boost for future adjustments
                }
            }
        }

        legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: mindriderEngine });

    },


    canTurnIntoPivot: function canTurnIntoPivot(ship: Ship, right?: boolean) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, right ? 'turnright' : 'turnleft')) return false;
        //if (ship.agile) returnVal = false; //agile ship should be able to turn into pivot all right...
        if (ship.flight) return false; //Every turn is a turn into pivot for fighters/shuttles, no need for extra movement type.
        if (window.shipManager.movement.isManeuverBlockedByAttachment(ship)) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!         

        /*cannot turn into pivot if unit is aligned...*/
        if (!window.shipManager.movement.isOutOfAlignment(ship)) return false;
        if (window.shipManager.movement.isRolling(ship) && !ship.gravitic) return false; //Cannot turn at all if rolling, unless gravitic

        let turndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);
        if (turndelay > 0) return false; //cannot turn into pivot if turn delay is not satisfied!

        let heading = window.shipManager.movement.getLastCommitedMove(ship).heading;
        let facing = window.shipManager.movement.getLastCommitedMove(ship).facing;
        let reverseheading = window.mathlib.addToHexFacing(heading, 3);

        //is turning affordable in the first place?
        let speed = window.shipManager.movement.getSpeed(ship);
        let baseTurnCost = window.shipManager.movement.getTurnCost(ship);
        if (ship.submarine && window.shipManager.movement.isGoingBackwards(ship)) baseTurnCost = baseTurnCost * 1.33; //Subs have a weird rule about turning backwards.
        let turncost = Math.ceil(speed * baseTurnCost);
        turncost = Math.max(1, turncost);//turn cost may never be less than 1!
        turncost += window.shipManager.movement.getDockedLcvTurnSurcharge(ship);//LCV Rails: +1 thrust/turn per docked LCV

        if (window.shipManager.movement.getRemainingEngineThrust(ship) < turncost) {
            return false;
        }

        //...and can the thrusters left carry it? Asked as doIntoPivotTurn asks it: without a Mindrider's thruster rules
        let hasMindrider = ship.hasOwnProperty('mindrider');
        let mindrider = ship.mindrider;
        if (hasMindrider) ship.mindrider = false;
        let intoPivotThrust: ThrustArray = window.shipManager.movement.calculateRequiredThrust(ship, right);
        if (hasMindrider) ship.mindrider = mindrider; //put back as it was
        if (!window.shipManager.movement.canThrustersPay(ship, intoPivotThrust)) return false;

        let step = right ? -1 : 1;
        //if (mathlib.addToHexFacing(step, facing) === heading || mathlib.addToHexFacing(step, facing) === reverseheading) returnVal = true;
        if (window.mathlib.addToHexFacing(step, facing) === heading || window.mathlib.addToHexFacing(step, facing) === reverseheading) return true;
        return false;
    },


    doIntoPivotTurn: function doIntoPivotTurn(ship: Ship, right?: boolean) {
        if (ship.hasOwnProperty('mindrider')) ship.mindrider = false;//Aug 2024 - Mindrider thurster rules don't apply to turnintopivots, remove marking

        let requiredThrust: ThrustArray = window.shipManager.movement.calculateRequiredThrust(ship, right);
        let lastMovement = getLastMove(ship);

        if (ship.hasOwnProperty('mindrider')) ship.mindrider = true; //And reapply after calculateRequiredThrust()

        let name;
        let step = 1;
        let commit = false;
        let assignedThrust = Array();

        name = "turnright";

        if (!right) {
            step = -1;
            name = "turnleft";
        }

        //TODO: support new hex coordinate system?
        let newfacing = lastMovement.facing;
        let newheading = lastMovement.facing;

        if (window.shipManager.movement.isGoingBackwards(ship)) { //ship going backwards is turning _backwards_ into pivot, which affects facing
            newfacing = lastMovement.facing;
            newheading = window.mathlib.addToHexFacing(lastMovement.facing, 3);
        }

        if (ship.flight) {
            commit = true;
            assignedThrust[0] = requiredThrust[0];
        }
        ship.movement[ship.movement.length] = {
            id: -1,
            type: name,
            position: lastMovement.position,
            xOffset: lastMovement.xOffset,
            yOffset: lastMovement.yOffset,
            facing: newfacing,
            heading: newheading,
            speed: lastMovement.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: assignedThrust,
            commit: commit,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 'turnIntoPivot'
        };

        if (!ship.flight) {
            window.shipManager.movement.autoAssignThrust(ship); //pre-fill on open: the thrust panel has no AUTO button
            window.shipManager.movement.updateAssignThrust(ship);
        }



    },

    hasPivoted: function hasPivoted(ship: Ship) {
        let left = false;
        let right = false;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;

            if (movement.type == "pivotleft" && movement.preturn == false) {
                left = true;
            }
            if (movement.type == "pivotright" && movement.preturn == false) {
                right = true;
            }
        }
        if (!left && !right && Object.keys(ship.attached).length !== 0 && !ship.detached) {
            let hostId = parseInt(Object.keys(ship.attached)[0] as string);
            let hostShip = window.gamedata.getShip(hostId);
            if (hostShip && !hostShip.flight) {
                for (const hm of Object.values(hostShip.movement || [])) {
                    if (hm.turn != window.gamedata.turn) continue;
                    if (hm.type == "pivotleft" && hm.preturn == false) left = true;
                    if (hm.type == "pivotright" && hm.preturn == false) right = true;
                }
            }
        }
        return { left: left, right: right };
    },

    hasCombatPivoted: function hasCombatPivoted(ship: Ship) {
        if (!ship.flight) return false;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (movement.value != 'combatpivot') continue;
            if (movement.type == "pivotleft" || movement.type == "pivotright") {
                return true;
            }
            if (movement.type == "isPivotingRight" || movement.type == "isPivotingLeft") {
                return true;
            }
        }
        return false;
    },

    /* Does this flight's fire take the combat pivot's -1 this turn? Not when it ignores manoeuvre modifiers, nor
       under an Expert Coordinator short of a full 180 (officers.waivesCombatPivotPenalty). The test the hit chance
       (weaponManager.computeShotModifiers) and the map tooltip share - weapon.php's fighter branch is its server twin. */
    hasCombatPivotPenalty: function hasCombatPivotPenalty(ship: Ship) {
        if (!window.shipManager.movement.hasCombatPivoted(ship) || ship.ignoreManoeuvreMods) return false;
        return !(window.officers && window.officers.waivesCombatPivotPenalty(ship));
    },

    /* Would this flight's next combat pivot be a Redline Pilot's made without the thrust for it (OFFICERS_PLAN.md Stage 32) - the pivot arrows are
       then drawn red (UI/shipMovement.js pivotArrowTint). */
    isRedlinePivotNext: function isRedlinePivotNext(ship: Ship) {
        if (!ship || !ship.flight || window.gamedata.gamephase != 3) return false;
        if (window.shipManager.movement.getCombatPivotCost(ship) <= window.shipManager.movement.getRemainingEngineThrust(ship)) return false;
        return !!(window.officers && window.officers.mayRedlinePivot(ship));
    },

    /* ...and how big it is, in d20 points: 0 (none), 1 - or 3 once one of this turn's pivots was a Redline Pilot's made without the thrust for
       it, "the firing penalty for a combat pivot is tripled" (OFFICERS_PLAN.md Stage 32), however many. The hit chance and the map tooltip read
       it. ⚠️ MIRROR PAIR with Officers::combatPivotPenalty (PHP). */
    combatPivotPenalty: function combatPivotPenalty(ship: Ship) {
        if (!window.shipManager.movement.hasCombatPivotPenalty(ship)) return 0;
        for (const move of Object.values(ship.movement || [])) {
            if (move && move.turn == window.gamedata.turn && window.shipManager.movement.isRedlinePivot(move)) return window.officers ? window.officers.REDLINE_PIVOT_FACTOR : 3;
        }
        return 1;
    },

    /* A combat pivot made without the thrust for it: the row asks the pivot's full cost and pays what the flight had left (doPivot).
       ⚠️ MIRROR PAIR with Movement::isRedlinePivot (PHP). */
    isRedlinePivot: function isRedlinePivot(move: MovementEntry) {
        if (!move || move.value != "combatpivot" || (move.type != "pivotleft" && move.type != "pivotright")) return false;
        let sum = function (thrust: Any) { // a thrust array, or the id-keyed object assignedThrust sometimes is (TYPE-ODDITY on MovementEntry)
            let total = 0;
            for (let k in thrust || {}) total += Number(thrust[k]) || 0;
            return total;
        };
        return sum(move.assignedThrust) < sum(move.requiredThrust);
    },

    hasPivotedForShooting: function hasPivotedForShooting(ship: Ship) {
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (movement.type == "pivotleft" || movement.type == "pivotright") {
                return true;
            }
            if (movement.type == "isPivotingRight" || movement.type == "isPivotingLeft") {
                return true;
            }
        }
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) {
            let hostId = parseInt(Object.keys(ship.attached)[0] as string);
            let hostShip = window.gamedata.getShip(hostId);
            if (hostShip && !hostShip.flight) {
                for (const hm of Object.values(hostShip.movement || [])) {
                    if (hm.turn != window.gamedata.turn) continue;
                    if (hm.type == "pivotleft" || hm.type == "pivotright") return true;
                    if (hm.type == "isPivotingRight" || hm.type == "isPivotingLeft") return true;
                }
            }
        }
        return false;
    },

    canChangeSpeed: function canChangeSpeed(ship: Ship, accel?: boolean) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.shipManager.movement.isRedlineCooling(ship)) return false; //cooling after a Redline Pilot's afterburners: its current speed (OFFICERS_PLAN.md Stage 32)
        if (ship.osat || ship.base || window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) {
            return false;
        }
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!   

        if (window.gamedata.gamephase == -1 && ship.deploymove) return true;
        if (window.gamedata.gamephase != 2) {
            return false;
        }
        /* EXTENDED TURNS (R4, D6): no acceleration or deceleration at any point of the turn after
           an extended turn was begun, whether it has been completed, cancelled, or not yet either.
           Not a blocked-list test - it covers the WHOLE turn. ⚠️ It is also what stops a speed change
           after a cancellation: the "speed changes come first" loop below skips forced rows, and the
           cancellation row is forced (EXTENDED_TURNS_PLAN.md T5). On the turn of the begin itself
           that loop already does the job, because the begin is an ordinary player row. */
        if (window.shipManager.movement.getOwedExtendedTurn(ship)) return false;
        /* A swept step fixes the speed for the turn (MINE_DETECTION_PLAN.md §1.4.1). The "speed changes
           come first" loop below already refuses once any step exists; this says so outright, and
           keeps changeSpeed from adding a row when deleteSpeedChange refuses a final one. */
        if (window.mineSweep && window.mineSweep.hasLockedRows(ship)) return false;
        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;
        if (window.shipManager.movement.getSpeedChangeCost(ship) > window.shipManager.movement.getRemainingEngineThrust(ship)) {
            return false;
        }

        //acceleration must be the first thing in a turn... (a Redline Pilot's afterburners aside, which are ordered first of all - OFFICERS_PLAN.md Stage 32)
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (movement.preturn == false &&
                movement.forced == false &&
                movement.type != "speedchange" &&
                movement.type != window.shipManager.movement.REDLINE &&
                movement.type != "deploy" &&
                movement.type != "sync" &&
                movement.type != "attached" &&
                movement.type != "detach") return false;
        }

        //gravitic ship with enough thrust can accelerate, no matter her alignment
        if (ship.gravitic) return true;

        //ship cannot accelerate if it's not aligned OR pivoting    
        if (window.shipManager.movement.isOutOfAlignment(ship) || window.shipManager.movement.isPivoting(ship) != "no") return false;

        return window.shipManager.movement.speedChangeThrustersPay(ship, accel);
    },

    /* Can the thrusters left carry this speed change - main for acceleration, retro for deceleration (the other way round going
       backwards)? A click that takes back the opposite change (deleteSpeedChange) pays nothing, so it always can. */
    speedChangeThrustersPay: function speedChangeThrustersPay(ship: Ship, accel?: boolean) {
        if (window.shipManager.movement.findUndoableSpeedChange(ship, accel)) return true;
        return window.shipManager.movement.canThrustersPay(ship, window.shipManager.movement.getSpeedChangeRequirement(ship, accel));
    },

    /* A ship's speed change: getSpeedChangeCost through the main thrusters to accelerate, the retro ones to decelerate (swapped when
       going backwards - thrusterDirectionRequired). A flight's is paid from its engine thrust. Counted before the row is added.
       (canChangeSpeed, changeSpeed) */
    getSpeedChangeRequirement: function getSpeedChangeRequirement(ship: Ship, accel?: boolean) {
        let requiredThrust: ThrustArray = Array(null, null, null, null, null);
        let speedChangeCost = window.shipManager.movement.getSpeedChangeCost(ship);
        if (ship.flight) {
            requiredThrust[0] = speedChangeCost;
        } else {
            let reqThrusterName = "main";
            if (!accel) { //!accel means it's deceleration instead
                reqThrusterName = "retro";
            }
            let requiredThruster = window.shipManager.movement.thrusterDirectionRequired(ship, reqThrusterName, true);
            requiredThrust[requiredThruster] = speedChangeCost;
        }
        return requiredThrust;
    },

    adjustTurnDelay: function adjustTurnDelay(ship: Ship, oldspeed: number, newspeed: number) {
        let oldturndelay = Math.ceil(oldspeed * window.shipManager.movement.getTurnDelayCost(ship));
        let newturndelay = Math.ceil(newspeed * window.shipManager.movement.getTurnDelayCost(ship));
        let step = newturndelay - oldturndelay;
        let spentturndelay = newturndelay;

        if (ship.currentturndelay == 0 && step == 1) {
            // turndelay was 0. Re-check previous turn to see if the ship
            // moved enough to have also moved enough to cancel the new turn delay.
            for (const movement of Object.values(ship.movement || [])) {
                if (movement.turn != window.gamedata.turn - 1) continue;

                if (movement.commit == false) continue;

                if (movement.type == "move" || movement.type == "slipright" || movement.type == "slipleft") spentturndelay--;

                if (window.shipManager.movement.isTurn(movement)) {
                    if (!ship.agile || !legacyBareGlobal('last') || !window.shipManager.movement.isTurn(legacyBareGlobal('last'))) spentturndelay = newturndelay;
                }
            }
        }

        ship.currentturndelay = ship.currentturndelay + step;

        if (ship.currentturndelay < 0) {
            ship.currentturndelay = 0;
        }

        ship.currentturndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);

        if (ship.currentturndelay < 0) {
            ship.currentturndelay = 0;
        }
    },

    changeSpeed: function changeSpeed(ship: Ship, accel?: boolean) {
        if (!window.shipManager.movement.canChangeSpeed(ship, accel)) return false;
        if (window.gamedata.gamephase == -1) {
            window.shipManager.movement.doDeploymentAccel(ship, accel);
            return;
        }
        if (window.shipManager.movement.deleteSpeedChange(ship, accel)) {
            ship.currentturndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);
            return;
        }

        let value: number = 0;
        if (accel) value = 1;

        let requiredThrust: ThrustArray = Array(null, null, null, null, null);
        let heading = window.shipManager.movement.getLastCommitedMove(ship).heading;
        let facing = window.shipManager.movement.getLastCommitedMove(ship).facing;
        let direction;

        if (window.shipManager.movement.isGoingBackwards(ship)) {
            direction = accel ? 1 : 2;
        } else {
            direction = accel ? 2 : 1;
        }

        let step = accel ? 1 : -1;
        let oldspeed = window.shipManager.movement.getSpeed(ship);
        let speed = oldspeed + step;

        // adjust the current turn delay if the new speed changes the turn delay
        //       shipManager.movement.adjustTurnDelay(ship, oldspeed, speed);

        if (speed < 0) {
            heading = window.mathlib.addToHexFacing(heading, 3);
            speed = speed * -1;
            value = 1;
        }

        let commit = false;
        let assignedThrust = Array();
        requiredThrust = window.shipManager.movement.getSpeedChangeRequirement(ship, accel); //counted BEFORE this row is added
        if (ship.flight) {
            commit = true;
            assignedThrust[0] = requiredThrust[0];
        }

        let lm = window.shipManager.movement.getLastCommitedMove(ship);
        ship.movement[ship.movement.length] = {
            id: -1,
            type: "speedchange",
            position: lm.position,
            xOffset: lm.xOffset,
            yOffset: lm.yOffset,
            facing: lm.facing,
            heading: heading,
            speed: speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: assignedThrust,
            commit: commit,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: value
        };

        ship.currentturndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);

        if (!ship.flight) {
            window.shipManager.movement.autoAssignThrust(ship);
            window.shipManager.movement.updateAssignThrust(ship);
        }


    },

    getRemainingEngineThrust: function getRemainingEngineThrust(ship: Ship) {
        let rem = 0;
        if (ship.flight) {
            //+ a Redline Pilot's afterburners this turn (OFFICERS_PLAN.md Stage 32), an Expert Electrician's shunted thrust (Stage 36)
            rem = ship.freethrust + (window.officers ? window.officers.redlineThrustBonus(ship) + window.officers.shuntThrust(ship) : 0);
        } else {
            for (const system of valuesOf(ship.systems)) {
                if (window.shipManager.systems.isDestroyed(ship, system)) continue;

                if (system.name == "engine") {
                    rem += window.shipManager.systems.getOutput(ship, system); //Is zero when offline.
                }
                if (system.name == "thruster") {
                    rem -= system.thrustwasted;
                }
                //tractor beams reduce thrust available!
                let crits = window.shipManager.criticals.hasCritical(system, "swtargetheld");
                rem -= crits;
            }
        }

        //Added loop to look for Thrust-boosted weapons and deduct boost amount from Engine total.
        let thrustWeaponList = window.shipManager.systems.getSystemListThrustBoosted(ship);
        for (let i in thrustWeaponList) {
            let currWeapon = thrustWeaponList[i];
            //is it alive and powered up?
            if (window.shipManager.systems.isDestroyed(ship, currWeapon)) continue; //Checks for destroyed and offline are ok!
            if (window.shipManager.power.isOffline(ship, currWeapon)) continue;
            //current boost
            let currBoost = window.shipManager.power.getBoost(currWeapon);
            if (currBoost > 0)
                currBoost = currWeapon.thrustPerBoost * currBoost;
            rem -= currBoost;
        }
        //		rem -= currBoost;


        //Added loop to look for Thrust-boosted weapons and deduct boost amount from Engine total.
        /*		var thrustWeaponList = shipManager.systems.getSystemListThrustBoosted(ship);
                for (var i in thrustWeaponList) {
                    var currWeapon = thrustWeaponList[i];
                    //is it alive and powered up?
                    if (shipManager.systems.isDestroyed(ship, currWeapon)) continue; //Checks for destroyed and offline are ok!
                    if (shipManager.power.isOffline(ship, currWeapon)) continue;			
                    //current boost
                    var currBoost = shipManager.power.getBoost(currWeapon);
                    if (currBoost > 0) rem -= currBoost;
                }
        */


        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            //Engine Shorted's involuntary acceleration (Movement::doStuckEngine - the only PRETURN speedchange) is paid by the
            //shorted engine, which is offline and so added nothing to rem above. Charging it here took it out of the thrust of
            //any OTHER engine on the hull (and showed a lone engine as negative). The thrusters still count it as channelled.
            if (movement.preturn && movement.type === "speedchange") continue;

            for (let a in movement.assignedThrust) {
                rem -= getThrust(movement.assignedThrust, a);
            }
        }

        return rem;
    }, //endof function getRemainingEngineThrust


    //Returns ship OBJECTS, not names: the commit-error dialogs render these through
    //gamedata.shipNameSpan, which needs ship.id to make the name clickable (scroll-to-ship).
    getShipsNegativeThrust: function getShipsNegativeThrust() {
        let ships: Ship[] = [];
        let counter = 0;

        for (const ship of Object.values(window.gamedata.ships || [])) {
            if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) continue;
            if (ship.unavailable) continue;
            if (ship.flight) continue;
            if (ship.userid != window.gamedata.thisplayer) continue;
            if (window.shipManager.isDestroyed(ship) || window.shipManager.power.isPowerless(ship)) continue;

            let deployTurn = window.shipManager.getTurnDeployed(ship);
            if (deployTurn > window.gamedata.turn) continue;  //Don't bother checking for ships that haven't deployed yet.

            // Get the list of engine systems
            let engines = window.shipManager.systems.getSystemListByName(ship, "engine");
            if (!engines || engines.length === 0) continue; // Skip if no engines are found

            // Check if all engines are destroyed or offline
            let allEnginesDestroyedOrOffline = engines.every((engine: ShipSystem) =>
                window.shipManager.systems.isDestroyed(ship, engine) ||
                window.shipManager.power.isOffline(ship, engine)
            );
            if (allEnginesDestroyedOrOffline) continue; // Skip if all engines are destroyed or offline

            // Check if the remaining thrust is negative for any engine
            let hasNegativeThrust = engines.some((engine: ShipSystem) =>
                (window.shipManager.movement.getRemainingEngineThrust as (ship: Ship, engine: ShipSystem) => number)(ship, engine) < 0 // TYPE-ODDITY: getRemainingEngineThrust takes no engine; the whole ship's thrust is checked
            );

            if (hasNegativeThrust) {
                ships[counter] = ship;
                counter++;
            }
        }

        return ships;
    },

    hasNegativeThrust: function hasNegativeThrust(ship: Ship): boolean {
        if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return false;
        if (ship.unavailable) return false;
        if (ship.flight) return false;
        if (ship.userid != window.gamedata.thisplayer) return false;
        if (window.shipManager.isDestroyed(ship) || window.shipManager.power.isPowerless(ship)) return false;

        let deployTurn = window.shipManager.getTurnDeployed(ship);
        if (deployTurn > window.gamedata.turn) return false;  //Don't bother checking for ships that haven't deployed yet.

        // Get the list of engine systems
        let engines = window.shipManager.systems.getSystemListByName(ship, "engine");
        if (!engines || engines.length === 0) return false; // Skip if no engines are found

        // Check if all engines are destroyed or offline
        let allEnginesDestroyedOrOffline = engines.every((engine: ShipSystem) =>
            window.shipManager.systems.isDestroyed(ship, engine) ||
            window.shipManager.power.isOffline(ship, engine)
        );
        if (allEnginesDestroyedOrOffline) return false; // Skip if all engines are destroyed or offline

        // Check if the remaining thrust is negative for any engine
        let hasNegativeThrust = engines.some((engine: ShipSystem) =>
            (window.shipManager.movement.getRemainingEngineThrust as (ship: Ship, engine: ShipSystem) => number)(ship, engine) < 0 // TYPE-ODDITY: getRemainingEngineThrust takes no engine; the whole ship's thrust is checked
        );

        return hasNegativeThrust;
    },


    getFullEngineThrust: function getRemainingEngineThrust(ship: Ship) {
        let rem = 0;
        if (ship.flight) {
            //+ a Redline Pilot's afterburners this turn (OFFICERS_PLAN.md Stage 32), an Expert Electrician's shunted thrust (Stage 36)
            rem = ship.freethrust + (window.officers ? window.officers.redlineThrustBonus(ship) + window.officers.shuntThrust(ship) : 0);
        } else {
            for (const system of valuesOf(ship.systems)) {
                if (window.shipManager.systems.isDestroyed(ship, system)) continue;

                if (system.name == "engine") {
                    rem += window.shipManager.systems.getOutput(ship, system);
                }
                //tractor beams reduce thrust available!
                let crits = window.shipManager.criticals.hasCritical(system, "swtargetheld");
                rem -= crits;
            }
        }

        return rem;
    }, //endof function getFullEngineThrust    

    getRemainingMovement: function getRemainingMovement(ship: Ship) {
        //JUMPING OUT ends the unit's movement immediately and the hexes it had left are FORFEIT
        //(JUMP_POINTS_PLAN.md section 2.5). Returning 0 here is what does it: canMove and canSlip
        //both read this, and isMovementReady reads it to arm the Commit button.
        if (window.shipManager.movement.hasJumpedOut(ship)) return 0;
        return window.shipManager.movement.getSpeed(ship) - window.shipManager.movement.getUsedMovement(ship);
    },

    getUsedMovement: function getUsedMovement(ship: Ship) {
        let used = 0;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (movement.type == "move" || movement.type == "slipright" || movement.type == "slipleft") {
                if (movement.commit) used++;
            }
        }
        return used;
    },

    getSpeed: function getSpeed(ship: Ship): number {
        return window.shipManager.movement.getLastCommitedMove(ship).speed;
    },

    getLastCommitedMove: function getLastCommitedMove(ship: Ship): MovementEntry { // TYPE-ODDITY: undefined for a ship with no moves; every caller reads it unguarded
        let lm;
        let first;
        if (!ship) {
            console.log("movement.getLastCommitedMove, ship is undefined");
            console.trace();
        }
        for (const move of Object.values(ship.movement || [])) {
            if (!first) first = move;
            if (move.commit == true) {
                lm = move;
            }
        }
        if (!lm) return first as MovementEntry;
        return lm;
    },

    getFirstMoveOfTurn: function getFirstMoveOfTurn(ship: Ship) {
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn == window.gamedata.turn) return move;
        }
    },
    /*
        getPositionAtStartOfTurn: function getPositionAtStartOfTurn(ship, currentTurn) {
            if (currentTurn === undefined) {
                currentTurn = gamedata.turn;
            }
            var moveNo = -1;
            for (var i = ship.movement.length - 1; i >= 0; i--) {
                var move = ship.movement[i];
                moveNo = i;
                if (move.turn < currentTurn) { //first move from earlier turn! this is what we need! 
                    break; //get out of loop
                } //if such a move is not found, first move of current turn would do - should be turn 1 and deployment move
            }        
            if ( (move.type == 'start') && ((moveNo+1) < ship.movement.length) ){ //start move is not suitable! pick next one if at all possible
                move = ship.movement[moveNo+1];
            }
            
            return new hexagon.Offset(move.position);
        },
    */
    //New function as sometimes fighter movements were erroring during late Deployment phases when called from isEscorting - DK Jul 2025
    getPositionAtStartOfTurn: function getPositionAtStartOfTurn(ship: Ship, currentTurn?: number) {
        if (currentTurn === undefined) {
            currentTurn = window.gamedata.turn;
        }

        // Normalize keys into sorted array (ascending numerically)
        const keys = Object.keys(ship.movement)
            .map(k => parseInt(k))
            .filter(k => !isNaN(k))
            .sort((a, b) => a - b);

        let move: Any = null; // a movement entry, assigned in the loops below (narrowing cannot follow)
        let moveNo: Any = -1; // -1, then a movement key or index (keys[0] may be undefined)

        // Walk backward from last key
        for (let i = keys.length - 1; i >= 0; i--) {
            let idx = keys[i];
            let candidate = ship.movement[idx!]!; // a key from Object.keys(ship.movement)

            if (candidate.turn < currentTurn) {
                move = candidate;
                moveNo = idx;
                break;
            }
        }

        // Fallback: if none from earlier turns, take earliest move available
        if (!move && keys.length > 0) {
            moveNo = keys[0];
            move = ship.movement[moveNo];
        }

        // Handle 'start' edge case
        if (move && move.type === 'start') {
            let nextIndex = keys.find(k => k > moveNo);
            if (nextIndex !== undefined) {
                move = ship.movement[nextIndex];
            }
        }

        return new (legacyBareGlobal('hexagon')).Offset(move.position);
    },


    /* Two units in one hex have no real bearing on each other, so mathlib.getCompassHeadingOfShip
       fakes one from direction of travel: it stands the unit back in the hex it came from and takes
       the bearing from there. Forced Pre-Firing movement - Gravitic Mine pull, Gravity Net,
       Transverse Drive, Warp Jump - appends a 'prefire' order that teleports the unit AFTER movement
       is done, and a plain walk back then answers with the hex it was DRAGGED out of instead of the
       hex it flew in from. That rotates the bearing by the drag angle and drops the target out of
       arc even though a drag moves everything in the hex together and changes nothing between them.
       So walk back from where movement itself left the unit, then slide that answer along the drag
       vector - a rigid translation, which is what a drag actually is. Note the translation is
       essential and not just tidiness: pairing a pre-drag origin with a post-drag destination is
       wrong by the drag angle, a whole hex facing. Done in cube space so row parity is handled.
       Undragged units take the original path below, unchanged.
       A Gravity Well's pull ('gravity' rows, GRAVITY_WELL_PLAN.md) is a drag in exactly this sense. */
    getPreviousLocation: function getPreviousLocation(ship: Ship) {
        let oPos = window.shipManager.getShipPosition(ship);
        let move, pos;

        //Where the unit's own movement left it, ignoring any forced Pre-Firing shift.
        let movedPos: Offset | null = null;
        for (const m of getMovesNewestFirst(ship)) {
            if (m.type === "prefire" || m.type === "gravity") continue;
            movedPos = new (legacyBareGlobal('hexagon')).Offset(m.position);
            break;
        }

        if (!movedPos || movedPos.equals(oPos)) { //never dragged, or dragged within its own hex
            for (move of getMovesNewestFirst(ship)) {
                if (!oPos.equals(new (legacyBareGlobal('hexagon')).Offset(move.position))) return move.position;
            }
            return oPos;
        }

        let drag = oPos.toCube().subtract(movedPos.toCube());
        let isTerrain = window.gamedata.isTerrain(ship.shipSizeClass, ship.userid);
        for (move of getMovesNewestFirst(ship)) {
            if (move.type === "prefire" || move.type === "gravity") continue;
            //'start' is the off-board pre-deployment marker (x=+-30), not a position the unit was
            //ever really at - the same row getLastTurnMovement skips, and real only for Terrain.
            //It matters only here on the dragged path: the walk-back is anchored to the PRE-drag
            //hex, so a unit that never left its deploy hex (mine, OSAT, base) matches every row
            //and would otherwise run off the end of its history and answer with the marker.
            if (move.type === "start" && !isTerrain) continue;
            pos = new (legacyBareGlobal('hexagon')).Offset(move.position);
            if (!movedPos.equals(pos)) return pos.toCube().add(drag).toOffset();
        }

        //Nothing to walk back to. A dragged unit that never moved under its own power (mine, OSAT,
        //base) has no direction of travel, so the drag is the only motion there is: answer with the
        //hex it was dragged out of, which is also what the old code did. (Dragged path only - the
        //undragged branch above returns oPos itself.)
        return movedPos;
    },

    getAmountChanneledReal: function getAmountChanneledReal(ship: Ship, system: ShipSystem, ignoreUncommitted?: boolean) {
        let used = 0;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;
            if (ignoreUncommitted && !movement.commit) continue;
            let assigned = movement.assignedThrust[system.id];
            if (assigned != undefined) {
                used += assigned;
            }
        }
        return used;
    },

    countAmountChanneled: function countAmountChanneled(ship: Ship, system: ShipSystem) {
        let used = 0;
        for (const movement of Object.values(ship.movement || [])) {
            if (movement.turn != window.gamedata.turn) continue;

            let assigned = movement.assignedThrust[system.id];

            if (assigned != undefined) {
                used += assigned;
            }
        }
        if (window.shipManager.criticals.hasCritical(system, "FirstThrustIgnored")) used--;
        let crits = window.shipManager.criticals.hasCritical(system, "HalfEfficiency");
        used = Math.ceil(used / (crits + 1));
        return used;
    },

    /*Marcin Sawicki: this seems to be a legacy function, returning directly countAmountChanneled instead of original result...*/
    getAmountChanneled: function getAmountChanneled(ship: Ship, system: ShipSystem): number {
        let used = window.shipManager.movement.countAmountChanneled(ship, system);
        return used;
    },

    getAmountWastedByCrits: function getAmountWastedByCrits(ship: Ship, system: ShipSystem) {
        return system.thrustwasted;
    },

    /* ── Ship-window redesign Stage 2b (SHIPWINDOW_REDESIGN_PLAN.md §4.3) ──
       The four functions below moved here from the legacy shipWindowManager
       (UI/shipwindow.js, deleted in the Stage 4 retirement sweep): they are
       movement logic, not window styling — they
       mutate ship.movement and drive the React ShipThrust panel through the
       "AssignThrust" custom event. The legacy-DOM styling the originals also
       performed (thruster/assignThrust classes on the legacy window DOM,
       setData refreshes) is dropped: that DOM is never built in game.php.
       Event names and payloads are byte-identical to the originals.
       shipWindowManager.assignThrust(ship) became updateAssignThrust(ship)
       because the per-system assignThrust(ship, system) name was taken. */

    updateAssignThrust: function updateAssignThrust(ship: Ship) {
        let movement = getLastMove(ship);

        if (movement.commit) return false;

        let requiredThrust: ThrustArray = movement.requiredThrust;
        let stillReq = window.shipManager.movement.calculateThrustStillReq(ship, movement);

        window.webglScene.customEvent("AssignThrust", { ship: ship, totalRequired: requiredThrust, remainginRequired: stillReq, movement: movement })
    },

    doneAssignThrust: function doneAssignThrust(ship: Ship) {
        let movement = getLastMove(ship);
        let stillReq = window.shipManager.movement.calculateThrustStillReq(ship, movement);

        let done = true;
        if (window.shipManager.movement.isExtendedTurnStart(movement)) {
            //EXTENDED TURNS: a begin is NEVER fully paid. It commits when at least a quarter is paid
            //and at least one point is still owed (D2 - assignThrust already refuses the last point;
            //this is the backstop). What is owed is snapshotted BY ROLE into `value` here, because
            //recomputing it next turn would read next turn's criticals (T2, T10).
            let payment = window.shipManager.movement.getExtendedTurnStartPayment(ship, movement);
            done = payment.valid;
            if (done) movement.value = JSON.stringify(payment.owed);
        } else {
            for (let i in stillReq) {
                if (stillReq[i] > 0) done = false;
            }
        }

        if (done) {
            movement.commit = true;
            legacyBareGlobal('webglScene').customEvent("ShipMovementChanged", { ship: ship });
            window.webglScene.customEvent("AssignThrust", false)

            //For Contraction, need to amend level for first order.
            if (movement.type == "contract") window.shipManager.movement.amendContractValue(ship, movement.value as number); // a contract row's value is its level
        }
    },

    cancelAssignThrustEvent: function cancelAssignThrustEvent(ship: Ship) {
        window.shipManager.movement.cancelAssignThrust(ship);
        legacyBareGlobal('webglScene').customEvent("ShipMovementChanged", { ship: ship });
    },

    cancelAssignThrust: function cancelAssignThrust(ship: Ship) {
        if (!ship) {
            throw new Error("This requires ship")
        }

        window.shipManager.movement.revertAutoThrust(ship);

        ship.movement.splice(ship.movement.length - 1, 1);

        window.webglScene.customEvent("AssignThrust", false)
    },

    assignThrust: function assignThrust(ship: Ship, system: ShipSystem) {
        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;
        if (window.shipManager.systems.isDestroyed(ship, system)) return false;
        let movement = getLastMove(ship);
        //var already = shipManager.movement.getAmountChanneledReal(ship, system);
        let already = window.shipManager.movement.getAmountChanneled(ship, system); //do check effective thrust, not engine thrust
        let step = 1;
        let wasted = 0;
        let turndelay = window.shipManager.movement.calculateTurndelay(ship, movement, movement.speed);
        let remainingThrust = window.shipManager.movement.getRemainingEngineThrust(ship);
        let thrustReq = window.shipManager.movement.calculateThrustStillReq(ship, movement);
        let isTurn = window.shipManager.movement.isTurn(movement);
        if (thrustReq[system.direction] <= 0 && thrustReq[0] <= 0 && !isTurn) {
            return false;
        }
        //EXTENDED TURNS (D2): the begin may never be paid in full, so refuse the point that would
        //leave nothing owed. Each click adds exactly ONE effective point (HalfEfficiency and
        //FirstThrustIgnored step the raw count instead), so "owed <= 1" is exact.
        if (window.shipManager.movement.isExtendedTurnStart(movement)
            && window.shipManager.movement.getExtendedTurnOwedTotal(thrustReq) <= 1) {
            return false;
        }
        if (thrustReq[system.direction] <= 0 && thrustReq[0] <= 0 && isTurn && turndelay - 1 < 1) {
            return false;
        }

        if (window.shipManager.systems.getOutput(ship, system) * 2 < already + 1) //do check effective thrust, not engine thrust
            return false;

        let crits = window.shipManager.criticals.hasCritical(system, "HalfEfficiency");
        if (crits > 0) {
            step = step * (crits + 1);
        }

        if (window.shipManager.criticals.hasCritical(system, "FirstThrustIgnored") && already <= 0) {
            step++;
        }

        let assigned = window.shipManager.movement.calculateAssignedThrust(ship, movement);
        let oreg = movement.requiredThrust;

        let maxreg = 0;
        let maxassigned = 0;

        for (let i = 0; i <= 4; i++) {
            if (getThrust(oreg, i) && getThrust(oreg, i) > maxreg) maxreg = getThrust(oreg, i);

            if (system.direction != i && assigned[i] && assigned[i] > maxassigned) maxassigned = assigned[i];
        }

        if (assigned[system.direction] > maxreg && assigned[system.direction] > maxassigned) return false;
        if (remainingThrust < step) return false;

        if (movement.assignedThrust[system.id]) {
            movement.assignedThrust[system.id] = getThrust(movement.assignedThrust, system.id) + step;
        } else {
            movement.assignedThrust[system.id] = step;
        }

        system.thrustwasted += wasted;


        return true;
    },

    /* Would a click on this thruster be accepted right now? The thrust panel outlines the thrusters it
       would accept (orange where the point pays what is still needed, green where it is extra thrust).
       A dry run of the real assignThrust, so there is no second copy of its rules to drift: the point
       is assigned, and the row is then put back exactly as it was - the entry, its absence, and the
       array's length, which a new id past the end would otherwise leave stretched. */
    wouldAcceptThrust: function wouldAcceptThrust(ship: Ship, system: ShipSystem) {
        let movement = getLastMove(ship);
        if (!movement || movement.commit || !movement.assignedThrust) return false;

        let assigned = movement.assignedThrust;
        let had = Object.prototype.hasOwnProperty.call(assigned, system.id);
        let before = assigned[system.id];
        let length = assigned.length;
        let wasted = system.thrustwasted;
        try {
            return window.shipManager.movement.assignThrust(ship, system) === true;
        } finally {
            if (had) assigned[system.id] = before as number | null; else delete assigned[system.id];
            if (Array.isArray(assigned)) assigned.length = length;
            system.thrustwasted = wasted;
        }
    },


    unAssignThrust: function unAssignThrust(ship: Ship, system: ShipSystem) {
        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;
        if (window.shipManager.systems.isDestroyed(ship, system)) return false;
        let movement = getLastMove(ship);
        let already = window.shipManager.movement.getAmountChanneledReal(ship, system);
        let step = 1;
        let wasted = 0;
        if (already - step < 0) return false;
        let crits = window.shipManager.criticals.hasCritical(system, "HalfEfficiency");
        if (crits > 0) {
            step = step * (crits + 1);
        }

        if (window.shipManager.criticals.hasCritical(system, "FirstThrustIgnored") && already - step == 1) {
            step++;
        }

        if (window.shipManager.movement.isTurn(movement)) {
            let req = movement.requiredThrust;
            let dirs: Any[] = []; // thruster directions, read back by index (the reads may be undefined)
            let totalReq = 0;
            for (let i = 1; i <= 4; i++) {
                if (getThrust(req, i) > 0) {
                    dirs.push(i);
                    totalReq += getThrust(req, i);
                }
            }

            if (dirs.length === 2 && dirs.includes(system.direction)) {
                let currentAssigned = window.shipManager.movement.calculateAssignedThrust(ship, movement);
                let newAssignedVal = currentAssigned[system.direction] - 1;
                let otherDir = (dirs[0] === system.direction) ? dirs[1] : dirs[0];
                let otherVal = currentAssigned[otherDir];

                let totalAssigned = newAssignedVal + otherVal;

                if (totalAssigned >= totalReq) {
                    if (Math.abs(newAssignedVal - otherVal) > 1) {
                        return false;
                    }
                }
            }
        }

        if (getThrust(movement.assignedThrust, system.id) >= step) {
            movement.assignedThrust[system.id] = getThrust(movement.assignedThrust, system.id) - step;
        } else { }

        system.thrustwasted -= wasted;


        return true;
    },

    isGoingSideways: function isGoingSideways(ship: Ship) {
        let heading = window.shipManager.movement.getLastCommitedMove(ship).heading;
        let facing = window.shipManager.movement.getLastCommitedMove(ship).facing;
        if (window.mathlib.addToHexFacing(facing, 2) == heading || window.mathlib.addToHexFacing(facing, -2) == heading) {
            return true;
        }
    },

    /*Marcin Sawicki: backwards in general (eg. Aft half circle), not necessary exactly aligned backwards)*/
    isGoingBackwards: function isGoingBackwards(ship: Ship) {
        let heading = window.shipManager.movement.getLastCommitedMove(ship).heading;
        let facing = window.shipManager.movement.getLastCommitedMove(ship).facing;
        if (facing == heading || window.mathlib.addToHexFacing(facing, 1) == heading || window.mathlib.addToHexFacing(facing, -1) == heading) return false;
        return true;
    },

    hasTurned: function hasTurned(ship: Ship) {
        for (const m of getMoves(ship)) {
            if (m.turn != window.gamedata.turn) {
                continue;
            } else if (m.type == "turnleft" || m.type == "turnright") {
                return true;
            }
        }
        return false;
    },

    /* ignoreThrustCost (EXTENDED_TURNS_PLAN.md §3.2): skip only the "is there enough engine thrust
       for the whole turn" test, so canBeginExtendedTurn can reuse every structural condition here
       (rolling, pivoting, alignment, the gravitic exceptions) instead of copying them. Existing
       callers leave it off and are unchanged. */
    canTurn: function canTurn(ship: Ship, right?: boolean, ignoreThrustCost: boolean = false) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.shipManager.movement.isRedlineCooling(ship)) return false; //cooling after a Redline Pilot's afterburners: straight ahead (OFFICERS_PLAN.md Stage 32)
        if (ship.mine) return false;
        if (window.shipManager.movement.isManeuverBlockedByAttachment(ship)) return false;
        if (Object.keys(ship.attached).length !== 0 && !ship.detached) return false; //Is attached to something!         
        /* REINFORCEMENTS_PLAN.md STAGE 7 - A UNIT ARRIVING THROUGH A JUMP POINT CANNOT BE TURNED.
           Its facing is the vortex's (§2.4) and shipManager.movement.deploy sets it; the arrows are
           refused here so the player cannot immediately turn back off it. The server checks the
           submitted facing as well (DeploymentGamePhase::validateReinforcementArrival) - this is
           the courtesy half, not the enforcement. */
        if (window.gamedata.gamephase == -1 && window.shipManager.isArrivingReinforcement(ship)) return false;
        if (window.gamedata.gamephase == -1 && ship.deploymove) return true;
        /* EXPERT ANTICIPATOR (OFFICERS_PLAN.md Stage 23): his ship's one turn in the Firing phase - canAnticipate is its gate,
           and every rule below still applies to it, the turn delay without the agile snap-turn exception. */
        if (window.gamedata.gamephase == 3) {
            if (!window.shipManager.movement.canAnticipate(ship)) return false;
        } else if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, right ? 'turnright' : 'turnleft')) return false;
        if (ship.osat && (!ship.flight)) { //OSAT but not MicroSAT
            for (let i = 0; i < getSystemArray(ship).length; i++) {
                if (getSystemAt(ship, i) === undefined) continue; // a gap in the system ids
                let system = getSystemAt(ship, i);
                if (system.name === "thruster") {
                    if (system.destroyed) {
                        return false;
                    } else if (system.criticals[0] != null && system.criticals[0].phpclass == "OSatThrusterCrit") {
                        if (getLastMove(ship).type == "turnleft" || getLastMove(ship).type == "turnright") {
                            return false;
                        }
                    }
                }
            }
            return true;
        }

        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.systems.isEngineDestroyed(ship)) return false;

        if (window.shipManager.movement.isRolling(ship) && !ship.gravitic) return false;
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        let turndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);
        let previous = window.shipManager.movement.getLastCommitedMove(ship);
        if (turndelay > 0) {
            //An Expert Anticipator's turn needs "his ship's Turn Delay complete" - and is never a snap turn.
            if (window.gamedata.gamephase == 3) return false;
            //An agile ship's snap turn may follow straight on from a turn - but not from the
            //completion of an extended turn, which is a single 60° turn (D7).
            //An Expert Warrior's charge gives any ship one snap turn (OFFICERS_PLAN.md Stage 28, isChargeSnap).
            if (!(ship.agile && previous && previous.turn == window.gamedata.turn && window.shipManager.movement.isTurn(previous)
                && !window.shipManager.movement.isExtendedTurnCompletion(previous)) && !window.shipManager.movement.isChargeSnap(ship)) {
                return false;
            }
        }

        let speed = window.shipManager.movement.getSpeed(ship);
        let baseTurnCost = window.shipManager.movement.getTurnCost(ship);
        if (ship.submarine && window.shipManager.movement.isGoingBackwards(ship)) baseTurnCost = baseTurnCost * 1.33; //Subs have a weird rule about turning backwards.
        let turncost = Math.ceil(speed * baseTurnCost);
        turncost = Math.max(1, turncost);//turn cost may never be less than 1!
        if (window.shipManager.movement.isChargeSnap(ship)) turncost = window.shipManager.movement.chargeSnapCost(ship, turncost); //Stage 28: the charge's snap turn
        turncost += window.shipManager.movement.getDockedLcvTurnSurcharge(ship);//LCV Rails: +1 thrust/turn per docked LCV

        if (!ignoreThrustCost && window.shipManager.movement.getRemainingEngineThrust(ship) < turncost) {
            return false;
        }
        let pivoting = window.shipManager.movement.isPivoting(ship);
        if (pivoting != "no" && !ship.gravitic) {
            return false;
        }
        let rolling = window.shipManager.movement.isRolling(ship);
        if (rolling && !ship.gravitic) {
            return false;
        }

        if (!ship.gravitic && !ship.flight && window.shipManager.movement.isOutOfAlignment(ship)) {
            return false;
        }

        //...and the thrusters left must carry it: with the port thrusters gone there is no turn to starboard
        if (!ignoreThrustCost && !window.shipManager.movement.canThrustersPay(ship, window.shipManager.movement.calculateRequiredThrust(ship, right))) {
            return false;
        }

        return true;
    },


    doTurn: function doTurn(ship: Ship, right: boolean) {
        if ((!ship.osat) || (ship.flight)) {
            if (!window.shipManager.movement.canTurn(ship, right)) {
                return false;
            }
        }
        if (window.gamedata.gamephase == -1) {
            window.shipManager.movement.doDeploymentTurn(ship, right);
            return;
        }

        window.shipManager.movement.doNormalTurn(ship, right);
    },

    doNormalTurn: function doNormalTurn(ship: Ship, right?: boolean, gravitic: boolean = false) {
        let chargeSnap = window.shipManager.movement.isChargeSnap(ship); //asked before the row is added (Stage 28)
        let requiredThrust: ThrustArray = window.shipManager.movement.calculateRequiredThrust(ship, right);
        if (ship.osat && (!ship.flight)) {
            requiredThrust = [] as unknown as ThrustArray; // ts-client-fixes: an OSAT turn needs no thrust; legacy stored 0 (a number), and thrust calculations over the row threw on .slice
        }

        let lastMovement = getLastMove(ship);

        let name;
        let newfacing;
        let newheading;
        let step = 1;

        let commit = false;
        let assignedThrust = Array();

        name = "turnright";

        if (!right) {
            step = -1;
            name = "turnleft";
        }

        newfacing = window.mathlib.addToHexFacing(lastMovement.facing, step);
        newheading = window.mathlib.addToHexFacing(lastMovement.heading, step);

        if (ship.flight && !gravitic) newfacing = newheading; //fighter automatically change facing to heading unless Gravitic and choosing not to do so.    

        if (ship.flight || ship.osat) {
            commit = true;
            //ts-client-fixes: an OSAT's turn costs nothing (requiredThrust []), so nothing is assigned; legacy wrote
            //assignedThrust[0] = undefined, which made getRemainingEngineThrust NaN for the rest of the turn
            if (ship.flight) assignedThrust[0] = requiredThrust[0];
        }

        ship.movement[ship.movement.length] = {
            id: -1,
            type: name,
            position: lastMovement.position,
            xOffset: lastMovement.xOffset,
            yOffset: lastMovement.yOffset,
            facing: newfacing,
            heading: newheading,
            speed: lastMovement.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: assignedThrust,
            commit: commit,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            //a turn given in the Firing phase is an Expert Anticipator's (canTurn) - marked, as a combat pivot is; an Expert Warrior's
            //charge snap turn is marked too (Stage 28), so it is the only one
            value: window.gamedata.gamephase == 3 ? window.shipManager.movement.ANTICIPATED_TURN : (chargeSnap ? window.shipManager.movement.CHARGE_SNAP_TURN : 0)
        };

        if (!ship.flight) {
            window.shipManager.movement.autoAssignThrust(ship);
            window.shipManager.movement.updateAssignThrust(ship);
        }


    },


    canGraviticTurn: function canGraviticTurn(ship: Ship, right?: boolean) {
        //A unit that has ordered a jump-out has finished manoeuvring (JUMP_POINTS_PLAN.md section 2.5).
        if (window.shipManager.movement.hasJumpedOut(ship)) return false;
        if (window.gamedata.gamephase != 2) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, right ? 'turnright' : 'turnleft')) return false;
        if (!ship.gravitic) return false;
        if (!ship.flight) return false; //Fighters only for now.
        if (window.shipManager.movement.isManeuverBlockedByAttachment(ship)) return false;          

        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) return false;

        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        let turndelay = window.shipManager.movement.calculateCurrentTurndelay(ship);
        let previous = window.shipManager.movement.getLastCommitedMove(ship);
        if (turndelay > 0) {
            if (!(ship.agile && previous && previous.turn == window.gamedata.turn && window.shipManager.movement.isTurn(previous))) {
                return false;
            }
        }

        let speed = window.shipManager.movement.getSpeed(ship);
        let baseTurnCost = window.shipManager.movement.getTurnCost(ship);
        let turncost = Math.ceil(speed * baseTurnCost);
        turncost = Math.max(1, turncost);//turn cost may never be less than 1!
        turncost += window.shipManager.movement.getDockedLcvTurnSurcharge(ship);//LCV Rails: +1 thrust/turn per docked LCV

        if (window.shipManager.movement.getRemainingEngineThrust(ship) < turncost) {
            return false;
        }

        if (window.shipManager.movement.isGoingBackwards(ship)) return true; //Backwards ships can grav turn always.

        if (ship.flight && window.shipManager.movement.isOutOfAlignment(ship)) return true; //No going backward but not facing forward, can grav turn

        return false;
    },


    doGraviticTurn: function doGraviticTurn(ship: Ship, right: boolean) {
        if (!window.shipManager.movement.canGraviticTurn(ship, right)) {
            return false;
        }

        if (ship.flight) {
            window.shipManager.movement.doNormalTurn(ship, right, true);
        } else { }

    },


    /* ===== EXTENDED TURNS (EXTENDED_TURNS_PLAN.md Stage 2, section 3) ===============================
       A ship that cannot (or should not) pay for a whole turn pays at least a quarter of it on turn N
       and names the side, keeps flying straight, and completes the turn as the FIRST order of turn N+1,
       paying the rest. Three movement rows carry it:

         begin         turn N    extendTurnLeft / extendTurnRight. Facing and heading unchanged.
                                 requiredThrust = the full turn; value = what is still owed, BY ROLE,
                                 as JSON {"any":a,"rear":r,"side":s}, written at CONFIRM.
         completion    turn N+1  an ordinary turnleft / turnright on the same side, value
                                 'extendedTurn' - so turn delay (counted from HERE, R5), shortening,
                                 payment validation and replay all treat it as the turn it is.
         cancellation  turn N+1  extendTurnCancel, forced, when completion is physically impossible.
                                 value = 'thrusters' | 'thrust' | 'engineShorted'.

       The server half is Movement::validateExtendedTurn (source/server/handlers/movement.php).

       ⚠️ Never cache any of this on the ship object (T8): ship objects are replaced on every poll that
       carries ship data, so every answer below is derived from the rows each time. Turn N's begin is
       present at N+1 only because the server loads turn T-1's rows; nothing may look for it at N+2. */

    /* D4 (user ruling 2026-10-01): the row types a ship may NOT add between beginning an extended
       turn and the end of that turn. "A manoeuvre is a turn, pivot or roll." Edit this list to change
       the ruling - every gate asks it with the row type it would create, including the gates the list
       does not name today, so adding 'slipleft', 'slipright' (or 'jink', 'halfPhase', 'contract') is
       a one-line change. 'move' must never be listed: the whole point is that the ship keeps moving.
       ⚠️ MIRROR PAIR with Movement::$extendedTurnBlockedTypes (source/server/handlers/movement.php).
       Change one and not the other and the client will offer an order the server logs as illegal, or
       refuse one it would accept. */
    extendedTurnBlockedTypes: ['turnleft', 'turnright', 'pivotleft', 'pivotright', 'roll', 'extendTurnLeft', 'extendTurnRight'],

    isExtendedTurnStart: function isExtendedTurnStart(move?: MovementEntry) {
        return !!move && (move.type === 'extendTurnLeft' || move.type === 'extendTurnRight');
    },

    isExtendedTurnCompletion: function isExtendedTurnCompletion(move: MovementEntry): boolean {
        return !!move && window.shipManager.movement.isTurn(move) && move.value === 'extendedTurn';
    },

    //This turn's begin row (committed or not), or null.
    getExtendedTurnStart: function getExtendedTurnStart(ship: Ship) {
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn == window.gamedata.turn && window.shipManager.movement.isExtendedTurnStart(move)) return move;
        }
        return null;
    },

    //LAST turn's begin row - the extended turn owed this turn - or null.
    getOwedExtendedTurn: function getOwedExtendedTurn(ship: Ship) {
        let owed: MovementEntry | null = null;
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn == window.gamedata.turn - 1 && window.shipManager.movement.isExtendedTurnStart(move)) owed = move;
        }
        return owed;
    },

    //This turn's cancellation row, or null.
    getExtendedTurnCancel: function getExtendedTurnCancel(ship: Ship) {
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn == window.gamedata.turn && move.type === 'extendTurnCancel') return move;
        }
        return null;
    },

    //A turn is owed from last turn, and this turn has neither a COMMITTED completion nor a cancellation.
    isExtendedTurnOutstanding: function isExtendedTurnOutstanding(ship: Ship) {
        if (!window.shipManager.movement.getOwedExtendedTurn(ship)) return false;
        if (window.shipManager.movement.getExtendedTurnCancel(ship)) return false;
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn == window.gamedata.turn && move.commit && window.shipManager.movement.isExtendedTurnCompletion(move)) return false;
        }
        return true;
    },

    /* ⭐ THE ONE PREDICATE EVERY MANOEUVRE GATE ASKS, with the row type that gate would create (T9).
       True while a turn is outstanding, whatever the type: on N+1 the completion comes before
       everything ("immediately", R3), so nothing else is offered until it is completed or cancelled.
       Otherwise true when a begin exists this turn and the type is on the D4 list. */
    extendedTurnForbids: function extendedTurnForbids(ship: Ship, type: string) {
        if (window.shipManager.movement.isExtendedTurnOutstanding(ship)) return true;
        return window.shipManager.movement.getExtendedTurnStart(ship) !== null
            && window.shipManager.movement.extendedTurnBlockedTypes.indexOf(type) >= 0;
    },

    //Total thrust a requirement asks for (C in the plan).
    getExtendedTurnCost: function getExtendedTurnCost(requiredThrust: ThrustArray) {
        let cost = 0;
        for (let i in requiredThrust) {
            if ((requiredThrust[i] as number) > 0) cost += requiredThrust[i] as number; // empty slots are null
        }
        return cost;
    },

    //At least a quarter, rounded up (D3).
    getExtendedTurnMinimum: function getExtendedTurnMinimum(cost: number) {
        return Math.ceil(cost / 4);
    },

    //Thrust still owed on a row, from calculateThrustStillReq's output.
    getExtendedTurnOwedTotal: function getExtendedTurnOwedTotal(stillReq: ThrustArray) {
        let owed = 0;
        for (let i in stillReq) {
            if ((stillReq[i] as number) > 0) owed += stillReq[i] as number; // empty slots are null
        }
        return owed;
    },

    /* What is still owed BY ROLE: the "either" slot, the aft pair (slots 1+2) and the side pair
       (slots 3+4). A turn's requirement only ever uses one slot of each pair, so the pair sums do not
       care which way round the ship was - which is the whole point (D10, T10): a gravitic ship's roll
       or pivot can complete between the two turns and change which thrusters do each job. */
    getExtendedTurnRoles: function getExtendedTurnRoles(stillReq: ThrustArray) {
        let owed = function (slot: number) { return Math.max(0, stillReq[slot] || 0); };
        return { any: owed(0), rear: owed(1) + owed(2), side: owed(3) + owed(4) };
    },

    /* The amount owed by a begin row, by role: the snapshot written into `value` at CONFIRM (T2). Only
       if that does not read is it recomputed from the row's own arrays - which reads today's criticals,
       so it is a fallback, never the rule. The server has already bounded the figure. */
    getExtendedTurnRemainder: function getExtendedTurnRemainder(ship: Ship, begin: MovementEntry) { // a movement entry; its value is re-parsed into a snapshot
        let snapshot: Any = begin.value; // the value string, or the {any, rear, side} snapshot parsed from it, or null
        if (typeof snapshot === 'string') {
            try { snapshot = JSON.parse(snapshot); } catch (e) { snapshot = null; }
        }
        if (snapshot && typeof snapshot === 'object') {
            let read = function (role: string) { return Math.max(0, parseInt(snapshot[role], 10) || 0); };
            if (['any', 'rear', 'side'].every(function (role) { return snapshot[role] !== undefined; })) {
                return { any: read('any'), rear: read('rear'), side: read('side') };
            }
        }
        return window.shipManager.movement.getExtendedTurnRoles(window.shipManager.movement.calculateThrustStillReq(ship, begin));
    },

    /* The state of a begin row on the thrust panel: cost, what is paid and owed, the minimum, and
       whether it may be confirmed (at least a quarter paid, at least one point still owed - D2). */
    getExtendedTurnStartPayment: function getExtendedTurnStartPayment(ship: Ship, movement: MovementEntry) {
        let stillReq = window.shipManager.movement.calculateThrustStillReq(ship, movement);
        let cost = window.shipManager.movement.getExtendedTurnCost(movement.requiredThrust);
        let owed = window.shipManager.movement.getExtendedTurnRoles(stillReq);
        let paid = cost - (owed.any + owed.rear + owed.side);
        let minimum = window.shipManager.movement.getExtendedTurnMinimum(cost);
        return { cost: cost, paid: paid, minimum: minimum, owed: owed, valid: paid >= minimum && paid <= cost - 1 };
    },

    /* Everything canBeginExtendedTurn asks EXCEPT whether a normal turn is affordable (D1-A). The
       Make Extended Turn box on a normal turn's panel (D1-C) asks this; the map icon asks the full
       test, so the icon only ever appears in place of a turn arrow the ship cannot afford. */
    qualifiesForExtendedTurn: function qualifiesForExtendedTurn(ship: Ship, right?: boolean) {
        if (window.gamedata.gamephase != 2) return false;
        //Ships only (R1): not flights, nor units that do not turn by spending thrust.
        if (ship.flight || ship.osat || ship.base || ship.mine) return false;
        if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return false;
        //canTurn's own rolling / pivoting / alignment rules, with the gravitic exceptions (D10).
        if (!window.shipManager.movement.canTurn(ship, right, true)) return false;
        if (window.shipManager.movement.extendedTurnForbids(ship, right ? 'extendTurnRight' : 'extendTurnLeft')) return false;
        //A single 60° turn (D7): the delay must be satisfied outright - no agile snap exception.
        if (window.shipManager.movement.calculateCurrentTurndelay(ship) > 0) return false;

        let fullTurn: ThrustArray = window.shipManager.movement.calculateRequiredThrust(ship, right);
        //never with no thruster left on a side the turn needs: it could not be completed either
        if (!window.shipManager.movement.hasThrustersFor(ship, fullTurn)) return false;
        let cost = window.shipManager.movement.getExtendedTurnCost(fullTurn);
        if (cost < 2) return false; //D3
        return window.shipManager.movement.getRemainingEngineThrust(ship) >= window.shipManager.movement.getExtendedTurnMinimum(cost);
    },

    //The map icon (D1-A): offered in the turn arrow's place when the whole turn is unaffordable.
    canBeginExtendedTurn: function canBeginExtendedTurn(ship: Ship, right?: boolean) {
        return window.shipManager.movement.qualifiesForExtendedTurn(ship, right)
            && !window.shipManager.movement.canTurn(ship, right);
    },

    /* Appends the begin row and opens the thrust panel on it, paying as much as it can by default:
       engine thrust left over on turn N has little else to buy. Capped at the engine thrust left (T6)
       and one point short of the whole cost (D2). */
    doBeginExtendedTurn: function doBeginExtendedTurn(ship: Ship, right?: boolean) {
        if (!window.shipManager.movement.canBeginExtendedTurn(ship, right)) return false;

        let requiredThrust: ThrustArray = window.shipManager.movement.calculateRequiredThrust(ship, right);
        let cost = window.shipManager.movement.getExtendedTurnCost(requiredThrust);
        let lastMovement = getLastMove(ship);

        ship.movement[ship.movement.length] = {
            id: -1,
            type: right ? 'extendTurnRight' : 'extendTurnLeft',
            position: lastMovement.position,
            xOffset: lastMovement.xOffset,
            yOffset: lastMovement.yOffset,
            facing: lastMovement.facing,
            heading: lastMovement.heading,
            speed: lastMovement.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: Array(),
            commit: false,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 0
        };

        window.shipManager.movement.autoAssignThrust(ship, Math.min(window.shipManager.movement.getRemainingEngineThrust(ship), cost - 1));
        window.shipManager.movement.updateAssignThrust(ship);
        return true;
    },

    /* Runs fn with the last (uncommitted) row lifted off the ship, so the gates see the ship as it was
       before that row was added. Always puts it back. */
    withoutLastMove: function withoutLastMove<T>(ship: Ship, fn: () => T): T {
        let row = ship.movement.pop();
        try {
            return fn();
        } finally {
            ship.movement.push(row as MovementEntry); // TYPE-ODDITY: undefined if the list was empty (pushed back as legacy did)
        }
    },

    /* The Make Extended Turn box on the thrust panel (D1-C, D2). Returns null when there is no box,
       otherwise { checked, enabled, hint }:
       - on an uncommitted PLAIN turn (not a turn into pivot) by a ship that would qualify for a begin
         apart from the thrust test: unticked, enabled;
       - on an uncommitted begin: ticked; untickable only when a normal turn is affordable, which is
         never the case for a begin made from the map icon - that is why its icon appeared. */
    getExtendedTurnToggle: function getExtendedTurnToggle(ship: Ship, move: MovementEntry) {
        if (!move || move.commit || move !== getLastMove(ship)) return null;

        if (window.shipManager.movement.isExtendedTurnStart(move)) {
            let right = move.type === 'extendTurnRight';
            let affordable = window.shipManager.movement.withoutLastMove(ship, function () {
                return window.shipManager.movement.canTurn(ship, right);
            });
            return { checked: true, enabled: affordable, hint: affordable ? '' : 'Not enough thrust for a normal turn' };
        }

        if (window.shipManager.movement.isTurn(move) && !move.value) {
            let turnRight = move.type === 'turnright';
            let qualifies = window.shipManager.movement.withoutLastMove(ship, function () {
                return window.shipManager.movement.qualifiesForExtendedTurn(ship, turnRight);
            });
            return qualifies ? { checked: false, enabled: true, hint: '' } : null;
        }

        return null;
    },

    /* Ticks (on = true) or unticks the Make Extended Turn box: converts the last row between a plain
       turn and a begin, both ways.
       - Ticking restores the facing and heading the turn had changed. If the turn was already paid
         in full it gives back points - always from the thruster carrying the most - until one is
         owed, which keeps the split the player made by hand (avoiding overthrust is exactly when they
         set it by hand).
       - Unticking rotates the facing and heading again, as doNormalTurn does; the payment stays. */
    setExtendedTurn: function setExtendedTurn(ship: Ship, on?: boolean) {
        let move = getLastMove(ship);
        let toggle = window.shipManager.movement.getExtendedTurnToggle(ship, move);
        if (!toggle || !toggle.enabled || toggle.checked === on) return false;

        let previous = getPreviousMove(ship);
        if (on) {
            let right = move.type === 'turnright';
            move.type = right ? 'extendTurnRight' : 'extendTurnLeft';
            move.facing = previous.facing;
            move.heading = previous.heading;
            move.animated = true;

            let guard = 100;
            while (guard-- > 0 && window.shipManager.movement.getExtendedTurnOwedTotal(window.shipManager.movement.calculateThrustStillReq(ship, move)) < 1) {
                let heaviest: Any = null; // null, then a for...in key (string) of assignedThrust, used to index it after a null check narrowing cannot carry
                for (let id in move.assignedThrust) {
                    if (!(getThrust(move.assignedThrust, id) > 0)) continue;
                    if (heaviest === null || getThrust(move.assignedThrust, id) > getThrust(move.assignedThrust, heaviest)) heaviest = id;
                }
                let thruster = heaviest === null ? null : window.shipManager.systems.getSystem(ship, parseInt(heaviest, 10));
                let before = heaviest === null ? undefined : move.assignedThrust[heaviest];
                if (!thruster || !window.shipManager.movement.unAssignThrust(ship, thruster)) break;
                if (move.assignedThrust[heaviest] === before) break; //nothing came off - stop rather than spin
            }
        } else {
            let turnRight = move.type === 'extendTurnRight';
            let step = turnRight ? 1 : -1;
            move.type = turnRight ? 'turnright' : 'turnleft';
            move.facing = window.mathlib.addToHexFacing(previous.facing, step);
            move.heading = window.mathlib.addToHexFacing(previous.heading, step);
            move.animated = false;
        }

        /* Re-opens the panel on the converted row, and nothing else. Deliberately NO
           ShipMovementChanged: the map's movement icons are already hidden while the panel is open,
           and that event would redraw them (PhaseStrategy.redrawMovementUI only hides them when they
           are showing) - letting the player click other orders under an open panel. Nothing else
           needs it while the row is uncommitted: ship icons consume committed rows only, and CONFIRM
           and CANCEL both fire it. */
        window.shipManager.movement.updateAssignThrust(ship);
        return true;
    },

    /* The completion's requirement: the role snapshot mapped onto the thrusters doing each job NOW,
       through the same two thrusterDirectionRequired calls calculateRequiredThrust makes. After a
       roll has completed the side role lands on the other side's thrusters, and so on (D10). */
    getExtendedTurnCompletionRequirement: function getExtendedTurnCompletionRequirement(ship: Ship, owed: MovementEntry) {
        let roles = window.shipManager.movement.getExtendedTurnRemainder(ship, owed);
        let right = owed.type === 'extendTurnRight';
        let requiredThrust: ThrustArray = Array(null, null, null, null, null);

        requiredThrust[0] = roles.any;
        requiredThrust[window.shipManager.movement.thrusterDirectionRequired(ship, "main", false, true)] = roles.rear;
        //turning to starboard needs the port thrusters, and vice versa
        requiredThrust[window.shipManager.movement.thrusterDirectionRequired(ship, right ? "port" : "stbd", false, true)] = roles.side;

        return requiredThrust;
    },

    /* Has the engine shorted since the begin (D9)? Engine Shorted ALWAYS takes the engine offline,
       and on a high roll also writes a preturn speedchange (Movement::doStuckEngine) - so the
       critical itself is the test, with the row as a second witness. */
    hasEngineShortedSince: function hasEngineShortedSince(ship: Ship, beginTurn: number) {
        for (const move of Object.values(ship.movement || [])) {
            if (move.turn == window.gamedata.turn && move.preturn && move.type === 'speedchange') return true;
        }
        for (const system of valuesOf(ship.systems)) {
            if (!system || system.name !== 'engine') continue;
            for (const crit of valuesOf(system.criticals)) {
                if (crit.phpclass === 'EngineShorted' && crit.turn >= beginTurn) return true;
            }
        }
        return false;
    },

    /* ⭐ THE PAYABILITY TEST is a dry run of the real assignThrust, not a capacity formula, so it meets
       exactly the limits the player would: the overthrust ceiling (twice a thruster's rating),
       critical steps, the engine. A scratch row is pushed, paid greedily - directional slots first,
       then the "either" slot, cheapest thrusters first so a damaged one never spends engine thrust a
       clean one could have saved - and spliced out again in a `finally` (T13): a throw must never
       leave a phantom uncommitted row behind to block the Commit button. assignThrust never touches
       thruster.channeled (only autoAssignThrust does), so the splice is all the cleanup needed. */
    /* ⭐ CAN THE THRUSTERS LEFT PAY FOR IT? A manoeuvre's icon on the map is hidden when they cannot - a turn to starboard with the
       port thrusters gone, say: the thrust panel would open on a requirement no click could meet. canPayRequirement's dry run, so
       the overthrust ceiling and the engine thrust left count too. Flights and OSATs pay from the engine alone, through no thruster.
       (canTurn, canTurnIntoPivot, canSlip, canChangeSpeed) */
    canThrustersPay: function canThrustersPay(ship: Ship, requiredThrust: ThrustArray) {
        if (ship.flight || ship.osat) return true;
        return window.shipManager.movement.canPayRequirement(ship, requiredThrust);
    },

    /* Is there a thruster left facing each way requiredThrust asks for (retro, main, port, stbd)? Not whether they can carry it all
       now: an extended turn is begun exactly when they cannot - but never when one of the directions has no thruster left at all. */
    hasThrustersFor: function hasThrustersFor(ship: Ship, requiredThrust: ThrustArray) {
        if (ship.flight || ship.osat) return true;
        for (let direction = 1; direction <= 4; direction++) {
            if (!((requiredThrust[direction] as number) > 0)) continue;
            let found = false;
            for (const system of valuesOf(ship.systems)) {
                if (system && system.name == "thruster" && system.direction == direction && !window.shipManager.systems.isDestroyed(ship, system)) found = true;
            }
            if (!found) return false;
        }
        return true;
    },

    canPayRequirement: function canPayRequirement(ship: Ship, requiredThrust: ThrustArray) {
        let lastMovement = getLastMove(ship);
        let row = {
            id: -1,
            type: 'extendTurnCheck',
            position: lastMovement.position,
            xOffset: lastMovement.xOffset,
            yOffset: lastMovement.yOffset,
            facing: lastMovement.facing,
            heading: lastMovement.heading,
            speed: lastMovement.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: requiredThrust.slice(),
            assignedThrust: Array(),
            commit: false,
            preturn: false,
            at_initiative: lastMovement.at_initiative,
            turn: window.gamedata.turn,
            forced: false,
            value: 0
        };

        let cost = function (thruster: ShipSystem) {
            let c = 0;
            if (window.shipManager.criticals.hasCritical(thruster, "FirstThrustIgnored")) c += 1;
            if (window.shipManager.criticals.hasCritical(thruster, "HalfEfficiency")) c += 2;
            return c;
        };
        let thrusters: Any[] = []; // thruster systems, read by counted-loop index
        for (const system of valuesOf(ship.systems)) {
            if (system && system.name == "thruster" && !window.shipManager.systems.isDestroyed(ship, system)) thrusters.push(system);
        }
        thrusters.sort(function (a, b) { return cost(a) - cost(b); });

        ship.movement.push(row);
        try {
            for (let guard = 0; guard < 500; guard++) {
                let stillReq = window.shipManager.movement.calculateThrustStillReq(ship, row);
                if (window.shipManager.movement.getExtendedTurnOwedTotal(stillReq) <= 0) return true;

                let paid = false;
                for (let d = 0; d < thrusters.length && !paid; d++) {
                    if (stillReq[thrusters[d].direction] > 0) paid = window.shipManager.movement.assignThrust(ship, thrusters[d]);
                }
                for (let a = 0; a < thrusters.length && !paid && stillReq[0] > 0; a++) {
                    paid = window.shipManager.movement.assignThrust(ship, thrusters[a]);
                }
                if (!paid) return false;
            }
            return false;
        } finally {
            let index = ship.movement.indexOf(row);
            if (index >= 0) ship.movement.splice(index, 1);
        }
    },

    /* Why the owed turn cannot be completed, or null if it can: 'engineShorted' first (D9, T17),
       then the dry run, then which of the two it was - not enough engine thrust left for what is
       owed, or the thrusters themselves (lost, crippled, or capped by their overthrust ceiling). */
    getExtendedTurnCancelReason: function getExtendedTurnCancelReason(ship: Ship) {
        let owed = window.shipManager.movement.getOwedExtendedTurn(ship);
        if (!owed) return null;

        if (window.shipManager.movement.hasEngineShortedSince(ship, owed.turn)) return 'engineShorted';

        let requiredThrust: ThrustArray = window.shipManager.movement.getExtendedTurnCompletionRequirement(ship, owed);
        if (window.shipManager.movement.canPayRequirement(ship, requiredThrust)) return null;

        let roles = window.shipManager.movement.getExtendedTurnRemainder(ship, owed);
        let total = roles.any + roles.rear + roles.side;
        return window.shipManager.movement.getRemainingEngineThrust(ship) < total ? 'thrust' : 'thrusters';
    },

    /* The completion icon. Deliberately does NOT call canTurn: the turn-delay and thrust gates
       belonged to the begin. */
    canCompleteExtendedTurn: function canCompleteExtendedTurn(ship: Ship) {
        if (window.gamedata.gamephase != 2) return false;
        if (!window.shipManager.movement.isExtendedTurnOutstanding(ship)) return false;
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;
        return window.shipManager.movement.getExtendedTurnCancelReason(ship) === null;
    },

    //doNormalTurn's geometry on the begin's side, asking for what was owed, then the thrust panel.
    doCompleteExtendedTurn: function doCompleteExtendedTurn(ship: Ship) {
        if (!window.shipManager.movement.canCompleteExtendedTurn(ship)) return false;

        let owed = window.shipManager.movement.getOwedExtendedTurn(ship) as MovementEntry; // canCompleteExtendedTurn checked it
        let right = owed.type === 'extendTurnRight';
        let step = right ? 1 : -1;
        let requiredThrust: ThrustArray = window.shipManager.movement.getExtendedTurnCompletionRequirement(ship, owed);
        let lastMovement = getLastMove(ship);

        ship.movement[ship.movement.length] = {
            id: -1,
            type: right ? 'turnright' : 'turnleft',
            position: lastMovement.position,
            xOffset: lastMovement.xOffset,
            yOffset: lastMovement.yOffset,
            facing: window.mathlib.addToHexFacing(lastMovement.facing, step),
            heading: window.mathlib.addToHexFacing(lastMovement.heading, step),
            speed: lastMovement.speed,
            animating: false,
            animated: false,
            animationtics: 0,
            requiredThrust: requiredThrust,
            assignedThrust: Array(),
            commit: false,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: false,
            value: 'extendedTurn'
        };

        window.shipManager.movement.autoAssignThrust(ship);
        window.shipManager.movement.updateAssignThrust(ship);
        return true;
    },

    /* Cancels an owed extended turn that can no longer be completed (R6) - automatically, with no
       pop-up (D5); the ship window's status banner carries the note. Called on every update for each
       active ship, like doForcedPivot, so it is idempotent: once the row exists the turn is no longer
       outstanding. ⚠️ Must run AFTER doForcedPivot (T19): a gravitic ship's continuing pivot is applied
       at activation, and the dry run has to see the orientation that pivot leaves. Never cancels while
       a row is still being paid (the completion's own panel may be open). */
    doForcedExtendedTurnCancel: function doForcedExtendedTurnCancel(ship: Ship) {
        if (window.gamedata.gamephase != 2) return false;
        if (!window.shipManager.movement.isExtendedTurnOutstanding(ship)) return false;
        if (window.shipManager.movement.checkHasUncommitted(ship)) return false;

        let reason = window.shipManager.movement.getExtendedTurnCancelReason(ship);
        if (!reason) return false;

        let lastMovement = getLastMove(ship);
        ship.movement[ship.movement.length] = {
            id: -1,
            type: 'extendTurnCancel',
            position: lastMovement.position,
            xOffset: lastMovement.xOffset,
            yOffset: lastMovement.yOffset,
            facing: lastMovement.facing,
            heading: lastMovement.heading,
            speed: lastMovement.speed,
            animating: false,
            animated: true,
            animationtics: 0,
            requiredThrust: Array(null, null, null, null, null),
            assignedThrust: Array(),
            commit: true,
            preturn: false,
            at_initiative: window.shipManager.getIniativeOrder(ship),
            turn: window.gamedata.turn,
            forced: true,
            value: reason
        };
        return true;
    },

    /* EXTENDED_TURNS_PLAN.md Stage 5 (§6) - THE ONE READER behind the map tooltip's note and the ship
       window's banners, so the two can never disagree. Returns null, or:
         { cancelled: false, text: 'Making Extended Turn (starboard)' }  from the begin until the
             completion is committed or the turn is cancelled (D8). Public: an opponent sees it once
             the begin is revealed, and loses it once the completion is (both are masked like any
             other move until their bracket resolves).
         { cancelled: true, text: 'Extended Turn Cancelled - ...' }  for the rest of the turn the
             cancellation was made in (D5). The ship window shows it; the tooltip does not.
       Derived from the rows each time (T8). */
    getExtendedTurnStatus: function getExtendedTurnStatus(ship: Ship) {
        let cancel = window.shipManager.movement.getExtendedTurnCancel(ship);
        if (cancel) {
            let reasons: Record<string, string> = { thrusters: 'Thrusters Lost', thrust: 'Not Enough Thrust', engineShorted: 'Engine Shorted' };
            return {
                cancelled: true,
                text: 'Extended Turn Cancelled — ' + (reasons[cancel.value] || 'Cannot Be Completed') + ' · No speed change this turn'
            };
        }

        let begin = window.shipManager.movement.getExtendedTurnStart(ship);
        if (!begin && window.shipManager.movement.isExtendedTurnOutstanding(ship)) begin = window.shipManager.movement.getOwedExtendedTurn(ship);
        if (!begin) return null;
        return { cancelled: false, text: 'Making Extended Turn (' + (begin.type === 'extendTurnRight' ? 'Starboard' : 'Port') + ')' };
    },


    /* maxTotal (optional): assign at most this many points in all. Left undefined it behaves exactly
       as it always has. Needed by the extended-turn begin (EXTENDED_TURNS_PLAN.md T6), because this
       function never checks engine thrust - for an ordinary turn canTurn has already guaranteed
       enough of it - and a begin must also stop one point short of the whole cost (D2). */
    autoAssignThrust: function autoAssignThrust(ship: Ship, maxTotal?: number) {
        let move = getLastMove(ship);
        let needArray = move.requiredThrust;
        let thrusterLoc: Any = 0; // 0, then a for...in key (string) compared with numbers
        let budget = (maxTotal === undefined) ? Infinity : maxTotal;
        if (budget <= 0) return;

        //Marcin Sawicki: no auto assignment for pivots!
        if (move.type == "pivotright" || move.type == "pivotleft") {
            return;
        }

        //reset "channeled" value for all thrusters on a ship! (don't count on it to be correct BETWEEN assignments)
        for (const system of valuesOf(ship.systems)) {
            if (system.displayName == "Thruster") {
                let thruster = system;
                thruster.channeled = window.shipManager.movement.getAmountChanneledReal(ship, thruster);
            }
        }

        for (let loc in needArray) {
            let checked = 0;
            if (needArray[loc] == null || needArray[loc] < 1) {
                continue;
            }
            let thrusters: Any[] = []; // thruster systems, read by counted-loop index
            let toDo = needArray[loc];
            thrusterLoc = loc;
            //assign "any" thrust to main/retro thrusters
            if (thrusterLoc == 0) {
                if (window.shipManager.movement.isGoingBackwards(ship)) { //Marcin Sawicki: this skips Gravitic recognition but is good enough for auto!
                    thrusterLoc = 1;
                } else thrusterLoc = 2;
            }

            for (const system of valuesOf(ship.systems)) {
                if (system.displayName == "Thruster") {
                    if (system.direction == thrusterLoc && !system.destroyed) {
                        //The rating the thrust panel shows (getOutput - output + outputMod), not the blueprint's: a nebula takes 1 off it (NEBULA_PLAN.md #1).
                        system.autoCapacity = window.shipManager.systems.getOutput(ship, system);
                        if (system.channeled < system.autoCapacity) { //auto-assignment shall not overhrust
                            //if (system.criticals.length == 0) {
                            //Only two criticals matter for thursters, ignore others - DK Dec 2024
                            if (window.shipManager.criticals.hasCritical(system, "HalfEfficiency")) continue;
                            if (window.shipManager.criticals.hasCritical(system, "FirstThrustIgnored")) continue;

                            thrusters.push(system);

                        }
                    }
                }
            }

            if (thrusters.length < 1) {
                continue;
            }

            while (toDo > 0) {
                for (let j in thrusters) {
                    if (checked > 10) {
                        return;
                    }

                    if (thrusters[j].channeled + 1 > thrusters[j].autoCapacity) {
                        checked++;
                        continue;
                    }
                    if (typeof move.assignedThrust[thrusters[j].id] == "undefined") {
                        move.assignedThrust[thrusters[j].id] = 1;
                        thrusters[j].channeled++;
                        toDo--;
                    } else {
                        move.assignedThrust[thrusters[j].id]!++; // a thruster's slot (legacy ++ on it, null -> 1)
                        thrusters[j].channeled++;
                        toDo--;
                    }

                    if (--budget <= 0) return;

                    if (toDo < 1) {
                        break;
                    }
                }
            }
        }
    },

    revertAutoThrust: function revertAutoThrust(ship: Ship) {
        if (ship.flight) {
            return;
        }

        let move = getLastMove(ship);
        let assignArray = move.assignedThrust;

        assignArray.forEach(function (amount: number | null, id: number) {
            if (amount === undefined) {
                return;
            }

            let system = getSystemArray(ship).find(function (system: ShipSystem) { return system.id === id })

            if (!system) {
                throw new Error("Thruster not found")
            }

            system.channeled -= amount as number; // TYPE-ODDITY: a null slot subtracts 0
        })

        move.assignedThrust = []
    },

    /*calculate thrust required for turning*/
    calculateRequiredThrust: function calculateRequiredThrust(ship: Ship, right?: boolean) {
        let requiredThrust: ThrustArray = Array(null, null, null, null, null);

        let speed = window.shipManager.movement.getSpeed(ship);
        let baseTurnCost = window.shipManager.movement.getTurnCost(ship);
        if (ship.submarine && window.shipManager.movement.isGoingBackwards(ship)) baseTurnCost = baseTurnCost * 1.33; //Subs have a weird rule about turning backwards.
        let turncost = Math.ceil(speed * baseTurnCost);
        //An Expert Warrior's charge snap turn (OFFICERS_PLAN.md Stage 28) - canTurn's cost, the same way
        if (speed !== 0 && window.shipManager.movement.isChargeSnap(ship)) turncost = window.shipManager.movement.chargeSnapCost(ship, Math.max(1, turncost));
        //LCV Rails: each docked LCV adds +1 thrust to this turn's cost (flat, on top
        //of the maneuver cost). Flights never carry LCV rails, so 0 for them.
        let lcvSurcharge = window.shipManager.movement.getDockedLcvTurnSurcharge(ship);
        turncost += lcvSurcharge;

        let side, sideindex, rear, rearindex, any;

        if (ship.flight) {
            if (turncost == 0) turncost = 1;
            requiredThrust[0] = turncost;
            return requiredThrust;
        }

        if (speed === 0) { //at speed 0 - cost is 1 thrust, and can be channeled through literally any thruster
            return Array(1 + lcvSurcharge, 0, 0, 0, 0);
        }

        if (ship.mindrider) {//Aug 2024 - Mindrider's have special thurster allocation rules
            side = turncost;
            rear = 0;
            any = 0;
        } else {
            side = Math.floor(turncost / 2);
            rear = Math.floor(turncost / 2);
            any = turncost % 2;
        }

        requiredThrust[0] = any;

        let reqThrusterName = "main";
        let requiredThruster = window.shipManager.movement.thrusterDirectionRequired(ship, reqThrusterName, false, true);
        requiredThrust[requiredThruster] = rear;
        reqThrusterName = "stbd";
        if (right) { //turn to Stbd requres Port thruster
            reqThrusterName = "port";
        }
        requiredThruster = window.shipManager.movement.thrusterDirectionRequired(ship, reqThrusterName, false, true);
        requiredThrust[requiredThruster] = side;

        return requiredThrust;
    }, //endof function calculateRequiredThrust


    calculateAssignedThrust: function calculateAssignedThrust(ship: Ship, movement: MovementEntry, overthrustCheck: boolean = false) {//fix attempt: third parameter: is it overthrust check? (else: this is thrust assignment check)
        let assignedarray: Any[] = Array(null, null, null, null, null); // slots null or number: legacy arithmetic counts null as 0
        for (let i in movement.assignedThrust) {
            if (!getSystemAt(ship, i)) continue;
            let system = getSystemAt(ship, i);

            let mod = 1;
            let crits = window.shipManager.criticals.hasCritical(system, "HalfEfficiency");
            if (crits > 0) {
                mod = 1 / (crits + 1);
            }

            let sub = 0;
            if (window.shipManager.criticals.hasCritical(system, "FirstThrustIgnored")) {
                if (overthrustCheck) { //another fix attempt! - call when checking for overthrust
                    if (window.shipManager.movement.getAmountChanneledReal(ship, system, false) == movement.assignedThrust[i]) sub = 1; //when it's entire channeled thrust - otherwise it's not first maneuver using this thruster this turn!
                } else { //original call - working correctly when assigning thrust
                    if (window.shipManager.movement.getAmountChanneledReal(ship, system, true) === 0) sub = 1; //original call - if this is the first point being assigned
                }
                //ok, reason of first fix failure is that the function is called both when assigning thrust (where above call is correct), and later when calculating delay (...when it is incorrect...)
                //now attempting to fix this by third parameter...
            }

            assignedarray[getSystemAt(ship, i).direction] += Math.ceil(getThrust(movement.assignedThrust, i) * mod) - sub;
            if (assignedarray[getSystemAt(ship, i).direction] < 0) assignedarray[getSystemAt(ship, i).direction] = 0;
        }
        return assignedarray;
    },

    /*called when point of thrust is assigned... but also when calculationg how much overthrust was spent*/
    calculateThrustStillReq: function calculateThrustStillReq(ship: Ship, movement: MovementEntry, overthrustCheck: boolean = false) { //fix attempt: third parameter: is it overthrust check? (else: this is thrust assignment check)
        let assignedarray: Any[] = window.shipManager.movement.calculateAssignedThrust(ship, movement, overthrustCheck);
        let requiredThrust: Any[] = movement.requiredThrust; // slots null or number, as assignedarray
        let stillReq = requiredThrust.slice();
        let any = 0;

        for (let i in requiredThrust) {
            let req = requiredThrust[i]; //If null set to 0, to pick up where only 1 thrust reqd anywhere, and already assigned to a thruster
            let ass = assignedarray[i];

            if (req == null && ass == null) { //On rare occassions ass can have a value where req is null, preventing it from being added to any.
                stillReq[i] = null;
                continue;
            }

            if (ass > req) {
                stillReq[i] = 0;
                any += ass - req;
            } else {
                stillReq[i] -= ass;
            }
        }

        stillReq[0] -= any;

        if (movement.type == "pivotright" || movement.type == "pivotleft") {
            let portDirection = window.shipManager.movement.thrusterDirectionRequired(ship, "port");
            let stbdDirection = window.shipManager.movement.thrusterDirectionRequired(ship, "stbd");
            let mainDirection = window.shipManager.movement.thrusterDirectionRequired(ship, "main");
            let retroDirection = window.shipManager.movement.thrusterDirectionRequired(ship, "retro");



            if (movement.type == "pivotright") { //clockwise
                if (assignedarray[retroDirection] > 0 || assignedarray[portDirection] > 0) {
                    stillReq[mainDirection] = null;
                    stillReq[stbdDirection] = null;
                } else if (assignedarray[mainDirection] > 0 || assignedarray[stbdDirection] > 0) {
                    stillReq[retroDirection] = null;
                    stillReq[portDirection] = null;
                }
            } else { //counterclockwise
                if (assignedarray[retroDirection] > 0 || assignedarray[stbdDirection] > 0) {
                    stillReq[mainDirection] = null;
                    stillReq[portDirection] = null;
                } else if (assignedarray[mainDirection] > 0 || assignedarray[portDirection] > 0) {
                    stillReq[retroDirection] = null;
                    stillReq[stbdDirection] = null;
                }
            }
        }

        return stillReq;
    }, //endof function calculateThrustStillReq


    /* ts-client-fixes: `memo` (move index -> answer, one per top-level call) stops the exponential recursion. Every speed change
       on the way down asked for the delay one move earlier, and each of those asked again for every speed change below it, so
       the work doubled per speed change (a long move list froze the page). Within one call nothing the answer depends on
       changes, so the memoised answer is the one the recursion would have computed. */
    calculateTurndelayAtMove: function calculateTurndelayAtMove(ship: Ship, setMoveNo: number, memo?: Map<number, number>) { //array of moves, ID of move for which delay should be counted
        if (!(memo instanceof Map)) memo = new Map(); // only the recursion passes one; anything else a caller adds is ignored, as legacy ignored it
        let known = memo.get(setMoveNo);
        if (known !== undefined) return known;
        let didTurn = false;
        let turndelay = 0;
        if (setMoveNo >= 0) {
            turndelay = Math.ceil(ship.movement[setMoveNo]!.speed * window.shipManager.movement.getTurnDelayCost(ship)); //delay at current speed - at least as many moves are required for turn delay to be satisfied
            turndelay = window.shipManager.movement.getQuartermasterTurnDelay(ship, turndelay); //Stage 30: an Expert Quartermaster's +10%, first
            //ELITE / POOR CREW: the flat crew modifier moves the REQUIRED delay, before the
            //moves already made (and the overthrust credited as moves, below) are subtracted
            //from it. Ahead of the LCV surcharge so an Elite Crew can never eat a docked LCV's
            //penalty instead of the ship's own delay. See applyCrewTurnDelay.
            turndelay = window.shipManager.movement.applyCrewTurnDelay(ship, turndelay);
            //LCV Rails: each docked LCV adds +1 to the required turn delay (only
            //meaningful when a turn was actually made — gated by didTurn below).
            turndelay += window.shipManager.movement.getDockedLcvTurnSurcharge(ship);
        } else {//before unit started to move there was no delay for certain
            turndelay = 0;
        }
        let movesDone = 0;
        let moveNo: number = setMoveNo; //number of last move to be checked
        while (moveNo >= 0) {
            let movement = ship.movement[moveNo]!; // walks down from the caller's move index
            if ((movement.type == "move" || movement.type == "slipright" || movement.type == "slipleft")) movesDone++;
            if (movement.type == "speedchange") {//speed change - check if delay was satisfied at that point (which means a single move back)!
                let turndelayThen = window.shipManager.movement.calculateTurndelayAtMove(ship, moveNo - 1, memo);
                if (turndelayThen == 0) { //if then was 0, it can't be more now as there were no turns between!
                    turndelay = 0;
                    break;
                }//if it was not 0, then that speed change was irrelevant, go on counting
            }
            if (movement.speed == 0) {//if at any point speed is actually 0 - then delay is 0 as well and that's the answer
                turndelay = 0;
                break;//while
            }
            if (window.shipManager.movement.isTurn(movement)) { //this is last turn - no point looking any further!
                didTurn = true;
                //when multiple turns are done one after another, it's a snap turn by agile ship (or speed 0 when it doesn't matter)
                //- one shared delay, shortened by extra thrust paid on ANY turn of the sequence
                movesDone += window.shipManager.movement.calculateTurnSequenceExtraThrust(ship, moveNo); //calculate turn shortening as moves done
                break;//while
            }
            if (movesDone >= turndelay) { //at this point turn delay is satisfied, no need to look further!
                break;//while
            }
            moveNo--;
        }
        if (!didTurn) {//did not turn - which means there is no delay!
            turndelay = 0;
        } else {
            turndelay = turndelay - movesDone;//required delay minus satisfied delay
        }
        turndelay = Math.max(0, turndelay);//cannot be <0		
        memo.set(setMoveNo, turndelay);
        return turndelay;
    }, //endof calculateTurndelayAtMove


    calculateCurrentTurndelay: function calculateCurrentTurndelay(ship: Ship): number {
        /* Marcin Sawicki, December 2019: this is having trouble when delay is reduced to 0 (by exactly satisfying or by slowing down to 0), and then acceleration happens
        var turndelay = Math.ceil(getLastMove(ship).speed * shipManager.movement.getTurnDelayCost(ship));
        var last = null;
        var didTurn = false;
        if (gamedata.turn == 1) {
            turndelay = 0;
        }
        for (var i in ship.movement) {
            var movement = ship.movement[i];
            if (movement.commit == false) continue;
            if ((movement.type == "move" || movement.type == "slipright" || movement.type == "slipleft") && turndelay > 0) turndelay--;
            if (shipManager.movement.isTurn(movement)) {
                didTurn = true;
                if (!ship.agile || !last || !shipManager.movement.isTurn(last)) {
                    // calculate the turndelay using the NEW speed, iso of the one
                    // in this old movement.
                    turndelay = shipManager.movement.calculateTurndelay(ship, movement, getLastMove(ship).speed);
                }
            }
            last = movement;
        }
        if (turndelay < 0) turndelay = 0;
        if (turndelay > 0 && shipManager.movement.getTurnDelayCost(ship) > 1) {
            if (!didTurn) {
                turndelay = 0;
            }
        }
        return turndelay;
        */
        /*Marcin Sawicki, December 2019: new version, calculating backwards from current status*/
        let turndelay = window.shipManager.movement.calculateTurndelayAtMove(ship, ship.movement.length - 1);
        return turndelay;
    }, //endof calculateCurrentTurndelay


    calculateTurndelay: function calculateTurndelay(ship: Ship, movement: MovementEntry, speed: number) {
        // speed as a seperate parameter needed to allow for calculation with new speed.
        if (speed == 0) return 0;
        if (window.shipManager.movement.getTurnDelayCost(ship) == 0) return 0;
        let turndelay = Math.ceil(speed * window.shipManager.movement.getTurnDelayCost(ship));
        if (ship.flight) return turndelay; //Marcin Sawicki: fighters are NOT exception to delay rules! But so far fighters cannot overthrust...
        turndelay = window.shipManager.movement.getQuartermasterTurnDelay(ship, turndelay); //Stage 30: before the overthrust below
        //agile snap turn: shortening already paid on earlier turns of the same sequence counts here too
        let moveNo: number = ship.movement.lastIndexOf(movement);
        if (moveNo >= 0 && window.shipManager.movement.isTurn(movement)) {
            turndelay -= window.shipManager.movement.calculateTurnSequenceExtraThrust(ship, moveNo);
        } else {
            turndelay -= window.shipManager.movement.calculateExtraThrustSpent(ship, movement);
        }
        if (turndelay < 0) turndelay = 0; //Marcin Sawicki: just in case, no negative values
        //ELITE / POOR CREW: applied after the overthrust reduction and its zero-clamp, so
        //"reduced by 1 to a minimum of 1" is measured against the delay this turn actually
        //incurred - and so an already-zeroed delay is not resurrected as 1. See
        //applyCrewTurnDelay for why the two directions are not symmetrical.
        turndelay = window.shipManager.movement.applyCrewTurnDelay(ship, turndelay);
        //LCV Rails: each docked LCV adds +1 to the turn delay (flat, on top of the
        //base delay — the ship's turndelaycost rate is unchanged). Applied after the
        //overthrust reduction + zero-clamp so it always extends the delay.
        turndelay += window.shipManager.movement.getDockedLcvTurnSurcharge(ship);
        return turndelay;
    },

    calculateExtraThrustSpent: function calculateExtraThrustSpent(ship: Ship, movement: MovementEntry) {
        let reg = window.shipManager.movement.calculateThrustStillReq(ship, movement, true); //third parameter: calculating overthrusting
        let extra = 0 - reg[0];
        if (extra < 0) extra = 0;
        return extra;
    },

    //Extra thrust spent over a run of consecutive turns ending at moveNo (an agile ship's snap turn
    //shares ONE turn delay, and turn shortening may be paid on any of its steps).
    calculateTurnSequenceExtraThrust: function calculateTurnSequenceExtraThrust(ship: Ship, moveNo: number) {
        let extra = 0;
        while (moveNo >= 0 && window.shipManager.movement.isTurn(ship.movement[moveNo] as MovementEntry)) { // callers pass a row index
            extra += window.shipManager.movement.calculateExtraThrustSpent(ship, ship.movement[moveNo] as MovementEntry);
            moveNo--;
        }
        return extra;
    },

    isTurn: function isTurn(movement: MovementEntry) {
        if (!movement) console.trace();
        return movement.type == "turnright" || movement.type == "turnleft";
    },



    /*return thruster direction required from text input - for readability*/
    directionNoFromName: function directionNoFromName(direction: string | number) {
        let thrusterDirectionNo = 0;
        switch (direction) {
            case "retro":
                thrusterDirectionNo = 1;
                break;
            case "main":
                thrusterDirectionNo = 2;
                break;
            case "port":
                thrusterDirectionNo = 3;
                break;
            case "stbd":
                thrusterDirectionNo = 4;
                break;
            default: //let's assume number was used...
                thrusterDirectionNo = direction as number; // TYPE-ODDITY: any other string is returned as is
                break;
        }
        return thrusterDirectionNo;
    },


    /*returns thruster direction actually required - from thruster direction ship in default alignment would need
      eg. if requirement is '2' (main), it should return:
      - normal alignment: 2
      - reverse: 1
      - side: 1 or 2 usually, 3 or 4 Gravitic
      - ...add roll on top of that!
      
      DIRECTION may be text ("port","stbd","main","retro")
    */
    thrusterDirectionRequired: function thrusterDirectionRequired(ship: Ship, direction: string | number, accel: boolean = false, isTurnOrSlip: boolean = false) {
        let orientationRequired = window.shipManager.movement.directionNoFromName(direction);

        if (orientationRequired > 2 && window.shipManager.movement.isRolled(ship)) { //rolled reverses side requirements
            if (orientationRequired == 3) {
                orientationRequired = 4;
            } else {
                orientationRequired = 3;
            }
        }
        /*here is a difference - for gravitic ship out of alignment reversing requirements will not fit with thruster change! so it needs to be done separately for gravitic ship...*/
        if (!ship.gravitic) { ///non-gravitic - reverse requiremets if going backwards
            if (window.shipManager.movement.isGoingBackwards(ship)) {
                switch (orientationRequired) {
                    case 1:
                        orientationRequired = 2;
                        break;
                    case 2:
                        orientationRequired = 1;
                        break;
                    case 3:
                        orientationRequired = 4;
                        break;
                    case 4:
                        orientationRequired = 3;
                        break;
                }
            }
        } else { //ship is gravitic! reverse requirements if going backwards
            if (window.shipManager.movement.isGoingBackwards(ship) && (isTurnOrSlip || !window.shipManager.movement.isOutOfAlignment(ship))) { //moving backwards reverses all requirements
                switch (orientationRequired) {
                    case 1:
                        orientationRequired = 2;
                        break;
                    case 2:
                        orientationRequired = 1;
                        break;
                    case 3:
                        orientationRequired = 4;
                        break;
                    case 4:
                        orientationRequired = 3;
                        break;
                }
            }
        }

        //Gravitic allows further rotations if pivoted (eg. not moving exactly forward or backwards)...
        if (ship.gravitic && !isTurnOrSlip) {
            if (window.shipManager.movement.isPivotedPort(ship)) { //pivoted to Port means: Stbd is Retro, Main is Stbd, Port is Main, Retro is Port
                switch (orientationRequired) {
                    case 1:
                        orientationRequired = accel ? 4 : 3;
                        break;
                    case 2:
                        orientationRequired = accel ? 3 : 4;
                        break;
                    case 3:
                        orientationRequired = 1;
                        break;
                    case 4:
                        orientationRequired = 2;
                        break;
                }
            } else if (window.shipManager.movement.isPivotedStbd(ship)) {//pivoted to Stbd means: Stbd is Main, Main is Port, Port is Retro, Retro is Stbd
                switch (orientationRequired) {
                    case 1:
                        orientationRequired = accel ? 3 : 4;
                        break;
                    case 2:
                        orientationRequired = accel ? 4 : 3;
                        break;
                    case 3:
                        orientationRequired = 2;
                        break;
                    case 4:
                        orientationRequired = 1;
                        break;
                }
            }
        }

        return orientationRequired;
    }, //endof thrusterDirectionRequired


    /*basically goes neither ahead nor backwards*/
    isOutOfAlignment: function isOutOfAlignment(ship: Ship) {
        let heading = window.shipManager.movement.getLastCommitedMove(ship).heading;
        let facing = window.shipManager.movement.getLastCommitedMove(ship).facing;
        if (facing == heading || window.mathlib.addToHexFacing(facing, 3) == heading || window.mathlib.addToHexFacing(facing, -3) == heading) return false; //in alignment either way
        return true;
    },


    /*is pivoted to Port == goes Stbd-forward*/
    isPivotedPort: function isPivotedPort(ship: Ship) {
        if (!window.shipManager.movement.isOutOfAlignment(ship)) return false; //ship in alignment is certainly not pivoted anywhere
        let heading = window.shipManager.movement.getLastCommitedMove(ship).heading;
        let facing = window.shipManager.movement.getLastCommitedMove(ship).facing;
        if (window.mathlib.addToHexFacing(facing, 1) == heading || window.mathlib.addToHexFacing(facing, 2) == heading) return true;
        return false;
    },

    /*is pivoted to Stbd == goes Port-forward*/
    isPivotedStbd: function isPivotedStbd(ship: Ship) {
        if (!window.shipManager.movement.isOutOfAlignment(ship)) return false; //ship in alignment is certainly not pivoted anywhere
        if (window.shipManager.movement.isPivotedPort(ship)) return false; //ship pivoted to Port is not pivoted to Starboard
        return true;
    },

    getAttachedFacingOffset: function getAttachedFacingOffset(location: number) {
        let locOffset = 0;
        if (location == 1) locOffset = 3; // Forward section, pod faces Aft
        else if (location == 2) locOffset = 0; // Aft section, pod faces Forward
        else if (location == 3 || location == 32) locOffset = 1; // Port, pod faces Starboard-Forward
        else if (location == 31) locOffset = 2; // Port-Forward, pod faces Starboard-Aft
        else if (location == 4 || location == 42) locOffset = 5; // Starboard, pod faces Port-Forward
        else if (location == 41) locOffset = 4; // Starboard-Forward, pod faces Port-Aft
        return locOffset;
    },




};
}
