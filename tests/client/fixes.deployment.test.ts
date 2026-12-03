/**
 * ts-client-fixes, deployment: AutoDeploy's Shuffle counted its seed up even when the press was dropped because a plan
 * was still out, so the next press skipped a layout (and, the server mirroring the wings on odd seeds, the next layout
 * came out with the same mirroring as the one before). As the other fixes.* tests: the TS answers as the UNPATCHED
 * legacy where it worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { createRecorder } from './support/recorder';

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

/*
 * ts-client-fixes, deployment: the "Manage Reinforcements" menu is not modal, so its button stays clickable; a second
 * press while it was open stacked a second copy (refreshMenu() reaching only the newest). User ruling 2026-12-04: the
 * press is ignored while the menu is open, and every way the menu closes frees it for the next press.
 */
const RE_FILE = 'client/renderer/phaseStrategy/ReinforcementEntry.js';

function reinforcementGlobals() {
    const engine = (id: number) => ({ id, name: 'jumpEngine', fireOrders: [] as Any[], defaultShots: 1 });
    const r = { reinforcement: true, arrivalTurn: null, userid: 1 };
    const ships: Any[] = [
        { id: 1, name: 'Opener', shipClass: 'Warlock', ...r, movement: [{ turn: 2, speed: 5 }], systems: [engine(101)] },
        { id: 4, name: 'Flight', shipClass: 'Starfury', ...r, flight: true, movement: [{ turn: 2, speed: 9 }], systems: [] },
        { id: 11, name: 'Gate', shipClass: 'Gate', isGate: true, userid: 3, exitHeld: true, gateEngine: { vortexTurnsOpen: 1, vortexMaxTurns: 4 }, systems: [] }
    ];
    const make = createRecorder([], {
        'shipManager.isDestroyed()': () => false,
        'shipManager.systems.isDestroyed()': () => false,
        'shipManager.movement.isLegacyOpener()': () => false,
        'shipManager.movement.getExitHeldBy()': (gid: Any) => (gid == 11 ? { exitFor: gid } : null),
        'shipManager.movement.getMaintainableExitHeldBy()': () => null,
        'weaponManager.getGateSignalOrder()': () => null,
        'DeploymentDock.planFlightsIntoCarrier()': () => [],
        'HangarShared.isDockHangar()': () => false,
        'HangarShared.bayDocksShipClass()': () => false
    });
    const ext = <T extends object>(p: string, real: T): T => new Proxy(real, { get: (t: Any, k) => ((typeof k === 'symbol' || k in t) ? t[k] : make(`${p}.${String(k)}`)) });
    const gamedata = ext('gamedata', {
        turn: 3, gamephase: 1, waiting: false, gamespace: '20x10', ships,
        getShip: (sid: unknown) => ships.find((s) => s.id == sid),
        isMyShip: (s: Any) => !!s && s.userid === 1,
        isJumpGate: (s: Any) => !!(s && s.isGate),
        reinforcementsAllowed: () => true,
        getGateJumpEngine: (g: Any) => g.gateEngine || null
    });
    const confirm = ext('confirm', {
        fleetDialogShell(title: string, subtitle: string, bodyHtml: string, okLabel: string) {
            const $ = w.$;
            const e = $('<div class="confirm"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
            e.addClass('fleetDialog');
            $('<div class="fleetDialogTitle">' + title + '</div><div class="fleetDialogSub">' + subtitle + '</div><div class="fleetDialogBody">' + (bodyHtml || '') + '</div>').prependTo(e);
            $('.confirmok', e).attr('data-label', okLabel || 'OK');
            return e;
        }
    });
    return {
        gamedata, confirm, shipManager: make('shipManager'), weaponManager: make('weaponManager'), webglScene: make('webglScene'),
        fleetListManager: make('fleetListManager'), HangarShared: make('HangarShared'), DeploymentDock: make('DeploymentDock'), UI: make('UI')
    };
}

/** Open the menu and press again; then close it each way and press once more. Menus on screen after each step. */
function menuCounts(RE: Any) {
    const $ = w.$;
    const menus = () => $('.fleetDialogTitle').filter((_i: number, el: HTMLElement) => el.textContent === 'Manage Reinforcements').length;
    const pick = (sid: number) => $(`input[name='reinforcementOpener'][value='${sid}']`).prop('checked', true).trigger('change');
    const out: Record<string, unknown> = {};
    RE.onButtonClicked();
    const first = $('.reinforcementDialog')[0];
    pick(11);
    RE.onButtonClicked();
    out.pressedAgain = menus();
    out.sameMenu = $('.reinforcementDialog')[0] === first && $("input[name='reinforcementOpener']:checked").val() === '11';
    $('.reinforcementDialog .confirmcancel').trigger('click');
    out.afterCancel = menus();
    RE.onButtonClicked();
    out.reopenAfterCancel = menus();
    pick(1); $('.reinforcementDialog .confirmok').trigger('click'); // Choose Hex: closes the menu, arms the map pick
    out.afterChooseHex = [menus(), RE.isActive()];
    RE.onButtonClicked(); // Cancel Jump Point
    RE.onButtonClicked();
    out.reopenAfterChooseHex = menus();
    pick(11); $('.reinforcementDialog .confirmalt').last().trigger('click'); // Jump Manifest: menu closes, manifest opens
    out.afterManifest = [menus(), $('.fleetDialogTitle').text()];
    $('.confirmalt[data-label="Back to Manage Reinforcements"]').trigger('click');
    out.reopenFromManifestBack = menus();
    $('.confirm').remove(); // another dialog clearing the screen
    RE.onButtonClicked();
    out.reopenAfterOutsideRemove = menus();
    return out;
}

describe('Manage Reinforcements pressed while its menu is open', () => {
    it('keeps the one open menu, and opens again after every way it closes', () => {
        loadJQuery();
        w.$.fx.off = true;
        const run = (make: () => Any) => { document.body.innerHTML = '<div id="pagecontainer"></div>'; return menuCounts(make()); };
        const legacy = (raw: boolean) => run(() => createLegacyWorld([RE_FILE], { document, $: w.$, jQuery: w.$, ...reinforcementGlobals() }, raw).ReinforcementEntry);
        const raw = legacy(true);
        const patched = legacy(false);
        const keys = Object.keys(reinforcementGlobals());
        const before = Object.fromEntries(keys.map((k) => [k, w[k]]));
        let ts: Any;
        try {
            ts = run(() => { Object.assign(w, reinforcementGlobals()); loadPortedFiles([RE_FILE], window); return w.ReinforcementEntry; });
        } finally {
            for (const k of keys) { if (before[k] === undefined) delete w[k]; else w[k] = before[k]; }
            w.$.fx.off = false;
        }
        expect(raw.pressedAgain).toBe(2); // the old bug: a second, identical menu
        expect(ts).toEqual({
            pressedAgain: 1, sameMenu: true,
            afterCancel: 0, reopenAfterCancel: 1,
            afterChooseHex: [0, true], reopenAfterChooseHex: 1,
            afterManifest: [0, 'Jump Point Manifest'], reopenFromManifestBack: 1,
            reopenAfterOutsideRemove: 1
        });
        expect(patched).toEqual(ts);
    });
});
