// The pre-battle damage payload (types track, session 19, TYPESCRIPT_CLIENT_PLAN.md Phase 2): `ship.preBattleDamage`,
// what battleDamage.ts reads and writes, plus the per-class critical catalogue it fetches (systemCriticals.php).
// PHP twin: source/server/model/PreBattleDamage.php (wire format in its header). Typed from battleDamage.ts and its
// callers and from the local saved fleets (Manager::loadSavedFleet over every tac_saved_list with damage: lists 65,
// 68, 69, 88, 98, 99 - `sys` and `ftr` buckets, integer `d`, `k` 1, `c` counts; no `p` and no `mne` in the data).
// Game JSON never carries it (ShipCompactor strips it); the lobby and saved fleets do.

/** Bucket names; `BUCKETS` in battleDamage maps each to its kind (KIND_SYSTEM 0, KIND_FIGHTER 1, KIND_MINE 2). */
export type PreBattleBucketName = 'sys' | 'ftr' | 'mne';

/** critical phpclass => count (`c`) or integer param (`p`, only the PARAM_CRITICALS classes). */
export type CritCountMap = Record<string, number>;

/** One damage target: a system (by system id), a fighter (by ordinal 1..flightSize) or a mine copy (by ordinal). */
export interface PreBattleEntry {
    d?: number; // damage points, 1..maxhealth (absent when none)
    k?: number; // 1 when destroyed (absent otherwise); never on `ftr` or `mne` entries
    c?: CritCountMap; // never on `mne` entries
    p?: CritCountMap; // only with `c`, keyed the same way
}

/** ref (system id or ordinal, as a string) => entry. TYPE-ODDITY: a bucket whose keys run 0,1,2... arrives as a JSON
 *  array (PHP); battleDamage.get() turns it into an object, peek() hands it on as is (string-keyed reads work on both). */
export type PreBattleBucket = Record<string, PreBattleEntry>;

/** `ship.preBattleDamage`. TYPE-ODDITY: an empty payload arrives as `[]` (PHP array()); get() normalises it, peek()
 *  and the bucket readers see the array, whose bucket reads give undefined like an empty object's. */
export type PreBattleDamage = Partial<Record<PreBattleBucketName, PreBattleBucket>>;

/** What a payload carries: battleDamage.contents(), and the server's `preBattleAvailable` on a loaded fleet ship. */
export interface PreBattleContents {
    damage: boolean;
    criticals: boolean;
}

/** One critical class in a catalogue's `meta` (PreBattleDamage::criticalCatalogueMeta). */
export interface CritMeta {
    label: string;
    limit: number;
    param: boolean;
    transient: boolean;
}

/** The per-class catalogue (Manager::getSystemCriticals via systemCriticals.php), keyed `phpclass/flightSize`.
 *  `{}` when the request failed, so every field is optional. */
export interface CritCatalogue {
    success?: boolean;
    error?: string;
    phpclass?: string;
    flightSize?: number;
    systems?: Record<string, { crits?: string[]; ssd?: boolean }>; // ordinary ships, by system id
    fighters?: Record<string, string[]>; // flights, by ordinal
    all?: string[]; // PreBattleDamage::$generalCriticals: offered on every target
    meta?: Record<string, CritMeta>;
}
