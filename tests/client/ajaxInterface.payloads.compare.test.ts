/**
 * client/ajaxInterface.js (TS, against recordings of what legacy answered), the request-building half: construcGamedata / submitGamedata (every phase,
 * owned / unowned / gate units, movement / EW / power / fire orders filtered by turn with the old ones spliced out of
 * the live ships, ammo and missile arrays, fighters, officers / missions / damage / enhancement claims, the manifest
 * fields, the CPU-slot flag), constructSavedShips / submitSavedFleet (saveable filter, docked units, mine regrouping,
 * points with the mine premium, surviving flight size), the fleet / slot / criticals / recent-games / ladder
 * requests and callServer's dispatch, the success / error handlers (confirm.exception / error / fleetNotice), the
 * blocking overlay, and the request queue as the seeded replies come back. Polling and faction steps run too, at
 * a lower rate, and here on localhost (the isLocal timing). The harness is tests/client/support/ajaxScenario.ts.
 */
import { describe, expect, it } from 'vitest';
import { ajaxUrls, entries, recorderCalls, runTs, stepOutcomes } from './support/ajaxScenario';
import { expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const HTML = ['<div id="global-blocking-overlay" style="display:none"></div>', ''];
const SEEDS = Array.from({ length: 14 }, (_, i) => i + 1);

describe('ajaxInterface payloads', () => {
    const all: Any[] = [];
    it('every seed: the whole log', async () => {
        const logs: unknown[][] = [];
        for (const seed of SEEDS) logs.push(await runTs(seed, 'payloads', 200, HTML[seed % 2]!));
        await expectRecordedForAll('ajaxInterface.payloads.seeds', logs, (l) => l, 0);
        await expectRecordedForAll('ajaxInterface.payloads.firstSeed', logs[0]!, (e) => e, 250);
        for (const [i, seed] of SEEDS.entries()) {
            const tsLog = logs[i]! as Any[];
            all.push(tsLog);
            const urls = ajaxUrls(tsLog);
            expect(urls.length, `seed ${seed}: ajax requests`).toBeGreaterThanOrEqual(10);
            const outs = stepOutcomes(tsLog);
            const threw = outs.filter((o: Any) => 'threw' in o).length;
            expect(threw / outs.length, `seed ${seed}: share of throwing steps`).toBeLessThan(0.2);
        }
    }, 120_000);

    it('guards: every major branch reached across seeds', () => {
        const log = all.flat();
        const urls = new Set(ajaxUrls(log));
        for (const u of ['gamedata.php', 'saveFleet.php', 'getSavedFleets.php', 'loadSavedFleet.php', 'systemCriticals.php', 'changeAvailabilityFleet.php',
            'deleteSavedFleet.php', 'slot.php', 'recentgameslist.php', 'ladderstandings.php', 'allgames.php']) expect(urls.has(u), u).toBe(true);
        const posts = [...entries(log, "ajax").filter((e) => e[2].url === "gamedata.php" && e[2].type === "POST").map((e) => e[2].data),
            ...entries(log, "step").filter((e) => e[1][0] === "construcGamedata" && e[2].ok).map((e) => ({ ...e[2].ok, ships: { parsed: JSON.parse(e[2].ok.ships) } }))];
        const shipsOf = (d: Any) => (d.ships && d.ships.parsed) || [];
        const counts = {
            gamedataPosts: posts.length,
            withShips: posts.filter((d) => shipsOf(d).length > 0).length,
            gate: posts.filter((d) => shipsOf(d).some((s: Any) => s.systems && !Array.isArray(s.systems))).length,
            cpuSlot: posts.filter((d) => d.cpuSlot === 1).length,
            fighter: posts.filter((d) => shipsOf(d).some((s: Any) => s.flightSize !== undefined)).length,
            ammo: posts.filter((d) => shipsOf(d).some((s: Any) => Object.values(s.systems || {}).some((x: Any) => x && x.ammo && x.ammo.length))).length,
            claims: posts.filter((d) => shipsOf(d).some((s: Any) => s.analystScan || s.officerTransfers || s.fighterMission || s.electricianShunt)).length,
            arrival: posts.filter((d) => shipsOf(d).some((s: Any) => s.arrivalHangar !== undefined)).length,
            savedFleets: entries(log, 'ajax').filter((e) => e[2].url === 'saveFleet.php').length,
            bulkMines2: [...entries(log, 'step').filter((e) => e[1][0] === 'constructSavedShips' && e[2].ok).map((e) => e[2].ok.ships), ...entries(log, 'ajax').filter((e) => e[2].url === 'saveFleet.php').map((e) => e[2].data.ships.parsed || [])].filter((ships: Any) => ships.some((s: Any) => s.bulkBuy === 2)).length,
            bulkMines: entries(log, 'ajax').filter((e) => e[2].url === 'saveFleet.php' && (e[2].data.ships.parsed || []).some((s: Any) => s.bulkBuy > 1)).length,
            minePremium: entries(log, 'step').filter((e) => e[1][0] === 'fleetPointsTotal' && e[2].ok > 100).length,
            fleetNotice: recorderCalls(log, 'confirm.fleetNotice').length,
            exception: recorderCalls(log, 'confirm.exception').length,
            slotError: recorderCalls(log, 'confirm.error').length,
            summarise: recorderCalls(log, 'battleDamage.summariseShip').length,
            departed: recorderCalls(log, 'shipManager.movement.hasCommittedJumpOut').length,
            notes: entries(log, 'doIndividualNotesTransfer').length,
            unknownMethod: entries(log, 'console.error').filter((e) => String(e[1][0]).startsWith('Unknown method')).length,
            retries: entries(log, 'setTimeout').filter((e) => e[3] === '').length,
            parsed: entries(log, 'gamedata.parseServerData').length,
            throws: stepOutcomes(log).filter((o: Any) => 'threw' in o).length
        };
        console.log(JSON.stringify(counts));
        const at: Record<string, number> = { gamedataPosts: 40, withShips: 40, gate: 4, cpuSlot: 8, fighter: 20, ammo: 10, claims: 20, arrival: 20, savedFleets: 15, retries: 30, exception: 40 };
        for (const [k, v] of Object.entries(counts)) expect(v, k).toBeGreaterThanOrEqual(at[k] ?? 3);
    });
});
