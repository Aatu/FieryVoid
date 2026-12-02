// The data fields of a ship system, a weapon and a fighter craft (the interfaces with methods are in
// model/shipSystem.ts, which extend these).
//
// Types track, session 4 (TYPESCRIPT_CLIENT_PLAN.md Phase 2): the fields the game-page client reads on system-,
// weapon- and craft-named variables (scripts/ts-port/harvest.mjs), typed from the real data (survey.mjs over every
// local game: ships' and blueprints' `systems[]`, and a flight's craft and their systems). Like a ship, a system
// is the blueprint's system with the server's per-system JSON over it (SystemFactory), so a field is required when
// either half always carries it. Fields that only some system classes have are optional here: generic code reads
// them through a ShipSystem. A flight (a Ship with `flight: true`) keeps its craft in `systems`; each craft is a
// Fighter, itself a system whose `systems` are its weapons.
//
// `Any` with `// provisional` marks a field or a signature that a later session types (fire orders, criticals,
// damage entries, power entries; method signatures with the managers).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

import type { CriticalEntry, DamageEntry, FireOrder, IncomingBallistic, PowerEntry } from './entries';
import type { HexCoord } from './geometry';
import type { Offset } from '../model/hexagon/Offset';
import type { PhpMap } from './ship';
import type { ShipSystem, Weapon } from '../model/shipSystem';
import type { Ship } from '../model/ship';
import type { SysEnhBase } from './enhancements';

export interface ShipSystemData {
    systems?: ShipSystem[] | PhpMap<ShipSystem>; // fighter craft only: the craft's weapons (array or id-keyed object)
    // Class-specific fields (types session 11: read on a system whose class the code checked by name or flag first).
    firingModes?: Record<string, Any>; // weapons (required on Weapon)
    AAtotal: number; // marine/boarding systems only; lobbyEnhancements adds to it unguarded in its name-checked branch
    eliteMarines?: boolean | number; // TYPE-ODDITY: true from the server; lobbyEnhancements' ELT_MRN sets the bought count
    // Types holes 20: fields read on a system found by id or name (getSystem / getSystemByName), all behind a truthiness or != null guard.
    BFCPtotal_used: number; // Hyach computer only: read in its name-checked branch without a guard (getNegativeBFCP)
    calledShotBonus?: number | null; // a called system's to-hit bonus (weaponManager; checked != null)
    detected?: (number | undefined)[] | boolean; // stealth/cloak/mine systems: the teams that detected the ship (true in old saves). TYPE-ODDITY: mineSweep pushes getPlayerTeam(), undefined for a spectator
    detectedNew?: number[] | boolean; // stealth/cloak systems: likewise, this turn
    fireControlIndexOverride?: number | null; // a called system's fire-control index (weaponManager; checked != null)
    noJumpPointAnimation?: boolean; // jump engines of a few factions
    specAllocatedCount?: Record<string, number>; // Hyach specialists: count per specialist type
    targetProfile?: number | null; // a called system's flat defence profile (Kirishiac Orbital; checked != null)
    repairOrder?: number[]; // StructureSelfRepair only: structure system ids in the player's repair priority (read guarded by its constructor)
    bombHangarIndex?: number | null; // bombs and their launchers (multi-bay hangars); read guarded through system- and weapon-named variables
    variable?: boolean; // boostable systems with a variable output; the blueprint compactor strips it when false
    ammoCountArray?: Record<string, number>; // ammo magazines
    ammoSizeArray?: Record<string, number>;
    baseOutput?: number;
    powerMax?: number;
    boostRadiusBonus?: number; // area-effect systems
    radius?: number;
    capacity?: number | string; // provisional: ammo magazines (parseInt); in no local data
    warLeaderOrder?: string | null; // client-set by officers.ts on the C&C: the War Leader's taunt / anticipate order
    warLeaderPick?: { ability: string; unit: number } | null; // client-set by officers.ts on the C&C
    luckyOrder?: string | null; // client-set by officers.ts on the C&C: the Lucky Captain's ability
    rangeSetting: number; // mine controllers only; lobbyEnhancements adds to it unguarded in its name-checked branch
    jumpAccelerated?: boolean; // jump engines
    fleetCheckCategory?: string; // e.g. "Mapmaker Probes"
    shipsDocked?: DockedShipRecord[]; // docking bays
    dockableShipClasses?: string[];
    twoTurnShipClasses?: string[]; // Docking Bay: classes that dock by the two-turn ride (bayShipIsTwoTurn checks Array.isArray)
    sharesDockedPower?: boolean;
    sharesDockedPowerIds?: number[];
    lcvDocked?: DockedLcvRecord | null; // LCV rails; null on blueprints and empty rails
    stowedEdfRadius?: number | string; // bays carrying an EDF Net (an int in the local data; the server may publish a numeric string)
    turnsloaded?: number; // weapons (required on Weapon); read in loops over all systems with a loading time
    // Read by the code, absent from the local data (client-set or rare): provisional.
    autoCapacity: number; // client-set on thrusters (movement.autoAssignThrust: getOutput), read unguarded there
    combinesProngs?: boolean; // set true by some weapon classes
    maxAmount?: number; // ammo launchers' missile count (confirm's ammo list); in no local data
    shipsAttaching?: AttachingShipRecord[]; // docking bays: the rides under way (HangarOps.php)
    pendingBayShipLaunchOrders?: BayShipOrder[]; // client-set: docking bays (hydrated from pendingBayShipLaunchOrder)
    pendingLcvLaunchOrders?: LcvShipOrder[]; // client-set: LCV rails (hydrated from pendingLcvLaunchOrder)
    critRollMod: number; // set by the ShipSystem constructor when the server omits it (0)
    abductionMaxPower?: number;
    active?: boolean;
    allowedFighterClasses?: string[];
    alwaysoverloading?: boolean;
    ammunition: number; // ammunition-carrying systems only (GrapplingClaw...); lobbyEnhancements adds to it unguarded in its name-checked branch
    ancientJump?: boolean;
    armour: number | Any[];
    ballistic?: boolean;
    baseRating?: number;
    bombGroupIndex?: number | null;
    boostEfficiency: number | string; // TYPE-ODDITY: null on non-boostable systems (never read there); a number or a numeric/label string otherwise
    boostable?: boolean;
    boostedRadius?: number;
    canOffLine?: boolean;
    canSplitShots?: boolean;
    canTargetAll?: boolean;
    canTargetAllExtSections?: boolean; // the Limpet Bore Torpedo
    canTargetAllies?: boolean;
    checkAmmoMagazine?: boolean;
    contraction?: number;
    critData: Any; // provisional. set by the ShipSystem constructor when the server omits it ([])
    criticals: CriticalEntry[]; // set by the ShipSystem constructor when the server omits it ([])
    currentHealth?: number;
    damage: DamageEntry[]; // set by the ShipSystem constructor when the server omits it ([])
    damagePenalty?: number;
    sysEnhBase?: SysEnhBase; // lobby, client-set: systemEnhancements.rememberBase's stash (its BASE_KEY)
    damageType?: string;
    damageTypeArray?: Record<string, Any>;
    data: Any;
    defaultShots?: number;
    defensiveType?: string;
    destroyed: boolean; // set by the ShipSystem constructor when the server omits it (false)
    direction: number; // thrusters only; read in thruster branches without a guard
    directions?: number[];
    displayName: string;
    edfDrain?: number;
    effectiveRadius?: number;
    effectiveRange?: number;
    endArc: number; // TYPE-ODDITY: likewise
    ewBoosted?: boolean;
    excludeFromDefaultShuttles?: boolean;
    exclusive?: boolean;
    extraoverloadshots?: number;
    fighter?: boolean;
    fireControl?: Any[]; // kept: null entries (a size class it cannot target) feed arithmetic and ~15 index reads; a later session
    fireControlArray?: Record<string, Any>;
    fireOrders: FireOrder[];
    firingMode?: number;
    fixedFireControlModes?: number[];
    fixedPower?: boolean;
    flightExclusiveGroup?: string;
    hangarType?: string;
    shipLaunchRates?: Record<string, number>; // docking bays (DockingBay, baseSystems.php): phpclass -> ships per turn; [] when empty
    hangarUsage?: HangarUsageEntry[];
    hextarget?: boolean;
    hideInShipWindow?: boolean;
    hostShipId?: number;
    id: number;
    initializeOnLoad?: boolean;
    intercept?: number;
    interceptArray?: Record<string, Any>;
    isCatapult?: boolean;
    isDockingBay?: boolean;
    isLCVRail?: boolean;
    isModified?: boolean;
    isPrimaryTargetable?: boolean;
    isRail?: boolean;
    isRammingAttack?: boolean;
    isShadowHangar?: boolean;
    isTargetable: boolean;
    landedThisTurn?: number;
    launchedThisTurn?: number;
    linkedFiringGroup: string; // linked weapons only; read in linked branches without a guard
    loadingtime?: number;
    loadingtimeArray?: Record<string, Any>;
    location: number;
    maxBoostLevel: null | number;
    maxDamage: number; // weapons (and mines); TYPE-ODDITY: null on a few weapons; compared and added to without a guard (null -> 0)
    maxDamageArray?: Record<string, Any>;
    maxVariableShots?: number;
    maxhealth: number;
    minDamage: number; // TYPE-ODDITY: likewise
    minDamageArray?: Record<string, Any>;
    mineSet?: boolean;
    missileArray: Record<string, Any>; // missile launchers only; read in their branches without a guard
    multiModeSplit?: boolean;
    name: string;
    output: number;
    outputMod: number; // set by the ShipSystem constructor when the server omits it (0)
    outputType?: string | null;
    overloadable?: boolean;
    overloadshots?: number;
    parentId: number; // only on a fighter craft's systems; read in craft branches without a guard
    power: PowerEntry[]; // set by the ShipSystem constructor when the server omits it ([])
    powerLocked?: boolean;
    powerReq: number;
    powerStoredFront?: number;
    preFires?: boolean;
    primary?: boolean;
    range: number; // weapons and a few others (PsychicField); lobbyEnhancements adds to it unguarded in name-checked branches
    rangeMod?: number;
    repairPriority: number; // blueprint field on every system (server default 4; 0 = cannot be repaired)
    reinforceAmount: number; // reinforcing systems only; read in their branches without a guard
    shots?: number;
    side?: string;
    specialAbilities: string[]; // // set by the ShipSystem constructor when the server omits it ([])
    specialHitChanceCalculation?: boolean;
    startArc: number; // TYPE-ODDITY: null on systems without an arc; read only for arc-bearing systems, without a guard
    storedCapacity?: number;
    stormDefence?: boolean;
    stowed?: boolean;
    structureHomeLocation?: number | number[] | null; // a location number, null, or a list of locations (blueprints; [] when empty)
    survivesStructureDestruction?: boolean;
    sustainedTarget?: Record<string, Any>;
    tailGun?: boolean;
    thrustBoosted?: boolean;
    thrustwasted: number; // thrusters only; read in thruster branches without a guard
    tohitPenalty?: number;
    vortexMaxTurns?: number;
    vortexTurnsOpen?: number;
    walkerJump?: boolean;
    weapon?: boolean;
    weaponClass?: string;
    weaponClassArray?: Record<string, Any>;
    wideBeamFitted?: boolean;

    // read by generic code, defined only by some system classes
    hasSpecialTargeting?: boolean; // set true by some subclasses
    individualNotesTransfer: string | unknown[] | Record<string, unknown>; // TYPE-ODDITY: "" by default (ShipSystem constructor), an array or keyed object on classes that send notes; only passed on to the server
    mode2FiredThisTurn?: number; // supportWeapons' flare: the turn mode 2 fired, -1 otherwise
    pendingBayShipDockOrders?: BayShipOrder[]; // client-set: docking bays (hydrated from pendingBayShipDockOrder)
    // read by the React system menus (React batch 4), defined only by some classes
    activationIsToggle?: boolean; // prototype flag (LightningArray)
    singleActivationButton?: boolean; // prototype flag (KirishiacOrbital)
    activationMenuPurple?: boolean; // ChameleonSensors
    iconPath?: string; // weapons with a shared icon (FiringModeSelector)
    modeLetters?: number;
    modeLettersArray?: Record<string, number>;

    // set by the client (never in the data)
    _armourBoost?: number; // client-set: movement's last armour boost
    channeled: number; // client-set on thrusters (movement.autoAssignThrust resets it before every read); required for the unguarded reads there
    hyachThrusterCut?: number; // client-set: the thrust a Hyach cut took off boostEfficiency (undefined once restored)
    pendingBayShipDeployStartOrders?: BayShipOrder[]; // client-set
    pendingBayShipDeployStartOrdersDirty?: boolean; // client-set
    pendingBayShipDockOrdersDirty?: boolean; // client-set
    pendingBayShipLaunchOrdersDirty?: boolean; // client-set
    pendingLcvLaunchOrdersDirty?: boolean; // client-set
    pendingDeployStartOrders?: PendingFlightOrder[]; // client-set
    pendingDeployStartOrdersDirty?: boolean; // client-set
    pendingDockOrders?: PendingFlightOrder[]; // client-set
    pendingDockOrdersDirty?: boolean; // client-set
    pendingLaunchOrders?: HangarLaunchOrder[]; // client-set (hydrated from pendingLaunchOrder)
    pendingLaunchOrdersDirty?: boolean; // client-set
    pendingLcvDeployStartOrders?: LcvShipOrder[]; // client-set
    pendingLcvDeployStartOrdersDirty?: boolean; // client-set
    pendingLcvDockOrders?: PendingLcvDockOrder[]; // client-set
    pendingLcvDockOrdersDirty?: boolean; // client-set
    reactivated?: boolean; // client-set
    // prototype fields (ShipSystem.prototype)
    draftStateKeys: string[] | null; // prototype default null; classes that keep draft state set their own
    draftStatePhases: number[] | null; // prototype default null; classes that keep draft state set their own
}

/** Fields only weapons have (read through weapon-named variables). */
export interface WeaponData extends ShipSystemData {
    doInterceptDegradation?: boolean; // server (ShipCompactor): a ballistic intercepted with degradation
    noInterceptDegradation?: boolean; // server (ShipCompactor)
    rangePenaltyArray: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    rangeArray: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    fireControlArray: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    sustainedTarget: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    extraoverloadshotsArray: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    extraoverloadshots: number; // set by the Weapon constructor when the server omits it (0)
    overloadshots: number; // set by the Weapon constructor when the server omits it (0)
    turnsloadedArray: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    // optional on ShipSystemData, present on every weapon in the data
    damageType: string;
    defaultShots: number;
    fireControl: Any[]; // see ShipSystemData.fireControl
    firingMode: number;
    intercept: number;
    loadingtime: number;
    maxDamage: number;
    maxDamageArray: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    maxVariableShots: number;
    minDamage: number;
    minDamageArray: Record<string, Any>; // set by the Weapon constructor when the server omits it ([])
    parentId: number;
    range: number;
    shots: number;
    weapon: boolean;
    weaponClass: string;
    // weapon-only fields
    alwaysHideFireOrders?: boolean;
    animation: string;
    animationArray: Record<string, Any>;
    animationColor: number[];
    animationColorArray: Record<string, Any>;
    animationExplosionScale: number;
    animationExplosionScaleArray: Record<string, Any>;
    arcDisplayRange: number; // TYPE-ODDITY: absent on most weapons; compared `> 0` without a guard (undefined -> false)
    autoFireOnly?: boolean;
    autoHit?: boolean;
    ballisticIntercept?: boolean;
    basicFC?: number[];
    calledShotMod: number;
    canInterceptUninterceptable?: boolean;
    canModesIntercept?: boolean;
    canOnlyCalledShot?: boolean;
    canShootMines?: boolean;
    defensiveSystem?: boolean;
    designedToRam?: boolean;
    distanceRange: number;
    doubleRangeIfNoLock?: boolean;
    endArcArray: number[];
    factionAge: number;
    firingModes: Record<string, Any>;
    freeintercept?: boolean;
    freeinterceptspecial?: boolean;
    guns: number;
    hasSpecialLaunchHexCalculation?: boolean;
    hideFiringModeSelector?: boolean;
    ignoreAllEW?: boolean;
    ignoreJinking?: boolean;
    ignoresLoS?: boolean;
    isBoardingAction?: boolean;
    linkedFiringSpread?: number;
    maxAmount?: number;
    noLockPenalty?: boolean;
    noProjectile?: boolean;
    noProjectileArray?: Record<string, Any>;
    normalload: number;
    overloadturns: number; // set by the Weapon constructor when the server omits it (0)
    overrideCallingRestrictions?: boolean;
    potentialTargets?: Any[];
    ramProw?: boolean;
    rangePenalty: number;
    shootsStraight?: boolean;
    specialArcs?: boolean;
    specialPosNoLauncher?: boolean;
    specialRangeCalculation?: boolean;
    splitArcs?: boolean;
    startArcArray: number[];
    stowedArcStart?: number;
    targetsImmobile?: boolean;
    turnsloaded: number; // TYPE-ODDITY: null on some weapons in the data; read in arithmetic without a guard (null -> 0)
    useFlightEW?: boolean;
    useOEW?: boolean;
    afterTargetingPass?(flight: Ship, target: Ship): void; // MedLightningArrayFtr: a hook called once per targeting click
    combinesProngs?: boolean; // set true by some subclasses
    displaysOrdersInOwnMode?: boolean; // set true by some subclasses
    misdeclaredOutcome?: string; // the Vorlon lightning weapons' text ('' on the prototype)
    powerRequiredArray?: Record<string, number[]>; // the Vorlon lightning weapons: per firing mode [prongs, power] (a PHP map keyed by mode); read guarded
    multiModeHexIcon?: boolean; // set true by some subclasses
    noTargetHexIcon?: boolean; // read guarded; set by no client class
    usesCustomInterceptAllocation?: boolean; // set true by some subclasses
    volleyAnimation?: boolean; // set true by some subclasses
    // used by Weapon.prototype's own methods (through this): per-mode arrays and the values copied out of them
    autoFireOnlyArray?: Record<string, Any>; // map:24
    autoHitArray?: Any; // provisional: set per firing mode by updateFiringModeData
    ballisticInterceptArray?: Record<string, Any>; // map:2333
    calledShotModArray?: Record<string, Any>; // map:2333
    canSplitShotsArray?: Record<string, Any>; // map:1784
    canTargetAlliesArray?: Record<string, Any>; // map:60
    defaultShotsArray?: Record<string, Any>; // map:670
    distanceRangeArray?: Record<string, Any>; // map:2333
    dmgEquation?: string; // str:164
    dmgEquationArray?: Record<string, Any>; // map:16; array:148
    doNotIntercept?: boolean; // bool:3696
    doNotInterceptArray?: Record<string, Any>; // map:2333
    grouping?: Any; // provisional: set per firing mode by updateFiringModeData
    groupingArray?: Record<string, Any>; // map:176
    gunsArray?: Record<string, Any>; // map:308
    hextargetArray?: Record<string, Any>; // map:2373
    hidetarget?: boolean; // bool:349
    hidetargetArray?: Record<string, Any>; // map:2333
    ignoreAllEWArray?: Record<string, Any>; // map:16
    ignoreJinkingArray?: Record<string, Any>; // map:16
    maxX?: number; // int:164
    maxXArray?: Record<string, Any>; // map:16; array:148
    noLockPenaltyArray?: Record<string, Any>; // map:2355
    priority: number; // int:11515
    priorityAF: number; // int:11515
    priorityAFArray: Record<string, Any>; // map:13506
    priorityArray?: Record<string, Any>; // map:3170
    raking: number; // int:11515
    rakingArray?: Record<string, Any>; // map:94
    rangeDamagePenalty?: Any; // provisional: set per firing mode by updateFiringModeData
    rangeDamagePenaltyArray?: Any; // provisional: set per firing mode by updateFiringModeData
    rngNoPenalty?: number; // int:164
    rngNoPenaltyArray?: Record<string, Any>; // map:16; array:148
    rngNormalPenalty?: number; // int:164
    rngNormalPenaltyArray?: Record<string, Any>; // map:16; array:148
    shotsArray?: Any; // provisional: set per firing mode by updateFiringModeData
    specialHitChanceCalculationArray?: Record<string, Any>; // map:2333
    specialRangeCalculationArray?: Record<string, Any>; // map:2333
    uninterceptable?: boolean; // bool:1994
    uninterceptableArray?: Record<string, Any>; // map:2385
}

/** A fighter craft: one member of a flight. */
export interface FighterData extends ShipSystemData {
    armour: number[]; // a craft's armour by facing (FtrPetals writes [2] / [3])
    fighter: boolean;
    flightid: number; // the flight's (Ship's) id; 0 in the blueprint
    imagePath: string;
    systems: Any; // provisional: the craft's weapons; id-keyed in the JSON, an array once SystemFactory builds them
}

/** What `getDeclaredArea` returns: an area a system or weapon declares, drawn on the map. */
export interface DeclaredArea {
    shape: string; // 'radius' | 'forward' | 'arc'
    hexes?: number;
    color?: string | null; // getAnimationColourCss(), null without an animation colour
    opacity?: number;
    borderOpacity?: number;
}

/** A system's saved draft state: its `draftStateKeys` fields by name (HyachSpecialists: `selected` / `used` lists). */
export type DraftState = Record<string, Any>; // values are whatever the class's named fields hold

// Method signatures (types track, session 30): read from every definition in model/shipSystem.ts,
// model/system/*.ts and model/weapon/*.ts. The class files use `this: Any` and prototype assignment, so the
// compiler does not check their definitions against these; each fits every definition (widest parameters,
// union of returns, `undefined` where a definition falls off the end or returns bare).

/** Methods every system has (ShipSystem.prototype), and optional ones some system classes add. */
export interface ShipSystemMethods {
    applyDraftState(state: DraftState | null | undefined, phase?: number): void;
    canActivate(): boolean;
    doVerifyAmmoUsage(currShip: Ship): boolean; // AmmoMagazine only; gamedata calls it behind a name check
    doVerifyAmmoUsageFighter(currFighter: ShipSystem): boolean; // AmmoMagazine only (a flight's craft); likewise
    canIncreaseAnything(ship?: Ship): boolean; // AdaptiveArmorController (takes the ship) / HyachComputer only; gamedata calls it behind a name check
    checkSelfInterceptSystem(): boolean;
    doIndividualNotesTransfer(): boolean | undefined; // most return true/false; 7 fall off the end (undefined)
    doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem | null | undefined): FireOrder[] | FireOrder | undefined; // TYPE-ODDITY: BallisticTorpedo / TrekPhotonTorpMultiKelly return one order, not an array; weaponManager wraps it
    doMultipleSelfIntercept(ship: Ship): void;
    isDestroyed?(): boolean; // TYPE-ODDITY: no system class defines it; UI/confirm.ts railDestroyed calls it only if present ("defensive")
    getDraftState(phase: number): DraftState | null;
    hasMaxBoost(): boolean | number; // TYPE-ODDITY: PakmaraPlasmaWeb returns its maxBoostLevel (a number); every other definition a boolean
    initBoostableInfo(): this;
    initializationUpdate(): this;
    isScanner(): boolean;
    isSpecialAbilityActive(ability: string): boolean;
    onBoostDecrease(): void;
    onBoostIncrease(): void;
    addInfo(): void; // subclass hook; called behind class checks the compiler cannot follow
    // Types holes 20: subclass hooks called on a system looked up by name (getSystemByName), which the compiler cannot follow.
    canSelectAnything(): boolean; // hyachSpecialists
    forecastDetectionTorvalus(ship: Ship, detection?: number): boolean; // ShadingField
    forecastDetectionTrek(ship: Ship): boolean; // CloakingDevice
    getFCAllocated(FCIndex: number): number; // hyachComputer
    isDetectedMine(ship: Ship): boolean; // mineStealth
    isDetectedStealth(ship: Ship): boolean; // stealth
    isDetectedTorvalus(ship: Ship, detection?: number): boolean; // ShadingField
    isDetectedTrek(ship: Ship): boolean; // CloakingDevice
    isMineRevealed(ship: Ship): boolean; // mineStealth
    isMineRevealedToOpponent(ship: Ship): boolean; // mineStealth
    canSelectForAbduction?(ship: Ship): boolean;
    chargesVortexUpkeep?(): boolean;
    continueAbduction?(): boolean;
    continueVortexMaintain?(): boolean;
    getAbductionOrder?(): FireOrder | null;
    getAbductionPowerDraw?(): number;
    getChargeBoostPowerDraw?(): number;
    getCoursePlan?(shooter?: Ship): CoursePlan | null; // SensorChargeTransceiver; null when the shooter cannot be resolved
    getDefensiveHitChangeMod?(target: Ship, shooter: Ship, weapon: Weapon): number;
    getReachableHexes(plan: CoursePlan | null): HexCoord[]; // subclass hook; called behind class checks the compiler cannot follow. plan: getCoursePlan's
    getRepeatableBoost?(amount: number): number;
    getVortexUpkeepDraw?(): number;
    isCharged?(blastersNeeded: number): boolean;
    isJealousElint(): boolean; // required: called right after `instanceof ElintScanner` (still legacy-typed)
    isJumpBoost?(): boolean;
    isMaintainingVortex?(ship?: Ship): boolean;
    isTriadNode(): boolean; // required: called right after `instanceof CnC`
    getDeclaredArea?(): DeclaredArea | null; // area-declaring systems; callers check `typeof` first
    canMaintainVortex?(): boolean; // jump engines; callers check `typeof` first
    onTurnOff(ship: Ship): void; // subclass hook; called behind class checks the compiler cannot follow
    onTurnOn(ship: Ship): void; // subclass hook; called behind class checks the compiler cannot follow
    recalculateFireOrders(shooter: Ship, fireOrderNo: number): void; // subclass hook; called behind class checks the compiler cannot follow
    refreshData?(): void;
    refreshHangarTooltip?(): void;
    removeAbductionOrder(): void; // subclass hook; called behind class checks the compiler cannot follow
    restoreFiringBase?(): void;
    // used by ShipSystem.prototype's own methods
    afterDraftRestore?(phase?: number): void; // optional: classes that keep draft state (no definition reads the phase)
    canDeactivate(): boolean;
    // React system menus (React batch 4)
    doActivate(): void; // subclass hook: activatable classes only; called after canActivate() (the compiler cannot follow)
    doDeactivate(): void; // subclass hook: likewise, after canDeactivate()
    getActivateLabel?(): string; // SystemActivation checks `typeof` first
    getDeactivateLabel?(): string;
}

/** Methods every weapon has (Weapon.prototype), and optional ones some weapon classes add. */
export interface WeaponMethods {
    getDeclaredArea(): DeclaredArea | null;
    setFiringMode(mode: number): void;
    translateFCtoD100txt(fireControl: (number | null)[]): string;
    removeAllMultiModeSplit(ship: Ship, target?: Ship | null): void;
    changeFiringMode(mode?: number): void; // AmmoMissileRackTriad passes a mode on; Weapon.prototype's takes none
    removeMultiModeSplit(ship: Ship, target: Ship | null): void; // weaponManager.removeFiringOrderMulti passes null (all targets); the definitions that read it check it first
    checkFinished(fireOrders?: FireOrder[]): boolean; // TYPE-ODDITY: only HyperplasmaMatrix reads an argument (fireOrders.length); weaponManager calls it with none
    getAmmo(fireOrder?: FireOrder | null): Any; // a missileArray entry (provisional: missileArray is Record<string, Any>) or null
    getFiringModeDisplayName(fireOrder?: FireOrder | null): string | null;
    getInterceptRating(): number;
    getModeNameForEnemy(fireOrder: FireOrder): string;
    recalculateForIntercept(add: boolean): void;
    shieldInteractionDefense(target: Ship, shooter: Ship, shield: ShipSystem, mod: number): number;
    calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number, fireOrder?: FireOrder): number; // subclass hook; called behind `specialHitChanceCalculation`, which the compiler cannot follow
    calculateSpecialRangePenalty(distance: number, target?: Ship, calledid?: number, fireOrder?: FireOrder): number; // subclass hook; called behind `specialRangeCalculation`, which the compiler cannot follow
    canDeclareManualIntercept?(ship: Ship): boolean;
    canWeaponInterceptAtAll(weapon: Weapon): boolean; // subclass hook; called behind class checks the compiler cannot follow
    checkReinforcement(shooter: Ship, target: Ship): boolean; // subclass hook; called behind `reinforceAmount != null`, which the compiler cannot follow
    declareManualIntercept?(ship: Ship, ball: IncomingBallistic, mode: number): number;
    doMultipleHexFireOrders?(shooter: Ship, hexpos: HexCoord, preferredTargetId?: number | null): FireOrder[] | FireOrder | undefined;
    doSpecialTargeting(shooter: Ship, target: Ship, system: ShipSystem | null | undefined): boolean; // subclass hook; called behind `hasSpecialTargeting`, which the compiler cannot follow
    getFiringHex(shooter: Ship, weapon: Weapon): Offset; // subclass hook; called behind `hasSpecialLaunchHexCalculation`, which the compiler cannot follow
    getIncomingDiceText?(fireOrders: FireOrder[]): string;
    getIncomingDisplayName?(fireOrder?: FireOrder): string | undefined; // TYPE-ODDITY: the ballistics menu passes a fire order; the one definition (HyperplasmaCutter) ignores it
    getIncomingShotCount(fireOrder: FireOrder): number; // subclass hook; called behind class checks the compiler cannot follow
    getInterceptOrderMode?(mode?: number): number; // TYPE-ODDITY: weaponManager passes the current mode; no definition reads it (each returns a fixed mode)
    getInterceptPoolKey?(ship: Ship): string;
    getOrderSetDamage?(fireOrder: FireOrder): number;
    getRemainingDice?(): number;
    getRemainingSetDamage?(): number;
    getSpareInterceptCapacity?(): number;
    isCraftEligible?(flight: Ship): boolean;
    isHexOnFiringArc?(shooter: Ship, hexpos: HexCoord): boolean;
    isPosOnSpecialArc(shooter: Ship, position: Offset): boolean; // subclass hook; called behind `specialArcs`, which the compiler cannot follow
    isSpentLocked?(): boolean;
    onFireOrderCreated?(fire: FireOrder): FireOrder | undefined;
    resolveFireOrder?(dice: number, setDam: number, shooter: Ship, target: Ship, fireid: string, calledid: number, chance: number): void; // fireid: "shooter_weapon_n", as weaponManager builds it
    // used by Weapon.prototype's own methods
    checkForWastedShots(): boolean;
    getAnimationColourCss(): string | null;
    getTurnsloaded(): number;
    updateFiringModeData(): void;
}

// Hangar records (types track, session 22): from the local games (1,358 hangarUsage entries, 9 docked ships) and
// HangarOps.php where the data has no example; the pending orders are client-built (UI/confirm.ts, DeploymentDock).

/** One row of a hangar's contents (HangarOps: the auto-filled shuttles, a docked flight, an integrated fighter). */
export interface HangarUsageEntry {
    phpclass: string;
    name: string;
    flightSize: number;
    hangarType: string;
    customFtrName?: string;
    dockedFlightId?: number; // a flight that docked here
    dockedTurn?: number;
    fragment?: boolean; // part of a flight split across hangars
    occupancy?: HangarOccupancy[]; // how a docked flight spreads across hangars
    boxesPerCraft?: number; // set when not 1 (0.5, 2, ...)
    unitSize?: number; // TYPE-ODDITY: hangarShared.boxesPerCraftForEntry falls back to it, but no server entry carries it (HangarOps uses the class)
    regenTurn?: number;
    regenerated?: boolean; // HangarOps: set once the docked flight has regrown (one-shot per dock cycle)
    cannotLaunch?: boolean;
    displayName?: string; // TYPE-ODDITY: the Hangar tooltip reads it as a label before `name`, but neither the server nor the client sets it
}

/** A Hangar tooltip row: a committed hangarUsage entry, or a pending deploy/dock projected into the bay. */
export interface HangarDisplayEntry extends HangarUsageEntry {
    _pending?: 'deploying' | 'recovering';
}

/** A docked flight's share of one hangar. */
export interface HangarOccupancy {
    systemId: number;
    boxes: number;
}

/** A ship docked in a docking bay (`shipsDocked`). */
export interface DockedShipRecord {
    shipId: number;
    phpclass: string;
    boxes: number;
    dockTurn: number;
    deploy?: boolean;
}

/** A flight's dock or deploy-start order: `count` craft, or the whole flight when absent. */
export interface PendingFlightOrder {
    flightId: number;
    count?: number;
}

/** A docking bay's queued ship order (dock, launch or deploy-start); `thrustLeft` on docks (bayShipOrderFor). Orders queued
 *  by the client carry `boxes` and `phpclass`; orders hydrated from the server's notes are `{shipId, thrustLeft?}` only
 *  (DockingBay::cleanShipOrders), so the client looks those two up (bayOrderBoxes / bayOrderClass). */
export interface BayShipOrder {
    shipId: number;
    boxes?: number;
    phpclass?: string;
    thrustLeft?: number;
}

/** A ship riding into or out of a docking bay this turn (HangarOps::beginBayShipAttach). */
export interface AttachingShipRecord {
    shipId: number;
    phpclass: string;
    boxes: number;
    startTurn: number;
    dir: 'in' | 'out';
}

/** An LCV's launch or deploy-start order on a rail. */
export interface LcvShipOrder {
    shipId: number;
}

/** The LCV committed to a rail. */
export interface DockedLcvRecord {
    shipId: number;
    dockTurn: number;
    railDmgAtDock: number;
}

/** A hangar's fighter launch order (confirm's launch dialog): `size` craft of `phpclass`. */
export interface HangarLaunchOrder {
    phpclass: string;
    size: number;
    dockedFlightId?: number;
    direction?: number;
}

/** An LCV's dock order on a rail. */
export interface PendingLcvDockOrder {
    shipId: number;
    thrustLeft: number;
}

/** One leg of a SensorChargeTransceiver course (getCoursePlan's `legs`): what the renderer draws and the map marks. */
export interface CourseLeg {
    from: HexCoord;
    to: HexCoord;
    bearing: number | null; // measureLeg's getHexDirection; only legal legs are kept
    length: number;
    turnCost: number; // manoeuvres paid at `from`
    targetId: number | null; // the unit named at the waypoint this leg ends on (readWaypointTarget)
}

/** SensorChargeTransceiver.getCoursePlan's result (model/weapon/special.ts): the course as the client understands it.
 *  The method builds it in two steps (the budget fields and markers are set after the legs), always all present on return. */
export interface CoursePlan {
    shooter: Ship; // carried for measureLeg's launch-arc check
    origin: HexCoord;
    waypoints: HexCoord[]; // flight order, origin not included
    legs: CourseLeg[];
    hexes: HexCoord[]; // every hex entered, origin excluded, deduplicated
    hexesUsed: number;
    manoeuvresUsed: number;
    hexesLeft: number;
    manoeuvresLeft: number;
    boost: number;
    boostLeft: number;
    lastBearing: number | null; // null before the first leg
    head: HexCoord; // where a further leg starts
    receiver: Ship | null; // the friendly ship whose transceiver takes the charge (only looked for once a course exists)
    markers: HexCoord[]; // getCourseMarkers; the doc comment's `text` is no longer set (2026-09-08 ruling)
}
/** getCoursePlan's plan while it is being built: the legs come first, the budget fields and markers after. */
export type CoursePlanDraft = Omit<CoursePlan, 'boostLeft' | 'hexesLeft' | 'manoeuvresLeft' | 'markers'> & Partial<CoursePlan>;
