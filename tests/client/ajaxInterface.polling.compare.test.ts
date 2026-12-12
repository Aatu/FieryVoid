/** @vitest-environment-options {"url": "https://fieryvoid.example.org/game.php"} */
/**
 * client/ajaxInterface.js (TS, against recordings of what legacy answered), the timing half, on a non-local host (the payloads test runs on localhost):
 * startPollingGamedata / stopPolling / pollGamedata (the decay ladder and its boundaries, phase -2 with unreadied
 * slots, fleet-test games, hidden tabs, the 300-poll stop, the stuck-submiting reset), requestGamedata (no gameid,
 * the 500 ms localStorage debounce, overlap), the visibilitychange listener the file registers while loading
 * (hidden / visible, no gamedata, not waiting, not polling), the home screen's pollGames / requestAllGames /
 * _sendGameRequest (debounce, queued follow-up), getShipsForFaction / _sendRequest (the per-faction click debounce,
 * nextFaction while busy, the current faction, empty factions, factionVersions cache-busting, sessionStorage caching
 * with the quota fallback, ignored statuses), ajaxWithRetry / _doAjaxWithRetry called directly (retry codes,
 * network errors vs abort, maxAttempts, the serial queue, the returned deferred), plus the payload steps at a lower
 * rate. The harness is tests/client/support/ajaxScenario.ts.
 */
import { describe, expect, it } from 'vitest';
import { ajaxUrls, entries, runTs, stepOutcomes } from './support/ajaxScenario';
import { expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const HTML = ['<div id="global-blocking-overlay" style="display:none"></div>', ''];
// 16 seeds (was 14): with faction loads on their own flag (ts-client-fixes) the seeded paths moved and 14 reached the
// tab-shown request only twice.
const SEEDS = Array.from({ length: 16 }, (_, i) => i + 101);

describe('ajaxInterface polling and retries', () => {
    const all: Any[] = [];
    it('every seed: the whole log', async () => {
        const logs: unknown[][] = [];
        for (const seed of SEEDS) logs.push(await runTs(seed, 'polling', 220, HTML[seed % 2]!));
        await expectRecordedForAll('ajaxInterface.polling.seeds', logs, (l) => l, 0);
        await expectRecordedForAll('ajaxInterface.polling.firstSeed', logs[0]!, (e) => e, 230);
        for (const [i, seed] of SEEDS.entries()) {
            const tsLog = logs[i]! as Any[];
            all.push(tsLog);
            expect(ajaxUrls(tsLog).length, `seed ${seed}: ajax requests`).toBeGreaterThanOrEqual(10);
            const outs = stepOutcomes(tsLog);
            expect(outs.filter((o: Any) => 'threw' in o).length / outs.length, `seed ${seed}: share of throwing steps`).toBeLessThan(0.15);
        }
    }, 120_000);

    it('guards: every major branch reached across seeds', () => {
        const log = all.flat() as Any[];
        const pollDelays = new Set(entries(log, 'setTimeout').filter((e) => e[3] === 'pollGamedata').map((e) => e[2]));
        for (const d of [4000, 6000, 8000, 30000, 1800000, 20000, 60000]) expect(pollDelays.has(d), `poll delay ${d}`).toBe(true);
        expect(pollDelays.has(3000), 'no local timing here').toBe(false);
        const ajax = entries(log, 'ajax');
        // a visibilitychange (tab shown) that fired a request
        let visRequests = 0;
        log.forEach((e, i) => { if (e[0] === 'step' && e[1][0] === 'visibilitychange' && e[1][1] === false && log[i - 1] && log[i - 1][0] === 'ajax') visRequests++; });
        const counts = {
            gamedataGets: ajax.filter((e) => e[2].url === 'gamedata.php' && e[2].type === 'GET').length,
            allgames: ajax.filter((e) => e[2].url === 'allgames.php').length,
            faction: ajax.filter((e) => String(e[2].url).startsWith('gamelobbyloader.php')).length,
            factionVersioned: ajax.filter((e) => String(e[2].url).startsWith('gamelobbyloader.php?v=')).length,
            direct: ajax.filter((e) => e[2].url === 'a.php' || e[2].url === 'b.php').length,
            retries: entries(log, 'setTimeout').filter((e) => e[3] === '').length,
            clearTimeout: entries(log, 'clearTimeout').length,
            stuckReset: entries(log, 'console.warn').filter((e) => String(e[1][0]).includes('stuck')).length,
            tacDebounceWrites: entries(log, 'local.set').filter((e) => e[1] === 'fv_lastTacGamedataRequest').length,
            gamesDebounceWrites: entries(log, 'local.set').filter((e) => e[1] === 'fv_lastGamesRequest').length,
            cached: entries(log, 'session.set').length,
            quota: entries(log, 'session.quota').length,
            evicted: entries(log, 'session.remove').length,
            ignoredStatus: entries(log, 'console.log').filter((e) => String(e[1][0]).startsWith('Faction load issue')).length,
            factionCb: entries(log, 'cb.faction').length,
            factionErr: entries(log, 'cb.factionErr').length,
            deferredDone: entries(log, 'cb.deferredDone').length,
            deferredFail: entries(log, 'cb.deferredFail').length,
            visRequests,
            exception: (log as Any[]).filter((e) => e[0] === 'call' && e[1] === 'confirm.exception').length,
            parsed: entries(log, 'gamedata.parseServerData').length,
            pollStop: entries(log, 'step').filter((e) => e[1][0] === 'pollGamedata' && e[1][1][0] === 300 && e[3][0].pollcount === 0 && e[3][0].poll === null).length,
            chat: entries(log, 'fvChatPoll.observe').length
        };
        console.log(JSON.stringify(counts));
        for (const [k, v] of Object.entries(counts)) expect(v, k).toBeGreaterThanOrEqual(3);
    });
});
