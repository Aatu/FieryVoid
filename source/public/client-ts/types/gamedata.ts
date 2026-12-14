// The page's `window.gamedata` (types track session 6). Built from frontend usage and the local games' data
// (scripts/ts-port survey: 613 game documents).
//
// One global, two objects: game.php's is the gamedata.ts literal with the server JSON copied over it by
// parseServerData (`GameData`); the lobby's is the gamelobby.ts literal with the lobby's server JSON (`LobbyGameData`).
// `Window.gamedata` is `SharedGameData` (below): `GameData` plus the lobby's own members as optional.
// The lobby-only files see `LobbyGameData` through a module-level `declare const window: LobbyWindow` (types only,
// no JS emitted). TYPE-ODDITY: shared files run on the lobby page too, where their `gamedata` is the lobby object.
import type { HexCoord } from './geometry';
import type { PhpMap, ShipData } from './ship';
import type { Ship, ShipBlueprint } from '../model/ship';
import type { Weapon } from '../model/shipSystem';
import type { createGamedata } from '../gamedata';
import type { createGamelobby } from '../gamelobby';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// `rules`: arrives as `[]` when the game has none (an empty PHP array), read as an object everywhere.
// TYPE-ODDITY: typed as the object; on `[]` every field read is undefined, which the code treats as "off".
/** A jump point forming this turn, shown to enemy viewers (`slots[].formingExits[]`, TacGamedata). */
export interface FormingExit {
    x: number;
    y: number;
    facing: number;
    phase: number; // 1 for a legacy drive; nothing in the client reads it
}

/** The Edjd abductions' public state (EdjdAbduction::publish): chains by target id, and the costs. */
/** One abduction chain (EdjdAbduction::publish): power-turns so far (`total`, in halves) against the target's `cost`. */
export interface AbductionChain {
    cost: number;
    since: number;
    total: number;
}

export interface Abductions {
    chains: PhpMap<AbductionChain>;
    costs: PhpMap<number>;
}

export interface GameRules {
    initiativeCategories?: number;
    allowMines?: number;
    allowReinforcements?: number;
    asteroids?: number;
    desperate?: number;
    emStorm?: number;
    gravityWell?: number;
    nebula?: number;
    ladder?: boolean;
    moons?: Any; // provisional: terrain rules
    dustAndMeteors?: Any; // provisional: terrain rules
    dustZone?: Any; // provisional: terrain rules
    terrainLayout?: Any; // provisional: terrain rules
    terrainDrift?: Record<string, number>; // TerrainDriftRule: {asteroids: 1, meteors: 1}, only the kinds ticked; not in the local data
    friendlyFire?: number; // not in the local data; compared to 1 (FriendlyFireRule)
    fleetTest?: number; // not in the local data; compared to 1 (FleetTestRule)
}

// A player slot (types track session 7): the server's PlayerSlot (source/server/model/BaseClasses.php), the same JSON in
// game and lobby. Every field is on all 1,239 slots of the local games.
export interface Slot {
    slot: number;
    team: number;
    playerid: number;
    playername: string;
    name: string;
    points: number; // -1 when unset
    lastturn: number;
    lastphase: number;
    waiting: number | boolean; // 0 / 1 from the server; TYPE-ODDITY: fleetList sets `true` until the next refresh
    surrendered: number | null; // the turn the slot surrendered, null while it fights
    depx: number;
    depy: number;
    deptype: string; // "box"
    depwidth: number;
    depheight: number;
    depavailable: number; // the turn the slot may deploy
    fleetValueAdjust: number;
    reinforcementCount: number;
    reinforcementPoints: number;
    formingExits: FormingExit[]; // jump points forming, for enemy viewers (TacGamedata: x, y, facing, phase); empty in the local data
    // A delayed slot's units not yet arrived, summarised for viewers outside its team (2026-12-14; 0 / [] otherwise).
    delayedCount: number;
    delayedPoints: number;
    jumpPointHexes: { x: number; y: number }[]; // its committed entry hexes on the placement turn, each once
}

// What the server JSON fills in on both pages (each page's parseServerData), or the literals declare as placeholders.
interface CommonFields {
    turn: number;
    gamephase: number;
    // TYPE-ODDITY: a ship id, -1 for none, or an array of ids (empty in the local data; getActiveShips checks).
    activeship: number | number[];
    gameid: number;
    // By slot number. Walked with `for (const slot of Object.values(slots || {}))` (was for...in; session 8).
    // TYPE-ODDITY: null in the lobby literal and absent in the game one until the server data arrives.
    slots: PhpMap<Slot>;
    rules: GameRules;
    thisplayer: number;
    waiting: boolean;
    status: string; // "ACTIVE", "SURRENDERED", "FINISHED"; the lobby's "LOBBY"
    gamespace: string; // "42x30"; null in the game literal until the server data arrives
    selectedSlot: number | null; // the selected slot's number
}

// The game object's fields that its literal declares with a placeholder (`null`, `Array()`, `{}`), that parseServerData
// copies in, or whose inferred type is useless.
export interface GameFields extends CommonFields {
    name: string;
    description: string;
    lastUpdateTimestamp: number;
    blockedHexes: HexCoord[];
    isStealthPresent: boolean;
    areMinesPresent: boolean;
    ships: Ship[]; // walked with for...of (was for...in; session 9)
    selectedShips: Ship[]; // at most one in practice (setSelectedShip replaces it)
    targetedShips: Ship[];
    // The weapons picked for firing (weaponManager.selectWeapon; a fighter's weapon is its system's `.weapon`).
    selectedSystems: Weapon[];
    cpdAdaptation: PhpMap<PhpMap<number>> | null; // Walkers: per team, target faction => adaptation points; null when absent
    edfHexes: PhpMap<{ teams: PhpMap<number> }> | null; // Walkers: "q,r" => the teams whose EDF field covers it; null when absent
    edfNetHexes: HexCoord[] | null;
    abductions: Abductions | null; // Walkers: EdjdAbduction::publish; null when absent
    edfNetPreview: HexCoord[] | null; // client-set: PhaseStrategy.syncEdfNetPreview (buildEdfNetPreview, or null outside its phases)
    // Colour tables, indexed by team without a guard (the index is taken modulo the length).
    teamBaseColors: LooseList<number[]>;
    teamBaseColorsMultiTeam: LooseList<number[]>;
    // Name-keyed tables (literal objects or `{}` in the source, read with any key).
    preOrderToggleSystems: Record<string, string>;
    blueprintFetchAttempted: Record<string, boolean>;
    // TYPE-ODDITY: defined on neither page; CnC's initiative projection feature-tests it after getShip.
    getShipById?: (id: Any) => Ship;
}

// The lobby object's fields: the lobby's server JSON (gamelobby.ts parseServerData), and what its literal declares as
// `null` / `{}` or sets later.
export interface LobbyFields extends CommonFields {
    // The fleet being bought: blueprints (Store entries and copies of them).
    // TYPE-ODDITY: may have holes - removing a unit `delete`s its entry; loops use Object.values (skips holes).
    ships: ShipBlueprint[];
    maxpoints: number;
    allShips: PhpMap<Any>; // faction name -> blueprint list; TYPE-ODDITY: null until the factions load, read unguarded
    builderMaxPoints: number | null;
    inServiceDate: number | null; // the In-Service Date year, or null
    rolledFaction: string | null; // lobby state: a faction row's data-faction
    storeFaction: string | null; // lobby state: the Store's faction
    storeCategory: string | null;
    lobbyModalOpener: Record<string, Any>; // modal id -> the element focused when it opened
    cpuFilterState: boolean | null; // lobby state: cpuSlotSelected() when the filters last ran
    cpuSlots: PhpMap<{ level: string }> | null; // CPU seats by slot number (Manager::addCpuSlots); null when the game has none
    cpuFactions: string[] | null; // AIConfig::READY_FACTIONS; null when the game has none
    isCreator: boolean;
    CPU_MISSING_SYSTEMS: Record<string, string[]>; // looked up by any mount name
}


/** The game page's server JSON (TacGamedata, gamedata.php / ajax polls), as gamedata.ts parseServerData reads it. */
export interface ServerGameData {
    id: number;
    last_update?: number; // APCu timestamp; read behind a guard
    turn: number;
    phase: number;
    activeship: CommonFields['activeship'];
    slots: PhpMap<Slot>;
    rules: GameRules;
    name: string;
    description: string;
    forPlayer: number;
    waiting: boolean;
    status: string;
    gamespace: string;
    blockedHexes: HexCoord[];
    isStealthPresent: boolean;
    areMinesPresent: boolean;
    cpdAdaptation?: GameFields['cpdAdaptation']; // the Walkers fields: absent or null in an ordinary game (read with `|| null`)
    edfHexes?: GameFields['edfHexes'];
    edfNetHexes?: GameFields['edfNetHexes'];
    abductions?: GameFields['abductions'];
    ships: ShipData[]; // in the game's order; walked with for...in (its keys index gamedata.ships)
}

/** gamelobbyloader.php's answer: faction => phpclass => blueprint (the shape of `window.staticShips`), or `{ error }`. */
export type BlueprintFile = Record<string, Record<string, ShipBlueprint>> & { error?: unknown };

// An array whose index reads stay loose (`Any`): for arrays legacy indexes without a guard, often with a for...in key.
export type LooseList<T> = T[] & { [index: number]: Any; [key: string]: Any };

type GameLiteral = ReturnType<typeof createGamedata>;
type LobbyLiteral = ReturnType<typeof createGamelobby>;

export type GameData = Omit<GameLiteral, keyof GameFields> & GameFields;
export type LobbyGameData = Omit<LobbyLiteral, keyof LobbyFields> & LobbyFields;

// `Window.gamedata`: the game object, plus the lobby object's own members as optional - the files both pages load
// reach for them on the lobby page (mostly behind `typeof ... === 'function'`); on the game page they are absent.
type LobbyOnly = Omit<LobbyGameData, keyof GameData>;
// Lobby members shared code calls without a guard (confirm.ts's buy dialogs, which only the lobby opens): required.
type LobbyUnguarded = 'getShipByType' | 'getPristinePointCost' | 'lastShipNumber';
export type SharedGameData = GameData & Partial<Omit<LobbyOnly, LobbyUnguarded>> & Pick<LobbyOnly, LobbyUnguarded>;

// For the lobby-only files: `declare const window: LobbyWindow;` at module level.
export type LobbyWindow = Omit<Window, 'gamedata'> & { gamedata: LobbyGameData };
