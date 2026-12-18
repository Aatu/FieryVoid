// Port of client/model/shipSystem.js (published as window.ShipSystem, Fighter, SuperHeavyFighter, Weapon and
// Ballistic, game and lobby).
//
// ES CLASSES (classes pilot A, 2026-12-02; the plain-function bridge removed in classes batch 14). The published
// globals are the classes themselves and every ported subclass `extends` them. Methods stay enumerable, in the legacy
// order (legacyPrototype); unlike the legacy anonymous functions they carry their own names. Fighter and
// SuperHeavyFighter never ran the ShipSystem constructor in legacy, so they are base classes whose PROTOTYPE is linked
// to ShipSystem.prototype (instanceof unchanged, no ShipSystem construction, no inherited statics - as legacy).
// Three weapon globals stay functions (Ammo, EWPulseTorpedo, CustomPhaseSweeper) and run the Weapon construction on
// their own `this` with Weapon.init(this, json, ship): same steps on the same object, so the own-key order (Ammo's
// fields first) stays legacy's; Reflect.construct would build a new object and lose it.
//
// createShipSystemClasses() runs the legacy file's top level, so each load (and each test world) gets its own
// constructors and prototypes. The client globals the code names (ShipSystem, Weapon, SystemFactory, mathlib,
// nebula, AntimatterWeapon) are read from window at call time, where the legacy code named them.
//
// Not carried over: two commented-out blocks of dead legacy code (an older Weapon.prototype.changeFiringMode and
// the "OLD VERSION - CHANGED DEC 2025" copy of the whole file).
import { legacyBareGlobal, legacyPrototype } from '../legacyCompat';
import { itemAt } from './accessors';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

import type { DeclaredArea, DraftState, FighterData, ShipSystemData, ShipSystemMethods, WeaponData, WeaponMethods } from '../types/system';
import type { Ship, ShipBlueprint } from './ship';
import type { FireOrder } from '../types/entries';
import { nullAsZero } from '../serverNumbers';

export interface ShipSystem extends ShipSystemData, ShipSystemMethods {
    ship: Ship; // TYPE-ODDITY: in the lobby, the blueprint-built Ship of a ShipBlueprint (set by the constructor)
}

/** A weapon: a ShipSystem with Weapon.prototype's methods and the weapon-only fields (assignable to ShipSystem). */
export interface Weapon extends WeaponData, ShipSystemMethods, WeaponMethods {
    ship: Ship;
    getDeclaredArea(): DeclaredArea | null; // required on weapons (optional hook on ShipSystem)
}

/** A fighter craft, one member of a flight (a Ship with `flight: true`); its `systems` are its weapons. */
export interface Fighter extends FighterData, ShipSystemMethods {
    ship: Ship;
}

/** What a system's `ship` holds: its Ship, or on a fighter craft's own systems (SystemFactory passes the craft as
 *  `ship`) the CRAFT. A Ship has no `fighter` / `flightid`, so `if (host.fighter)` narrows to the craft. ShipSystem's
 *  `ship` stays `Ship`; methods that run on craft systems read `this.ship as SystemHost`. */
export type SystemHost = (Ship & { fighter?: undefined; flightid?: undefined }) | Fighter;

export interface ShipSystemConstructor {
    new (json: ShipSystemData, ship: Ship): ShipSystem;
    prototype: ShipSystem;
}

export interface FighterConstructor {
    new (json: FighterData, staticFighter: FighterData, ship: Ship): Fighter;
    prototype: Fighter;
}

export interface WeaponConstructor {
    new (json: WeaponData, ship: Ship): Weapon;
    /** Runs the Weapon construction (ShipSystem's, then Weapon's) on an existing object: for the three weapon
     *  globals that stay constructor functions (Ammo, EWPulseTorpedo, CustomPhaseSweeper). */
    init(self: Any, json: WeaponData, ship: Ship): void; // self: a half-built Weapon (untyped: Weapon's method signatures do not fit ShipSystem's, initShipSystem's `this`)
    prototype: Weapon;
}

export interface ShipSystemClasses {
    ShipSystem: ShipSystemConstructor;
    Fighter: FighterConstructor;
    SuperHeavyFighter: FighterConstructor;
    Weapon: WeaponConstructor;
    Ballistic: WeaponConstructor;
}

export function createShipSystemClasses(): ShipSystemClasses {
    // The ShipSystem construction, on an existing object (the class constructor and Weapon.init).
    const initShipSystem = function (this: ShipSystem, json: ShipSystemData, ship: Ship) {
        this.ship = ship;

        for (let i in json) {
            (this as Any)[i] = json[i as keyof typeof json]; // fields copied by name: no static type
        }

        // Optimization #2: Server omits empty arrays/default values to reduce JSON.
        // Ensure safe defaults exist for properties that may not be sent.
        if (this.damage === undefined) this.damage = [];
        if (this.criticals === undefined) this.criticals = [];
        if (this.critData === undefined) this.critData = [];
        if (this.fireOrders === undefined) this.fireOrders = [];
        if (this.power === undefined) this.power = [];
        if (this.specialAbilities === undefined) this.specialAbilities = [];
        if (this.outputMod === undefined) this.outputMod = 0;
        if (this.critRollMod === undefined) this.critRollMod = 0;
        if (this.destroyed === undefined) this.destroyed = false;
        if (this.individualNotesTransfer === undefined) this.individualNotesTransfer = "";
    };

    // The methods, with a real `this`; the data fields come from each instance (the interface merged below).
    interface ShipSystem extends ShipSystemData, ShipSystemMethods {
        ship: Ship;
    }
    class ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            initShipSystem.call(this, json, ship);
        }

        initBoostableInfo() {
            return this;
        }
        initializationUpdate() { //for all systems, not just boostable ones
            return this;
        }

        hasMaxBoost() {
            return false;
        }

        onBoostIncrease() {
            return;
        }

        onBoostDecrease() {
            return;
        }

        doMultipleFireOrders(): FireOrder[] | FireOrder | undefined {
            return;
        }

        doMultipleSelfIntercept() {
            return;
        }

        checkSelfInterceptSystem() {
            return false;
        }

        canActivate() {
            return false;
        }

        canDeactivate() {
            return false;
        }

        isScanner() {
            return false;
        }

    /* Does this system's listed special ability actually work right now? Asked by
       shipManager.getSpecialAbilitySystem for each ability a system lists, after its own destroyed /
       offline tests. True everywhere except where a class says otherwise - a Jealous ELINT array
       answers false for "ELINT" on a turn it is not designated (TRIAD_ADVANCED_FEATURES_PLAN.md §3),
       the client twin of ElintScanner::getSpecialAbilityList on the server. */
        isSpecialAbilityActive(ability: string) {
            return true;
        }
        doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
            this.individualNotesTransfer = "";
            return false;
        }

    /* SAVE ORDERS (SAVE_ORDERS_PLAN.md §1.4, Stage 3) - the settings a system holds OUTSIDE the arrays
       client/savedOrders.js captures by itself (power, fireOrders): an Adaptive Armor allocation, a
       hangar's launch queue, a toggled disguise. Opt-in per class, so a class that lists nothing
       behaves exactly as before:
         Foo.prototype.draftStateKeys = ['fieldA', 'fieldB'];   //the fields the commit reads
         Foo.prototype.draftStatePhases = [1];                   //phases they are kept in (null = all)
         Foo.prototype.afterDraftRestore = function () { ... }; //optional: rebuild derived display
       A class whose setting cannot simply be assigned back (its own action has side effects elsewhere)
       overrides getDraftState / applyDraftState instead - see HyachSpecialists.

       ⚠️ doIndividualNotesTransfer is NEVER called from here: several overrides are destructive (a
       Hangar empties its queues as it serialises them). See arch_commit_time_client_side_effects. */
        getDraftState(phase: number) {
            let keys = this.draftStateKeys;
            if (!keys || !keys.length) return null;
            if (this.draftStatePhases && this.draftStatePhases.indexOf(phase) === -1) return null;

            let state: DraftState = {};
            let any = false;
            for (let i = 0; i < keys.length; i++) {
                if ((this as Any)[keys[i] as string] === undefined) continue; // draft-state fields are named by the class: no static type (keys[i]: i < length)
                state[keys[i] as string] = (this as Any)[keys[i] as string];   //copied by savedOrders.capture's JSON pass (keys[i]: i < length)
                any = true;
            }
            return any ? state : null;
        }

    /* Only the keys this class lists are ever written, and every object or array goes in as a FRESH
       copy: some system fields are shared between same-class instances through the static blueprint,
       and a restored value must never be one of those shared objects (plan trap T8,
       arch_client_system_shared_reference). */
        applyDraftState(state: DraftState | null | undefined, phase?: number) {
            let keys = this.draftStateKeys;
            if (!state || !keys) return;

            for (let i = 0; i < keys.length; i++) {
                if (!Object.prototype.hasOwnProperty.call(state, keys[i] as string)) continue; // keys[i]: i < length
                let value = state[keys[i] as string]; // keys[i]: i < length
                (this as Any)[keys[i] as string] = (value !== null && typeof value === 'object') ? JSON.parse(JSON.stringify(value)) : value; // keys[i]: i < length
            }

            if (typeof this.afterDraftRestore === 'function') this.afterDraftRestore(phase);
        }
    }
    ShipSystem.prototype.draftStateKeys = null;
    ShipSystem.prototype.draftStatePhases = null;
    legacyPrototype(ShipSystem, [
        'constructor',
        'initBoostableInfo', 'initializationUpdate', 'hasMaxBoost', 'onBoostIncrease', 'onBoostDecrease', 'doMultipleFireOrders',
        'doMultipleSelfIntercept', 'checkSelfInterceptSystem', 'canActivate', 'canDeactivate', 'isScanner', 'isSpecialAbilityActive',
        'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'getDraftState', 'applyDraftState'
    ]);

    const initFighter = function (this: Fighter, json: FighterData, staticFighter: FighterData, ship: Ship) {

        Object.keys(staticFighter).forEach(function (this: ShipSystem, key: string) {
            //this[key] = staticFighter[key];	//Old method that didn't slice arrays - DK 11.1.26
            if (Array.isArray((staticFighter as unknown as Record<string, unknown>)[key])) {
                (this as Any)[key] = ((staticFighter as unknown as Record<string, unknown>)[key] as unknown[]).slice();  //Slices arrays like Armour etc so they can be modified for individual ships
            } else {
                (this as Any)[key] = (staticFighter as unknown as Record<string, unknown>)[key]; // the blueprint's fields copied by name: no static type
            }
        }, this)

        for (let i in json) {
            if (i == 'systems') {
                this.systems = window.SystemFactory.createSystemsFromJson(json[i], ship, this, staticFighter.systems);
            } else {
                (this as Any)[i] = json[i as keyof typeof json]; // fields copied by name: no static type
            }
        }
    };

    // The subclasses extend their base at run time, but take their instance type from their own data interface
    // (WeaponData, FighterData), which narrows fields ShipSystemData leaves optional: hence the `as` on the base.
    // Legacy Fighter never runs the ShipSystem constructor: a base class with its prototype linked to ShipSystem's.
    interface Fighter extends FighterData, ShipSystemMethods {
        ship: Ship;
    }
    class Fighter {
        constructor(json: FighterData, staticFighter: FighterData, ship: Ship) {
            initFighter.call(this, json, staticFighter, ship);
        }
    }
    Object.setPrototypeOf(Fighter.prototype, ShipSystem.prototype);
    legacyPrototype(Fighter, ['constructor']);

    const initSuperHeavyFighter = function (this: Fighter, json: FighterData, ship: Ship) {
        // Legacy reads an undeclared `staticFighter` here (no such parameter): a ReferenceError unless some
        // global of that name exists. Kept as is (TYPESCRIPT_CLIENT_REFACTOR.md).
        const staticFighter = legacyBareGlobal('staticFighter');
        Object.keys(staticFighter).forEach(function (this: ShipSystem, key: string) {
            //this[key] = staticFighter[key];		//Old method that didn't slice arrays - DK 11.1.26
            if (Array.isArray(staticFighter[key])) {
                (this as Any)[key] = staticFighter[key].slice(); //Slices arrays like Armour etc so they can be modified for individual ships
            } else {
                (this as Any)[key] = staticFighter[key];
            }
        }, this)

        for (let i in json) {
            if (i == 'systems') {
                this.systems = window.SystemFactory.createSystemsFromJson(json[i], ship, this);
            } else {
                (this as Any)[i] = json[i as keyof typeof json]; // fields copied by name: no static type
            }
        }
    };

    interface SuperHeavyFighter extends FighterData, ShipSystemMethods {
        ship: Ship;
    }
    class SuperHeavyFighter {
        constructor(json: FighterData, ship: Ship) {
            initSuperHeavyFighter.call(this, json, ship);
        }
    }
    Object.setPrototypeOf(SuperHeavyFighter.prototype, ShipSystem.prototype); // a ShipSystem, not a Fighter (as legacy)
    legacyPrototype(SuperHeavyFighter, ['constructor']);

    // Weapon's own construction steps, after ShipSystem's (the class constructor and Weapon.init).
    const initWeapon = function (this: Weapon) {
        // Optimization #2: Server omits zero/empty weapon properties.
        // Ensure safe defaults for properties that may not be sent.
        if (this.turnsloadedArray === undefined) this.turnsloadedArray = [];
        if (this.overloadturns === undefined) this.overloadturns = 0;
        if (this.overloadshots === undefined) this.overloadshots = 0;
        if (this.extraoverloadshots === undefined) this.extraoverloadshots = 0;
        if (this.extraoverloadshotsArray === undefined) this.extraoverloadshotsArray = [];
        if (this.sustainedTarget === undefined) this.sustainedTarget = [];
        if (this.fireControlArray === undefined) this.fireControlArray = [];
        if (this.rangeArray === undefined) this.rangeArray = [];
        if (this.rangePenaltyArray === undefined) this.rangePenaltyArray = [];
        if (this.minDamageArray === undefined) this.minDamageArray = [];
        if (this.maxDamageArray === undefined) this.maxDamageArray = [];

        /* A weapon fed from an Ammunition Magazine (checkAmmoMagazine: AmmoMissileRackS and its kin, a
           fighter's rack, the direct-fire ammunition weapons) has the rounds in that magazine for firing
           modes, and the server sends their per-mode arrays from the LIVE magazine - but the current mode's
           own figures (range, distance range, fire control, damage...) only after a critical
           (Weapon::stripForJson), so they came from the static BLUEPRINT's first round. Whenever the live
           first round was another (a fighter that bought Heavy or LongRange missiles, which come before
           Dogfight), the page aimed it with the wrong range until the player cycled the mode: a Heavy
           missile launchable out to 8 hexes instead of 5, a LongRange one refused beyond 8 instead of 15.
           Deriving the figures from the arrays here is exactly what a mode change does. Found by
           tests/ai/fireOracle.js (TACTICAL_AI_PLAN.md 10.6, 2026-11-15). Every weapon has its own copy of
           `data` by now (SystemFactory.createSystemFromJson), so the tooltip lines it rewrites stay its own. */
        if (this.checkAmmoMagazine && this.firingModes && this.data) this.updateFiringModeData();

    };

    interface Weapon extends WeaponData, ShipSystemMethods, WeaponMethods {
        ship: Ship;
    }
    class Weapon extends (ShipSystem as unknown as new (json: WeaponData, ship: Ship) => object) {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            initWeapon.call(this);
        }

        /** The Weapon construction on an existing object (legacy `Weapon.call(this, json, ship)`), for the three
         *  weapon globals that stay constructor functions. Non-enumerable, like any class static. */
        static init(self: Any, json: WeaponData, ship: Ship): void {
            initShipSystem.call(self, json, ship);
            initWeapon.call(self);
        }


        getAmmo(fireOrder: FireOrder) {
            return null;
        }

        getModeNameForEnemy(fireOrder: FireOrder) {
            return (this.weaponClass as Any).firingMode[1]; // TYPE-ODDITY: weaponClass is a string, so this throws (refactor list: getModeNameForEnemy)
        }

    /* How a DECLARED shot's firing mode is named in the UI - the INCOMING list's
       "2x Lightning Array (Combined)" row and its per-shot sub-rows.
       Plain firingModes lookup for every weapon in the game; it exists as a hook so a weapon whose
       shot carries more than the mode id can say so - the Wide-Beam Lightning Array appends "-Wide"
       because the arm is a per-turn toggle ORTHOGONAL to the mode, and the row would otherwise read
       identically for two shots that roll different dice (user report 2026-09-06).
       ⚠️ Pass the fire order: the mode belongs to the SHOT, not to whatever mode the weapon happens
       to be sitting in now - a multiModeSplit weapon can hold orders in both at once. */
        getFiringModeDisplayName(fireOrder: FireOrder) {
            let mode = (fireOrder && fireOrder.firingMode !== undefined) ? fireOrder.firingMode : this.firingMode;
            return this.firingModes ? this.firingModes[mode] : null;
        }

    /* The tooltip's "Fire control" line. In a NEBULA it shows the figures the shot is actually rolled with - a bonus halved,
       a penalty doubled (nebula.fireControl, NEBULA_PLAN.md #5) - marked "(nebula)". Every builder of that line comes through
       here (a mode change, systems.initializeSystem's rebuild on load, an officer's display adjustment), and each passes the
       weapon's own figures: the nebula is never applied to fireControl itself, so it cannot be applied twice. */
        translateFCtoD100txt(fireControl: (number | null)[]) {
            let nebulaActive = !!(window.nebula && window.nebula.isActive());
            let FCtxt = '';
            let i = 0;
            let toAdd;
            for (i = 0; i <= 2; i++) {
                toAdd = fireControl[i];
                if (toAdd === null) {
                    toAdd = '-';
                } else {
                    if (nebulaActive) toAdd = window.nebula.fireControl(toAdd);
                    toAdd = Number(toAdd) * 5; //d20 to d100 (Number(): a missing entry is undefined -> NaN, as legacy's undefined * 5)
                }
                FCtxt = FCtxt + toAdd;
                if (i < 2) FCtxt = FCtxt + '/';
            }
            //if (nebulaActive) FCtxt = FCtxt + ' (nebula)';
            return FCtxt;
        } //endof Weapon.prototype.translateFCtoD100txt


        changeFiringMode() {
            let mode = this.firingMode + 1;

            if (this.firingModes[mode]) {
                this.firingMode = mode;
            } else {
                this.firingMode = 1;
            }

            this.updateFiringModeData();
        }

        setFiringMode(mode: number) {
            if (this.firingModes[mode]) {
                this.firingMode = mode;
                this.updateFiringModeData();
            }
        }

        updateFiringModeData() {
            //set data for that firing mode...
            //change both attributes (used in various situations) and .data array (used for display)
            if (!window.mathlib.arrayIsEmpty(this.maxDamageArray)) this.maxDamage = this.maxDamageArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.minDamageArray)) {
                this.minDamage = this.minDamageArray[this.firingMode];
                this.data["Damage"] = this.minDamage;
                if (nullAsZero(this.maxDamage) > nullAsZero(this.minDamage)) this.data["Damage"] = this.data["Damage"] + "-" + this.maxDamage;//> minDamage - DK
            }
            if (!window.mathlib.arrayIsEmpty(this.priorityArray)) {
                this.priority = this.priorityArray[this.firingMode];
                this.priorityAF = this.priorityAFArray[this.firingMode]; //this should not be empty, is set automatically
                this.data["Resolution Priority (ship/fighter)"] = this.priority + '/' + this.priorityAF;
            }
            if (!window.mathlib.arrayIsEmpty(this.rangeDamagePenaltyArray)) this.rangeDamagePenalty = this.rangeDamagePenaltyArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.rangePenaltyArray)) {
                this.rangePenalty = this.rangePenaltyArray[this.firingMode];
                this.data["Range penalty"] = (this.rangePenalty * 5).toFixed(2) + " per hex"; //2 decimal places - DK 12.24
            }
            let changeRange = false;
            if (!window.mathlib.arrayIsEmpty(this.rangeArray)) {
                this.range = this.rangeArray[this.firingMode];
                changeRange = true;
            }
            if (!window.mathlib.arrayIsEmpty(this.distanceRangeArray)) {
                this.distanceRange = this.distanceRangeArray[this.firingMode];
                changeRange = true;
            }
            if (changeRange) {
                if (!(this.distanceRange > 0)) {
                    this.data["Range"] = this.range;
                } else {
                    this.data["Range"] = this.range + '/' + this.distanceRange;
                }
            }

            if (!window.mathlib.arrayIsEmpty(this.fireControlArray)) {
                this.fireControl = this.fireControlArray[this.firingMode];
                this.data["Fire control (fighter/med/cap)"] = this.translateFCtoD100txt(this.fireControl);
                //this.fireControl[0]+'/'+this.fireControl[1]+'/'+this.fireControl[2];
            }
            if (!window.mathlib.arrayIsEmpty(this.loadingtimeArray)) this.loadingtime = this.loadingtimeArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.turnsloadedArray)) this.turnsloaded = this.turnsloadedArray[this.firingMode];
            //no data["Loading"] row (removed 2026-11-08): the icon shows loading already, the server stopped sending it
            //(weapon.php setSystemDataWindow), and `data` can be shared by same-class systems, so one weapon's numbers leaked onto its siblings
            if (!window.mathlib.arrayIsEmpty(this.extraoverloadshotsArray)) this.extraoverloadshots = this.extraoverloadshotsArray[this.firingMode];

            if (!window.mathlib.arrayIsEmpty(this.uninterceptableArray)) this.uninterceptable = this.uninterceptableArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.shotsArray)) this.shots = this.shotsArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.damageTypeArray)) {
                this.damageType = this.damageTypeArray[this.firingMode];
                this.data["Damage type"] = this.damageType;
            }
            if (!window.mathlib.arrayIsEmpty(this.weaponClassArray)) {
                this.weaponClass = this.weaponClassArray[this.firingMode];
                this.data["Weapon type"] = this.weaponClass;
            }
            if (!window.mathlib.arrayIsEmpty(this.defaultShotsArray)) this.defaultShots = this.defaultShotsArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.groupingArray)) this.grouping = this.groupingArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.gunsArray)) {
                this.guns = this.gunsArray[this.firingMode];
                this.data["Number of guns"] = this.guns;
            }
            if (!window.mathlib.arrayIsEmpty(this.rakingArray)) this.raking = this.rakingArray[this.firingMode];


            if (!window.mathlib.arrayIsEmpty(this.doNotInterceptArray)) this.doNotIntercept = this.doNotInterceptArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.uninterceptableArray)) this.uninterceptable = this.uninterceptableArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.interceptArray)) this.intercept = this.interceptArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.ballisticInterceptArray)) this.ballisticIntercept = this.ballisticInterceptArray[this.firingMode];

            if (!window.mathlib.arrayIsEmpty(this.hextargetArray)) this.hextarget = this.hextargetArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.hidetargetArray)) this.hidetarget = this.hidetargetArray[this.firingMode];

            if (!window.mathlib.arrayIsEmpty(this.noLockPenaltyArray)) this.noLockPenalty = this.noLockPenaltyArray[this.firingMode]; //DK
            if (!window.mathlib.arrayIsEmpty(this.calledShotModArray)) this.calledShotMod = this.calledShotModArray[this.firingMode];	//DK

            if (!window.mathlib.arrayIsEmpty(this.specialRangeCalculationArray)) this.specialRangeCalculation = this.specialRangeCalculationArray[this.firingMode];//DK
            if (!window.mathlib.arrayIsEmpty(this.specialHitChanceCalculationArray)) this.specialHitChanceCalculation = this.specialHitChanceCalculationArray[this.firingMode];//DK
            if (!window.mathlib.arrayIsEmpty(this.autoHitArray)) this.autoHit = this.autoHitArray[this.firingMode];//DK

            //firing animation related...
            if (!window.mathlib.arrayIsEmpty(this.animationArray)) this.animation = this.animationArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.animationColorArray)) this.animationColor = this.animationColorArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.animationExplosionScaleArray)) this.animationExplosionScale = this.animationExplosionScaleArray[this.firingMode];

            //Per-mode arcs ONLY. A split-arc mount (Shadow Heavy Slicer) uses these same arrays for the list
            //of arcs it holds at once, keyed from 0, so indexing them by mode would hand it its SECOND arc as
            //the live pair. The server-side twin of this gate is in Weapon::changeFiringMode, where the
            //invariant is documented.
            if (!this.splitArcs) {
                if (!window.mathlib.arrayIsEmpty(this.startArcArray)) this.startArc = itemAt(this.startArcArray, this.firingMode);
                if (!window.mathlib.arrayIsEmpty(this.endArcArray)) this.endArc = itemAt(this.endArcArray, this.firingMode);
            }

            if (!window.mathlib.arrayIsEmpty(this.ignoreJinkingArray)) this.ignoreJinking = this.ignoreJinkingArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.ignoreAllEWArray)) this.ignoreAllEW = this.ignoreAllEWArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.canSplitShotsArray)) this.canSplitShots = this.canSplitShotsArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.autoFireOnlyArray)) this.autoFireOnly = this.autoFireOnlyArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.canTargetAlliesArray)) this.canTargetAllies = this.canTargetAlliesArray[this.firingMode];
            if (!window.mathlib.arrayIsEmpty(this.noProjectileArray)) this.noProjectile = this.noProjectileArray[this.firingMode];

            //Antimatter-specific
            // Legacy reads the bare global (defined by the still-legacy antimatter.js); a ReferenceError if it is missing.
            if (this instanceof legacyBareGlobal('AntimatterWeapon')) {
                let updateDataPenalty = false;
                if (!window.mathlib.arrayIsEmpty(this.rngNoPenaltyArray)) {
                    this.rngNoPenalty = this.rngNoPenaltyArray[this.firingMode];
                    updateDataPenalty = true;
                }
                if (!window.mathlib.arrayIsEmpty(this.rngNormalPenaltyArray)) {
                    this.rngNormalPenalty = this.rngNormalPenaltyArray[this.firingMode];
                    updateDataPenalty = true;
                }
                if (updateDataPenalty == true) {
                    this.data["Range brackets"] = 'no penalty up to ' + this.rngNoPenalty + ' / regular up to ' + this.rngNormalPenalty + ' / double';
                }

                updateDataPenalty = false;
                if (!window.mathlib.arrayIsEmpty(this.maxXArray)) {
                    this.maxX = this.maxXArray[this.firingMode];
                    updateDataPenalty = true;
                }
                if (!window.mathlib.arrayIsEmpty(this.dmgEquationArray)) {
                    this.dmgEquation = this.dmgEquationArray[this.firingMode];
                    updateDataPenalty = true;
                }
                if (updateDataPenalty == true) {
                    this.data["X-dependent damage"] = this.dmgEquation + ' ( max X = ' + this.maxX + ')';
                }
            }//endof Antimatter specific

        } //end of Weapon.prototype.updateFiringModeData


        getTurnsloaded() {
            return this.turnsloaded;
        }

        getInterceptRating() {
            return this.intercept;
        }

        checkFinished() {
            return false;
        }

    //weapon that has special interaction with shield - eg. Phasing Pulse Cannon - redefines this
        shieldInteractionDefense(target: Ship, shooter: Ship, shield: ShipSystem, mod: number) {
            return mod;
        }

        removeMultiModeSplit(ship: Ship, target: Ship) {
            return;
        }

        removeAllMultiModeSplit(ship: Ship, target: Ship) {
            return;
        }

        recalculateForIntercept(add: boolean) {
            return;
        }

        checkForWastedShots() {
            return false;
        }

    /* The map area this weapon has COMMITTED to, highlighted on its own ship's icon for as long as the
       order stands - "this is where the shot is going", as opposed to the hover arcs' "this is where it
       could go". Return null (the default) for a weapon that has nothing to show.

       Mostly useful for weapons fired from the Activate menu, which declare an order without ever naming
       a target, so nothing else on the map says what they are about to hit.

       PhaseStrategy.syncDeclaredAreas polls this on phase entry, on every gamedata update and on every
       SystemDataChanged - which is raised by the activation menu, by doDeactivate and by
       weaponManager.removeFiringOrder - so the overlay follows the order in and out on its own. There is
       nothing to call from doActivate/doDeactivate, and nothing to tear down.

       The spec is { shape, hexes, arcs, color, opacity, borderOpacity }; only `shape` is required. The
       rest default to the weapon's own reach, its own arcs, the shared declared-area yellow, and - for
       the outline - to whatever suits the shape's size. Shapes are 'forward' (the straight line of hexes
       off the nose, excluding the ship's own hex), 'arc' (the weapon's wedge out to its reach) and
       'radius' (every hex in reach, arc ignored); the latter two include the ship's own hex. See
       ShipIcon.showDeclaredArea.

       So an ordinary directional weapon opts in with:

           MyWeapon.prototype.getDeclaredArea = function () {
               if (this.fireOrders.length === 0) return null;
               return { shape: 'arc' };
           };
    */
        getDeclaredArea() {
            return null;
        }

    /* This weapon's firing-animation colour as a CSS string, which is what THREE.Color takes - so a
       weapon can tint its declared area to match the shot the player is about to see, rather than
       having a colour chosen for it twice.

       A string rather than a THREE.Color so the model layer stays free of THREE (see the tree-shaken
       bundle's window.THREE shim) and so it drops straight into a declared-area rebuild signature.
       animationColor is [r,g,b] over 0-255 and may be overridden per firing mode, exactly as
       AllWeaponFireAgainstShipAnimation reads it. Returns null when the weapon declares no colour. */
        getAnimationColourCss() {
            let colour = (this.animationColorArray && this.animationColorArray[this.firingMode]) || this.animationColor;

            if (!Array.isArray(colour) || colour.length < 3) return null;

            return 'rgb(' + colour[0] + ',' + colour[1] + ',' + colour[2] + ')';
        }

    }
    legacyPrototype(Weapon, [
        'constructor',
        'getAmmo', 'getModeNameForEnemy', 'getFiringModeDisplayName', 'translateFCtoD100txt', 'changeFiringMode', 'setFiringMode',
        'updateFiringModeData', 'getTurnsloaded', 'getInterceptRating', 'checkFinished', 'shieldInteractionDefense',
        'removeMultiModeSplit', 'removeAllMultiModeSplit', 'recalculateForIntercept', 'checkForWastedShots', 'getDeclaredArea',
        'getAnimationColourCss'
    ]);

    class Ballistic extends Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Ballistic, ['constructor']);

    return {
        ShipSystem: ShipSystem as unknown as ShipSystemConstructor,
        Fighter: Fighter as unknown as FighterConstructor,
        SuperHeavyFighter: SuperHeavyFighter as unknown as FighterConstructor,
        Weapon: Weapon as unknown as WeaponConstructor,
        Ballistic: Ballistic as unknown as WeaponConstructor
    };
}
