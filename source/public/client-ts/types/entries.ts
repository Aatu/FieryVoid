// The data entries of a ship's lists, as the server sends them (types track, session 5, TYPESCRIPT_CLIENT_LOG.md
// Phase 2): fire orders, EW, movement, damage, criticals and power entries. Fields typed from the real data
// (scripts/ts-port/survey.mjs over every local game) and from what the game-page client reads
// (scripts/ts-port/harvest.mjs).
//
// Every entry here is also built by the client (a new fire order, EW or movement order is created from the
// constructors in model/ and then posted back), so the client-set fields below are optional.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

import type { HexCoord } from './geometry';
import type { Ship } from '../model/ship';
import type { ShipSystem, Weapon } from '../model/shipSystem';
import type { Offset } from '../model/hexagon/Offset';

/** One order to fire: `ships[].systems[].fireOrders[]` (also on a flight's craft systems). */
export interface FireOrder {
    id: number | string; // TYPE-ODDITY: a database id from the server; "shipid_weaponid_n" on an order the client builds
    type: string; // "ballistic", "prefiring" in the local data; "normal", "intercept" ... are made by the client
    shooterid: number;
    targetid: number;
    weaponid: number;
    calledid: number; // -1: no called shot
    turn: number;
    firingMode: number;
    shots: number;
    shotshit: number;
    needed: number;
    rolled: number;
    intercepted: number;
    numInterceptors: number;
    totalIntercept: number;
    damageclass: string;
    notes: string;
    pubnotes: string;
    priority: number;
    resolutionOrder: number;
    rejected: boolean;
    updated: boolean;
    addToDB: boolean;
    armorIgnored: Any[];
    chameleonCalledId: Any; // null in every local game
    chameleonFake: Any; // null in every local game
    chosenLocation: Any;
    linkedHit: Any;
    // TYPE-ODDITY: a hex-targeted order's x and y arrive as numeric strings from the database and as integers
    // when the client has just made the order; the client passes them on to hex maths that accepts both.
    x: number | string;
    y: number | string;
    // --- client-set (never in the data) ---
    chance?: number; // set by the weapons' calculateHitChange / fire-order set-up
    // TYPE-ODDITY: read without a guard by the molecular, particle and slicer code (weapons that set it); in no local data and
    // written by nothing in the client, so required only by the read.
    hitmod?: number; // never on server-built orders (ballistic, ramming): FireOrder has no hitmod
    setDam?: number; // a fixed damage override, read with typeof; written by nothing in the client
    mode?: Any; // TYPE-ODDITY: missile.ts reads `fireOrder.mode`, which no order has (the field is `firingMode`)
    skipAmmoCheck?: boolean;
    gravNetTargetId?: number; // GravityNet's move-hex orders (gravitic.ts): the captured ship the line starts from
}

/** One electronic-warfare allocation: `ships[].EW[]`. */
export interface EWEntry {
    id?: number; // the client's new entries have none until the server saves them
    shipid: number;
    targetid: number;
    turn: number;
    type: string; // "OEW", "DEW", "CCEW", "SDEW", "BDEW", "DIST", "Detect Mines"
    amount: number;
}

/** One movement order: `ships[].movement[]`. */
export interface MovementEntry {
    id: number;
    type: string; 
    turn: number;
    position: HexCoord;
    facing: number;
    heading: number;
    speed: number;
    value: number | string;
    at_initiative: number;
    commit: boolean;
    forced: boolean;
    preturn: number | boolean; // 0 / 1; false on some entries (a 0 / 1 flag the client tests for truth)
    animated: boolean;
    animating: boolean;
    animationtics: number;
    xOffset: number;
    yOffset: number;
    assignedThrust: Array<number | null>; // TYPE-ODDITY: an id-keyed object ({3: 3}) in one local entry
    requiredThrust: Array<number | null>;
}

/** Where a ShipIcon shows a unit (types track, session 27): the fields every icon movement record carries. */
export interface IconPosition {
    turn: MovementEntry['turn'];
    facing: MovementEntry['facing'];
    heading: MovementEntry['heading'];
    position: Offset; // an Offset built from the entry's position (a MovementEntry carries a plain HexCoord)
}

/** One of ShipIcon's own movement records (`ShipIcon.movements`, built by consumeMovement from the ship's MovementEntry
 *  list): one per hex and turn, with the facings and headings the unit turned through there. */
export interface IconMovement extends IconPosition {
    oldFacings: number[];
    oldHeadings: number[];
    type?: MovementEntry['type']; // replay records, and records a later entry in the same hex merged into
    value?: MovementEntry['value'];
}

/** ShipIcon.defaultPosition: the ship's first movement entry, with its pixel offset. */
export interface IconDefaultPosition extends IconPosition {
    offset: { x: number; y: number };
}

/** One damage record: `systems[].damage[]`. */
export interface DamageEntry {
    id: number;
    gameid: number;
    shipid: number;
    systemid: number;
    turn: number;
    fireorderid: number;
    shooterid: number | null;
    weaponid: number | null;
    damage: number;
    armour: number;
    shields: number;
    damageclass: string | null; // DamageEntry::$damageclass is ?string = null on the server
    pubnotes: string;
    destroyed: number | boolean; // 0 / 1 from the database, true / false on entries made by the server this turn
    undestroyed: number | boolean;
    updated: boolean;
}

/** One critical hit: `systems[].criticals[]`. */
export interface CriticalEntry {
    id: number;
    phpclass: string;
    shipid: number;
    systemid: number;
    turn: number;
    turnend: number;
    description: string;
    outputMod: number;
    outputModPercentage: number;
    repairCost: number;
    repairPriority: number;
    inEffect: boolean;
    newCrit: boolean;
    oneturn: boolean;
    forInfo: boolean;
    forceModify: boolean;
    updated: boolean;
    param?: number | Any; // only some criticals; a number, or an object ({id, team, userid}) on a few
    priority?: number; // only some criticals
    preBattle?: boolean; // client-set (battleDamage.ts): the synthetic pre-battle critical rows
}

/** One power record: `systems[].power[]`. */
export interface PowerEntry {
    id: number | null; // null on the client's new entries until the server saves them
    shipid: number;
    systemid: number;
    turn: number;
    type: number; // 1, 2 or 3 (1 is by far the most common)
    amount: number;
    updated?: boolean; // absent on the client's new entries
}

/** One incoming ballistic shot (weaponManager.getAllBallisticsAgainst): a fire order with its shooter and launcher.
 *  TYPE-ODDITY: `shooter` is what gamedata.getShip returned and `weapon` null when the launcher is not found;
 *  `weapon` typed as the Weapon every caller treats it as (types track, session 27). */
export interface IncomingBallistic {
    id: FireOrder['id'];
    fireOrder: FireOrder;
    shooter: Ship;
    weapon: Weapon; // TYPE-ODDITY: null when the launcher is not found (read unguarded by most interception code)
    position?: Offset; // client-set: the ballistics menu's renderTo stores each member's launch hex; getIncomingSourcePos reads it guarded
}

/** One hex-targeted fire order as weaponManager.getAllHexTargetedBallistics lists it (all hex-targeted weapons, not
 *  only ballistics): read by HexTargetedWeaponFireAnimation and ReplayAnimationStrategy. */
export interface HexTargetedFire {
    id: FireOrder['id'];
    fireOrder: FireOrder;
    shots: FireOrder['shots'];
    shooter: Ship;
    weapon: Weapon; // TYPE-ODDITY: assumed found (getAllHexTargetedBallistics reads it unguarded)
}

/** One row of the ballistics menu (ShipTooltipBallisticsMenu's groupByOriginAndHitChange, types track session 27):
 *  identical shots grouped under a representative, members sorted by fire order id. */
export interface BallisticGroup {
    ballistic: IncomingBallistic;
    members: IncomingBallistic[];
    amount: number; // set once the grouping is done: the member count
}

/** What weaponManager.calculataBallisticHitChange prices (types track, session 27): a client-built query naming the
 *  shot's shooter, weapon and target by id, with its fire order (for a homing re-attack's launch hex). The ballistics
 *  menu (getBallisticEntry) adds `fireOrderId` and `position`; getIncomingShotHitChance builds it without them. */
export interface BallisticHitQuery {
    weaponid: ShipSystem['id'];
    targetid: FireOrder['targetid'];
    shooterid: Ship['id'];
    fireOrder: FireOrder;
    fireOrderId?: FireOrder['id'];
    position?: Offset;
}

/** One damage entry as the fire display shows it: weaponManager.getAll(Pre)FireOrdersForDisplayingAgainst's
 *  `damagesCaused` (types track, session 23) - a client-built copy of a DamageEntry's fields plus the damaged system. */
export interface DisplayedDamage {
    armour: DamageEntry['armour'];
    damage: DamageEntry['damage'];
    damageclass: DamageEntry['damageclass'];
    destroyed: DamageEntry['destroyed'];
    system: ShipSystem; // TYPE-ODDITY: getSystem's result, null for a ship or system not found (never in the data)
}

/** An intercept of a displayed fire (getAllFireOrdersForDisplayingAgainst's `intercepts`). */
export interface DisplayedIntercept {
    fireOrder: FireOrder;
    shooter: Ship;
    weapon: Weapon;
}

/** One resolved fire order against a target, as weaponManager.getAll(Pre)FireOrdersForDisplayingAgainst build it for
 *  the replay's fire animation (AllWeaponFireAgainstShipAnimation's `incomingFire`): a client-built record that WRAPS
 *  the fire order (`fireOrder`), not a fire order itself. */
export interface IncomingFire {
    id: FireOrder['id'];
    fireOrder: FireOrder;
    shots: FireOrder['shots'];
    hits: FireOrder['shotshit'];
    firingMode: FireOrder['firingMode'];
    shooter: Ship; // TYPE-ODDITY: getShip / getSystem results, null when not found (never in the data)
    weapon: Weapon;
    targetSystem: ShipSystem | null; // the called system; null when the order calls none
    damagesCaused: DisplayedDamage[];
    intercepts?: DisplayedIntercept[]; // the normal fire's only (getAllFireOrdersForDisplayingAgainst)
}
