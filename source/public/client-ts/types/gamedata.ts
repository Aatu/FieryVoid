// The page's `window.gamedata` (types track session 6). Built from frontend usage and the local games' data
// (scripts/ts-port survey: 613 game documents).
//
// One global, two objects: game.php's is the gamedata.ts literal with the server JSON copied over it by
// parseServerData; the lobby's is the gamelobby.ts literal. Shared code reads both through the same name, so the
// type is the game object plus the lobby object's own members.
// TYPE-ODDITY: on each page half of these members are absent (lobby methods on the game page and the other way round).
import type { HexCoord } from './geometry';
import type { PhpMap } from './ship';
import type { Ship } from '../model/ship';
import type { createGamedata } from '../gamedata';
import type { createGamelobby } from '../gamelobby';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// `rules`: arrives as `[]` when the game has none (an empty PHP array), read as an object everywhere.
// TYPE-ODDITY: typed as the object; on `[]` every field read is undefined, which the code treats as "off".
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
    friendlyFire?: number; // not in the local data; compared to 1 (FriendlyFireRule)
    fleetTest?: number; // not in the local data; compared to 1 (FleetTestRule)
}

// Fields the server JSON fills in (parseServerData) or the literal declares with a placeholder (`null`, `Array()`)
// that would otherwise give them a useless inferred type.
export interface GameServerFields {
    turn: number;
    gamephase: number;
    // TYPE-ODDITY: a ship id, -1 for none, or an array of ids (empty in the local data; getActiveShips checks).
    activeship: number | number[];
    gameid: number;
    slots: PhpMap<Any>; // provisional: a Slot session (game and lobby slots differ)
    rules: GameRules;
    name: string;
    description: string;
    thisplayer: number;
    waiting: boolean;
    status: string; // "ACTIVE", "SURRENDERED", "FINISHED"; the lobby's "LOBBY"
    lastUpdateTimestamp: number;
    gamespace: string; // "42x30"; null in the literal until the server data arrives
    blockedHexes: HexCoord[];
    isStealthPresent: boolean;
    areMinesPresent: boolean;
    ships: ShipList;
    selectedSlot: Any; // provisional: a Slot session
    cpdAdaptation: Any; // provisional: Walkers data, null when absent
    edfHexes: Any; // provisional: Walkers data, null when absent
    edfNetHexes: HexCoord[] | null;
    abductions: Any; // provisional: Walkers data, null when absent
    edfNetPreview: Any; // provisional: Walkers data
    // Colour tables, indexed by team without a guard (the index is taken modulo the length).
    teamBaseColors: LooseList<number[]>;
    teamBaseColorsMultiTeam: LooseList<number[]>;
    // Name-keyed tables (literal objects or `{}` in the source, read with any key).
    preOrderToggleSystems: Record<string, string>;
    blueprintFetchAttempted: Record<string, boolean>;
}

// The lobby object's fields that its literal declares as `null` / `{}` or that it sets later (lobby parseServerData).
export interface LobbyFields {
    allShips: PhpMap<Any>; // faction name -> blueprint list; TYPE-ODDITY: null until the factions load, read unguarded
    builderMaxPoints: number | null;
    inServiceDate: Any; // provisional: a date setting (null, string)
    rolledFaction: Any; // provisional: lobby state
    storeFaction: Any; // provisional: lobby state
    storeCategory: string | null;
    lobbyModalOpener: Record<string, Any>; // modal id -> the element focused when it opened
    cpuFilterState: Any; // provisional: lobby state
    cpuSlots: Any; // provisional: a Slot session; null when the game has none
    cpuFactions: Any; // provisional: null when the game has none
    isCreator: boolean;
    CPU_MISSING_SYSTEMS: Record<string, string[]>; // system name -> ...; looked up by any mount name
    // TYPE-ODDITY: defined on neither page; CnC's initiative projection feature-tests it after getShip.
    getShipById?: (id: Any) => Ship;
}

// `gamedata.ships`: array methods and for...of give a Ship; an index read (`ships[i]`, mostly with a for...in key) stays
// loose: legacy reads it without a guard in ~500 places, and under noUncheckedIndexedAccess each would need a `!`
// (the same call as ShipData.movement in session 5). On the lobby page the entries are ShipBlueprints.
// TYPE-ODDITY: lobby entries typed as game Ships.
export type ShipList = LooseList<Ship>;

// An array whose index reads stay loose (`Any`): for arrays legacy indexes without a guard, often with a for...in key.
export type LooseList<T> = T[] & { [index: number]: Any; [key: string]: Any };

type GameLiteral = ReturnType<typeof createGamedata>;
type LobbyLiteral = ReturnType<typeof createGamelobby>;
type Typed = keyof GameServerFields | keyof LobbyFields;
type BothKeys = Exclude<keyof GameLiteral & keyof LobbyLiteral, Typed>;

// Members both literals define (e.g. getShip: by id in game, by phpclass and faction in the lobby): both signatures.
// TYPE-ODDITY: same name, different method per page.
type BothMembers = { [K in BothKeys]: GameLiteral[K] & LobbyLiteral[K] };

export type GameData = Omit<GameLiteral, Typed | BothKeys>
    & Omit<LobbyLiteral, Typed | BothKeys>
    & BothMembers
    & GameServerFields
    & LobbyFields;
