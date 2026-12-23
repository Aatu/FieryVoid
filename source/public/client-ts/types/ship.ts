// The data fields of a game-page ship (the methods are on `Ship` in model/ship.ts, which extends this).
//
// Types track, session 2 (TYPESCRIPT_CLIENT_LOG.md Phase 2): the fields the game-page client reads on ship
// variables (scripts/ts-port/harvest.mjs, owners `ship`, `shooter`, `targetShip`, ...), typed from the real data
// (scripts/ts-port/survey.mjs over every local game). A ship on the board is two halves merged by the Ship
// constructor: the blueprint (`window.staticShips[faction][phpclass]`, the same for every ship of a class) and the
// server's per-ship JSON, which overrides it. A field is required when either half always carries it. Lobby fleet
// entries are blueprints, not Ships: they get their own type.
//
// A fighter FLIGHT is a Ship too (`flight: true`): the same constructor and fields, plus the flight-only ones below,
// and its `systems` are the individual fighter craft (each a system with systems of its own). A variable named
// `ship` that holds one CRAFT (`armour`, `flightid`, ... in baseSystems.ts) is a system, not a Ship.
//
// `Any` with `// provisional` marks a field whose own type comes in a later session (systems, EW, movement, ...).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

import type { OfficerEntry, OfficerTransfer } from './officers';
import type { EnhancementOption, SysEnhSwapPreviews, SysEnhSwapStash, SystemEnhancementOffer, SystemEnhancementRow } from './enhancements';
import type { EWEntry, MovementEntry } from './entries';
import type { PreBattleContents, PreBattleDamage } from './preBattleDamage';
import type { ShipSystem } from '../model/shipSystem';
import { valuesOf } from '../model/accessors';

/**
 * An id-keyed map from PHP. Typed as an object indexed by id (the client indexes it with ids, numeric or string).
 */
// TYPE-ODDITY: these arrive as `[]` when empty (PHP json_encode of an empty array); indexing that by id gives
// undefined just as an empty object would, so the client never notices.
// A PHP array keyed 0..n (a firing mode's figures, a hit chart by location) arrives as a JSON list; indexing it by
// number reads the same as the object would.
export type PhpMap<T> = Record<string, T>;

/**
 * A PHP associative array with named keys (gamedata.rules): an object, or `[]` when it is empty. Typed as the
 * object; on `[]` every field read is undefined, which the readers take as "not set".
 */
export type PhpObject<T> = T;

/** One outer section of a ship (`outerSections[]`): its location, its arc and whether called shots may aim at it. */
export interface OuterSection {
    loc: number;
    min: number;
    max: number;
    call: boolean;
}

/** An Expert Analyst's scan order (`ship.analystScan`, client-set): the ability and the target's id. */
export interface AnalystScan {
    a: string;
    t: number;
}

/** One group of officers or refits a grantor brings free (`officerGrants`, Officers::grantGroups). */
export interface OfficerGrantGroup {
    ids: string[];
    count: number;
    notStructure: boolean;
}

export interface ShipData {
    // --- Identity and ownership (server JSON) ---
    id: number;
    name: string;
    phpclass: string;
    /** A ship variant: the version it was built as (model/shipVariants.ts); absent for the plain class. */
    variantVersionId?: number;
    /** A ship variant's name and owner (the lobby's buy list only). */
    variantName?: string;
    variantOwner?: string;
    faction: string;
    userid: number;
    slot: number;
    team: number; // the blueprint has null; the server JSON always overrides it

    // --- Per-ship state (server JSON) ---
    destroyed: boolean;
    unavailable: boolean;
    rolling: boolean;
    currentturndelay: number;
    iniative: number; // TYPE-ODDITY: "N/A" in the blueprint (and so in lobby entries); always a number on a game ship
    iniativeadded: number;
    iniativebonus: number;
    unmodifiedIniative: number; // the rolled initiative before modifiers (simultaneous movement); null in the blueprint (ShipBlueprint)
    pointCostEnh: number;
    combatValue: number;
    // Walked with for...of since session 10 (was for...in with string keys); recurring reads go through
    // model/accessors.ts (getLastMove, getFirstMove, getPreviousMove).
    movement: MovementEntry[];
    EW: EWEntry[]; // The constructor sets [] when the server omits it.
    // An array, or an id-keyed object (flights' craft; 908 of 5,695 ships in the data). Walked with
    // `valuesOf(x.systems)` since session 11 (the exact equivalent of the old for...in for both shapes).
    systems: ShipSystem[] | PhpMap<ShipSystem>;
    flightSize: number; // flights only (absent on non-flight ships), read in flight branches without a guard
    arrivalTurn: number | null;
    arrivalVia: number | null;
    arrivalIniPenalty?: number;
    hangarLaunchTurn: number | null;
    /** The carrier and bay it was launched from on hangarLaunchTurn (the replay's launch animation); absent for an escape. */
    hangarLaunchFrom?: { carrier: number; hangar: number } | null;
    /** The carrier and bay it (or some of its craft) last docked into, and the turn (the replay's docking animation). */
    hangarDockInto?: { carrier: number; hangar: number; turn: number } | null;
    reinforcement: boolean;
    /** The player's customization of its look (renderer/playerEditable.ts; lobbyAppearance.ts, ShipCustomization.php); absent: none. */
    customization?: import('../renderer/playerEditable').ShipCustomization | null;
    removed: boolean;
    removedTurn: number | null;
    spawned: number; // the constructor sets -1 when the server omits it
    signature: number; // mines and a few terrain units only; lobbyEnhancements' MINE_SIGN adds to it unguarded
    crewTurnDelayMod?: number;
    distanceRangeBonus?: number;
    elintRangeBonus?: number;
    dockedLCVs?: number;
    dockRegeneration?: number; // flights (FighterFlight blueprint): full turns docked before the flight regenerates; 0 on most
    blanketBallistic?: number;
    turnDelayPenalty?: number;
    profileCoating?: 'all' | 'fs' | 'front'; // coated ships only (12 local ships); weaponManager.getProfileCoatingReduction guards it
    profileCoatingMod?: number; // with profileCoating
    integratedFighterCount?: number;
    integratedFighterPerCraft?: number;
    fighterMission?: FighterMissionState; // eligible flights only (FighterMissions::addForJson)
    officers?: OfficerEntry[];
    systemEnhancements?: SystemEnhancementRow[]; // bought per-system rows
    electricianShunt?: Any; // provisional
    attached: PhpMap<Any>; // the constructor sets {} when the server omits it or sends false
    hasAttached: PhpMap<Any>; // likewise
    hasAttachedFacing: PhpMap<Any>;
    skinDancing: PhpMap<Any> | false; // the constructor sets false when the server omits it

    // --- Class data (blueprint) ---
    shipClass: string;
    shipSizeClass: number;
    factionAge: number;
    imagePath: string;
    canvasSize: number;
    pointCost: number;
    pointCostEnh2: number;
    pointCostSysEnh: number;
    bulkBuy: number;
    isd: number | string; // TYPE-ODDITY: in-service date: a number, a label such as "Ancient", or a numeric string
    forwardDefense: number;
    sideDefense: number;
    toHitBonus: number;
    offensivebonus: number; // flights only, read in flight branches without a guard
    accelcost: number | null;
    rollcost: number | null; // null on bases and OSATs
    pivotcost: number | null; // likewise
    turncost: number;
    turndelaycost: number;
    turndelay?: number | null; // flights (FighterFlight::$turndelay; 0 or unset on most). TYPE-ODDITY: ShipInfo renders `turndelay && ...`, so a 0 prints "0"
    freethrust: number; // flights only, read in flight branches without a guard
    halfPhaseThrust: number;
    jinkinglimit: number;
    unitSize: number;
    maxFlightSize: number; // flights only, read in flight branches without a guard
    ewCapacity?: number;
    detectedSignature: number; // DEW mines only; likewise
    minesweeperbonus: number;
    flight?: boolean; // true on fighter flights (which are Ships); absent or false otherwise
    base: boolean;
    smallBase: boolean;
    SixSidedShip?: boolean; // BaseShip's public field; read with a guard (buildHitChart)
    osat: boolean;
    mine: boolean;
    agile: boolean;
    gravitic: boolean;
    nonRotating: boolean;
    trueStealth: boolean;
    ignoreManoeuvreMods: boolean;
    canPreOrder: boolean;
    jumpedWithCarrier: boolean;
    Enormous: boolean;
    Huge: number; // TYPE-ODDITY: a number (0/1...) where its sibling Enormous is a boolean
    hasNavigator?: boolean;
    minesweeper?: boolean;
    remoteControl?: boolean;
    mindrider?: boolean;
    submarine?: boolean;
    unTargetable?: boolean;
    mineType?: string;
    facingArrow?: string;
    hangarRequired: string;
    enhancementTooltip: string;
    enhancementOptions: EnhancementOption[]; // the constructor sets [] outside the lobby when absent
    ballisticPicks?: number;
    ballisticSlots?: number;
    quartermasterPicks?: number;
    hexOffsets?: Array<{ q: number; r: number }> | null; // the constructor sets null when neither half has it
    outerSections: OuterSection[];
    structures: PhpMap<number>; // structure system ids by location
    hitChart: PhpMap<PhpMap<string>>; // by location: d20 roll => system name
    fighters: PhpMap<number>; // hangar capacity by craft type ({} or [])
    customFighter: PhpMap<number>; // craft by custom fighter name ({} or [])
    // blueprint fields only the lobby reads (every ship carries them in its blueprint half)
    variantOf: string;
    occurence: string; // TYPE-ODDITY: the spelling is the server's
    limited: number;
    unofficial: boolean | string; // TYPE-ODDITY: a boolean, or a label string (3 of 2,990 blueprints)
    isCombatUnit: boolean;
    critRollMod: number;
    notes: string;
    customFtrName?: string; // flights
    noHangarRequired?: boolean; // flights
    outOfTier: PhpMap<number>; // [] or an object of tier exceptions (EMINE: 2)
    officerFleet?: PhpMap<{ max?: number; notWith?: string[] }>; // blueprints: per officer id
    officerGrants?: PhpMap<OfficerGrantGroup[]>; // blueprints: grantor => the groups it brings free (Officers::grantGroups)
    officerLabels?: PhpMap<string>; // blueprints: officer id => faction-specific name

    // --- Set by the client (never in the data) ---
    // provisional: typed from usage in later sessions; each is written somewhere in the client.
    deploymove?: Any;
    detached?: boolean;
    arrivalHangar?: number | null; // client-set: reinforcement plan, the carrier it arrives in
    arrivalSpeed?: number | null; // client-set: reinforcement plan
    analystScan?: AnalystScan | null; // client-set: an Analyst's scan order (ability, target id)
    fighterMissionOrder?: { m: string; k: number }; // client-set: the pending fighter-mission pick (fighterMissions)
    forcedDeployDock?: boolean;
    pendingDeployDock?: { carrierId: number; hangarId: number }; // client-set: a flight queued to start in a carrier's hangar (DeploymentDock; hangarId is the first bay used)
    pendingLcvDeployDock?: { carrierId: number; railId: number; bay?: boolean }; // client-set: an LCV queued onto a rail, or (bay: true, railId = the bay) a ship into a Docking Bay (DeploymentDock)
    officerTransfers?: OfficerTransfer[];
    preBattleDamage?: PreBattleDamage; // TYPE-ODDITY: `[]` when empty (PHP array()); see types/preBattleDamage.ts
    preBattleCritDesc?: Record<string, string>; // critical class => description (a loaded fleet's critDesc)
    preBattleCritSeen?: Record<string, string[]>; // "bucket:ref" => critical classes once offered (battleDamage.critMemory)
    preBattleHealthSeen?: Record<string, number>; // "bucket:ref" => remembered remaining health (battleDamage.rememberHealth)
    shuntSplit?: Any;
    troopEnh?: boolean; // lobbyEnhancements' troop marker; officers.ts also clears it in game
    systemEnhancementOffers?: SystemEnhancementOffer[]; // lobby blueprints only (not in the local data: the server's offer switch is off)
    systemEnhancementSwapPreviews?: SysEnhSwapPreviews;
    sysEnhSwap?: SysEnhSwapStash; // client-set by systemEnhancements.applySwaps (its SWAP_KEY)
    htmlContainer?: Any;
    shipclickableContainer?: Any;
    _originalFighters?: Any;
    _elintModules?: Any;
    _elintModulesOf?: Any;
    _hasRestrictedHangar?: Any;
    _initializingSystems?: boolean; // model/ship.ts: guards the lazy systems getter
    // Session 9 (read once gamedata.ships was typed; on few ships in the data):
    commandControl?: boolean; // true on 9 ships
    deploysInHangar?: boolean; // blueprints; true on a few
    mustPivot?: boolean; // blueprints; true on one
    vortexHolderId?: number | null; // a ship id while held in a vortex; null on blueprints
    warLeaderTaunt?: number; // the turn a War Leader officer taunted (Officers.php); not in the local data
}

/**
 * Fields only lobby units have: lobbyEnhancements' once-only markers (`engEnh`, `ammoAEnh`, `elMrnEnhShip`, ...;
 * set to true when applied, back to false on reset) and a few fields the fleet-building code sets.
 */
export interface LobbyShipFields {
    advEngEnh?: boolean;
    amethsEnh?: boolean;
    ammoAEnh?: boolean;
    ammoAMLEnh?: boolean;
    ammoBEnh?: boolean;
    ammoBLBEnh?: boolean;
    ammoBLHEnh?: boolean;
    ammoBLWEnh?: boolean;
    ammoBMLEnh?: boolean;
    ammoCEnh?: boolean;
    ammoCMLEnh?: boolean;
    ammoDEnh?: boolean;
    ammoFEnh?: boolean;
    ammoHEnh?: boolean;
    ammoHFEnh?: boolean;
    ammoHHEnh?: boolean;
    ammoHLREnh?: boolean;
    ammoHMEnh?: boolean;
    ammoHSEnh?: boolean;
    ammoHULREnh?: boolean;
    ammoIEnh?: boolean;
    ammoJEnh?: boolean;
    ammoKEnh?: boolean;
    ammoKKEnh?: boolean;
    ammoLEnh?: boolean;
    ammoLFEnh?: boolean;
    ammoLHEnh?: boolean;
    ammoLSEnh?: boolean;
    ammoMEnh?: boolean;
    ammoMFEnh?: boolean;
    ammoMHEnh?: boolean;
    ammoMLBEnh?: boolean;
    ammoMLREnh?: boolean;
    ammoMLWEnh?: boolean;
    ammoMSEnh?: boolean;
    ammoPEnh?: boolean;
    ammoSEnh?: boolean;
    ammoXEnh?: boolean;
    ammoZEnh?: boolean;
    azurfEnh?: boolean;
    azursEnh?: boolean;
    crimsEnh?: boolean;
    deployEnh?: boolean;
    diffEnh?: boolean;
    edfRangeEnh?: boolean;
    eethEnh?: boolean;
    elMrnEnhShip?: boolean;
    elMarEnhFlight?: boolean; // a flight's, set by setEnhancementsFighter (types session 22)
    exMarEnhFlight?: boolean;
    fervEnhFlight?: boolean;
    eliteEnh?: boolean;
    engEnh?: boolean;
    essanEnh?: boolean;
    exAmmoEnh?: boolean;
    exHAmmoEnh?: boolean;
    exMrnEnhShip?: boolean;
    fbEnh?: boolean;
    fdEnh?: boolean;
    fdumEnh?: boolean;
    fervEnh?: boolean;
    fhEnh?: boolean;
    flEnh?: boolean;
    ftrlEnh?: boolean;
    fyEnh?: boolean;
    gunsightEnh?: boolean;
    hangASEnh?: boolean;
    hangBPEnh?: boolean;
    hangFEnh?: boolean;
    hangMswEnh?: boolean;
    hangOrdEnh?: boolean;
    iffEnh?: boolean;
    jumpAccEnh?: boolean;
    marContEnh?: boolean;
    mineAccEnh?: boolean;
    mineArmEnh?: boolean;
    mineDmgEnh?: boolean;
    mineRangEnh?: boolean;
    mineSignEnh?: boolean;
    navEnh?: boolean;
    obEnh?: boolean;
    poorEnh?: boolean;
    poorTrEnh?: boolean;
    psyEnh?: boolean;
    reaEnh?: boolean;
    sensEnh?: boolean;
    shadCtrlEnh?: boolean;
    shellHBEnh?: boolean;
    shellLBEnh?: boolean;
    shellMBEnh?: boolean;
    slugEnh?: boolean;
    sparkEnh?: boolean;
    srEnh?: boolean;
    swEnh?: boolean;
    thrEnh?: boolean;
    thsdEnh?: boolean;
    tsEnh?: boolean;
    vulnEnh?: boolean;
    enhancementsApplied?: boolean;
    bpLimitRemaining?: Any; // provisional: checkChoices' Breaching Pod bookkeeping
    IFFSystem?: boolean; // lobbyEnhancements' IFF marker
    loaded?: boolean; // set when a saved fleet is loaded
    preBattleCritTransient?: Any; // provisional
}

/** One fighter-mission history row (FighterMissions::addForJson): turn, mission id, key ship (own team only), free pick (0/1). */
export interface FighterMissionEntry {
    t: number;
    m: string;
    k?: number;
    f: number;
}

/** An eligible flight's `fighterMission`: its history, plus `z` = 1 when an opponent's CSP is in zone (addZoneForJson). */
export interface FighterMissionState {
    h: FighterMissionEntry[];
    z?: number;
}

/** One unit row of a loaded saved fleet (ajaxInterface.loadSavedFleet's `ships`): the server's ship JSON before
 *  `new Ship`, plus which pre-battle damage kinds the saved fleet had. */
export type SavedFleetUnit = ShipData & { preBattleAvailable?: PreBattleContents };
