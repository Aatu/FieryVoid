// Enhancement rows (types track, session 22, TYPESCRIPT_CLIENT_PLAN.md Phase 2). In the local games every
// `systemEnhancements` row (65) is [string, string, number, number, number, number, number, string].

/** A bought per-system enhancement (systemEnhancements.ts; officers' placed officers read it too). */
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
