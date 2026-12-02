/**
 * Identifies the TypeScript client at runtime (.claude/skills/ts-port/SKILL.md).
 *
 * Phase 0 scaffolding: the TS client has no game code yet. game.php / gamelobby.php load it
 * BEFORE the legacy bundle when the tsClient switch is on, so the page still runs entirely on the
 * legacy code and only gains `window.fvClientTs`. That proves the build, the switch and the load
 * order work end to end.
 */

export type ClientPage = 'game' | 'lobby';

export interface ClientTsInfo {
    readonly page: ClientPage;
    readonly phase: number;
}

declare global {
    interface Window {
        fvClientTs?: ClientTsInfo;
    }
}

/** Plan phase the TS client has reached. Bump it as phases complete. */
export const CLIENT_TS_PHASE = 0;

export function registerClientTs(page: ClientPage, target: Window = window): ClientTsInfo {
    const info: ClientTsInfo = Object.freeze({ page, phase: CLIENT_TS_PHASE });
    target.fvClientTs = info;
    return info;
}
