/**
 * Legacy vs TS: ReinforcementEntry (client/renderer/phaseStrategy/ReinforcementEntry.js), the "Manage
 * Reinforcements" flow - the doorway menu, the hex pick, the facing hand-off and the jump manifest.
 *
 * The module is the real file of each world; every collaborator (gamedata, shipManager, weaponManager,
 * webglScene, fleetListManager, HangarShared, DeploymentDock, confirm) is a RECORDER (support/recorder.ts)
 * answering only where a branch needs a real value, so the comparison covers every call either version
 * makes, in order. `confirm.fleetDialogShell` is the real confirm.js markup (rebuilt here with the shared
 * jQuery), because the module drives the dialogs it builds from it.
 *
 * The scenario walks the menu (every row kind: openers, a declared opener, gates open / closing / claimed,
 * held exits maintained / lapsing / closing, passengers), the map pick (right-click cancel, off-map, blocked,
 * the facing confirm, a re-check at the tick, a ship replaced mid-pick), and the manifest of every doorway
 * kind (a normal opener with hangar picks and evictions, a legacy opener's fit-or-refuse, a gate, a held
 * exit, an empty one), plus every exported reader with several argument variants. Each step compares its
 * result, the DOM and the fleet's booking state; the recorder log is compared whole.
 *
 * ONE KNOWN, DELIBERATE DIFFERENCE (2026-12-14, TYPESCRIPT_CLIENT_LOG.md): a FIGHTER FLIGHT whose craft carry
 * a Jump Engine (Walker Mapmaker probes) is an opener in TS and is not in legacy - legacy's arrivalEngineOf
 * walked ship.systems, which on a flight are the craft, so a Mapmaker reinforcement could never open its own
 * way in. The main scenario's fleet has no such flight (its flights carry no craft), so it is compared whole
 * and unchanged; the second test below drives the flight case on the TS side and pins legacy's old answer.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';

const FILE = 'client/renderer/phaseStrategy/ReinforcementEntry.js';
const DOM = '<div id="pagecontainer"></div>';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface State {
    allowed: boolean;
    blockAll: boolean;
    capture: { onConfirm: ((facing: number) => void) | null };
    replaced: boolean;
}

function fleet() {
    const engine = (id: number, extra: object = {}) => ({ id, name: 'jumpEngine', fireOrders: [] as Any[], defaultShots: 1, ...extra });
    const hangar = (id: number) => ({ id, name: 'hangar' });
    const bay = (id: number, classes: string[]) => ({ id, name: 'dockingBay', classes });
    const mv = (speed: unknown) => ({ turn: 2, speed });
    const r = { reinforcement: true, arrivalTurn: null, userid: 1 };
    return [
        // Openers in hyperspace.
        // An entrance order of this turn on the engine is NOT an exit declaration.
        { id: 1, name: 'Opener', shipClass: 'Warlock', ...r, movement: [mv(3), mv(6)], cap: 3, hasHangar: true,
            systems: [engine(101, { fireOrders: [{ id: 'entry', turn: 3, damageclass: 'jumppoint' }] }), hangar(102)] },
        { id: 2, name: 'Phaser', shipClass: 'Shadow', ...r, legacyDrive: true, movement: [mv('7')], cap: 2, hasHangar: true, bayClasses: ['Scribe'],
            systems: { a: engine(201), b: hangar(202), c: bay(203, ['Scribe']) } },
        { id: 20, name: 'Spare', shipClass: 'Omega', ...r, arrivalTurn: undefined, movement: [], systems: [null, engine(2001)] },
        // Passengers.
        { id: 3, name: 'Wrecked Drive', shipClass: 'Hyperion', ...r, movement: [mv(4)], cap: 2, bayClasses: ['Scribe'], systems: [engine(301, { destroyed: true }), bay(302, ['Scribe'])] },
        { id: 4, name: 'Flight A', shipClass: 'Starfury', ...r, flight: true, boxes: 1, movement: [mv(12)], systems: [] },
        { id: 5, name: 'Flight B', shipClass: 'Thunderbolt', ...r, flight: true, boxes: 2, movement: [mv(-3)], systems: [] },
        { id: 6, name: 'Scribe', shipClass: 'Scribe', phpclass: 'Scribe', ...r, movement: [mv(5)], systems: [] },
        { id: 7, name: 'Carrier', shipClass: 'Poseidon', phpclass: 'Scribe', ...r, movement: [mv(2)], cap: 2, hasHangar: true, systems: [hangar(701)], arrivalSpeed: '4' },
        { id: 8, name: 'OSAT', shipClass: 'Orion', ...r, osat: true, movement: [mv(5)], systems: [] },
        { id: 22, name: 'Base', shipClass: 'Station', ...r, base: true, movement: [mv(5)], arrivalSpeed: 6, systems: [] },
        { id: 18, name: 'Booked', shipClass: 'Tethys', ...r, arrivalVia: 15, arrivalSpeed: 3, arrivalHangar: null, movement: [mv(1)], systems: [] },
        // Not mine / not waiting.
        { id: 9, name: 'Enemy', shipClass: 'Kotha', ...r, userid: 2, movement: [mv(5)], systems: [engine(901)] },
        { id: 10, name: 'Arrived', shipClass: 'Hermes', ...r, arrivalTurn: 3, movement: [mv(5)], systems: [engine(1001)] },
        { id: 19, name: 'Dead', shipClass: 'Hermes', ...r, destroyed: true, movement: [mv(5)], systems: [engine(1901)] },
        // Gates.
        { id: 11, name: 'Gate Open', shipClass: 'Gate', isGate: true, userid: 3, exitHeld: true, gateEngine: { vortexTurnsOpen: '1', vortexMaxTurns: '4' }, systems: [engine(1101)] },
        { id: 12, name: 'Gate Closing', shipClass: 'Gate', isGate: true, userid: 3, exitHeld: true, gateEngine: { vortexTurnsOpen: 4, vortexMaxTurns: 4 }, systems: [] },
        { id: 13, name: 'Gate Claimed', shipClass: 'Gate', isGate: true, userid: 3, claim: { id: 'c13', damageclass: 'gateexit' }, systems: [] },
        { id: 14, name: 'Gate Wrecked', shipClass: 'Gate', isGate: true, userid: 3, destroyed: true, exitHeld: true, gateEngine: { vortexTurnsOpen: 1, vortexMaxTurns: 3 }, systems: [] },
        { id: 21, name: 'Gate Entrance', shipClass: 'Gate', isGate: true, userid: 3, claim: { id: 'c21', damageclass: 'gate' }, systems: [] },
        // Ships on the board holding an exit.
        { id: 15, name: 'Holder', shipClass: 'Explorer', userid: 1, holds: true, maintaining: true, systems: [engine(1501)] },
        { id: 16, name: 'Lapsing', shipClass: 'Explorer', userid: 1, holds: true, systems: [engine(1601, { canMaintainVortex: () => true })] },
        { id: 17, name: 'Closing', shipClass: 'Explorer', userid: 1, holds: true, systems: [engine(1701, { canMaintainVortex: () => false })] }
    ];
}

/** Box packer standing in for DeploymentDock.planFlightsIntoCarrier: list order, cumulative. */
function pack(host: Any, list: Any[]): number[] {
    let used = 0;
    const out: number[] = [];
    for (const s of list || []) {
        if (!s) continue;
        const ok = s.flight ? !!host.hasHangar : (host.bayClasses || []).includes(s.phpclass);
        const boxes = s.boxes || 1;
        if (ok && used + boxes <= (host.cap || 0)) { used += boxes; out.push(parseInt(s.id, 10)); }
    }
    return out;
}

function world(log: unknown[], state: State, ships: Any[]) {
    const find = (sid: unknown) => (state.replaced && sid == 1 ? undefined : ships.find((s: Any) => s.id == sid));
    const make = createRecorder(log, {
        'shipManager.isDestroyed()': (s: Any) => !!(s && s.destroyed),
        'shipManager.systems.isDestroyed()': (_s: Any, sys: Any) => !!(sys && sys.destroyed),
        'shipManager.movement.isLegacyOpener()': (s: Any) => !!(s && s.legacyDrive),
        'shipManager.movement.getExitHeldBy()': (gid: Any) => (find(gid)?.exitHeld ? { exitFor: gid } : null),
        'shipManager.movement.getMaintainableExitHeldBy()': (s: Any) => (s && s.holds ? { heldBy: s.id } : null),
        'shipManager.power.isMaintainingVortex()': (s: Any) => !!(s && s.maintaining),
        'weaponManager.getGateSignalOrder()': (g: Any) => (g && g.claim) || null,
        'weaponManager.removeGateSignalOrder()': (g: Any) => { g.claim = null; },
        'weaponManager.getVortexHexBlock()': (_o: Any, _e: Any, hex: Any) => (state.blockAll || hex.q === 5 ? 'Something is in the way.' : null),
        'webglScene.customEvent()': (name: string, payload: Any) => { if (name === 'VortexFacingRequested') state.capture.onConfirm = payload.onConfirm; },
        'DeploymentDock.planFlightsIntoCarrier()': pack,
        'HangarShared.isDockHangar()': (sys: Any) => sys.name === 'hangar',
        'HangarShared.bayDocksShipClass()': (sys: Any, ship: Any) => sys.name === 'dockingBay' && sys.classes.includes(ship.phpclass)
    });
    const ext = <T extends object>(path: string, real: T): T => new Proxy(real, {
        get(t: Any, key) { return (typeof key === 'symbol' || key in t) ? t[key] : make(`${path}.${String(key)}`); },
        set(t: Any, key, value) { log.push(['set', `${path}.${String(key)}`, summarise(value)]); t[key] = value; return true; }
    });
    const gamedata = ext('gamedata', {
        turn: 3, gamephase: 1, waiting: false, gamespace: '20x10', ships,
        getShip: (sid: unknown) => find(sid),
        isMyShip: (s: Any) => !!s && s.userid === 1,
        isJumpGate: (s: Any) => !!(s && s.isGate),
        reinforcementsAllowed: () => state.allowed,
        getGateJumpEngine: (g: Any) => g.gateEngine || null
    });
    const confirm = ext('confirm', {
        // client/UI/confirm.js's fleetDialogShell, verbatim in behaviour.
        fleetDialogShell(title: string, subtitle: string, bodyHtml: string, okLabel: string) {
            log.push(['call', 'confirm.fleetDialogShell', title, okLabel]);
            const $ = (window as Any).$;
            const e = $('<div class="confirm"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
            e.addClass('fleetDialog');
            $('<div class="fleetDialogTitle">' + title + '</div>' + (subtitle ? '<div class="fleetDialogSub">' + subtitle + '</div>' : '')
                + '<div class="fleetDialogBody">' + (bodyHtml || '') + '</div>').prependTo(e);
            $('.confirmok', e).attr('data-label', okLabel || 'OK');
            $('.confirmcancel', e).attr('data-label', 'Cancel');
            return e;
        }
    });
    const globals: Record<string, unknown> = {
        gamedata, confirm,
        shipManager: make('shipManager'), weaponManager: make('weaponManager'), webglScene: make('webglScene'),
        fleetListManager: make('fleetListManager'), HangarShared: make('HangarShared'), DeploymentDock: make('DeploymentDock'), UI: make('UI')
    };
    return { globals, gamedata };
}

function scenario(RE: Any, log: unknown[], state: State, ships: Any[], gamedata: Any) {
    const $ = (window as Any).$;
    const out: Record<string, unknown> = {};
    const ship = (sid: number) => ships.find((s: Any) => s.id === sid);
    const booking = () => ships.map((s: Any) => [s.id, s.arrivalVia, s.arrivalSpeed, s.arrivalHangar, toPlain(engineOrders(s))]);
    const engineOrders = (s: Any) => Object.values(s.systems || {}).filter((x: Any) => x && x.name === 'jumpEngine').map((x: Any) => x.fireOrders);
    let n = 0;
    // Something outside the dialogs listening for clicks: the info icon must not reach it.
    $(document).on('click.reinforcementTest', (ev: Any) => log.push(['document click', String(ev.target.className)]));
    const step = (name: string, fn: () => unknown) => {
        log.push(['=== step', name]);
        out[`${String(++n).padStart(3, '0')} ${name}`] = {
            result: outcome(() => summarise(fn())),
            dom: document.body.innerHTML,
            booking: booking(),
            active: RE.isActive(), label: RE.buttonLabel(), highlighted: RE.getHighlightedOpener()
        };
    };
    const menu = () => $('.reinforcementDialog');
    const pick = (sid: number) => $(`input[name='reinforcementOpener'][value='${sid}']`).prop('checked', true).trigger('change');
    const ok = () => $('.reinforcementDialog .confirmok').trigger('click');
    const alt = () => $('.reinforcementDialog .confirmalt').last().trigger('click');
    const tick = (sid: number, on = true) => $(`.reinforcementRider[value='${sid}']`).prop('checked', on).trigger('change');
    const choose = (sid: number, host: unknown) => $(`.reinforcementHangar[data-shipid='${sid}']`).val(String(host)).trigger('change');

    // --- readers over the whole fleet
    step('readers', () => ships.map((s: Any) => [s.id, RE.canOpen(s), summarise(RE.jumpEngineOf(s)), outcome(() => RE.arrivalSpeedOf(s)), RE.manifestOf(s.id).map((x: Any) => x.id)]));
    step('readers: null', () => [RE.canOpen(null), RE.canOpen({}), RE.jumpEngineOf(undefined), outcome(() => RE.arrivalSpeedOf({})), outcome(() => RE.arrivalSpeedOf({ arrivalSpeed: 'x' }))]);
    step('hyperspace', () => [RE.myHyperspaceUnits().map((s: Any) => s.id), RE.declarations(), RE.strandedByCommit().map((s: Any) => s.id)]);
    step('offered', () => {
        const res: unknown[] = [RE.isOffered()];
        gamedata.gamephase = 2; res.push(RE.isOffered()); gamedata.gamephase = 1;
        gamedata.waiting = true; res.push(RE.isOffered()); gamedata.waiting = false;
        state.allowed = false; res.push(RE.isOffered(), RE.myHyperspaceUnits().length, RE.strandedByCommit()); state.allowed = true;
        return res;
    });
    step('plan hangars', () => {
        const riders = [4, 5, 6, 7, 3, 1].map(ship);
        const all = () => true;
        const res: unknown[] = [];
        const picks: Array<(s: Any) => unknown> = [() => null, () => '', () => 1, (s) => (s.flight ? 7 : null), (s) => s.id, () => 99, (s) => (s.id === 6 ? 3 : 1)];
        for (const openerArrives of [true, false]) {
            for (const legacy of [false, true]) {
                for (const chosen of picks) {
                    for (const ticked of [all, (s: Any) => s.id !== 7, (s: Any) => s.id % 2 === 0]) {
                        const plan = RE.planManifestHangars(ship(1), riders, openerArrives, legacy, ticked, chosen);
                        res.push(summarise(plan));
                    }
                }
            }
        }
        return res;
    });

    // --- the menu, every row kind
    step('menu opens', () => RE.onButtonClicked());
    step('menu: refresh', () => RE.refreshMenu());
    step('menu: pick gate claimed', () => pick(13));
    step('menu: pick holder', () => pick(15));
    step('menu: pick lapsing (disabled row forced)', () => pick(16));
    step('menu: lapsing ok -> re-render', () => ok());
    step('menu: closing gate forced, ok -> re-render', () => { pick(12); ok(); });
    step('menu: gate claimed ok -> withdraw signal', () => { pick(13); ok(); });
    step('menu: right-click a row', () => $(".reinforcementRow[data-shipid='11']").trigger('contextmenu'));
    step('menu: info icon', () => $(".reinforcementRow[data-shipid='4'] .reinforcementRowInfo").trigger('click'));
    step('menu: cancel', () => $('.reinforcementDialog .confirmcancel').trigger('click'));
    step('menu: refresh when closed', () => RE.refreshMenu());

    // --- declare an exit with the opener
    step('menu again, pick opener', () => { RE.onButtonClicked(); pick(1); });
    step('choose hex', () => ok());
    step('banner then map: right click cancels', () => RE.onMapClick({ button: 2, hex: { q: 0, r: 0 } }));
    step('map when inactive', () => RE.onMapClick({ button: 0, hex: { q: 0, r: 0 } }));
    step('re-arm via menu', () => { RE.onButtonClicked(); pick(1); ok(); });
    step('map: off the map', () => RE.onMapClick({ hex: { q: 11, r: 0 } }));
    step('map: off the map vertically', () => RE.onMapClick({ button: 0, hex: { q: 0, r: -6 } }));
    step('map: blocked', () => RE.onMapClick({ button: 0, hex: { q: 5, r: 1 } }));
    step('map: edges and game spaces', () => {
        state.blockAll = true;
        const res: unknown[] = [];
        for (const [space, hexes] of [['20x10', [[10, -5], [-10, 5]]], ['-1x-1', [[30, 20], [31, 0], [0, -21]]], ['1x1', [[0, 0], [1, 0]]], ['3x5', [[1, 2], [2, 2]]], [undefined, [[30, 0]]], ['wide', [[31, 0]]]] as Array<[string | undefined, number[][]]>) {
            gamedata.gamespace = space;
            for (const [q, r] of hexes) res.push([space, q, r, RE.onMapClick({ button: 0, hex: { q, r } })]);
        }
        gamedata.gamespace = '20x10';
        state.blockAll = false;
        return res;
    });
    step('map: legal hex', () => RE.onMapClick({ button: 0, hex: { q: 3, r: -2 } }));
    step('facing confirm, blocked at the tick', () => { state.blockAll = true; state.capture.onConfirm!(2); state.blockAll = false; });
    step('facing confirm', () => state.capture.onConfirm!(4));

    // --- the manifest of a normal opener
    step('manifest: tick flight A', () => tick(4));
    step('manifest: tick carrier', () => tick(7));
    step('manifest: flight A into carrier', () => choose(4, 7));
    step('manifest: tick flight B into opener', () => { tick(5); choose(5, 1); });
    step('manifest: scribe and wrecked drive', () => { tick(6); tick(3); choose(6, 3); });
    step('manifest: untick carrier evicts', () => tick(7, false));
    step('manifest: speed steps', () => {
        $(".reinforcementSpeedStep[data-shipid='1'][data-step='1']").trigger('click').trigger('click');
        $(".reinforcementSpeedStep[data-shipid='4'][data-step='-1']").trigger('click');
        $(".reinforcementSpeedStep[data-shipid='5'][data-step='1']").trigger('click');
        $(".reinforcementSpeedStep[data-shipid='6'][data-step='1']").prop('disabled', true).trigger('click');
    });
    step('manifest: speed typed', () => {
        $(".reinforcementSpeed[data-shipid='5']").val('15').trigger('change');
        $(".reinforcementSpeed[data-shipid='6']").val('abc').trigger('change');
        $(".reinforcementSpeed[data-shipid='1']").val('').trigger('change');
        $(".reinforcementSpeed[data-shipid='99']").val('3').trigger('change');
        return $('.reinforcementSpeed').map((_: unknown, el: Any) => el.value).get();
    });
    step('manifest: info icon', () => $(".reinforcementManifestRow[data-shipid='7'] .reinforcementRowInfo").trigger('click'));
    step('manifest: confirm', () => ok());
    step('after declaring', () => [RE.declarations().map((d: Any) => [d.ship.id, d.order.id]), RE.manifestOf(1).map((s: Any) => s.id), RE.strandedByCommit().map((s: Any) => s.id)]);

    // --- the declared opener in the menu: manifest, back, withdraw
    step('menu: declared opener highlighted', () => { RE.onButtonClicked(); pick(1); });
    step('menu: jump manifest', () => alt());
    step('manifest again: untick flight A, back', () => { tick(4, false); $('.reinforcementDialog .confirmalt').trigger('click'); });
    step('menu: pick spare (no declaration)', () => pick(20));
    step('menu: withdraw', () => { pick(1); ok(); });
    step('after withdrawing', () => [RE.declarations().length, RE.getHighlightedOpener()]);
    step('menu: close', () => $('.reinforcementDialog .confirmcancel').trigger('click'));

    // --- a legacy opener: only what fits rides
    step('legacy opener: arm', () => { RE.onButtonClicked(); pick(2); ok(); });
    step('legacy opener: hex', () => RE.onMapClick({ button: 0, hex: { q: -4, r: 4 } }));
    step('legacy opener: facing', () => state.capture.onConfirm!(0));
    step('legacy manifest: tick flight B', () => tick(5));
    step('legacy manifest: tick scribe (no room)', () => tick(6));
    step('legacy manifest: tick flight A', () => tick(4));
    step('legacy manifest: confirm', () => ok());
    step('after legacy', () => [RE.manifestOf(2).map((s: Any) => s.id), RE.strandedByCommit().map((s: Any) => s.id)]);

    // --- gates and held exits
    step('gate manifest from the menu', () => { RE.onButtonClicked(); pick(11); ok(); });
    step('gate manifest: tick and confirm', () => { tick(6); tick(18); ok(); });
    step('held exit manifest from the menu', () => { RE.onButtonClicked(); pick(15); });
    step('held exit: manifest button', () => alt());
    step('held exit: confirm', () => ok());
    step('menu: gate row, manifest button', () => { RE.onButtonClicked(); pick(11); alt(); });
    step('gate manifest: back to menu', () => $('.reinforcementDialog .confirmalt').trigger('click'));
    step('menu: missing ship', () => { $("input[name='reinforcementOpener']:checked").val('404'); alt(); });
    step('menu: missing ship ok', () => { RE.onButtonClicked(); $("input[name='reinforcementOpener']").first().prop('checked', true).val('404'); ok(); });
    step('menu: not mine', () => { RE.onButtonClicked(); $("input[name='reinforcementOpener']").first().prop('checked', true).val('9'); ok(); });
    step('menu: nothing checked, manifest button', () => { RE.onButtonClicked(); $("input[name='reinforcementOpener']").prop('checked', false); alt(); });
    step('menu: alt on closing gate', () => { $("input[name='reinforcementOpener']").first().prop('checked', true).val('12'); alt(); });
    step('menu: alt on spare', () => { $("input[name='reinforcementOpener']").first().prop('checked', true).val('20'); alt(); });
    step('menu: close all', () => $('.reinforcementDialog .confirmcancel').trigger('click'));

    // --- exported gate/held helpers
    step('showGateManifest', () => [RE.showGateManifest(ship(11)), RE.showGateManifest(ship(1)), RE.showGateManifest(null), RE.showGateManifest({ id: 404 })]);
    step('gate manifest: confirm', () => ok());
    step('showGateManifest: claimed gate, nobody left', () => {
        for (const s of ships) if (s.reinforcement && s.id !== 18) s.arrivalVia = s.arrivalVia ?? 11;
        return RE.showGateManifest(ship(13));
    });
    step('clearGateManifest', () => [RE.clearGateManifest(ship(11)), RE.clearGateManifest(null)]);
    step('releaseManifest', () => [RE.releaseManifest(15).map((s: Any) => s.id), RE.releaseManifest(15), RE.releaseManifest('2').map((s: Any) => s.id)]);
    step('stranded variants', () => {
        const res: unknown[] = [RE.strandedByCommit().map((s: Any) => s.id)];
        ship(1).systems[0].fireOrders.push({ id: 'x', turn: '3', damageclass: 'jumpexit' }, { id: 'old', turn: 2, damageclass: 'jumpexit' }, null);
        ship(4).arrivalVia = 1; ship(1).arrivalVia = 1;
        res.push(RE.strandedByCommit().map((s: Any) => s.id));
        ship(20).systems[1].destroyed = true; ship(2).systems.a.destroyed = true;
        res.push(RE.strandedByCommit().map((s: Any) => s.id));
        for (const g of [11, 12, 13, 21]) ship(g).destroyed = true;
        res.push(RE.strandedByCommit().map((s: Any) => s.id));
        ship(15).maintaining = false;
        res.push(RE.strandedByCommit().map((s: Any) => s.id), RE.declarations().map((d: Any) => d.order.id));
        ship(4).arrivalVia = 404;
        res.push(RE.strandedByCommit().map((s: Any) => s.id));
        return res;
    });
    step('nothing can open: error', () => {
        for (const h of [15, 16, 17]) ship(h).holds = false;
        state.allowed = false;
        const res = RE.onButtonClicked();
        state.allowed = true;
        return res;
    });
    step('one opener: straight to the map', () => { ship(20).systems[1].destroyed = false; ship(1).systems[0].destroyed = true; return RE.onButtonClicked(); });
    step('banner cancel', () => document.querySelector('.reinforcementEntryCancel')!.dispatchEvent(new window.MouseEvent('click', { bubbles: true })));
    step('one opener and a held exit: menu', () => { ship(16).holds = true; return RE.onButtonClicked(); });
    step('menu: close', () => { $('.reinforcementDialog .confirmcancel').trigger('click'); ship(16).holds = false; });
    step('one opener declared: menu', () => {
        ship(20).systems[1].fireOrders.push({ id: 'd20', turn: 3, damageclass: 'jumpexit', x: 1, y: 2 });
        return RE.onButtonClicked();
    });
    step('menu: withdraw it', () => { pick(20); ok(); });
    step('menu: close', () => $('.reinforcementDialog .confirmcancel').trigger('click'));
    step('opener replaced mid-pick', () => {
        ship(20).systems[1].destroyed = true; ship(2).systems.a.destroyed = false; ship(1).systems[0].destroyed = false; ship(1).systems[0].fireOrders = [];
        for (const h of [15, 16, 17]) ship(h).holds = true;
        RE.onButtonClicked(); pick(1); ok();
        RE.onMapClick({ button: 0, hex: { q: 1, r: 1 } });
        state.replaced = true;
        state.capture.onConfirm!(1);
        const banner = RE.onMapClick({ button: 0, hex: { q: 1, r: 1 } });
        state.replaced = false;
        return banner;
    });
    step('deactivate', () => [RE.deactivate(), RE.deactivate()]);
    step('empty manifest for an arriving opener', () => {
        for (const s of ships) if (s.reinforcement && s.id !== 1) s.arrivalVia = 2;
        RE.onButtonClicked(); pick(1); ok();
        RE.onMapClick({ button: 0, hex: { q: 2, r: 2 } });
        state.capture.onConfirm!(5);
    });
    step('empty manifest: confirm', () => ok());
    step('held exit with nobody left', () => { RE.onButtonClicked(); pick(15); ok(); });
    step('no hyperspace at all', () => { state.allowed = false; RE.onButtonClicked(); RE.refreshMenu(); state.allowed = true; });
    step('menu with a gate in hyperspace-less game', () => { state.allowed = false; RE.onButtonClicked(); state.allowed = true; });
    step('close everything', () => { $('.reinforcementDialog .confirmcancel').trigger('click'); $(document).off('click.reinforcementTest'); return menu().length; });
    return out;
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('ReinforcementEntry', () => {
    it('makes exactly the calls, DOM and bookings the legacy one makes, step for step', () => {
        const $ = (window as Any).$;
        $.fx.off = true;
        const fresh = (): State => ({ allowed: true, blockAll: false, capture: { onConfirm: null }, replaced: false });

        document.body.innerHTML = DOM;
        const legacyLog: unknown[] = [];
        const legacyShips = fleet();
        const legacyState = fresh();
        const lw = world(legacyLog, legacyState, legacyShips);
        const legacy: LegacyWorld = createLegacyWorld([FILE], { document, $, jQuery: $, ...lw.globals });
        const legacyResult = scenario(legacy.ReinforcementEntry, legacyLog, legacyState, legacyShips, lw.gamedata);
        legacyResult.log = toPlain(legacyLog);
        document.body.innerHTML = DOM;

        const tsLog: unknown[] = [];
        const tsShips = fleet();
        const tsState = fresh();
        const tw = world(tsLog, tsState, tsShips);
        const saved: Record<string, unknown> = {};
        for (const key of Object.keys(tw.globals)) saved[key] = (window as Any)[key];
        Object.assign(window, tw.globals);
        try {
            loadPortedFiles([FILE], window);
            const tsResult = scenario((window as Any).ReinforcementEntry, tsLog, tsState, tsShips, tw.gamedata);
            tsResult.log = toPlain(tsLog);

            // Guards: the scenario reached the flows it is meant to, and mostly without throwing.
            const log = legacyLog.map((entry) => JSON.stringify(toPlain(entry))).join('\n');
            expect(legacyLog.length).toBeGreaterThan(800);
            for (const needle of ['"confirm.fleetDialogShell","Manage Reinforcements"', '"confirm.fleetDialogShell","Jump Point Manifest"', 'VortexFacingRequested',
                'confirm.error', 'confirm.warning', 'weaponManager.removeGateSignalOrder', 'fleetListManager.openShipWindowFor', 'DeploymentDock.planFlightsIntoCarrier',
                'HangarShared.bayDocksShipClass', 'shipManager.power.isMaintainingVortex', 'gamedata.drawIniGUI']) {
                expect(log, needle).toContain(needle);
            }
            const steps = Object.entries(legacyResult).filter(([k]) => k !== 'log') as Array<[string, Any]>;
            const threw = steps.filter(([, v]) => v.result.threw);
            expect(threw.map(([k]) => k)).toEqual([]);
            const booked = legacyShips.filter((s: Any) => s.arrivalVia !== null && s.arrivalVia !== undefined);
            expect(booked.length).toBeGreaterThan(3);
            const html = steps.map(([, v]) => v.dom).join('');
            for (const needle of ['SIGNALLED', 'OPENING', 'RIDING', 'jump point closes this turn', 'Maintain the jump point', 'No room left in its hangars',
                'stays in hyperspace', 'can no longer start in that hangar', 'It is carrying others', 'reinforcementEntryBanner']) {
                expect(html, needle).toContain(needle);
            }

            for (const key of Object.keys(legacyResult)) {
                expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
            }
        } finally {
            Object.assign(window, saved);
            $.fx.off = false;
        }
    });

    /* The deliberate difference (see the header): a Mapmaker flight in hyperspace opens its own way in. Its
       drives sit one level down, one per craft; the flight's ONE engine is the first craft's (the sample
       fighter, systems[1]), which is what the server normalises every flight declaration onto. */
    it('offers a Mapmaker flight as an opener and declares its exit on the sample craft\'s drive (TS only)', () => {
        const $ = (window as Any).$;
        $.fx.off = true;
        const engine = (id: number) => ({ id, name: 'jumpEngine', fireOrders: [] as Any[], defaultShots: 1 });
        const craft = (id: number, gun: number, drive: number) => ({ id, name: 'fighter', systems: { [gun]: { id: gun, name: 'lightChromaticPulsar' }, [drive]: engine(drive) } });
        const r = { reinforcement: true, arrivalTurn: null, userid: 1 };
        const mapmakerFleet = () => [
            { id: 31, name: 'Mapmakers', shipClass: 'Mapmaker Sensor Probes', phpclass: 'MapmakerProbes', ...r, flight: true, legacyDrive: true, movement: [{ turn: 2, speed: 5 }],
                systems: { 1: craft(1, 2, 5), 7: craft(7, 8, 11), 13: craft(13, 14, 17) } },
            // CONTROL: a flight whose craft carry no drive is a passenger, never an opener.
            { id: 32, name: 'Starfuries', shipClass: 'Starfury', phpclass: 'Starfury', ...r, flight: true, movement: [{ turn: 2, speed: 8 }],
                systems: { 1: { id: 1, name: 'fighter', systems: { 2: { id: 2, name: 'particleGun' } } } } }
        ];
        const fresh = (): State => ({ allowed: true, blockAll: false, capture: { onConfirm: null }, replaced: false });

        // Legacy's answer, pinned: the bug this difference fixes.
        document.body.innerHTML = DOM;
        const legacyShips = mapmakerFleet();
        const lw = world([], fresh(), legacyShips);
        const legacy: LegacyWorld = createLegacyWorld([FILE], { document, $, jQuery: $, ...lw.globals });
        expect(legacy.ReinforcementEntry.canOpen(legacyShips[0])).toBe(false);
        document.body.innerHTML = DOM;

        const ships = mapmakerFleet();
        const [mm, fighters] = ships as Any[];
        const sampleDrive = mm.systems[1].systems[5];
        const state = fresh();
        const tw = world([], state, ships);
        const saved: Record<string, unknown> = {};
        for (const key of Object.keys(tw.globals)) saved[key] = (window as Any)[key];
        Object.assign(window, tw.globals);
        try {
            loadPortedFiles([FILE], window);
            const RE = (window as Any).ReinforcementEntry;

            expect(RE.canOpen(mm)).toBe(true);
            expect(RE.jumpEngineOf(mm)).toBe(sampleDrive);
            expect(RE.canOpen(fighters)).toBe(false);
            expect(RE.jumpEngineOf(fighters)).toBe(null);
            expect(RE.isOffered()).toBe(true);
            // Edge values the flight branch must tolerate: a hole, a craft without systems, an empty flight.
            expect(RE.canOpen({ id: 40, flight: true, systems: { 1: null, 7: { id: 7 } } })).toBe(false);
            expect(RE.canOpen({ id: 41, flight: true, systems: [] })).toBe(false);
            expect(RE.jumpEngineOf({ id: 42, flight: true, systems: [null, { id: 1, systems: [null, engine(3)] }] })).toEqual(engine(3));

            // The whole gesture. The flight is the ONLY opener and holds nothing yet, so the button goes
            // straight to the hex pick (the menu's one-row shortcut) - then the hex, then the facing.
            RE.onButtonClicked();
            expect(RE.isActive()).toBe(true);
            RE.onMapClick({ button: 0, hex: { q: 3, r: -2 } });
            state.capture.onConfirm!(2);

            expect(sampleDrive.fireOrders).toEqual([expect.objectContaining({
                type: 'ballistic', shooterid: 31, targetid: -1, weaponid: 5, turn: 3, firingMode: 3, x: 3, y: -2, damageclass: 'jumpexit'
            })]);
            expect(mm.systems[7].systems[11].fireOrders).toEqual([]);
            expect(mm.arrivalVia).toBe(31);
            expect(RE.declarations().map((d: Any) => d.ship.id)).toEqual([31]);
            // The Jump Manifest opens on its own speed row (a Mapmaker carries nobody), and confirms.
            expect($('.reinforcementDialog').length).toBe(1);
            $('.reinforcementDialog .confirmok').trigger('click');
            expect($('.reinforcementDialog').length).toBe(0);
            expect(mm.arrivalVia).toBe(31);

            // Now it holds a declaration, the button opens the menu; withdrawing takes the order and the
            // self-booking both. The drive-less flight is never a row there.
            RE.onButtonClicked();
            expect($(`input[name='reinforcementOpener'][value='31']`).length).toBe(1);
            expect($(`input[name='reinforcementOpener'][value='32']`).length).toBe(0);
            $(`input[name='reinforcementOpener'][value='31']`).prop('checked', true).trigger('change');
            $('.reinforcementDialog .confirmok').trigger('click');
            expect(sampleDrive.fireOrders).toEqual([]);
            expect(mm.arrivalVia).toBe(null);
            expect(RE.declarations()).toEqual([]);
            $('.reinforcementDialog .confirmcancel').trigger('click');
        } finally {
            Object.assign(window, saved);
            $.fx.off = false;
        }
    });
});
