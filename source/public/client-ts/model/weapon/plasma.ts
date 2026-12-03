// Port of client/model/weapon/plasma.js (plasma weapons, incl. the Hyperplasma Cutter self-intercept dialog; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
import type { FireOrder, IncomingBallistic } from '../../types/entries';
import { items, valuesOf } from '../accessors';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createPlasmaClasses(target: Window) {

    // Legacy top-level vars: globals that the code reads and reassigns through the global object.
    target.hpcSelfInterceptQueue  = [];
    target.hpcSelfInterceptTimer  = null;
    /** One queued click of a cutter in the Firing phase (window.hpcSelfInterceptQueue): the ship and the cutter. */
    interface HpcSelfInterceptEntry {
        ship: Ship;
        weapon: HyperplasmaCutter;
    }
    // Moved here from between HyperplasmaCutter's methods (classes batch 7): hoisted in legacy.
    function openHpcSelfInterceptDialog() {
        window.hpcSelfInterceptTimer = null;
        let queued = window.hpcSelfInterceptQueue;
        window.hpcSelfInterceptQueue = [];
        if (queued.length === 0) return;

        //A single click queues only the cutter clicked; a right-click queues every cutter of the ship, and then the
        //lowest id leads. Either way it is ONE ship - the selected one - and its one pool is what the dialog offers;
        //the shots go on that ship's first queued cutter.
        queued.sort(function (a: HpcSelfInterceptEntry, b: HpcSelfInterceptEntry) { return parseInt(a.weapon.id, 10) - parseInt(b.weapon.id, 10); });
        let entry: HpcSelfInterceptEntry = queued[0]; // length checked above
        let poolDice = entry.weapon.getShipPoolRemaining();

        if (poolDice <= 0) {
            confirm.error("No dice remaining for defensive fire.");
            return;
        }

        confirm.hyperplasmaIntercept(entry.ship.name, poolDice, function (blocks: Array<number | string>) {
            entry.weapon.addSelfInterceptOrders(entry.ship, blocks);
        });
    }

    class Plasma extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Plasma, ['constructor']);

    class PlasmaAccelerator extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaAccelerator, ['constructor']);

    class MagGun extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MagGun, ['constructor']);

    class HeavyPlasma extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyPlasma, ['constructor']);

    class MediumPlasma extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MediumPlasma, ['constructor']);

    class LightPlasma extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightPlasma, ['constructor']);

    class PlasmaStream extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaStream, ['constructor']);

    class PlasmaTorch extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaTorch, ['constructor']);

    class PairedPlasmaBlaster extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PairedPlasmaBlaster, ['constructor']);

    class PlasmaGun extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaGun, ['constructor']);

    class RogolonLtPlasmaGun extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(RogolonLtPlasmaGun, ['constructor']);

    class RogolonLtPlasmaCannon extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(RogolonLtPlasmaCannon, ['constructor']);

    class LightPlasmaAccelerator extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightPlasmaAccelerator, ['constructor']);

    class HeavyPlasmaBolter extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyPlasmaBolter, ['constructor']);

    class MediumPlasmaBolter extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MediumPlasmaBolter, ['constructor']);

    class LightPlasmaBolter extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightPlasmaBolter, ['constructor']);

    class LightPlasmaBolterFighter extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightPlasmaBolterFighter, ['constructor']);

    class DualPlasmaCannon extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DualPlasmaCannon, ['constructor']);

    class MegaPlasma extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MegaPlasma, ['constructor']);

    class PlasmaProjector extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaProjector, ['constructor']);

    class PlasmaBlast extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaBlast, ['constructor']);

    class Fuser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Fuser, ['constructor']);

    class RangedFuser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(RangedFuser, ['constructor']);

    class DualPlasmaStream extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DualPlasmaStream, ['constructor']);


    class PakmaraPlasmaWeb extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            if(this.firingMode == 2){
                const rangeCrit = window.shipManager.criticals.countCriticalOnTurn(this, "ReducedRangeValue", window.gamedata.turn);
                //"decrease range by 2" (the critical's own description): 3 -> 1, or 4 -> 2 with an Expert Plasma Scientist aboard -
                //his +1 holds "even if suffering from a critical hit" (OFFICERS_PLAN.md Stage 12), and his range reaches every viewer
                if(rangeCrit > 0) this.range = Math.max(1, ((this.rangeArray && this.rangeArray[2]) || 3) - 2);
                this.data['Range'] = this.range;   
            }    
        	return this;
        }

        override hasMaxBoost(): boolean | number {
        	return this.maxBoostLevel as number; // TYPE-ODDITY: null in a blueprint without a boost cap
        }
    }
    legacyPrototype(PakmaraPlasmaWeb, ['constructor', 'initializationUpdate', 'hasMaxBoost']);

    // GTS_Triad

    /* =============================================================================
     * HyperplasmaCutter
     *
     * A ship may carry 2 or 3 of these weapons. Each has a pool of up to 10d10
     * (reduced by DiceLost criticals). The pools are ship-wide: dice from any
     * cutter may be freely allocated to any target in arc, or held for defensive
     * intercept. Arc is checked per-cutter so a 2-cutter ship with non-overlapping
     * arcs only sees the dice from the cutter(s) that can reach the target.
     *
     * NORMAL MODE  (1) — player clicks a target, enters how many dice to spend.
     *                    JS distributes across eligible cutters (lowest-ID first).
     *                    PHP Pass 1 captures the dice counts.
     *
     * SUSTAINED MODE (2) — all cutters, all dice, one target. Routes through
     *                      declareSustainedShot on the first turn.
     *                      On continuation turns the primary cutter fires via
     *                      continueSustainedShot — no dialog, auto-commits all dice.
     *                      isSustainedPrimary uses sustainedTarget as primary gate
     *                      so it remains reliable between polls when overloadshots
     *                      may temporarily read as 0.
     *                      Subordinate cutters are stowed so UI shows them grayed out.
     *
     * DEFENSIVE    — each die is -5% against one incoming shot
     *                (TRIAD_ADVANCED_FEATURES_PLAN.md §2). Two ways to spend dice:
     *                - Commit to interception (doMultipleSelfIntercept): one row
     *                  per intercept shot, each its own dice from the cutters'
     *                  shared pool, each shot a BLOCK the automation puts on one
     *                  incoming shot (9 dice = one -45% or three -15%);
     *                - manual interception: select the cutter in the Firing phase
     *                  and click an incoming shot's hit chance - one die per click,
     *                  however many cutters are selected.
     *                Blocked entirely when sustained is active.
     * =========================================================================== */


    class HyperplasmaCutter extends target.Weapon {
        declare fireOrders: Any; // TYPE-ODDITY: holds hand-built order literals (selfIntercept/intercept), not full FireOrders
        declare maxDice?: number; // read with an undefined check (default 10)
        declare outputDisplay: string | number;
        declare handlingInput?: boolean;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        /* --------------------------------------------------------------------------
         * Sustained-mode helpers
         * sustainedTarget is the most reliable indicator — it persists across polls
         * whereas overloadshots can temporarily read as 0 between server responses.
         * isSustainedPrimary also sets autoHit=true so calculateHitChange returns
         * 100% whenever this cutter is identified as the primary.
         * ------------------------------------------------------------------------ */

        isSustainedPrimary() {
            if (this.sustainedTarget && Object.keys(this.sustainedTarget).length > 0) {
                this.autoHit = true;
                return true;
            }
            this.autoHit = false;
            return false;
        }

        isSustainedThisTurn() {
            if (this.isSustainedPrimary()) return true;
            if (this.overloadshots > 0) return true;

            if (this.ship) {
                for (const sys of valuesOf(this.ship.systems)) {
                    if (!(sys instanceof HyperplasmaCutter) || sys.destroyed) continue;
                    if (sys === this) continue;
                    if (sys.sustainedTarget && Object.keys(sys.sustainedTarget).length > 0) return true;
                    if (sys.overloadshots > 0) return true;
                    for (let j = 0; j < sys.fireOrders.length; j++) {
                        let fo = sys.fireOrders[j];
                        if (fo.notes && fo.notes.indexOf('HPC-Sustained') >= 0 &&
                            (typeof window.gamedata === 'undefined' || fo.turn == window.gamedata.turn)) return true;
                    }
                }
            }
            return false;
        }

        /* --------------------------------------------------------------------------
         * Pool helpers
         * ------------------------------------------------------------------------ */

        getEligibleCutters(shooter: Ship, target: Ship | null): Any { // HyperplasmaCutters (its callers index it unguarded in counted loops); target null: every intact cutter
            let cutters = [];
            for (const sys of valuesOf(shooter.systems)) {
                if (!(sys instanceof HyperplasmaCutter)) continue;
                if (sys.destroyed) continue;
                if (target && !legacyBareGlobal('weaponManager').isOnWeaponArc(shooter, target, sys)) continue;
                cutters.push(sys);
            }
            cutters.sort(function (a, b) { return parseInt(a.id, 10) - parseInt(b.id, 10); });
            return cutters;
        }

        //A manual 'intercept' order carries its own die in ->shots (one per click), so it is spent from
        //the pool exactly like an offensive shot or a defensive block.
        override getRemainingDice() {
            let max  = (this.maxDice !== undefined) ? this.maxDice : 10;
            let used = 0;
            let currentTurn = (typeof window.gamedata !== 'undefined') ? window.gamedata.turn : -1;
            for (let i = 0; i < this.fireOrders.length; i++) {
                let fo = this.fireOrders[i];
                if ((fo.type === 'normal' || fo.type === 'selfIntercept' || fo.type === 'intercept') &&
                    (currentTurn === -1 || fo.turn == currentTurn)) {
                    used += fo.shots || 0;
                }
            }
            return Math.max(0, max - used);
        }

        //The cutters sharing this one's pool: every intact cutter on the ship (itself at least).
        getPoolCutters() {
            let cutters = this.ship ? this.getEligibleCutters(this.ship, null) : [];
            return cutters.length > 0 ? cutters : [this];
        }

        /* ⭐ THE SHIP'S ONE POOL (user, 2026-10-09: "the shots from the 3 Cutters ... should share their pool of
           dice, even for intercept"). Every cutter's dice, less what has actually been spent this turn by ANY of
           them - offence, defensive blocks and manual intercepts alike.
           Counted EXACTLY, never by summing getRemainingDice: an offensive primary order carries the WHOLE shot's
           dice while each contributing sibling also carries an 'HPC-subordinate' copy of its share (skipped here),
           and a defensive block may hold more dice than its own cutter has - which the per-cutter clamp in
           getRemainingDice cannot see. Mirrored server-side by hyperplasmaCutter::getDefensiveDiceSequence. */
        getShipPoolRemaining() {
            let cutters = this.getPoolCutters();
            let max = 0;
            let used = 0;
            for (let c = 0; c < cutters.length; c++) {
                let cutter = cutters[c];
                max += (cutter.maxDice !== undefined && cutter.maxDice !== null) ? cutter.maxDice : 10;
                for (let i = 0; i < cutter.fireOrders.length; i++) {
                    let fo = cutter.fireOrders[i];
                    if (fo.turn != window.gamedata.turn) continue;
                    if (fo.type !== 'normal' && fo.type !== 'selfIntercept' && fo.type !== 'intercept') continue;
                    if (fo.type === 'normal' && fo.notes && fo.notes.indexOf('HPC-subordinate') >= 0) continue;
                    used += fo.shots || 0;
                }
            }
            return Math.max(0, max - used);
        }

        //Dice the SHIP has put on defence this turn - every cutter's blocks and manual orders together.
        getDefensiveDice() {
            let cutters = this.getPoolCutters();
            let dice = 0;
            for (let c = 0; c < cutters.length; c++) {
                for (let i = 0; i < cutters[c].fireOrders.length; i++) {
                    let fo = cutters[c].fireOrders[i];
                    if (fo.turn != window.gamedata.turn) continue;
                    if (fo.type === 'selfIntercept' || fo.type === 'intercept') dice += fo.shots || 0;
                }
            }
            return dice;
        }

        //Dice the cutters that can reach `target` may still fire - never more than the ship's pool has left (a
        //defensive block bigger than its own cutter leaves the per-cutter counts overstating it).
        getShipRemainingDice(shooter: Ship, target: Ship) {
            let eligible = this.getEligibleCutters(shooter, target);
            let total = 0;
            for (let i = 0; i < eligible.length; i++) total += eligible[i].getRemainingDice();
            return Math.min(total, this.getShipPoolRemaining());
        }

        /* --------------------------------------------------------------------------
         * initializationUpdate
         * ------------------------------------------------------------------------ */
        override initializationUpdate() {
            this.defaultShots = 0;
            if (this.maxDice === undefined || this.maxDice === null) this.maxDice = 10;

            let sustained     = this.isSustainedThisTurn();
            let isPrimary     = this.isSustainedPrimary(); // also sets this.autoHit
            let isSubordinate = sustained && !isPrimary;

            // Subordinate cutters are stowed so the UI shows them as grayed out.
            this.stowed = isSubordinate;

            // System data window
            if (isPrimary) {
                let targetId = Object.keys(this.sustainedTarget)[0];
                let tgt      = window.gamedata.getShip(targetId);
                this.data["Current Target"] = tgt ? tgt.name : "Ship #" + targetId;
                this.data["Status"] = "Sustained — Primary" + (this.overloadshots > 0 ? " (S" + this.overloadshots + ")" : "");
            } else if (isSubordinate) {
                this.data["Status"] = "Sustained — Subordinate (unavailable)";
                delete this.data["Current Target"];
            } else if (sustained) {
                this.data["Status"] = "Sustained (Pending)";
                delete this.data["Current Target"];
            } else {
                delete this.data["Status"];
                delete this.data["Current Target"];
            }

            //Both figures are the SHIP's - its cutters share one pool (see getShipPoolRemaining).
            delete this.data["Dice Remaining"];
            let poolLeft = this.getShipPoolRemaining();
            if (!sustained && window.gamedata.gamephase == 3 && poolLeft > 0 || this.fireOrders.length > 0) {
                this.data["Ship Dice Remaining"] = poolLeft;
            } else {
                delete this.data["Ship Dice Remaining"];
            }

            let defensiveDice = (window.gamedata.gamephase == 3) ? this.getDefensiveDice() : 0;
            if (defensiveDice > 0) {
                this.data["Ship Defensive Dice"] = defensiveDice;
            } else {
                delete this.data["Ship Defensive Dice"];
            }

            if (this.overloadshots > 0) {
                this.outputDisplay = "S" + this.overloadshots;
            } else {
                this.outputDisplay = "1/1";
            }

            return this;
        }

        /* --------------------------------------------------------------------------
         * Firing — Normal mode (1) and Sustained continuation
         * ------------------------------------------------------------------------ */
        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {
            if (this.handlingInput) { this.handlingInput = false; return []; }

            // Continuation turn — primary cutter auto-commits sustained shot
            if (this.isSustainedPrimary()) {
                this.continueSustainedShot(shooter, target);
                return [];
            }

            // Block subordinate cutters during sustained sequence
            if (this.isSustainedThisTurn()) {
                confirm.warning("This cutter is committed to sustained mode and cannot fire independently. Use the primary cutter to continue or end the sustained shot.");
                return [];
            }

            // Block if a sustained shot is already committed this turn
            for (const sys of valuesOf(shooter.systems)) {
                if (!(sys instanceof HyperplasmaCutter) || sys.destroyed) continue;
                for (const fo of items(sys.fireOrders)) {
                    if (fo.turn == window.gamedata.turn && fo.notes && fo.notes.indexOf('HPC-Sustained') >= 0) {
                        confirm.warning("A sustained shot is already committed. No further fire orders can be declared this turn.");
                        return [];
                    }
                }
            }

            // Sustained mode (first turn) routes to declareSustainedShot
            if (this.firingMode == 2) {
                this.declareSustainedShot(shooter, target);
                return [];
            }

            // Normal mode — allocate dice
            let eligible = this.getEligibleCutters(shooter, target);
            if (eligible.length === 0) return [];

            for (let i = 0; i < eligible.length; i++) {
                if (eligible[i] !== this) eligible[i].handlingInput = true;
            }

            let totalDice = this.getShipRemainingDice(shooter, target);
            if (totalDice <= 0) {
                confirm.error("No dice remaining for this target.");
                return [];
            }

            let chance = window.weaponManager.calculateHitChange(shooter, target, this, -1).hitChance;
            if (chance < 1) return [];

            confirm.askForMultipleValues(
                "Allocate d10s to this target (" + totalDice + " remaining in arc)",
                [{
                    id:    'dice',
                    label: 'Dice to allocate',
                    max:   totalDice,
                    min:   1,
                    value: totalDice
                }],
                function (results: Record<string, number>) {
                    let dice = parseInt(results['dice'] as number, 10); // the one row's id
                    if (isNaN(dice) || dice < 1) return;
                    dice = Math.min(dice, totalDice);

                    let remaining    = dice;
                    let firedWeapons = [];

                    for (let i = 0; i < eligible.length; i++) {
                        let cutter     = eligible[i];
                        let cutterDice = Math.min(cutter.getRemainingDice(), remaining);
                        if (cutterDice <= 0) continue;

                        let isPrimary = (firedWeapons.length === 0);
                        let fireid    = shooter.id + "_" + cutter.id + "_" + (cutter.fireOrders.length + 1);
                        let fire = {
                            id:          fireid,
                            type:        'normal',
                            shooterid:   shooter.id,
                            targetid:    target.id,
                            weaponid:    cutter.id,
                            calledid:    -1,
                            turn:        window.gamedata.turn,
                            firingMode:  cutter.firingMode,
                            shots:       isPrimary ? dice : cutterDice,
                            x:           "null",
                            y:           "null",
                            damageclass: isPrimary ? 'Sweeping' : 'HPC-subordinate',
                            chance:      chance,
                            hitmod:      0,
                            notes:       isPrimary ? '' : 'HPC-subordinate',
                            addToDB:     true
                        };

                        cutter.fireOrders.push(fire);
                        remaining -= cutterDice;
                        firedWeapons.push(cutter);

                        legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: shooter, system: cutter });
                        if (cutter.checkFinished()) legacyBareGlobal('weaponManager').unSelectWeapon(shooter, cutter);
                        if (remaining <= 0) break;
                    }

                    if (firedWeapons.length > 0) {
                        legacyBareGlobal('webglScene').customEvent('ShipTargeted', {
                            shooter: shooter,
                            target:  target,
                            weapons: [firedWeapons[0]]
                        });
                    }
                },
                { cssClass: 'hpcConfirm' } //the cutter's green - the default purple is the Molecular Slicer's
            );

            return [];
        }

        /* --------------------------------------------------------------------------
         * Sustained mode — first turn
         * ------------------------------------------------------------------------ */
        declareSustainedShot(shooter: Ship, target: Ship) {
            let all: Any[] = []; // HyperplasmaCutters (their class fields)
            for (const sys of valuesOf(shooter.systems)) {
                if (sys instanceof HyperplasmaCutter && !sys.destroyed) all.push(sys);
            }

            let primary = all[0];
            for (let i = 1; i < all.length; i++) {
                if (parseInt(all[i].id, 10) < parseInt(primary.id, 10)) primary = all[i];
            }

            if (primary.overloadturns > 0 && primary.overloadshots <= 0) {
                confirm.warning("The Hyperplasma Cutter array is cooling down and cannot fire this turn.");
                return;
            }

            let poolSize = 0;
            for (let i = 0; i < all.length; i++) poolSize += all[i].getRemainingDice();

            let calledid = -1;
            let chance   = window.weaponManager.calculateHitChange(shooter, target, primary, calledid).hitChance;
            if (chance < 1) return;

            for (let i in all) legacyBareGlobal('weaponManager').removeFiringOrder(shooter, all[i]);

            for (let i = 0; i < all.length; i++) {
                if (all[i] !== primary) {
                    all[i].handlingInput = true;
                    legacyBareGlobal('weaponManager').unSelectWeapon(shooter, all[i]);
                }
            }

            let fireid = shooter.id + "_" + primary.id + "_" + (primary.fireOrders.length + 1);
            let fire = {
                id:         fireid,
                type:       'normal',
                shooterid:  shooter.id,
                targetid:   target.id,
                weaponid:   primary.id,
                calledid:   calledid,
                turn:       window.gamedata.turn,
                firingMode: 2,
                shots:      poolSize,
                x:          "null",
                y:          "null",
                damageclass:'Sweeping',
                chance:     chance,
                hitmod:     0,
                notes:      "HPC-Sustained",
                addToDB:    true
            };
            primary.fireOrders.push(fire);

            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: shooter, system: primary });
            legacyBareGlobal('weaponManager').unSelectWeapon(shooter, primary);
            legacyBareGlobal('webglScene').customEvent('ShipTargeted', { shooter: shooter, target: target, weapons: [primary] });
        }

        /* --------------------------------------------------------------------------
         * Sustained mode — continuation turns (N+1 and N+2)
         * No dialog — auto-commits all dice to the same target.
         * autoHit is set before calculateHitChange so the fire order list shows 100%.
         * chance is hardcoded to 100 on the fire order for the same reason.
         * ------------------------------------------------------------------------ */
        continueSustainedShot(shooter: Ship, target: Ship) {
            let sustainedTargetId = Object.keys(this.sustainedTarget)[0];
            if (String(target.id) !== String(sustainedTargetId)) {
                confirm.warning("In sustained mode you must fire at the same target as the previous turn: " +
                    (window.gamedata.getShip(sustainedTargetId) ? window.gamedata.getShip(sustainedTargetId).name : "Ship #" + sustainedTargetId));
                return;
            }

            let all: Any[] = []; // HyperplasmaCutters (their class fields)
            for (const sys of valuesOf(shooter.systems)) {
                if (sys instanceof HyperplasmaCutter && !sys.destroyed) all.push(sys);
            }
            let poolSize = 0;
            for (let i = 0; i < all.length; i++) poolSize += (all[i].maxDice || 10);

            // Set autoHit before calculateHitChange so the confirmation display shows 100%
            this.autoHit = true;

            legacyBareGlobal('weaponManager').removeFiringOrder(shooter, this);

            let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
            let fire = {
                id:         fireid,
                type:       'normal',
                shooterid:  shooter.id,
                targetid:   target.id,
                weaponid:   this.id,
                calledid:   -1,
                turn:       window.gamedata.turn,
                firingMode: 2,
                shots:      poolSize,
                x:          "null",
                y:          "null",
                damageclass:'Sweeping',
                chance:     100,
                hitmod:     0,
                notes:      "HPC-Sustained",
                addToDB:    true
            };
            this.fireOrders.push(fire);

            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: shooter, system: this });
            legacyBareGlobal('weaponManager').unSelectWeapon(shooter, this);
            legacyBareGlobal('webglScene').customEvent('ShipTargeted', { shooter: shooter, target: target, weapons: [this] });
        }

        /* --------------------------------------------------------------------------
         * Defensive — Commit to interception (TRIAD_ADVANCED_FEATURES_PLAN.md §2, §9, rulings H1/H3/H4)
         * confirm.hyperplasmaIntercept: ONE ROW PER INTERCEPT SHOT, each its own number of
         * dice - one 9-dice shot, a 5-dice shot and a 3-dice shot, or any mix the pool allows.
         * Each shot is a BLOCK worth -5% per die against ONE incoming shot, which the
         * automation picks at resolution ("9 dice could be a single 45% intercept, or three
         * 15% intercepts").
         * The rows draw on the whole ship's pool (H3: the cutters share their dice, even for
         * intercept - a Triumviron can put all 30 on defence from any one cutter). The blocks
         * go on the cutter defence was opened from, because a block is spent with ITS
         * cutter's arc. Every Triumviron cutter shares one arc; on a hull whose cutters look
         * different ways (the Fiend), open defence from the one facing the threat.
         * Blocked entirely when sustained mode is active.
         * ------------------------------------------------------------------------ */
        override checkSelfInterceptSystem() {
            if (this.isSustainedThisTurn()) return false;
            return this.getShipPoolRemaining() > 0;
        }

        override doMultipleSelfIntercept(ship: Ship) {
            if (this.isSustainedThisTurn()) {
                confirm.warning("Defensive intercept is not available while in sustained mode.");
                return;
            }

            for (let q = 0; q < window.hpcSelfInterceptQueue.length; q++) {
                if (window.hpcSelfInterceptQueue[q].weapon === this) return;
            }
            window.hpcSelfInterceptQueue.push({ ship: ship, weapon: this });

            if (window.hpcSelfInterceptTimer !== null) return;
            window.hpcSelfInterceptTimer = window.setTimeout(openHpcSelfInterceptDialog, 0);
        }

        /* One BLOCK per intercept shot, `blocks` holding each one's dice - [9, 5, 3]: a selfIntercept order marked
           'HPC-intercept' carrying its dice in ->shots, which hyperplasmaCutter::getInterceptionMod prices at dice x 5%
           against one shot. A block may hold more dice than its own cutter has - the dice come out of the SHIP's pool (H3).
           Re-checked against the pool in row order, so a stale dialog can never overspend it: a block the pool can no
           longer pay for is skipped.
           Unshifted, as defensive orders always have been on this weapon - last-first, so the ship window lists them in
           the dialog's order. That order does not decide anything: the server spends a cutter's blocks LARGEST FIRST
           (hyperplasmaCutter::getOwnDefensiveDice), each on the shot it is worth most against. */
        addSelfInterceptOrders(ship: Ship, blocks: Array<number | string>) {
            let left = this.getShipPoolRemaining();
            let accepted = [];
            for (let s = 0; s < blocks.length; s++) {
                let dice = parseInt(blocks[s], 10);
                if (isNaN(dice) || dice < 1 || dice > left) continue;
                accepted.push(dice);
                left -= dice;
            }

            for (let b = accepted.length - 1; b >= 0; b--) {
                let dicePerShot = accepted[b];
                this.fireOrders.unshift({
                    id:         ship.id + '_' + this.id + '_intercept_' + (this.fireOrders.length + 1),
                    type:       'selfIntercept',
                    shooterid:  ship.id,
                    targetid:   ship.id,
                    weaponid:   this.id,
                    calledid:   -1,
                    turn:       window.gamedata.turn,
                    firingMode: this.firingMode,
                    shots:      dicePerShot,
                    x:          'null',
                    y:          'null',
                    addToDB:    true,
                    damageclass:'plasma',
                    notes:      'HPC-intercept'
                });
            }

            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
            if (this.checkFinished()) legacyBareGlobal('weaponManager').unSelectWeapon(ship, this);
        }

        override getInterceptPoolKey(ship: Ship) {
            return 'HyperplasmaCutter_' + ship.id;
        }

        override canDeclareManualIntercept(ship: Ship) {
            if (this.intercept < 1) return false;
            if (this.isSustainedThisTurn()) return false; //sustained fire blocks defensive fire
            return this.getShipPoolRemaining() > 0;
        }

        override declareManualIntercept(ship: Ship, ball: IncomingBallistic, mode: number) {
            if (!this.canDeclareManualIntercept(ship)) return 0;

            this.fireOrders.push({
                id: ship.id + "_" + this.id + "_" + (this.fireOrders.length + 1),
                type: 'intercept',
                shooterid: ship.id,
                //An intercept order's targetid is the id of the FIRE ORDER it is stopping.
                targetid: ball.fireOrder.id,
                weaponid: this.id,
                calledid: -1,
                turn: window.gamedata.turn,
                firingMode: mode,
                shots: 1, //ONE die per click - the row's hit chance drops 5% each time
                x: "null",
                y: "null",
                damageclass: 'plasma',
                notes: 'HPC-intercept' //how the server tells a manual cutter order from an automated one
            });

            //That was the pool's last die: the caller unselects this cutter, so take its selected siblings with it -
            //they have nothing left to give either.
            if (this.getShipPoolRemaining() <= 0) {
                let self = this;
                window.gamedata.selectedSystems.slice().forEach(function (sys: ShipSystem) {
                    if (sys !== self && sys instanceof HyperplasmaCutter && sys.ship === ship) legacyBareGlobal('weaponManager').unSelectWeapon(ship, sys);
                });
            }

            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
            return 1;
        }

        /* --------------------------------------------------------------------------
         * The INCOMING list (ShipTooltipBallisticsMenu - user request 2026-10-09)
         * A ship's cutters are ONE weapon, so their shots are listed as one: every
         * cutter's shot reads "Hyperplasma Cutter", the hull's A/B/C dropped
         * (stripPairingSuffix), and shots alike in everything else group into one row -
         * "2x Hyperplasma Cutter (Normal)". The row also says the dice its shots carry,
         * as the Molecular Slicer's does: "(15d10)". Only while they are unresolved - a
         * primary order carries its whole shot's dice in ->shots until
         * hyperplasmaCutter::beforeFiringOrderResolution moves them to ->damageDice and
         * leaves 1 (subordinate orders never reach the list: getAllBallisticsAgainst
         * takes 'Sweeping' orders only).
         * ------------------------------------------------------------------------ */
        override getIncomingDisplayName() {
            return legacyBareGlobal('weaponManager').stripPairingSuffix(this.displayName);
        }

        override getIncomingDiceText(fireOrders: FireOrder[]) {
            let dice = 0;
            for (let i = 0; i < fireOrders.length; i++) {
                if (legacyBareGlobal('weaponManager').isResolvedFireOrder(fireOrders[i] as FireOrder)) return ''; // i < length
                dice += parseInt((fireOrders[i] as FireOrder).shots, 10) || 0;
            }
            return dice > 0 ? dice + 'd10' : '';
        }

        /* --------------------------------------------------------------------------
         * Misc
         * ------------------------------------------------------------------------ */
        //Finished when the SHIP's pool is spent: any cutter can still fire or defend with a sibling's dice.
        override checkFinished() {
            if (this.isSustainedThisTurn()) return true;
            return this.getShipPoolRemaining() <= 0;
        }
    }
    (HyperplasmaCutter.prototype as { defensiveType: string | null }).defensiveType = null; // TYPE-ODDITY: null where the field is a string
    HyperplasmaCutter.prototype.defensiveSystem = false;
    /* --------------------------------------------------------------------------
     * Manual interception (TRIAD_ADVANCED_FEATURES_PLAN.md §2, ruling H2)
     * "Just 5% per die added with a click": with the cutter selected in the Firing
     * phase, each click on an incoming shot's hit chance puts ONE more die on that
     * shot, as its own 'intercept' order carrying the die in ->shots.
     *
     * No selfIntercept marker stands behind it, unlike the Molecular Slicer (whose
     * engagements are paid for by markers): hyperplasmaCutter::getInterceptionMod
     * credits these orders directly, before the automation spends any block, so
     * there is nothing to pair and no getSpareInterceptCapacity. A click draws on
     * the SHIP's UNCOMMITTED dice (H3 - one pool for every cutter); blocks already
     * committed through the dialog are left alone - withdraw one in the ship window
     * to free its dice.
     *
     * ONE DIE PER CLICK, however many cutters are selected: getInterceptPoolKey tells
     * weaponManager.getSelectedInterceptorsFor that they are one pool, so a click is
     * answered by a single cutter of the ship (the strongest-ranked eligible one).
     *
     * The flag keeps the cutter off weaponManager's generic one-order-per-gun path,
     * which would neither charge the pool nor price the order by its dice.
     * ------------------------------------------------------------------------ */
    HyperplasmaCutter.prototype.usesCustomInterceptAllocation = true;
    legacyPrototype(HyperplasmaCutter, ['constructor', 'defensiveType', 'defensiveSystem', 'isSustainedPrimary', 'isSustainedThisTurn', 'getEligibleCutters', 'getRemainingDice', 'getPoolCutters', 'getShipPoolRemaining', 'getDefensiveDice', 'getShipRemainingDice', 'initializationUpdate', 'doMultipleFireOrders', 'declareSustainedShot', 'continueSustainedShot', 'checkSelfInterceptSystem', 'doMultipleSelfIntercept', 'addSelfInterceptOrders', 'usesCustomInterceptAllocation', 'getInterceptPoolKey', 'canDeclareManualIntercept', 'declareManualIntercept', 'getIncomingDisplayName', 'getIncomingDiceText', 'checkFinished']);

    /* =============================================================================
     * HyperplasmaMatrix
     *
     * Fighter flight weapon — each fighter IS a component of a single combined gun.
     * The entire flight fires as one shot in Flash mode (Plasma class).
     *
     * Damage: N * 2d6 + 12, where N = surviving fighters in the flight.
     * Range penalty: -5% per hex.
     * Self-immunity: flight is immune to own Flash splash when in the same hex.
     * Defensive: each surviving fighter generates an independent -10% intercept.
     *
     * When one fighter fires, PHP combines all flight orders into one primary shot.
     * On the JS side, doMultipleFireOrders submits the fire order normally and then
     * stows all sibling HyperplasmaMatrix weapons so they gray out in the UI.
     * =========================================================================== */

    class HyperplasmaMatrix extends target.Weapon {
        declare fireOrders: Any; // TYPE-ODDITY: holds a hand-built order literal, not a full FireOrder
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        // One fire order from any fighter in the flight is sufficient — PHP combines them.
        override checkFinished(fireOrders: FireOrder[]) { // TYPE-ODDITY: weaponManager calls checkFinished with no argument
            return fireOrders.length >= 1;
        }

        /* --------------------------------------------------------------------------
         * doMultipleFireOrders
         *
         * Called when the player clicks a target to fire. Submits the fire order via
         * the standard weapon path, then stows all sibling HyperplasmaMatrix weapons
         * (other fighters in the flight) and fires SystemDataChanged so the UI redraws
         * them as grayed out — reflecting that the whole flight fires as one gun.
         * -------------------------------------------------------------------------- */
        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {
            // Build and submit the fire order via the standard weapon mechanism
            let fireid = shooter.id + '_' + this.id + '_' + (this.fireOrders.length + 1);
            let fire = {
                id:         fireid,
                type:       'normal',
                shooterid:  shooter.id,
                targetid:   target.id,
                weaponid:   this.id,
                turn:       window.gamedata.turn,
                firingMode: this.firingMode,
                shots:      1,
                addToDB:    true
            };
            this.fireOrders.push(fire);

            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: shooter, system: this });
            legacyBareGlobal('weaponManager').unSelectWeapon(shooter, this);
            legacyBareGlobal('webglScene').customEvent('ShipTargeted', { shooter: shooter, target: target, weapons: [this] });

            // Stow all sibling HyperplasmaMatrix weapons and redraw them
            if (shooter.flight && shooter.systems) {
                for (const fighter of valuesOf(shooter.systems)) {
                    if (!fighter || !fighter.systems) continue;
                    for (const sys of valuesOf(fighter.systems)) {
                        if (!(sys instanceof HyperplasmaMatrix)) continue;
                        if (sys.id === this.id) continue; // skip self
                        sys.stowed = true;
                        legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: shooter, system: sys });
                    }
                }
            }

            return [fire] as unknown as FireOrder[]; // TYPE-ODDITY: a client-built order literal, as special.ts
        }
    }
    legacyPrototype(HyperplasmaMatrix, ['constructor', 'checkFinished', 'doMultipleFireOrders']);

    class PlasmaDriver extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaDriver, ['constructor']);

    class HyperplasmaStream extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HyperplasmaStream, ['constructor']);

    class FuserArray extends Plasma {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // ts-client-fixes: Plasma (legacy called one parent and inherited another)
        }

        override initializationUpdate() {
            if (this.firingMode == 2) {
                this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            } else {
                delete this.data["Shots Remaining"];
            }

            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return; //one split shot per gun (guns is reduced by GunLost crits).

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1;

                if (system) {
                    //check if weapon is eligible for called shot!
                    // Legacy reads undeclared `weapon` and `ship` here (bare globals: a ReferenceError unless one exists).
                    if (!legacyBareGlobal('weaponManager').canWeaponCall(this)) continue;

                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }

                let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
                if (chance < 1) continue;

                let fire = {
                    id: fireid,
                    type: 'normal',
                    shooterid: shooter.id,
                    targetid: target.id,
                    weaponid: this.id,
                    calledid: calledid,
                    turn: window.gamedata.turn,
                    firingMode: this.firingMode,
                    shots: 1,
                    x: "null",
                    y: "null",
                    damageclass: 'Sweeping',
                    chance: chance,
                    hitmod: 0,
                    notes: "Split"
                };

                fireOrdersArray.push(fire); // Store each fire order
            }

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }

        override checkFinished() {
            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true; //one split shot per gun (guns is reduced by GunLost crits).
            return false;
        }
    }
    legacyPrototype(FuserArray, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    return { Plasma, PlasmaAccelerator, MagGun, HeavyPlasma, MediumPlasma, LightPlasma, PlasmaStream, PlasmaTorch, PairedPlasmaBlaster, PlasmaGun, RogolonLtPlasmaGun, RogolonLtPlasmaCannon, LightPlasmaAccelerator, HeavyPlasmaBolter, MediumPlasmaBolter, LightPlasmaBolter, LightPlasmaBolterFighter, DualPlasmaCannon, MegaPlasma, PlasmaProjector, PlasmaBlast, Fuser, RangedFuser, DualPlasmaStream, PakmaraPlasmaWeb, HyperplasmaCutter, openHpcSelfInterceptDialog, HyperplasmaMatrix, PlasmaDriver, HyperplasmaStream, FuserArray };
}
