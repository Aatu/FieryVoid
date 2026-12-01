// The data fields of a game-page ship (the methods are on `Ship` in model/ship.ts, which extends this).
//
// Types track, session 2 (TYPESCRIPT_CLIENT_PLAN.md Phase 2): the fields the game-page client reads on ship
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

/**
 * An id-keyed map from PHP. Typed as an object indexed by id (the client indexes it with ids, numeric or string).
 */
// TYPE-ODDITY: these arrive as `[]` when empty (PHP json_encode of an empty array); indexing that by id gives
// undefined just as an empty object would, so the client never notices.
export type PhpMap<T> = Record<string, T>;

export interface ShipData {
    // --- Identity and ownership (server JSON) ---
    id: number;
    name: string;
    phpclass: string;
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
    pointCostEnh: number;
    combatValue: number;
    movement: Any; // provisional: movement-entry session. An array, but legacy walks it with for...in (string keys) and splices with them
    EW: Any[]; // provisional: EW-entry session. The constructor sets [] when the server omits it.
    systems: Any; // provisional: ShipSystem session. An array, or an id-keyed object for flights (PhpMap).
    flightSize: number; // flights only (absent on non-flight ships), read in flight branches without a guard
    arrivalTurn: number | null;
    arrivalVia: number | null;
    arrivalIniPenalty?: number;
    hangarLaunchTurn: number | null;
    reinforcement: boolean;
    removed: boolean;
    removedTurn: number | null;
    spawned: number; // the constructor sets -1 when the server omits it
    signature?: number;
    crewTurnDelayMod?: number;
    distanceRangeBonus?: number;
    elintRangeBonus?: number;
    dockedLCVs?: number;
    blanketBallistic?: number;
    turnDelayPenalty?: number;
    integratedFighterCount?: number;
    integratedFighterPerCraft?: number;
    fighterMission?: Any; // provisional: fighter-mission object
    officers?: Any[]; // provisional: officers session
    systemEnhancements?: Any[]; // provisional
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
    rollcost: number; // TYPE-ODDITY: null in a few blueprints (8 in the local games); read without a guard (null -> 0 in arithmetic)
    pivotcost: number; // TYPE-ODDITY: likewise
    turncost: number;
    turndelaycost: number;
    freethrust: number; // flights only, read in flight branches without a guard
    halfPhaseThrust: number;
    jinkinglimit: number;
    unitSize: number;
    maxFlightSize: number; // flights only, read in flight branches without a guard
    ewCapacity?: number;
    detectedSignature?: number;
    minesweeperbonus: number;
    flight?: boolean; // true on fighter flights (which are Ships); absent or false otherwise
    base: boolean;
    smallBase: boolean;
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
    enhancementOptions: Any[]; // provisional: enhancement rows. The constructor sets [] outside the lobby when absent.
    ballisticPicks?: number;
    ballisticSlots?: number;
    quartermasterPicks?: number;
    hexOffsets?: Any[] | null; // provisional; the constructor sets null when neither half has it
    outerSections: Any[]; // provisional
    structures: PhpMap<Any>; // provisional: structure systems by location
    hitChart: PhpMap<Any>; // provisional: hit chart by location
    fighters: Any; // provisional: hangar capacity by craft type ({} or [])
    customFighter: Any; // provisional
    officerFleet?: Any; // provisional: officers session
    officerGrants?: Any;
    officerLabels?: Any;

    // --- Set by the client (never in the data) ---
    // provisional: typed from usage in later sessions; each is written somewhere in the client.
    deploymove?: Any;
    detached?: Any;
    arrivalHangar?: Any;
    arrivalSpeed?: Any;
    analystScan?: Any;
    fighterMissionOrder?: Any;
    forcedDeployDock?: Any;
    pendingDeployDock?: Any;
    pendingLcvDeployDock?: Any;
    officerTransfers?: Any;
    preBattleDamage?: Any;
    preBattleCritDesc?: Any;
    preBattleCritSeen?: Any;
    preBattleHealthSeen?: Any;
    shuntSplit?: Any;
    troopEnh?: Any;
    systemEnhancementOffers?: Any;
    systemEnhancementSwapPreviews?: Any;
    htmlContainer?: Any;
    shipclickableContainer?: Any;
    _originalFighters?: Any;
    _elintModules?: Any;
    _elintModulesOf?: Any;
    _hasRestrictedHangar?: Any;
    _initializingSystems?: boolean; // model/ship.ts: guards the lazy systems getter
}
