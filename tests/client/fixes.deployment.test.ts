/**
 * ts-client-fixes, deployment: AutoDeploy's Shuffle counted its seed up even when the press was dropped because a plan
 * was still out, so the next press skipped a layout (and, the server mirroring the wings on odd seeds, the next layout
 * came out with the same mirroring as the one before). As the other fixes.* tests: the TS answers as the UNPATCHED
 * legacy where it worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FILE = 'client/renderer/phaseStrategy/AutoDeploy.js';
const w = window as Any;
const KEYS = ['gamedata', 'shipManager', 'webglScene', 'fvFeatures', 'hexagon', '$'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => {
    for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
    vi.useRealTimers();
    document.body.innerHTML = '';
});

function globals(requests: Any[]) {
    const ship = (id: number) => ({ id, userid: 1, shipSizeClass: 3, slot: 1, movement: [{ type: 'start', position: { q: 0, r: 0 } }] });
    const ajax = (opts: Any) => {
        const request: Any = { seed: JSON.parse(opts.data).seed, done(cb: Any) { request.onDone = cb; return request; }, fail(cb: Any) { request.onFail = cb; return request; } };
        requests.push(request);
        return request;
    };
    return {
        gamedata: {
            ships: [ship(1), ship(2)], thisplayer: 1, turn: 1, gamephase: -1, waiting: false, replay: false, status: 'ACTIVE', gameid: 7,
            isMyShip: (s: Any) => s.userid === 1, isTerrain: () => false, showCommitButton: () => undefined
        },
        shipManager: { isDestroyed: () => false, getTurnPlaced: () => 1, isArrivingReinforcement: () => false },
        webglScene: { phaseDirector: { phaseStrategy: null } },
        fvFeatures: { autoDeploy: true },
        hexagon: { Offset: function () { /* unused: nothing is placed */ } },
        $: { ajax }
    };
}

/** Open the panel, then Shuffle; Shuffle again while that plan is out; let it fail; Shuffle once more. The seeds sent. */
function shuffleSeeds(make: (g: Record<string, unknown>) => Any) {
    vi.useFakeTimers();
    document.body.innerHTML = '';
    const requests: Any[] = [];
    const timers = { setTimeout: (...a: Parameters<typeof setTimeout>) => setTimeout(...a), clearTimeout: (id: number) => clearTimeout(id) };
    const AD = make({ ...globals(requests), ...timers }).AutoDeploy;
    const click = () => (document.getElementById('autoDeployShuffle') as HTMLElement).click();
    AD.onButtonClicked();
    click();
    click(); // busy: dropped
    requests[0].onFail();
    click();
    vi.runAllTimers();
    return requests.map((r) => r.seed);
}

describe('AutoDeploy Shuffle while a plan is out', () => {
    it('does not count the seed up, so no layout is skipped', () => {
        const raw = shuffleSeeds((g) => createLegacyWorld([FILE], { document, ...g }, true));
        const patched = shuffleSeeds((g) => createLegacyWorld([FILE], { document, ...g }));
        const ts = shuffleSeeds((g) => { const { setTimeout: _s, clearTimeout: _c, ...own } = g; Object.assign(w, own); loadPortedFiles([FILE], window); return w; });
        expect(raw).toEqual([1, 3]); // the dropped press used up seed 2
        expect(ts).toEqual([1, 2]);
        expect(patched).toEqual(ts);
    });
});
