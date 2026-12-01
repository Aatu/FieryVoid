/**
 * Legacy vs TS: client/savedFleets.js (window.savedFleets and its jQuery ready handler, game.php's Save Fleet
 * panel at the bottom of the OPTIONS tab).
 *
 * The legacy file runs in a sandbox; the port is published onto the real jsdom window by loadPortedFiles (it
 * reads window.savedFleets, gamedata, ajaxInterface and confirm). Both share the page's real jQuery and one
 * jsdom DOM rebuilt per run from the same seed: #gameoptions (present, or absent as in the lobby), the
 * #fleetSavePanel section (maybe with an inline display), #fleetSaveButton and #fleetSaveSummary, any of which
 * may be missing. Each world gets its own gamedata built from the same seed (ships as an array or an id map:
 * own and enemy, string user ids, destroyed / departed, docked in a hangar, Chameleon phantoms, nulls;
 * thisplayer, gamephase, refreshSavedFleets as a function or not). ajaxInterface and confirm are recorders:
 * isSaveableFleetShip answers from the ship's flags (and throws for a broken ship), submitSavedFleet and
 * showSaveFleet keep their callbacks for later steps.
 *
 * Seeded steps: the ready handler (both page shapes), button clicks, 'onshow' triggers on #gameoptions and
 * elsewhere, direct calls of every member, the confirm's OK (with and without the dialog's inputs), the
 * server's reply (with a listId, or none), and fleet changes between them (deaths, docking, new ships,
 * thisplayer / ships / gamedata swapped out, panelState reset) so repeated refreshes hit and miss the cache.
 * After each: the result or error, the body HTML and panelState; the call log records every collaborator call.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';
import { ABSENT, captureListenerErrors, flush, legacyPageWorld, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;

let log: unknown[] = [];
const note = (name: string, args: unknown[]) => { log.push([name, summarise(args)]); };

type Rand = ReturnType<typeof createRandom>;

function makeShip(R: Rand, id: number, me: Any): Any {
    const ship: Any = { id, name: `Ship ${id}`, userid: R.chance(0.6) ? me : R.pick<Any>([2, 3, '1', '2', null]) };
    if (R.chance(0.12)) ship.id = -id;               // Chameleon phantom sheet
    if (R.chance(0.25)) ship.destroyed = true;
    if (R.chance(0.1)) ship.departed = true;
    if (R.chance(0.2)) ship.removed = R.pick<Any>([true, 1, 'hangar']);
    if (R.chance(0.02)) ship.broken = true;
    return ship;
}

interface Fixture { seed: number; missing: Set<string>; inlineDisplay: boolean; gamedata: Any; gamedataAbsent: boolean }

function makeFixture(seed: number): Fixture {
    const R = createRandom(seed);
    const missing = new Set<string>();
    if (R.chance(0.2)) missing.add('gameoptions');
    for (const id of ['fleetSavePanel', 'fleetSaveButton', 'fleetSaveSummary']) if (R.chance(0.1)) missing.add(id);
    const me = R.pick<Any>([1, 1, 1, 2, '1', undefined]);
    const count = R.pick([0, 1, 2, 3, 5, 8]);
    const list: Any[] = [];
    for (let i = 0; i < count; i++) list.push(R.chance(0.05) ? null : makeShip(R, 10 + i, me));
    let ships: Any = list;
    const shipsKind = R.pick(['array', 'array', 'map', 'map', 'absent', 'null']);
    if (shipsKind === 'map') { ships = {}; list.forEach((s, i) => { ships[s ? Math.abs(s.id) : `n${i}`] = s; }); }
    if (shipsKind === 'absent') ships = undefined;
    if (shipsKind === 'null') ships = null;
    const gamedata: Any = { thisplayer: me, gamephase: R.pick([-2, -1, 1, 2, 3, 4, -2]), turn: R.int(0, 12) };
    if (shipsKind !== 'absent') gamedata.ships = ships;
    const refresh = R.pick(['fn', 'fn', 'none', 'string']);
    if (refresh === 'fn') gamedata.refreshSavedFleets = function refreshSavedFleets() { note('gamedata.refreshSavedFleets', []); };
    else if (refresh === 'string') gamedata.refreshSavedFleets = 'refresh';
    return { seed, missing, inlineDisplay: R.chance(0.3), gamedata, gamedataAbsent: R.chance(0.05) };
}

function buildDom(fx: Fixture) {
    const has = (id: string) => !fx.missing.has(id);
    const button = has('fleetSaveButton') ? '<button id="fleetSaveButton">Save Fleet</button>' : '';
    const summary = has('fleetSaveSummary') ? '<p id="fleetSaveSummary">old text</p>' : '';
    const panel = has('fleetSavePanel') ? `<div id="fleetSavePanel"${fx.inlineDisplay ? ' style="display: block;"' : ''}>${button}${summary}</div>` : `${button}${summary}`;
    const prefs = '<div id="prefs"><input type="checkbox" id="prefA"></div>';
    document.body.innerHTML = has('gameoptions')
        ? `<div id="logBody"><div id="gameoptions" class="logPanelEntry">${prefs}${panel}</div><div id="log"></div></div>`
        : `<div id="lobby">${prefs}${panel}</div>`;
}

/** The confirm dialog that showSaveFleet would have built: the inputs doSaveCurrentFleet reads. */
function buildDialog(R: Rand) {
    document.querySelectorAll('.confirm').forEach((el) => el.remove());
    const shape = R.pick(['full', 'full', 'lobby', 'noName', 'none']);
    if (shape === 'none') return shape;
    const name = R.pick(['My Fleet', '', 'A <b>bold</b> & "quoted"', '  spaced  ']);
    const pub = R.chance(0.5) ? ' checked' : '';
    const tr = shape === 'full' ? `<input type="checkbox" id="fleetTransientCritsCheckbox"${R.chance(0.5) ? ' checked' : ''}>` : '';
    const nameInput = shape === 'noName' ? '' : `<input name="fleetname" value="${name.replace(/"/g, '&quot;')}">`;
    document.body.insertAdjacentHTML('beforeend', `<div class="confirm">${nameInput}<input type="checkbox" id="fleetPublicCheckbox"${pub}>${tr}</div>`);
    return shape;
}

interface Pending { submits: Any[]; oks: Any[] }

function makeCollaborators(pending: Pending) {
    const answers: Record<string, unknown> = {
        'ajaxInterface.isSaveableFleetShip()': (ship: Any) => {
            if (ship && ship.broken) throw new Error('broken ship');
            return !!ship && !ship.destroyed && !ship.departed && ship.id >= 0;
        },
        'ajaxInterface.submitSavedFleet()': (_name: unknown, _pub: unknown, cb: Any) => { pending.submits.push(cb); },
        'confirm.showSaveFleet()': (ok: Any) => { pending.oks.push(ok); }
    };
    const make = createRecorder(log, answers);
    return { ajaxInterface: make('ajaxInterface'), confirm: make('confirm') };
}

interface Run { log: unknown[]; shape: unknown; final: unknown }

async function runSteps(world: PageWorld, fx: Fixture, pending: Pending) {
    const R = createRandom(fx.seed * 11 + 5);
    const g = world.g;
    const snap = () => [document.body.innerHTML, g.savedFleets.panelState];
    const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), snap()]); };
    let nextId = 50;

    const n = R.int(30, 50);
    for (let i = 0; i < n; i++) {
        const kind = R.pick(['click', 'click', 'onshow', 'onshow', 'call', 'call', 'call', 'refresh', 'refresh', 'ok', 'reply', 'fleet', 'fleet', 'fleet']);
        if (kind === 'click') {
            const target = R.pick(['#fleetSaveButton', '#fleetSaveButton', '#fleetSavePanel', '#prefA']);
            step(['click', target], () => { const el = document.querySelector(target) as HTMLElement | null; if (!el) return 'no element'; el.click(); return 'clicked'; });
        } else if (kind === 'onshow') {
            const target = R.pick(['#gameoptions', '#gameoptions', '#log', '#fleetSavePanel']);
            step(['onshow', target], () => { $(target).trigger('onshow'); return $(target).length; });
        } else if (kind === 'call') {
            const which = R.pick(['saveableShips', 'saveSummary', 'saveSummary', 'canSaveCurrentFleet', 'saveCurrentFleet', 'saveCurrentFleet', 'doSaveCurrentFleet']);
            if (which === 'doSaveCurrentFleet') {
                const shape = buildDialog(R);
                step(['call', which, shape], () => g.savedFleets.doSaveCurrentFleet());
            } else if (which === 'saveableShips' && !g.gamedata) {
                // A missing gamedata: legacy's bare `gamedata` is a ReferenceError, the port's window.gamedata a
                // TypeError. game.php always defines it, so only "it threw" is compared.
                step(['call', which, 'no gamedata'], () => { try { g.savedFleets.saveableShips(); return 'returned'; } catch { return 'threw'; } });
            } else {
                step(['call', which], () => g.savedFleets[which]());
            }
        } else if (kind === 'refresh') {
            const times = R.int(1, 3);
            for (let t = 0; t < times; t++) step(['refreshSavePanel', t], () => g.savedFleets.refreshSavePanel());
        } else if (kind === 'ok') {
            const ok = pending.oks.length ? pending.oks[pending.oks.length - 1] : null;
            const shape = buildDialog(R);
            step(['ok', shape, !!ok], () => (ok ? ok() : 'no dialog'));
        } else if (kind === 'reply') {
            const cb = pending.submits.shift();
            const response = R.pick<Any>([{ listId: R.int(1, 999) }, { listId: '77' }, {}, null]);
            step(['reply', !!cb, toPlain(response)], () => (cb ? cb(response) : 'no submit'));
        } else {
            const gd = g.gamedata;
            const what = R.pick(['kill', 'kill', 'killAll', 'break', 'dock', 'undock', 'add', 'add', 'drop', 'player', 'phase', 'ships', 'state', 'state', 'refreshFn', 'gamedata']);
            const list: Any[] = gd && gd.ships ? Object.keys(gd.ships).map((k) => gd.ships[k]).filter(Boolean) : [];
            const any = list.length ? list[R.int(0, list.length - 1)] : null;
            if (what === 'kill' && any) any.destroyed = !any.destroyed;
            else if (what === 'killAll') list.forEach((s) => { s.destroyed = true; });
            else if (what === 'break' && any) any.broken = !any.broken;
            else if (what === 'dock' && any) any.removed = true;
            else if (what === 'undock' && any) delete any.removed;
            else if (what === 'add' && gd && gd.ships) {
                const s = makeShip(R, nextId++, gd.thisplayer);
                if (Array.isArray(gd.ships)) gd.ships.push(s); else gd.ships[nextId] = s;
            } else if (what === 'drop' && gd && gd.ships) {
                if (Array.isArray(gd.ships)) gd.ships.pop(); else { const k = Object.keys(gd.ships)[0]; if (k !== undefined) delete gd.ships[k]; }
            } else if (what === 'player' && gd) gd.thisplayer = R.pick<Any>([1, 2, '1', 3, undefined]);
            else if (what === 'phase' && gd) gd.gamephase = R.pick([-2, 1, 2, 4]);
            else if (what === 'ships' && gd) gd.ships = R.pick<Any>([[], null, [makeShip(R, nextId++, gd.thisplayer), makeShip(R, nextId++, gd.thisplayer)]]);
            else if (what === 'state') g.savedFleets.panelState = R.pick<Any>([null, 'true/1/0/0', 'false/0/0/0', 'x']);
            else if (what === 'refreshFn' && gd) gd.refreshSavedFleets = R.chance(0.5) ? function refreshSavedFleets() { note('gamedata.refreshSavedFleets', []); } : undefined;
            else if (what === 'gamedata') world.set('gamedata', gd ? ABSENT : makeFixture(fx.seed + 1).gamedata);
            step(['fleet', what], () => 'ok');
        }
    }
}

const shapeOf = (g: Any) => ({ keys: forInKeys(g.savedFleets), plain: toPlain(g.savedFleets) });

async function run(kind: 'legacy' | 'ts', seed: number): Promise<Run> {
    const fx = makeFixture(seed);
    log = [];
    buildDom(fx);
    const pending: Pending = { submits: [], oks: [] };
    const { ajaxInterface, confirm } = makeCollaborators(pending);
    const stopErrors = captureListenerErrors(note);
    // jQuery 4 hands an error thrown by a ready handler (the bootstrap's refreshSavePanel, e.g. on a broken
    // ship) to $.readyException, which rethrows it from a fresh setTimeout - after the test, as an unhandled
    // error. Record it in the log instead, in both worlds, so it is compared like any other step error.
    const readyException = $.readyException;
    $.readyException = (error: Any) => note('readyException', [String(error)]);
    let world: PageWorld | undefined;
    try {
        const globals: Any = { gamedata: fx.gamedataAbsent ? ABSENT : fx.gamedata, ajaxInterface, confirm };
        if (kind === 'legacy') {
            const W = createLegacyWorld(['client/savedFleets.js'], { $, jQuery: $, document });
            world = legacyPageWorld(W);
            for (const [k, v] of Object.entries(globals)) world.set(k, v);
        } else {
            world = tsPageWorld();
            world.set('savedFleets', ABSENT);
            for (const [k, v] of Object.entries(globals)) world.set(k, v);
            loadPortedFiles(['client/savedFleets.js'], window);
        }
        const shape = shapeOf(world.g);
        log.push(['loaded', document.body.innerHTML]);
        await flush();
        log.push(['ready', document.body.innerHTML, world.g.savedFleets.panelState]);
        await runSteps(world, fx, pending);
        return { log, shape, final: toPlain({ html: document.body.innerHTML, state: world.g.savedFleets.panelState, pending: [pending.submits.length, pending.oks.length] }) };
    } finally {
        stopErrors();
        $.readyException = readyException;
        world?.restore();
    }
}

const SEEDS = Array.from({ length: 50 }, (_, i) => 307 + i * 41);

describe('client/savedFleets.js (window.savedFleets and the ready handler)', () => {
    it('publishes the same members', async () => {
        const legacy = await run('legacy', SEEDS[0]!);
        const ts = await run('ts', SEEDS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(7);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, call logs, DOM and panel state', async () => {
            const legacy = await run('legacy', seed);
            const ts = await run('ts', seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.final).toEqual(legacy.final);
        });
    });

    it('guards: the scenarios reach the branches that matter and mostly do not throw', async () => {
        const all: Any[] = [];
        for (const seed of SEEDS) all.push(...(await run('legacy', seed)).log);
        const steps = all.filter((e) => e[0] === 'step');
        const calls = (path: string) => all.filter((e) => e[0] === 'call' && e[1] === path);
        const html = (re: RegExp) => steps.filter((e) => re.test(e[3][0])).length;
        const c: Record<string, number> = {};
        c.steps = steps.length;
        c.throws = steps.filter((e) => e[2] && 'threw' in e[2]).length;
        c.uncaught = all.filter((e) => e[0] === 'uncaught').length;
        c.readyException = all.filter((e) => e[0] === 'readyException').length; // the bootstrap's refresh throwing (a broken ship)
        c.readyWithPanel = all.filter((e) => e[0] === 'ready' && e[2] !== null).length;
        c.readyLobby = all.filter((e) => e[0] === 'ready' && e[2] === null).length;
        c.isSaveable = calls('ajaxInterface.isSaveableFleetShip').length;
        c.submit = calls('ajaxInterface.submitSavedFleet').length;
        c.submitTransient = calls('ajaxInterface.submitSavedFleet').filter((e) => e[2][3] && e[2][3].includeTransient === true).length;
        c.submitPublic = calls('ajaxInterface.submitSavedFleet').filter((e) => e[2][1] === true).length;
        const notices = calls('confirm.fleetNotice').map((e) => String(e[2][0]));
        c.noticeNoUnits = notices.filter((t) => /no units/.test(t)).length;
        c.noticeNoneSurvive = notices.filter((t) => /survive/.test(t)).length;
        c.noticeSaved = notices.filter((t) => /saved as fleet/.test(t)).length;
        c.showSave = calls('confirm.showSaveFleet').length;
        c.offerTransient = calls('confirm.showSaveFleet').filter((e) => e[2][1].offerTransient === true).length;
        c.noOfferTransient = calls('confirm.showSaveFleet').filter((e) => e[2][1].offerTransient === false).length;
        c.refreshSaved = all.filter((e) => e[0] === 'gamedata.refreshSavedFleets').length;
        c.hidden = html(/id="fleetSavePanel" style="display: none;"/);
        c.shown = html(/id="fleetSavePanel"( style="")?>/);
        c.disabled = html(/fleetSaveButton" disabled/);
        c.enabled = html(/<button id="fleetSaveButton">/);
        c.oneUnit = html(/>1 unit will/);
        c.units = html(/\d units will/);
        c.hangar = html(/in a hangar/);
        c.hangars = html(/in hangars/);
        c.noUnitsText = html(/no units in this game\./);
        c.cacheHits = steps.filter((e, i) => e[1][0] === 'refreshSavePanel' && i > 0 && steps[i - 1][1][0] === 'refreshSavePanel' && steps[i - 1][3][0] === e[3][0]).length;
        c.summaryExcluded = steps.filter((e) => e[1][1] === 'saveSummary' && e[2].ok && e[2].ok.excluded > 0).length;
        c.canSaveTrue = steps.filter((e) => e[1][1] === 'canSaveCurrentFleet' && e[2].ok === true).length;
        c.canSaveFalse = steps.filter((e) => e[1][1] === 'canSaveCurrentFleet' && e[2].ok === false).length;
        // eslint-disable-next-line no-console
        if (process.env.SF_GUARDS) console.log(JSON.stringify(c));
        expect.soft(c.steps).toBeGreaterThan(1800);
        expect.soft(c.throws / c.steps, 'throw rate').toBeLessThan(0.05);
        for (const [k, v] of Object.entries(c)) {
            if (k === 'steps') continue;
            expect.soft(v, k).toBeGreaterThanOrEqual(k === 'readyException' ? 1 : ['throws', 'uncaught', 'hangars'].includes(k) ? 2 : 8);
        }
    });
});
