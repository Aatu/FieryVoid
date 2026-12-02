// An officer entry (types track, session 22, TYPESCRIPT_CLIENT_PLAN.md Phase 2): one element of `ship.officers`
// (the server's list, Officers::officersForJson) or of officers.listFor's derived lobby list (officers.derivedEntry:
// `{id, post}`, plus `out`/`how` for a post destroyed before battle). Typed from officers.ts's reads and the local
// games (186 entries: `id` string and `post` integer always; the rest rare or absent), field kinds from the PHP
// row builder at the end of Officers.php where the data has none.

/** What the server sends per officer (Officers::officersForJson); officers.ts reads every field. */
/** ship.officerTransfers: a move ordered this turn (officers.setTransfer), held on the ship until the commit sends it (transferClaims). Client-made only. */
export interface OfficerTransfer {
    id: string; // the officer's registry id
    from: number; // the post he leaves
    to: number; // the post he moves to
}

export interface OfficerEntry {
    id: string; // the registry id, e.g. 'OFF_TARG'
    post: number; // the system id he serves on
    out?: number; // the turn he is out from (0: never served - pre-battle damage); absent while he serves
    how?: string; // why out: 'disabled' | 'killed' | 'moved'
    used?: number; // the turn the Scavenger's save was spent
    moving?: number; // the post he moves to this turn (Stage 10)
    abilities?: Record<string, number>; // ability -> the turn it was spent
    mode?: number; // the Piercing firing mode added for him
    covers?: number[]; // weapon ids an Expert Targeter covers
    reuse?: string[]; // the Specialists an Expert Software Engineer lets the ship reuse now
    pods?: number; // an Expert Troop Leader's pod allowance
    charged?: number; // the unit an Expert Warrior charged this turn
    units?: Record<string, number>; // ability -> unit id an Expert War Leader named
    armed?: string; // a Lucky Captain's feat armed this turn
    disengage?: { ok: boolean; range: number; why: string | null };
    targets?: number[]; // posts a movable officer may move to (Initial Orders)
}

/** The stat additions an officer makes while he serves (officers.REGISTRY `stats`, Officers::apply). */
export type OfficerStats = Partial<Record<'iniativebonus' | 'forwardDefense' | 'sideDefense' | 'toHitBonus' | 'critRollMod' |
    'offensivebonus' | 'freethrust', number>>;

/** One entry of officers.REGISTRY (types track, session 23), written from the literal itself: 46 entries, `id`,
 *  `label` and `summary` on all; the rest only where the officer needs it. MIRROR of Officers::$registry (PHP). */
export interface OfficerDef {
    id: string;
    label: string;
    summary: string;
    post?: string; // the post kind ('cnc', 'engine', 'craft', ...); placed officers have none
    stats?: OfficerStats;
    needs?: string; // a passesNeeds key ('matterWeapon', 'capital', ...)
    adjust?: string; // the name of an officers method that rewrites a stat (only 'navigatorStat')
    movable?: boolean;
    stock?: boolean;
    fleet?: boolean;
    placed?: boolean; // track 2: placed on a system by the player
    abilities?: boolean;
    sameAs?: string; // the officer id he counts as
    anyDamage?: boolean;
    reload?: boolean;
    side?: number;
    switchTo?: string;
    perTurret?: boolean;
    flight?: boolean;
    perMissile?: number;
    multi?: boolean;
    unscaled?: boolean;
    mixesWith?: string[];
    statsOnce?: boolean;
}

/** One entry of officers.WARLEADER_MENU / LUCKY_ABILITIES: an ability's button. */
export interface OfficerAbilityItem {
    id: string;
    name: string;
    note: string;
    order?: boolean; // ordered in Initial Orders (the War Leader's)
}

/** One value of officers.ANALYST_SCAN_TEXT. */
export interface AnalystScanText {
    label: string;
    note: string;
    flightLabel?: string;
    flight?: string;
}

/** A ship-level enhancement row as the officers' price rules read it (types track, session 23): officers.shipRows
 *  (from the blueprint's `enhancementOptions`) or a buy dialog's spinners (confirm.dialogRows). */
export interface ShipLevelRow {
    id: string; // the enhancement id ('OFF_QM', 'IMPR_REA', ...)
    count: number;
    price: number;
    step: number;
}
