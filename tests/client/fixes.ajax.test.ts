/**
 * ts-client-fixes, ajaxInterface.js: faction loads (getShipsForFaction / _sendRequest) shared the `submiting` flag with the
 * game poll and the submits. A faction picked while a poll was in flight was parked in nextFaction, which only a faction
 * load's own `complete` ever sends, so it was never requested (the Store showed "Loading ships…" for good); a faction load
 * in flight made a Ready (submitGamedata) return without sending, and its `complete` cleared a flag the poll or submit
 * had set. Faction loads now have their own flag (submitingFaction). As the other fixes.* tests: the TS answers as the
 * UNPATCHED legacy where it worked, as intended where it was wrong, and as the patched legacy everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const KEYS = ['gamedata', '$', 'jQuery', 'confirm', 'ajaxInterface'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

type Kind = 'raw' | 'patched' | 'ts';
interface World { A: Any; reqs: Any[]; log: string[] }

function world(kind: Kind): World {
    localStorage.clear();
    sessionStorage.clear();
    const reqs: Any[] = [];
    const log: string[] = [];
    const fake$: Any = (sel: Any, ctx?: Any) => jq(sel, ctx);
    fake$.Deferred = jq.Deferred;
    fake$.ajax = (opts: Any) => { reqs.push(opts); return {}; };
    const gamedata = {
        gameid: 7, turn: 1, gamephase: -2, activeship: null, thisplayer: 1, selectedSlot: 1, status: 'LOBBY', ships: [],
        waiting: true, lastUpdateTimestamp: 0,
        goToWaiting: () => log.push('goToWaiting'), parseServerData: () => log.push('parseServerData')
    };
    const confirm = { exception: (d: Any) => log.push('exception ' + JSON.stringify(d)), error: () => log.push('error') };
    const globals = { $: fake$, jQuery: fake$, gamedata, confirm, document, localStorage, sessionStorage };
    if (kind !== 'ts') {
        const G = createLegacyWorld(['client/ajaxInterface.js'], globals, kind === 'raw');
        return { A: G.ajaxInterface, reqs, log };
    }
    const { document: _d, localStorage: _l, sessionStorage: _s, ...own } = globals;
    Object.assign(w, own);
    loadPortedFiles(['client/ajaxInterface.js'], window);
    return { A: w.ajaxInterface, reqs, log };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const urls = (W: World) => W.reqs.map((o) => String(o.url).split('?')[0] + ' ' + o.type);
const finish = (opts: Any, data: Any) => { opts.success(data, 'success', { status: 200 }); opts.complete({ status: 200 }, 'success'); };

/** A poll is in flight when the player picks a faction; then the poll ends, then (if it was sent) the faction load. */
async function factionDuringPoll(kind: Kind) {
    const W = world(kind);
    const got: string[] = [];
    W.A.requestGamedata();
    await flush();
    const pollBusy = W.A.submiting;
    W.A.getShipsForFaction('Narn', (d: Any) => got.push('ships ' + Object.keys(d).join()), () => got.push('err'));
    const afterClick = { urls: urls(W), submiting: W.A.submiting, parked: !!W.A.nextFaction };
    finish(W.reqs[0], { turn: 1 });
    await flush();
    const afterPoll = { urls: urls(W), submiting: W.A.submiting };
    const faction = W.reqs.find((o) => String(o.url).startsWith('gamelobbyloader.php'));
    if (faction) finish(faction, { Narn: { ship: 1 } });
    return { pollBusy, afterClick, afterPoll, got, submiting: W.A.submiting, log: W.log };
}

/** A faction load is in flight when the player readies (submitGamedata); then the faction load ends. */
async function readyDuringFactionLoad(kind: Kind) {
    const W = world(kind);
    W.A.getShipsForFaction('Narn', () => W.log.push('ships'), () => W.log.push('err'));
    W.A.submitGamedata();
    await flush();
    const afterReady = { urls: urls(W), submiting: W.A.submiting };
    finish(W.reqs[0], { Narn: {} });
    return { afterReady, submitingAfterFactionDone: W.A.submiting, log: W.log };
}

/** As raw legacy: a second faction picked while one loads is sent when the first finishes; the same one is not resent. */
async function twoFactions(kind: Kind) {
    const W = world(kind);
    W.A.getShipsForFaction('Narn', () => W.log.push('Narn'), () => W.log.push('err'));
    W.A.getShipsForFaction('Centauri', () => W.log.push('Centauri'), () => W.log.push('err'));
    const queued = urls(W).length;
    finish(W.reqs[0], { Narn: {} });
    const bodies = W.reqs.map((o) => o.data);
    if (W.reqs[1]) finish(W.reqs[1], { Centauri: {} });
    W.A.getShipsForFaction('', () => W.log.push('empty'), () => W.log.push('err'));
    return { queued, bodies, log: W.log, idle: [W.A.submiting, W.A.currentFaction, W.A.nextFaction] };
}

describe('ajaxInterface faction loads have their own busy flag', () => {
    it('a faction picked during a poll is requested at once (raw legacy parked it and never sent it)', async () => {
        const ts = await factionDuringPoll('ts');
        expect(await factionDuringPoll('patched')).toEqual(ts);
        expect(ts.pollBusy).toBe(true);
        expect(ts.afterClick).toEqual({ urls: ['gamedata.php GET', 'gamelobbyloader.php POST'], submiting: true, parked: false });
        expect(ts.got).toEqual(['ships Narn']);
        expect(ts.submiting).toBe(false);

        const raw = await factionDuringPoll('raw');
        expect(raw.afterClick).toEqual({ urls: ['gamedata.php GET'], submiting: true, parked: true });
        expect(raw.afterPoll.urls).toEqual(['gamedata.php GET']); // the poll ended; the parked faction was never sent
        expect(raw.got).toEqual([]);
    });

    it('a Ready during a faction load is sent, and the load does not clear its flag (raw legacy dropped the submit)', async () => {
        const ts = await readyDuringFactionLoad('ts');
        expect(await readyDuringFactionLoad('patched')).toEqual(ts);
        expect(ts.afterReady.urls).toEqual(['gamelobbyloader.php POST', 'gamedata.php POST']);
        expect(ts.submitingAfterFactionDone).toBe(true); // the submit is still in flight
        expect(ts.log).toContain('ships');

        const raw = await readyDuringFactionLoad('raw');
        expect(raw.afterReady.urls).toEqual(['gamelobbyloader.php POST']);
        expect(raw.submitingAfterFactionDone).toBe(false);
    });

    it('the faction queue itself works as raw legacy', async () => {
        const ts = await twoFactions('ts');
        expect(await twoFactions('patched')).toEqual(ts);
        expect(await twoFactions('raw')).toEqual(ts);
        expect(ts.queued).toBe(1);
        expect(ts.bodies).toEqual(['{"faction":"Narn"}', '{"faction":"Centauri"}']);
        expect(ts.log).toEqual(['Narn', 'Centauri']);
        expect(ts.idle).toEqual([false, null, null]);
    });
});
