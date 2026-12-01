// Enhancement rows (types track, session 22, TYPESCRIPT_CLIENT_PLAN.md Phase 2). In the local games every
// `systemEnhancements` row (65) is [string, string, number, number, number, number, number, string].

/** A bought per-system enhancement (systemEnhancements.ts; officers' placed officers read it too). */
export type SystemEnhancementRow = [enhID: string, label: string, count: number, limit: number, total: number, step: number, systemid: number, sysname: string];
