// An officer entry (types track, session 22, TYPESCRIPT_CLIENT_PLAN.md Phase 2): one element of `ship.officers`
// (the server's list, Officers::officersForJson) or of officers.listFor's derived lobby list (officers.derivedEntry:
// `{id, post}`, plus `out`/`how` for a post destroyed before battle). Typed from officers.ts's reads and the local
// games (186 entries: `id` string and `post` integer always; the rest rare or absent), field kinds from the PHP
// row builder at the end of Officers.php where the data has none.

/** What the server sends per officer (Officers::officersForJson); officers.ts reads every field. */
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
