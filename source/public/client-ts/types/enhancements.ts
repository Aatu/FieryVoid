// Enhancement rows (types track, session 22, TYPESCRIPT_CLIENT_LOG.md Phase 2). In the local games every
// `systemEnhancements` row (65) is [string, string, number, number, number, number, number, string].

/** A bought per-system enhancement (systemEnhancements.ts; officers' placed officers read it too). */
import type { ShipSystem } from '../model/shipSystem';
import type { ShipSystemData } from './system';

/** A system's `sysEnhBase` (systemEnhancements.rememberBase, types holes 32): the blueprint values a refit overwrote,
 *  each a deep copy, keyed by field name. The appliers read the named ones back; revert() copies every one back by name. */
export type SysEnhBase = Partial<Pick<ShipSystemData, 'intercept' | 'interceptArray' | 'fireControl' | 'fireControlArray' | 'armour' | 'output' | 'tohitPenalty' | 'damagePenalty' | 'data'>> & { [field: string]: unknown };

/** A ship's `sysEnhSwap` (systemEnhancements.applySwaps): the systems a swap refit replaced, by id, and the ids it appended. */
export interface SysEnhSwapStash {
    replaced: Record<string, ShipSystem>;
    appended: number[];
}

/** A lobby blueprint's `systemEnhancementSwapPreviews` (Enhancements.php: mounts orbital id => the id of the system a swap
 *  refit replaces; templates class name => that class's serialised system). `[]` (PHP array()) when the hull has none. */
export interface SysEnhSwapPreviews {
    mounts?: Record<string, number>;
    // The blueprint half of a system (the static ship file's serialised system, as the lobby's blueprint systems): only
    // the fields its class sets; SystemFactory fills the rest when buildSwapSystem builds it.
    templates?: Record<string, Partial<ShipSystemData>>;
}

/** A refit or placed officer removed from a ship (systemEnhancements.dropDestroyed, officers.dropUngranted), as describeRemoved names it. */
export interface RemovedEnhancement {
    enhID: string;
    label: string;
    points: number;
    systemid?: number; // not on a ship-level officer's grant (officers.dropUngranted)
    systemName?: string;
    grantorLabel?: string;
}

export type SystemEnhancementRow = [enhID: string, label: string, count: number, limit: number, total: number, step: number, systemid: number, sysname: string];

/** One enhancement a unit can buy (types track, session 26): the server's row (Enhancements.php, Officers.php,
 *  HangarOps.php), `[id, name, count bought, limit, price, price step, picked from choices, choices]`. Every local
 *  blueprint row has the first seven; Officers.php also builds six-element rows (a target's granted count).
 *  The choices (Chameleon Suite's disguises, profile coatings) are `[value, label]` pairs or plain numbers. */
export type EnhancementOption = [
    id: string,
    name: string,
    count: number,
    limit: number,
    price: number,
    priceStep: number,
    isOption?: boolean,
    choices?: Array<[string, string] | number>,
    choicePrices?: number[], // a price per choice (Enhancements.php's Stealth Coating); read by gamedata.enhancementOptionCost
];

/** One per-system enhancement a lobby unit may buy (types track, session 26): Enhancements.php's offer row,
 *  `[enhID, limit, price, price step, system id, placed limit]`; the sixth only for officers placed on a system
 *  (how many one ship may carry). Not in the local data (the server's offer switch is off there). */
export type SystemEnhancementOffer = [
    enhID: string,
    limit: number,
    price: number,
    priceStep: number,
    systemid: number,
    placedLimit?: number,
];

/** One offer row: systemEnhancements.menuRowsFor builds it, officers.decorateMenuRows adds the officer fields. */
export interface EnhancementMenuRow {
    enhID: string;
    label: string;
    count: number;
    max: number;
    systemid: number;
    price: number;
    nextPrice: number;
    note: string;
    officer: boolean;
    blocked: string | null; // why it may not be bought now (null/absent: it may)
    fixed?: boolean; // a C&C officer's row (Stage 15): inert ticker
    moveTo?: number[]; // a movable placed officer: the system ids he may move to
    sides?: Array<{ id: string; name: string; current: boolean }> | null; // a Targeter (Stage 19): his two sides
}
