/**
 * Legacy vs TS: client/gamelobby.js, window.gamedata's methods from constructFleetList through doCopyShip - the fleet
 * list, the points panel, the Faction Picker and the Store, the slots / teams / map preview / CPU seats, and the buy, bulk
 * buy, bulk edit and copy dialogs' callbacks.
 *
 * gamelobby.js is loaded for real (legacy in a sandbox, the port through loadPortedFiles onto the jsdom window); every
 * self-call (gamedata.X / this.X) goes to the object under test, including the helpers outside this range (fleetCost,
 * getShipByType, updateFleet, editShip, ...). The still-legacy collaborators are recorders built per world from the same
 * answers: playerManager (answers from the world's own slots), confirm (the dialogs: each captures the unit it was handed,
 * so the test can play the dialog's OK), ajaxInterface (captures the faction fetch / slot action callbacks and calls them
 * back as a later step), lobbyEnhancements, battleDamage / systemEnhancements / officers (absent in some seeds),
 * mapPreview, scenarioCard, mathlib, shipWindowManagerReact, updateTierFilter, localStorage and matchMedia. Ship is one
 * shared copy-every-key constructor. Math.random and Date.now are pinned per world (updateFleet's ids, rollFaction).
 *
 * Both worlds share the real jQuery (fx off) and the jsdom DOM, rebuilt per run from the lobby markup the methods touch.
 * Three seeded families of steps:
 *  - fleet: constructFleetList, calculateFleet, the fleet rows' links (remove / details / edit / copy / re-flag / group
 *    headers), buyShip + doBuyShip (ships and flights, enhancement and missile rows, the flight-size read that the port
 *    hoists to a function-level `let`), buyBulk + doBuyBulk, doEditBulk, copyShip + doCopyShip, copyBulk + doCopyBulk
 *    (loaded classes missing from allShips: the stand-in path), readBulkPurchase, cloneEnhancementOptions, the sorters;
 *  - store: initPurchasePanel, parseFactions with real faction names, the picker's columns / filters / randomiser /
 *    keyboard, selectStoreFaction with the fetch answered or failed, parseShips / storeShipRow, the category chips, the
 *    ship filters, the modals, the brief toggle, the CPU filters;
 *  - slots: parseServerData, createSlots / createNewSlot / setSlotData, take / leave slot clicks, the team colours, map
 *    preview and legend, scenario panel, the CPU seat helpers and auto-compose.
 * After each step: the result or error, the whole lobby DOM, and the call log; at the end the gamedata's data fields.
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery, PUBLIC_DIR, runInWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { createRecorder } from './support/recorder';
import { createRandom } from './support/random';
import { ABSENT, captureListenerErrors, legacyPageWorld, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;
type Family = 'fleet' | 'store' | 'slots';

const LEGACY_FILE = 'client/gamelobby.js';
const ME = 5;

/** Every faction getPowerRating names, read from the legacy file, plus names it does not know. */
const FACTIONS: string[] = (() => {
    const code = fs.readFileSync(path.join(PUBLIC_DIR, LEGACY_FILE), 'utf8');
    const start = code.indexOf('getPowerRating: function'), end = code.indexOf('getMaxPoints: function');
    const names = [...code.slice(start, end).matchAll(/case '([^']+)':/g)].map((m) => m[1]!);
    return [...new Set(names)];
})();
const UNKNOWN_FACTIONS = ['Zeta Unknowns', 'Terrain', 'Nexus Made Up League'];

/* ------------------------------------------------------------------ markup */

const MARKUP = `<div id="lobby">
<button type="button" id="lbBriefToggle" aria-expanded="true">Map &amp; Scenario</button>
<div id="lbBrief"><canvas id="mapPreview"></canvas><div id="lbMapLegend"></div><div id="lbScenarioFacts"><p>old</p></div><ul id="lbRuleChips"></ul>
<span id="lbTeamsMeta"></span><div id="lobbyTeamsContainer"></div></div>
<input type="text" id="nameFilter" value=""><input type="text" id="costFilter" value=""><input type="text" id="isdFilter" value="">
<input type="checkbox" id="toggleCustomShips">
<div class="lb-cat-chips"><button type="button" class="lb-cat-chip" data-cat="" aria-pressed="true">All</button><button type="button" class="lb-cat-chip" data-cat="6">Mines</button><button type="button" class="lb-cat-chip" data-cat="5">Immobile</button><button type="button" class="lb-cat-chip" data-cat="4">Capital</button><button type="button" class="lb-cat-chip" data-cat="3">Heavy</button><button type="button" class="lb-cat-chip" data-cat="2">Medium</button><button type="button" class="lb-cat-chip" data-cat="1">Light</button><button type="button" class="lb-cat-chip" data-cat="0">Fighters</button></div>
<div id="lbStoreBar"><div id="lbStoreFaction">No faction chosen</div><div id="lbStoreMeta"></div><button type="button" id="lbSwitchFaction">Choose Faction</button></div>
<div id="store"></div>
<div class="buy"><span class="max">0</span><input type="number" class="max-points-input" value="3500" style="display:none"><span class="max-points-units">pts</span>
<span class="lb-buy-spent"><span class="current">0</span> pts</span><span class="remaining-points-container"><span class="remaining">0</span> <span class="remaining-points-units">pts left</span></span>
<input type="checkbox" id="reinforcementModeToggle" hidden><div id="fleet"></div></div>
<div id="fleetDropdownList"></div><button id="fleetDropdownButton"></button>
<div class="lb-modal" id="lbFactionPicker" hidden><div class="lb-modal-panel" tabindex="-1"><button type="button" class="lb-modal-close" data-close>x</button>
<input type="search" id="factionSearch">
<label><input type="radio" name="tierFilter" class="tier-filter" data-tier="" checked>All</label><label><input type="radio" name="tierFilter" class="tier-filter" data-tier="Tier 1"></label><label><input type="radio" name="tierFilter" class="tier-filter" data-tier="Tier 2"></label><label><input type="radio" name="tierFilter" class="tier-filter" data-tier="Tier 3"></label><label><input type="radio" name="tierFilter" class="tier-filter" data-tier="Tier Ancients"></label><label><input type="radio" name="tierFilter" class="tier-filter" data-tier="Tier Other"></label>
<input type="checkbox" id="toggleCustom"><select id="customSelect"><option value="showCustom">Show</option><option value="showOnlyCustom">Only</option></select>
<p id="factionListCpu" hidden>cpu</p><div id="factionList"></div><p id="factionListEmpty" hidden>none</p>
<span id="lbRollResult">Rolls one of the factions listed above.</span><button type="button" id="lbRollChoose" hidden>Choose</button><button type="button" id="lbRollFaction">Roll</button></div></div>
<div class="lb-modal" id="lbReport" hidden><div class="lb-modal-panel" tabindex="-1"><button type="button" data-close>x</button></div></div>
<div id="lobbyTeamTemplate" style="display:none;"><div class="team-section lb-team" data-team-id=""><h3>Team <span class="team-number"></span></h3><div class="slotcontainer"></div></div></div>
<div id="slottemplatecontainer"><div class="slot lb-slot"><span class="playername"></span><span class="value name"></span><span class="value points"></span><span class="value depavailable"></span>
<button type="button" class="takeslot">Take</button><button type="button" class="selectslot">Select</button><button type="button" class="leaveslot">Leave</button><span class="leaveslot-label">l</span></div></div>
</div>`;

/* ------------------------------------------------------------------ fixture */

const ENH_IDS = ['ELITE_CREW', 'IMPR_ENG', 'OFF_LEAD', 'AMMO_B', 'RAM_PROW', 'POOR_CREW', 'IMPR_SENS'];

function enhOptions(R: Rand): Any[] {
    const out: Any[] = [];
    for (let n = R.pick([0, 1, 2, 3, 4]); n > 0; n--) {
        const row: Any[] = [R.pick(ENH_IDS), `Enh ${out.length}`, 0, R.pick([1, 2, 3]), R.pick([4, 10, 25]), R.pick([0, 2, 5])];
        if (R.chance(0.3)) row.push(1); // an option, not an enhancement
        out.push(row);
    }
    return out;
}

function fighter(R: Rand, id: number): Any {
    const systems: Any = {
        1: { id: 1, name: 'launcher', weapon: true, firingModes: { 1: 'B', 2: 'H' }, missileArray: { 1: { amount: 0 }, 2: { amount: 0 } } },
        2: { id: 2, name: R.pick(['gun', 'Marines', 'RammingAttack']), weapon: true, firingModes: { 1: 'S' }, missileArray: null }
    };
    if (R.chance(0.2)) systems[3] = { id: 3, name: 'launcher2', weapon: true, firingModes: {}, missileArray: { 1: { amount: 0 } } };
    return { id, name: 'fighter', fighter: true, systems };
}

const KINDS = ['ship', 'ship', 'ship', 'lcv', 'flight', 'flight', 'mine', 'mine', 'flightMine', 'osat', 'base', 'microsat', 'terrain'];

function blueprint(R: Rand, faction: string, idx: number, kind: string, variantOf = ''): Any {
    const tag = faction.replace(/\W/g, '').slice(0, 8);
    const s: Any = {
        id: idx, phpclass: `${tag}_${kind}_${idx}`, shipClass: `${kind} ${tag} ${idx}`, name: '', faction,
        pointCost: R.pick([30, 45, 60, 120, 300, 450, 600, 900]), pointCostEnh: 0, pointCostEnh2: 0,
        occurence: R.pick(['common', 'uncommon', 'rare', 'unique', 'weird']), limited: R.pick([0, 10, 33, 100]),
        unofficial: R.pick<Any>([false, false, true, 'S']), variantOf, isd: R.int(2100, 2280),
        shipSizeClass: R.pick([1, 2, 3]), flight: false, mine: false, base: false, osat: false, hangarRequired: '',
        jinkinglimit: 0, maxFlightSize: 1, notes: '', forwardDefense: 12, sideDefense: 13, iniativebonus: 20, critRollMod: 0,
        toHitBonus: 0, turncost: 1, turndelaycost: 1, pivotcost: 2, signature: 4, detectedSignature: 4, IFFSystem: false,
        enhancementOptions: enhOptions(R), systems: [] as Any[]
    };
    if (R.chance(0.05)) delete s.pointCostEnh;
    const plainSystems = () => {
        const out: Any[] = [];
        for (let n = R.int(1, 4); n > 0; n--) {
            const name = R.pick(['Weapon', 'Weapon', 'MolecularSlicerBeamL', 'RammingAttack', 'jumpEngine', 'engine', 'Marines']);
            out.push({ id: out.length + 1, name, weapon: name !== 'engine' });
        }
        return out;
    };
    switch (kind) {
        case 'ship': s.systems = plainSystems(); break;
        case 'lcv': s.systems = plainSystems(); s.hangarRequired = 'LCVs'; s.shipSizeClass = 1; break;
        case 'flight': case 'flightMine': case 'microsat': {
            s.flight = true; s.shipSizeClass = -1; s.maxFlightSize = R.pick([1, 6, 6, 12]);
            s.jinkinglimit = R.pick([99, 10, 8, 6, 4]); s.hangarRequired = R.pick(['fighters', '', 'heavy fighters', 'superheavy', 'normal', 'odd']);
            const n = R.int(1, 4);
            const fighters: Any = R.chance(0.85) ? {} : [];
            for (let f = 1; f <= n; f++) fighters[R.chance(0.9) || Array.isArray(fighters) ? f : f + 1] = fighter(R, f);
            s.systems = fighters;
            s.flightSize = n;
            if (kind === 'flightMine') { s.mine = true; s.mineType = R.pick(['A', 'B']); }
            if (kind === 'microsat') s.osat = true;
            break;
        }
        // (G3: a real Mine class extends OSAT, so its blueprint carries osat too - every other mine here does, by id parity so the
        // seeded stream is unchanged)
        case 'mine': s.mine = true; s.mineType = R.pick(['A', 'B', 'C']); s.shipSizeClass = R.pick([0, 1]); s.systems = plainSystems(); if (idx % 2 === 0) s.osat = true; break;
        case 'osat': s.osat = true; s.systems = plainSystems(); break;
        case 'base': s.base = true; s.shipSizeClass = 3; s.systems = plainSystems(); break;
        case 'terrain': s.shipSizeClass = 5; s.systems = []; break;
    }
    if (R.chance(0.05)) s.mindrider = true;
    if (R.chance(0.05)) s.smallBase = true;
    return s;
}

function factionShips(R: Rand, faction: string, first: number): Any[] {
    const list: Any[] = [];
    for (let n = R.int(3, 9); n > 0; n--) {
        const kind = R.pick(KINDS);
        const bp = blueprint(R, faction, first + list.length, kind);
        list.push(bp);
        if (R.chance(0.3)) list.push(blueprint(R, faction, first + list.length, kind, bp.shipClass)); // a variant
    }
    return list;
}

function boughtFrom(R: Rand, bp: Any, k: number, slots: number[]): Any {
    const s: Any = JSON.parse(JSON.stringify(bp));
    s.id = `b${k}`;
    s.slot = R.pick(slots);
    s.userid = ME;
    s.name = R.pick([`${bp.shipClass} #${k}`, `Named ${k}`, `<i>${k}</i>`]);
    s.enhancementOptions.forEach((row: Any[]) => { if (R.chance(0.4)) row[2] = R.int(1, 2); });
    s.pointCostEnh = R.pick([0, 0, 10, 25]);
    s.pointCostEnh2 = R.pick([0, 0, 5]);
    s.pointCost = bp.pointCost + s.pointCostEnh + s.pointCostEnh2;
    if (R.chance(0.3)) { s.pointCostSysEnh = R.pick([3, 6]); s.pointCost += s.pointCostSysEnh; }
    if (R.chance(0.4)) s.systemEnhancements = Array.from({ length: R.int(0, 3) }, (_, i) => ['REFIT', i + 1, 1]);
    if (R.chance(0.3)) s.preBattleDamage = { damage: { 1: R.int(1, 3) }, criticals: R.chance(0.5) ? { 2: ['x'] } : undefined };
    if (R.chance(0.3)) s.reinforcement = true;
    if (s.mine || (s.osat && !s.flight)) s.bulkBuy = R.pick<Any>([1, 3, 5, '4', 0]);
    if (s.flight) s.flightSize = R.pick([1, 2, 3, 6]);
    if (R.chance(0.2)) { s.phpclass = `Loaded_${k}`; s.shipClass = `Loaded ${k}`; s.faction = R.pick(['Loaded Faction', bp.faction]); }
    return s;
}

interface Fixture {
    seed: number; slots: Any; selectedSlot: Any; rules: Any; builderMaxPoints: Any; allShips: Any; ships: Any[];
    battleDamage: boolean; systemEnhancements: boolean; officers: boolean; isCreator: boolean; cpuSlots: Any; cpuFactions: Any;
    factions: string[]; storeShips: Record<string, Any[]>;
}

function makeSlots(R: Rand): Any {
    const slots: Any = {};
    const n = R.int(2, 5);
    for (let i = 1; i <= n; i++) {
        slots[i] = {
            slot: i, name: R.pick([`Slot ${i}`, `<b>S${i}</b>`, '']), team: R.pick([1, 2, 2, 3, '1']),
            playerid: i === 1 ? ME : R.pick<Any>([ME, 7, 8, 0, null, 99]), points: R.pick<Any>([-1, 500, 1500, 5000, '3000']),
            lastphase: i === 1 ? R.pick<Any>([-3, -3, -3, '-3', '-2', -2]) : R.pick<Any>(['-3', '-3', '-2', -1, -3]), depavailable: R.pick<Any>([1, 1, 2, '3']),
            depx: R.int(-20, 20), depy: R.int(-10, 10), depwidth: R.int(2, 10), depheight: R.int(2, 10)
        };
    }
    return slots;
}

function makeFixture(seed: number): Fixture {
    const R = createRandom(seed);
    const factions = [R.pick(FACTIONS), R.pick(FACTIONS)];
    const allShips: Any = {};
    let first = 1;
    for (const f of factions) { allShips[f] = factionShips(R, f, first); first += 40; }
    const slots = makeSlots(R);
    // Every third seed seats a team-mate in slot 1 and me in slot 2 (the map legend's Ally loop must look at slot 1).
    if (seed % 3 === 1) { slots[1].playerid = 7; slots[2].playerid = ME; slots[2].team = slots[1].team; }
    const slotIds = Object.keys(slots).map(Number);
    const all = Object.values(allShips).flat() as Any[];
    const ships: Any[] = [];
    for (let k = R.int(0, 7); k > 0; k--) ships.push(boughtFrom(R, R.pick(all), ships.length + 1, slotIds));
    const cpuSlots: Any = R.chance(0.5) ? { [R.pick(slotIds)]: { level: R.pick(['hard', '', 'easy']) } } : null;
    const storeFactions = [R.pick(FACTIONS), R.pick(FACTIONS), R.pick(UNKNOWN_FACTIONS), 'Terrain'];
    const storeShips: Record<string, Any[]> = {};
    storeFactions.forEach((f, i) => { storeShips[f] = factionShips(R, f, 200 + i * 40); });
    const pickedFactions: string[] = [];
    for (let n = R.int(8, 40); n > 0; n--) pickedFactions.push(R.pick(FACTIONS));
    return {
        seed, slots, selectedSlot: R.pick<Any>([1, 1, 1, 1, 1, 2, null, 9]),
        rules: R.chance(0.1) ? undefined : { allowReinforcements: R.chance(0.5), allowMines: R.chance(0.6), fleetTest: R.pick([0, 0, 1]) },
        builderMaxPoints: R.pick<Any>([null, null, 800]), allShips, ships,
        battleDamage: R.chance(0.7), systemEnhancements: R.chance(0.7), officers: R.chance(0.6), isCreator: R.chance(0.6), cpuSlots,
        cpuFactions: R.chance(0.7) ? [factions[0], storeFactions[0], 'Narn Regime'] : null,
        factions: [...new Set([...pickedFactions, ...storeFactions, ...factions, R.pick(UNKNOWN_FACTIONS)])], storeShips
    };
}

/* ------------------------------------------------------------------ collaborators */

interface State {
    dialog: Any; confirmCb: Any; ships: Any; slotCb: Any; storage: Record<string, string>; width: number; mq: Array<() => void>;
}

function Ship(this: Any, json: Any) { for (const k in json) this[k] = json[k]; }

function makeCollaborators(log: unknown[], st: State, fx: Fixture, gd: () => Any) {
    const answers: Record<string, unknown> = {
        'playerManager.getSlotById()': (id: Any) => Object.values(gd().slots || {}).find((s: Any) => s.slot == id) || null,
        'playerManager.isOccupiedSlot()': (s: Any) => !!s.playerid,
        'playerManager.getPlayerInSlot()': (s: Any) => ({ id: s.playerid, name: `Player ${s.playerid}` }),
        // The dialogs (still legacy confirm.js) read the whole unit they are handed: logged in full.
        'confirm.showShipBuy()': (ship: Any) => { st.dialog = { kind: 'buy', ship }; log.push(['dialogUnit', noDom(ship)]); },
        'confirm.showBuyBulk()': (ship: Any, _cb: Any, _edit: Any, mode: Any) => { st.dialog = { kind: 'bulk', ship, mode }; log.push(['dialogUnit', noDom(ship)]); },
        'confirm.showShipEdit()': (ship: Any, _cb: Any, mode: Any) => { st.dialog = { kind: 'edit', ship, mode }; log.push(['dialogUnit', noDom(ship)]); },
        'confirm.confirm()': (_m: Any, cb: Any) => { st.confirmCb = cb; },
        'confirm.enhRowCost()': (target: Any, n: Any) => Number(target.data('enhCost')) * Number(n),
        'ajaxInterface.getShipsForFaction()': (faction: Any, ok: Any, fail: Any) => { st.ships = { faction, ok, fail }; },
        'ajaxInterface.submitSlotAction()': (_a: Any, _id: Any, cb: Any) => { st.slotCb = cb; },
        'ajaxInterface.autoComposeCpuFleet()': (slot: Any, _f: Any, cb: Any) => cb(slot % 2 ? null : `Refused <${slot}>`),
        'lobbyEnhancements.describeTaken()': (e: Any) => (parseInt(e[2], 10) > 0 ? e[1] : null),
        'lobbyEnhancements.isOrdnance()': (id: Any) => id === 'AMMO_B',
        'lobbyEnhancements.isCraftCounted()': (id: Any) => id === 'RAM_PROW',
        'lobbyEnhancements.ordnanceCraft()': (c: Any) => c,
        'lobbyEnhancements.prowCount()': () => 0,
        'battleDamage.clone()': (x: Any) => (x ? JSON.parse(JSON.stringify(x)) : x),
        'battleDamage.ordinalCount()': (s: Any) => (s ? (s.flight ? s.flightSize : s.bulkBuy) : 0),
        'battleDamage.onShipRebuilt()': (s: Any, n: Any) => !!(s.preBattleDamage && n > (s.flight ? s.flightSize : s.bulkBuy)),
        'battleDamage.peek()': (s: Any) => s.preBattleDamage || null,
        'battleDamage.isEmpty()': (p: Any) => !p,
        'battleDamage.contents()': (p: Any) => ({ damage: !!p.damage, criticals: !!p.criticals }),
        'systemEnhancements.clone()': (x: Any) => (x ? JSON.parse(JSON.stringify(x)) : []),
        'systemEnhancements.totalCost()': (s: Any) => { s.pointCostSysEnh = (s.systemEnhancements || []).length * 3; },
        'systemEnhancements.dropDestroyed()': (s: Any) => ((s.systemEnhancements || []).length > 2 ? ['refit'] : []),
        'systemEnhancements.describeRemoved()': (a: Any) => `removed ${a.length}`,
        'systemEnhancements.summaryLine()': (s: Any) => ((s.systemEnhancements || []).length ? `Refits (${s.systemEnhancements.length})` : ''),
        'systemEnhancements.refitCost()': (s: Any) => s.pointCostSysEnh || 0,
        'systemEnhancements.officerRows()': () => [],
        'officers.isFleetPriced()': (id: Any) => id === 'OFF_LEAD',
        'officers.flightCost()': (_id: Any, _c: Any, cost: Any, crafts: Any) => cost * crafts,
        'officers.perCraftExtra()': () => 0,
        'officers.standardFlight()': () => 6,
        'officers.shipRowCost()': (_s: Any, _e: Any, c: Any) => c,
        'officers.dropFleetBlockedPlaced()': (s: Any) => ((s.systemEnhancements || []).length === 1 ? ['Blocked.'] : []),
        'officers.dropDestroyedPosts()': () => [],
        'mathlib.arrayIsEmpty()': (a: Any) => { for (const _i in a) return false; return true; },
        'mapPreview.RELATIVE': { own: [0, 200, 0], enemy: [200, 0, 0], ally: [0, 0, 200] },
        'mapPreview.teamColor()': (t: Any, n: Any) => [Number(t) * 10, n, 60],
        'mapPreview.terrainKinds()': (t: Any) => ({ solid: !!t, fields: !!(t && t.length > 1), dust: false }),
        'mapPreview.dustCoverage()': (d: Any) => (d ? (d.full ? 100 : 30) : 0),
        'mapPreview.TERRAIN_ALPHA': 0.5, 'mapPreview.FIELD_TERRAIN_ALPHA': 0.3, 'mapPreview.GRAVITY_WELL_SWATCH': 'background:red',
        'mapPreview.COLORS': { dust: '1,2,3', nebula: '4,5,6', emStorm: '7,8,9' },
        'scenarioCard.escapeHtml()': (s: Any) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
        'scenarioCard.ruleChips()': (_r: Any, o: Any) => [o.unlimitedPoints, o.inServiceDate, o.isPrivate],
        'scenarioCard.renderRuleChips()': (c: Any) => `<li>${c.join('|')}</li>`,
        'scenarioCard.render()': (raw: Any) => (raw ? `<p>${raw}</p>` : ''),
        'shipWindowManagerReact.ships': [],
        'localStorage.getItem()': (k: string) => (k in st.storage ? st.storage[k] : null),
        'localStorage.setItem()': (k: string, v: string) => { st.storage[k] = String(v); },
        'localStorage.removeItem()': (k: string) => { delete st.storage[k]; },
        'matchMedia()': (q: string) => {
            const px = /min-width: (\d+)px/.exec(q);
            return { matches: px ? st.width >= Number(px[1]) : q.includes('fine') && st.width > 500, addEventListener: (_t: Any, fn: Any) => st.mq.push(fn) };
        }
    };
    const make = createRecorder(log, answers);
    return {
        playerManager: make('playerManager'), confirm: make('confirm'), ajaxInterface: make('ajaxInterface'),
        lobbyEnhancements: make('lobbyEnhancements'), mapPreview: make('mapPreview'), scenarioCard: make('scenarioCard'),
        mathlib: make('mathlib'), shipWindowManagerReact: make('shipWindowManagerReact'), updateTierFilter: make('updateTierFilter'),
        localStorage: make('localStorage'), matchMedia: make('matchMedia'), Ship,
        battleDamage: fx.battleDamage ? make('battleDamage') : ABSENT,
        systemEnhancements: fx.systemEnhancements ? make('systemEnhancements') : ABSENT,
        officers: fx.officers ? make('officers') : ABSENT
    };
}

/* ------------------------------------------------------------------ dialogs */

const $ = () => (window as Any).jQuery;

function enhRowsHtml(R: Rand, ship: Any): string {
    const n = (ship && ship.enhancementOptions ? ship.enhancementOptions.length : 0) + (R.chance(0.04) ? 1 : 0);
    let html = '';
    for (let e = 0; e < n; e++) {
        if (R.chance(0.04)) break; // a row without a price stops the reader
        const count = R.pick([0, 1, 1, 2, 3]);
        html += `<span class="selectAmount shpenh${e}" data-enh-price="${R.pick([4, 10, 25])}" data-count="${count}" data-enh-cost="${R.pick([0, 5, 12, 30])}"></span>`;
    }
    return html;
}

function shipDialog(R: Rand, ship: Any, shipclass: string): HTMLElement {
    let html = `<div class="confirm"><input name="shipname" value="${R.pick(['Alpha', 'Bravo #2', ''])}">`;
    if (R.chance(0.8)) html += `<span class="totalUnitCostAmount" data-value="${R.pick<Any>([ship ? ship.pointCost : 10, ship ? ship.pointCost + 40 : 50, 9000, 0])}"></span>`;
    if (ship && ship.flight ? R.chance(0.9) : R.chance(0.1)) html += `<span class="fighterAmount">${R.pick(['', '1', '3', '6', '4.7', '12'])}</span>`;
    html += enhRowsHtml(R, ship);
    if (ship && ship.flight) for (const fm of ['B', 'H', 'Q']) if (R.chance(0.5)) html += `<span class="selectAmount ${fm}" data-firing-mode="${fm}" data-value="${R.int(0, 8)}"></span>`;
    html += `<button class="ok" data-shipclass="${shipclass}">OK</button></div>`;
    $()('body').append(html);
    return document.querySelector('.confirm .ok') as HTMLElement;
}

function bulkDialog(R: Rand, ship: Any): Any {
    let html = `<div class="confirm"><input id="bulkQuantity" value="1">`;
    if (R.chance(0.5)) html += `<span class="totalUnitCostAmount" data-value="${R.int(10, 900)}"></span>`;
    html += enhRowsHtml(R, ship) + '</div>';
    $()('body').append(html);
    return { quantity: R.pick<Any>(['3', 1, '0', 'x', 10, '2']) };
}

/* ------------------------------------------------------------------ steps */

function snapshot(): string { return document.body.innerHTML; }

function runFleet(world: PageWorld, fx: Fixture, log: unknown[], st: State, R: Rand) {
    const g = world.g;
    const gd = () => g.gamedata;
    const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), snapshot()]); };
    const bought = () => Object.values(gd().ships || {}).filter(Boolean) as Any[];
    const blueprints = () => Object.values(fx.allShips).flat() as Any[];
    const fact = (what: string, s: Any) => {
        let missiles = 0;
        if (s && s.flight) for (const f of Object.values(s.systems || {}) as Any[]) for (const w of Object.values(f.systems || {}) as Any[]) for (const m of Object.values(w.missileArray || {}) as Any[]) missiles += Number(m.amount) || 0;
        log.push(['fact', what, s ? { flight: !!s.flight, flightSize: s.flightSize, enh: s.pointCostEnh, enh2: s.pointCostEnh2, cost: s.pointCost, missiles } : null]);
    };
    const lastBought = () => { const b = bought(); return b[b.length - 1]; };

    step(['constructFleetList'], () => gd().constructFleetList());
    const n = R.int(20, 34);
    for (let k = 0; k < n; k++) {
        const what = R.pick(['construct', 'calc', 'click', 'click', 'click', 'buy', 'buy', 'buy', 'buyBulk', 'buyBulk', 'editBulk', 'copy', 'copy', 'copy',
            'clone', 'readBulk', 'order', 'mine', 'header', 'points']);
        st.dialog = null;
        if (what === 'construct') step(['constructFleetList'], () => gd().constructFleetList());
        else if (what === 'calc') step(['calculateFleet'], () => gd().calculateFleet());
        else if (what === 'click') {
            const rows = document.querySelectorAll('#fleet .ship.bought');
            const kind = R.pick(['remove', 'showship', 'editship', 'copyship', 'reinforcetoggle', 'remove']);
            const pick = rows.length ? R.int(0, rows.length - 1) : -1;
            const row = rows.length ? rows[kind === 'showship' && k % 2 === 0 ? 0 : pick]! : null; // every other showship on the first row (its handler loops over the ships)
            const el = row ? row.querySelector(`.${kind}`) as HTMLElement | null : null;
            step(['click', kind, !!el], () => { if (el) el.click(); });
            if (st.dialog && st.dialog.kind === 'edit' && st.dialog.mode === 'copy') playCopy(R, step, st, g, fact, lastBought);
        } else if (what === 'buy' || what === 'buyBulk') {
            let pool = blueprints().filter((b) => (what === 'buyBulk') === gd().isBulkRow(b));
            if (what === 'buy' && R.chance(0.5) && pool.some((b) => b.flight)) pool = pool.filter((b) => b.flight);
            const bp = pool.length ? R.pick(pool) : R.pick(blueprints());
            const cls = R.chance(0.03) ? 'NoSuchClass' : bp.phpclass;
            step([what, cls], () => (what === 'buy' ? gd().buyShip(cls) : gd().buyBulk(cls)));
            if (st.dialog && st.dialog.kind === 'buy') {
                const ok = shipDialog(R, st.dialog.ship, R.chance(0.97) ? cls : 'NoSuchClass');
                const before = bought().length;
                step(['doBuyShip', cls], () => gd().doBuyShip.call(ok));
                if (bought().length > before) fact('bought', lastBought());
            } else if (st.dialog && st.dialog.kind === 'bulk') {
                const results = bulkDialog(R, st.dialog.ship);
                step(['doBuyBulk', cls, results], () => gd().doBuyBulk(results, cls));
            }
            $()('.confirm').remove();
        } else if (what === 'editBulk') {
            const rows = bought().filter((s) => gd().isBulkRow(s));
            const ship = rows.length && R.chance(0.95) ? R.pick(rows) : null;
            const original = ship ? $().extend(true, {}, ship) : null;
            const results = bulkDialog(R, ship);
            if (ship && R.chance(0.3)) g.shipWindowManagerReact.ships.push(ship);
            step(['doEditBulk', ship && ship.id, results], () => gd().doEditBulk(results, ship && ship.phpclass, ship, original));
            $()('.confirm').remove();
        } else if (what === 'copy') {
            const rows = bought();
            if (!rows.length) continue;
            const ship = R.pick(rows);
            step(['copyShip', ship.id, ship.phpclass], () => gd().copyShip(ship));
            if (st.dialog && st.dialog.kind === 'edit') playCopy(R, step, st, g, fact, lastBought);
            else if (st.dialog && st.dialog.kind === 'bulk') {
                const captured = st.dialog.ship;
                const results = bulkDialog(R, captured);
                const original = $().extend(true, {}, ship);
                step(['doCopyBulk', results], () => gd().doCopyBulk(results, captured.phpclass, R.chance(0.95) ? captured : null, original));
                $()('.confirm').remove();
            }
        } else if (what === 'clone') {
            const s = R.pick<Any>([...bought(), null, { enhancementOptions: [['A', 'a', 1], 'x', null] }]);
            step(['cloneEnhancementOptions'], () => {
                const c = gd().cloneEnhancementOptions(s);
                if (s && s.enhancementOptions && c.length) { c[0] && Array.isArray(c[0]) && (c[0][2] = 77); }
                return [c, s && s.enhancementOptions];
            });
        } else if (what === 'readBulk') {
            const rows = bought();
            if (!rows.length) continue;
            const s = R.pick(rows);
            const results = bulkDialog(R, s);
            step(['readBulkPurchase', s.id], () => { gd().readBulkPurchase(s, results.quantity, R.pick([0, 100, 37.5])); return s; });
            $()('.confirm').remove();
        } else if (what === 'order') {
            const list = Array.from({ length: R.int(0, 7) }, () => ({ shipClass: R.pick(['B', 'a', 'C', 'b', 'A']), pointCost: R.pick([1, 5, 5, 30, '7']) }));
            const strs = list.map((x) => x.shipClass + x.pointCost);
            step(['orders'], () => {
                const a = list.slice(), b = list.slice(), c = strs.slice();
                gd().orderShipListOnName(a); gd().orderShipListOnPV(b); gd().orderStringList(c);
                return [a, b, c];
            });
        } else if (what === 'mine') {
            const s = R.pick<Any>([...bought(), { userid: ME }, { userid: '5' }, { userid: 6 }]);
            step(['isMyShip'], () => gd().isMyShip(s));
        } else if (what === 'header') {
            const h = document.querySelectorAll('#fleet .fleet-group-header');
            const el = h.length ? h[R.int(0, h.length - 1)] as HTMLElement : null;
            const toggle = document.getElementById('reinforcementModeToggle') as HTMLInputElement;
            if (R.chance(0.5) || !el) step(['toggleChange'], () => { toggle.checked = !toggle.checked; toggle.dispatchEvent(new Event('change', { bubbles: true })); });
            else step(['clickHeader'], () => el.click());
        } else if (what === 'points') {
            const slot = gd().slots && gd().slots[gd().selectedSlot];
            const p = R.pick<Any>([-1, 100, 900, 4000]), lp = R.pick<Any>([-3, -3, '-3', '-2', -2]), b = R.pick<Any>([null, 300, 2000]);
            step(['points', p, lp, b], () => { if (slot) { slot.points = p; slot.lastphase = lp; } gd().builderMaxPoints = b; return gd().calculateFleet(); });
        }
    }
}

function playCopy(R: Rand, step: Any, st: State, g: Any, fact: Any, lastBought: () => Any) {
    const captured = st.dialog.ship;
    const ok = shipDialog(R, captured, captured.phpclass);
    $()(ok).data('ship', captured);
    const before = Object.values(g.gamedata.ships).filter(Boolean).length;
    step(['doCopyShip', captured.phpclass], () => g.gamedata.doCopyShip.call(ok));
    if (Object.values(g.gamedata.ships).filter(Boolean).length > before) fact('copied', lastBought());
    $()('.confirm').remove();
}

function key(el: EventTarget, k: string) { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }

function runStore(world: PageWorld, fx: Fixture, log: unknown[], st: State, R: Rand) {
    const g = world.g;
    const gd = () => g.gamedata;
    const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), snapshot()]); };
    const rows = () => Array.from(document.querySelectorAll('#factionList .lb-faction')) as HTMLElement[];
    const storeFactions = Object.keys(fx.storeShips);
    const jsonFor = (f: string) => {
        const map: Any = {};
        for (const s of fx.storeShips[f]!) map[s.phpclass] = JSON.parse(JSON.stringify(s));
        return { [f]: map };
    };

    if (R.chance(0.2)) gd().allShips = {};
    if (R.chance(0.85)) step(['parseFactions'], () => gd().parseFactions(fx.factions));
    if (R.chance(0.9)) step(['initPurchasePanel'], () => gd().initPurchasePanel());
    const n = R.int(25, 45);
    for (let k = 0; k < n; k++) {
        const what = R.pick(['width', 'layout', 'filter', 'filter', 'roll', 'choose', 'pickRow', 'pickRow', 'enter', 'groupHead', 'open', 'close', 'escape',
            'select', 'select', 'select', 'answer', 'answer', 'answer', 'answer', 'clear', 'bar', 'cat', 'cat', 'catHead', 'catHead', 'shipFilter', 'shipFilter', 'addship', 'addship', 'cpu', 'brief', 'helpers',
            'node', 'switch', 'tiePicker']);
        if (what === 'width') {
            st.width = R.pick([400, 700, 1000, 1000]);
            step(['width', st.width], () => st.mq.slice().forEach((fn) => fn()));
        } else if (what === 'layout') {
            if (R.chance(0.5)) gd().pickerColumnCount = 0;
            step(['layoutPickerColumns'], () => gd().layoutPickerColumns());
        } else if (what === 'filter') {
            const tiers = document.querySelectorAll('.tier-filter');
            const tier = tiers[R.int(0, tiers.length - 1)] as HTMLInputElement;
            const custom = R.chance(0.5), only = R.chance(0.4), search = R.pick(['', '', 'na', 'NEXUS ', 'zz', 'a', 'earth']);
            step(['filter', tier.getAttribute('data-tier'), custom, only, search], () => {
                tier.checked = true;
                (document.getElementById('toggleCustom') as HTMLInputElement).checked = custom;
                (document.getElementById('customSelect') as HTMLSelectElement).value = only ? 'showOnlyCustom' : 'showCustom';
                const box = document.getElementById('factionSearch') as HTMLInputElement;
                box.value = search;
                if (R.chance(0.5)) box.dispatchEvent(new Event('input', { bubbles: true })); else gd().filterFactionList();
            });
        } else if (what === 'roll') {
            step(['roll'], () => (R.chance(0.5) ? document.getElementById('lbRollFaction')!.click() : gd().rollFaction()));
        } else if (what === 'choose') {
            step(['choose'], () => document.getElementById('lbRollChoose')!.click());
        } else if (what === 'pickRow') {
            const r = rows();
            if (!r.length) continue;
            const row = R.pick(r);
            step(['pickRow', row.getAttribute('data-faction')], () => (R.chance(0.7) ? row.click() : gd().showRolledFaction(R.chance(0.8) ? row : null)));
        } else if (what === 'enter') {
            const box = document.getElementById('factionSearch') as HTMLInputElement;
            box.value = R.pick(['', 'a', 'Narn', 'xx', ' e ']);
            step(['enter', box.value], () => key(box, R.chance(0.85) ? 'Enter' : 'a'));
        } else if (what === 'groupHead') {
            const h = document.querySelectorAll('#factionList .lb-fgroup-head');
            if (!h.length) continue;
            const el = h[R.int(0, h.length - 1)] as HTMLElement;
            step(['groupHead'], () => el.click());
        } else if (what === 'open') {
            step(['open'], () => (R.chance(0.5) ? document.getElementById('lbSwitchFaction')!.click() : gd().openFactionPicker()));
        } else if (what === 'close') {
            const how = R.pick(['overlay', 'x', 'call', 'callOther', 'openOther']);
            step(['close', how], () => {
                if (how === 'overlay') document.getElementById('lbFactionPicker')!.click();
                else if (how === 'x') (document.querySelector('#lbFactionPicker [data-close]') as HTMLElement).click();
                else if (how === 'call') gd().closeLobbyModal('lbFactionPicker');
                else if (how === 'callOther') gd().closeLobbyModal(R.pick(['lbReport', 'nope']));
                else gd().openLobbyModal(R.pick(['lbReport', 'nope']), R.pick([null, '[data-close]', '.zz']));
            });
        } else if (what === 'escape') {
            if (R.chance(0.2)) $()('body').append('<div class="confirm">dialog</div>');
            step(['escape'], () => key(document, R.chance(0.9) ? 'Escape' : 'Enter'));
            $()('.confirm').remove();
        } else if (what === 'select') {
            const f = R.pick<Any>([...storeFactions, ...storeFactions, R.pick(fx.factions), '', null]);
            step(['selectStoreFaction', f], () => gd().selectStoreFaction(f));
        } else if (what === 'answer') {
            const p = st.ships;
            if (!p) continue;
            st.ships = null;
            const ok = R.chance(0.8);
            step(['answer', p.faction, ok], () => (ok ? p.ok(fx.storeShips[p.faction] ? jsonFor(p.faction) : { [p.faction]: {} }) : p.fail()));
        } else if (what === 'clear') {
            step(['clearStoreFaction'], () => gd().clearStoreFaction());
        } else if (what === 'bar') {
            step(['updateStoreBar'], () => gd().updateStoreBar());
        } else if (what === 'cat') {
            const chips = document.querySelectorAll('.lb-cat-chip');
            const chip = chips[R.int(0, chips.length - 1)] as HTMLElement;
            step(['cat', chip.getAttribute('data-cat')], () => (R.chance(0.6) ? chip.click() : gd().showStoreCategory(R.pick<Any>([null, undefined, '', 0, 3, '6', 9]))));
        } else if (what === 'catHead') {
            const h = document.querySelectorAll('#store .lb-cat-head');
            if (!h.length) continue;
            const el = h[R.int(0, h.length - 1)] as HTMLElement;
            step(['catHead'], () => el.click());
        } else if (what === 'shipFilter') {
            const v = { c: R.chance(0.5), isd: R.pick(['', '2200', 'x', '2150']), cost: R.pick(['', '100', '450', '120', '600', '45', 'q']), name: R.pick(['', 'ship', 'FLIGHT', ' mine ', 'zz']) };
            log.push(['fact', 'storeShips', document.querySelectorAll('#store .ship').length]);
            step(['shipFilter', v], () => {
                (document.getElementById('toggleCustomShips') as HTMLInputElement).checked = v.c;
                (document.getElementById('isdFilter') as HTMLInputElement).value = v.isd;
                (document.getElementById('costFilter') as HTMLInputElement).value = v.cost;
                (document.getElementById('nameFilter') as HTMLInputElement).value = v.name;
                gd().applyCustomShipFilter();
            });
        } else if (what === 'addship') {
            const links = document.querySelectorAll(`#store .${R.pick(['addship', 'addship', 'showship'])}`);
            if (!links.length) continue;
            const el = links[R.int(0, links.length - 1)] as HTMLElement;
            step(['storeLink', el.className], () => el.click());
        } else if (what === 'cpu') {
            const ids = Object.keys(gd().slots || {});
            gd().selectedSlot = R.pick<Any>([...ids.map(Number), null]);
            if (R.chance(0.3)) gd().cpuFilterState = null;
            step(['applyCpuSlotFilters', gd().selectedSlot], () => gd().applyCpuSlotFilters());
        } else if (what === 'brief') {
            if (R.chance(0.3)) { step(['initBriefToggle'], () => gd().initBriefToggle()); continue; }
            step(['briefClick'], () => document.getElementById('lbBriefToggle')!.click());
        } else if (what === 'helpers') {
            const s = R.pick([...Object.values(fx.storeShips).flat(), ...(Object.values(fx.allShips).flat() as Any[])]);
            const tier = R.pick<Any>(['Tier 1', 'Tier 3', 'Tier 4', 'Tier Ancients', 'Tier Other', 'Unknown', null]);
            step(['helpers', s.phpclass, tier], () => [gd().prepareClassName(s), gd().getFighterSizeTag(s), gd().factionTierTag(tier), gd().cpuBlueprintBlock(s),
                gd().cpuUnitBlock(s), gd().cpuHullBlock(s), gd().rolledFactionRow() && gd().rolledFactionRow().getAttribute('data-faction'), gd().pickerColumnsWanted()]);
        } else if (what === 'node') {
            const f = R.pick<Any>([...storeFactions, 'Nope']);
            step(['storeFactionNode', f], () => { const nd = gd().storeFactionNode(f, R.chance(0.6)); return nd && nd.getAttribute('data-faction'); });
        } else if (what === 'tiePicker') {
            // Four equal groups in three columns: three splits tie on tallest AND on squares, so the first must win.
            const by: Record<string, string[]> = {};
            for (const f of FACTIONS) {
                const r = String(gd().getPowerRating(f)).toLowerCase();
                if (r.includes('custom') || r.includes('ancients')) continue;
                const grp = r.includes('minor') ? 'minor' : r.includes('major') ? 'major' : r.includes('league') ? 'league' : 'other';
                (by[grp] = by[grp] || []).push(f);
            }
            const per = R.int(1, 2);
            const list = Object.values(by).filter((l) => l.length >= per).slice(0, 4).flatMap((l) => l.slice(0, per));
            st.width = 1000;
            step(['tiePicker', list.length], () => { gd().parseFactions(list); return gd().pickerColumnCount; });
        } else if (what === 'switch') {
            step(['markStoreFaction'], () => { gd().storeFaction = R.pick<Any>([...storeFactions, null]); gd().markStoreFaction(); gd().applyStoreCategory(); });
        }
    }
}

function serverData(R: Rand, fx: Fixture, slots: Any): Any {
    return {
        id: 77, turn: 0, phase: -2, activeship: 0, slots, forPlayer: ME, points: 3000, status: 'LOBBY',
        gamespace: R.pick(['42x30', '-1x-1', '0x5', 'bad', '']),
        rules: R.chance(0.1) ? null : {
            fleetTest: R.pick([0, 0, 0, 1]), allowReinforcements: R.chance(0.5), terrainLayout: R.chance(0.5) ? [{ q: 1 }, { q: 2 }] : null,
            dustZone: R.chance(0.3) ? { full: R.chance(0.5) } : null, nebula: R.chance(0.3), emStorm: R.chance(0.3), gravityWell: R.pick<Any>([0, 0, 3, '2'])
        },
        cpuSlots: fx.cpuSlots, cpuFactions: fx.cpuFactions, creator: fx.isCreator ? ME : 8
    };
}

function runSlots(world: PageWorld, fx: Fixture, log: unknown[], st: State, R: Rand) {
    const g = world.g;
    const gd = () => g.gamedata;
    const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), snapshot()]); };
    // The page binds these on the template buttons, which createNewSlot clones WITH their events.
    $()('#slottemplatecontainer .takeslot').on('click', gd().clickTakeslot);
    $()('#slottemplatecontainer .leaveslot').on('click', gd().onLeaveSlotClicked);

    let slots: Any = JSON.parse(JSON.stringify(fx.slots));
    step(['parseServerData'], () => gd().parseServerData(serverData(R, fx, slots)));
    const n = R.int(18, 30);
    for (let k = 0; k < n; k++) {
        const what = R.pick(['poll', 'poll', 'take', 'leave', 'slotAnswer', 'autoCompose', 'offer', 'offerYes', 'colours', 'colours', 'map', 'legend', 'teams',
            'scenario', 'cpuHelpers', 'cpuHelpers', 'slotHelpers', 'newSlot', 'enableBuy']);
        const slotList = () => Object.values(gd().slots || {}) as Any[];
        if (what === 'poll') {
            slots = JSON.parse(JSON.stringify(slots));
            const ids = Object.keys(slots);
            const s = slots[R.pick(ids)];
            const change = R.pick(['lastphase', 'playerid', 'team', 'add', 'select']);
            if (change === 'lastphase') s.lastphase = R.pick<Any>(['-2', '-3', -1]);
            else if (change === 'playerid') s.playerid = R.pick<Any>([ME, 7, 0, null]);
            else if (change === 'team') s.team = R.pick([1, 2, 3, 4]);
            else if (change === 'add') { const id = ids.length + 1; slots[id] = { ...s, slot: id, team: R.pick([0, 2, 4, 7]), name: `New ${id}` }; }
            else gd().selectedSlot = R.pick<Any>([...ids.map(Number), null]);
            step(['poll', change], () => gd().parseServerData(serverData(R, fx, slots)));
        } else if (what === 'take' || what === 'leave') {
            const b = document.querySelectorAll(`#lobbyTeamsContainer .${what === 'take' ? 'takeslot' : 'leaveslot'}`);
            if (!b.length) continue;
            const el = b[R.int(0, b.length - 1)] as HTMLElement;
            step([what], () => el.click());
        } else if (what === 'slotAnswer') {
            const cb = st.slotCb;
            if (!cb) continue;
            st.slotCb = null;
            const back = R.chance(0.15) ? R.pick<Any>([null, {}]) : { slots: { 1: { playerid: ME }, 2: { playerid: R.pick([ME, 7]) } } };
            if (back === null || !back.slots) { if (R.chance(0.5)) continue; } // leaving the game navigates: not observable in jsdom
            step(['slotAnswer'], () => cb(back));
        } else if (what === 'autoCompose') {
            step(['autoComposeCpuSlots'], () => { const e = gd().emptyCpuSlots(); gd().autoComposeCpuSlots(R.chance(0.3) ? slotList() : e, R.pick<Any>([null, 'Narn Regime'])); return e.map((s: Any) => s.slot); });
        } else if (what === 'offer' || what === 'offerYes') {
            const s = R.pick(slotList());
            st.confirmCb = null;
            step(['offerAutoCompose', s && s.slot], () => gd().offerAutoCompose(s));
            if (what === 'offerYes' && st.confirmCb) step(['offerYes'], () => st.confirmCb());
        } else if (what === 'colours') {
            const s = R.pick(slotList());
            step(['colours'], () => [gd().getLobbyTeams(), gd().getLobbyViewerTeam(), gd().isLobbyColourRelative(), gd().getLobbyTeamColor(R.pick([1, 2, 3, '2'])),
                s ? gd().getLobbySlotColor(s) : null, gd().getPlayerTeam(), gd().getSlotData(R.pick([1, 2, 3, 9]))]);
        } else if (what === 'map') {
            gd().gamespace = R.pick(['42x30', '-1x-1', '10x0', 'x', null]);
            step(['drawMapPreview'], () => { gd().drawMapPreview(); return gd().getLobbyMapSize(); });
        } else if (what === 'legend') {
            step(['renderMapLegend'], () => gd().renderMapLegend());
        } else if (what === 'teams') {
            step(['paintLobbyTeams'], () => gd().paintLobbyTeams());
        } else if (what === 'scenario') {
            step(['renderScenarioPanel'], () => gd().renderScenarioPanel(R.pick([null, '', '{"a":1}']), R.pick([null, 2245]), R.chance(0.5)));
        } else if (what === 'cpuHelpers') {
            const s = R.pick<Any>([...slotList(), null, { slot: 9, points: '0', name: '' }]);
            const unit = R.pick([...(Object.values(fx.allShips).flat() as Any[]), ...fx.ships]);
            if (R.chance(0.3)) gd().storeFaction = R.pick<Any>([null, 'Narn Regime', fx.factions[0]]);
            step(['cpuHelpers', s && s.slot], () => [gd().isCpuSlot(s), gd().canEditSlot(s), gd().cpuSlotSelected(), gd().cpuFactionReady(unit.faction), gd().cpuComposeFaction(),
                s ? gd().cpuSlotLabel(s) : null, s ? gd().cpuComposeBlock(s) : null, gd().cpuMissingSystemBlock(unit), gd().cpuUnitBlock(unit), gd().emptyCpuSlots().length]);
        } else if (what === 'slotHelpers') {
            const s = R.pick(slotList());
            if (!s) continue;
            step(['setSlotData', s.slot], () => { gd().setSlotData({ ...s, points: R.pick([-1, 50]), depavailable: R.pick([1, '4']) }); });
        } else if (what === 'newSlot') {
            const id = 20 + k;
            step(['createNewSlot', id], () => gd().createNewSlot({ slot: id, team: R.pick([1, 5, '0']), name: `X${id}`, points: 100, depavailable: 1 }));
        } else if (what === 'enableBuy') {
            gd().selectedSlot = R.pick<Any>([1, 2, null, 9]);
            step(['enableBuy'], () => gd().enableBuy());
        }
    }
}

/* ------------------------------------------------------------------ worlds */

interface Run { log: unknown[]; final: unknown }

/** toPlain, with DOM nodes (lobbyModalOpener's openers) as tags: their jQuery expando data carries run-global guids. */
function noDom(v: unknown, depth = 0): unknown {
    if (v && typeof v === 'object' && typeof (v as Any).nodeType === 'number') return `<${String((v as Any).nodeName).toLowerCase()}${(v as Any).id ? '#' + (v as Any).id : ''}>`;
    if (depth > 12 || !v || typeof v !== 'object') return toPlain(v);
    if (Array.isArray(v)) return v.map((x) => noDom(x, depth + 1));
    const out: Record<string, unknown> = {};
    const name = Object.getPrototypeOf(v)?.constructor?.name;
    if (name && name !== 'Object') out.__class = name;
    for (const k of Object.keys(v)) out[k] = noDom((v as Any)[k], depth + 1);
    return out;
}

function dataFields(gd: Any): unknown {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(gd)) if (typeof gd[k] !== 'function') out[k] = noDom(gd[k]);
    return out;
}

function run(kind: 'legacy' | 'ts', family: Family, seed: number): Run {
    const fx = makeFixture(seed);
    const log: unknown[] = [];
    const st: State = { dialog: null, confirmCb: null, ships: null, slotCb: null, storage: {}, width: 1000, mq: [] };
    let world: PageWorld | undefined;
    const collab = makeCollaborators(log, st, fx, () => world!.g.gamedata);
    const jq = (window as Any).jQuery;
    const noReady = function (this: Any, a: Any, ...rest: Any[]) { return typeof a === 'function' ? undefined : jq(a, ...rest); };
    const rnd = createRandom(seed * 7 + 3);
    const scroll = vi.fn(function (this: Element) { log.push(['scrollIntoView', `<${this.nodeName.toLowerCase()}>`]); });
    (Element.prototype as Any).scrollIntoView = scroll;
    document.body.innerHTML = MARKUP;
    const fleetDropdownList = document.getElementById('fleetDropdownList'), fleetDropdownButton = document.getElementById('fleetDropdownButton');
    const globals: Any = { ...collab, cachedFleets: [], fleetDropdownList, fleetDropdownButton };
    const spies: Any[] = [];
    const stopCapture = captureListenerErrors((name, args) => log.push([name, args]));
    try {
        if (kind === 'legacy') {
            const W = createLegacyWorld([LEGACY_FILE], { $: jq, jQuery: noReady, document, __rand: rnd.next, __now: () => 1700000000000 });
            world = legacyPageWorld(W);
            world.set('jQuery', jq);
            runInWorld(W, 'Math.random = __rand; Date.now = __now;');
            for (const [k, v] of Object.entries(globals)) world.set(k, v);
        } else {
            world = tsPageWorld();
            for (const [k, v] of Object.entries(globals)) world.set(k, v);
            world.set('gamedata', ABSENT);
            world.set('animation', ABSENT);
            world.set('jQuery', noReady);
            loadPortedFiles([LEGACY_FILE], window);
            world.set('jQuery', jq);
            // jQuery's selector engine calls Math.random too, from the test realm - in the legacy run that is not the sandbox's
            // pinned Math. Only the port's own calls advance the sequence.
            spies.push(vi.spyOn(Math, 'random').mockImplementation(() => (/gamelobby\.ts/.test(String(new Error().stack)) ? rnd.next() : 0.5)), vi.spyOn(Date, 'now').mockImplementation(() => 1700000000000));
        }
        const gd = world.g.gamedata;
        if (kind === 'legacy') {
            // ONE known, deliberate TS-only difference (G3, 2026-12-11 - TACTICAL_AI_PLAN 10.10 "G3 - bases and OSATs"; logged in
            // TYPESCRIPT_CLIENT_LOG.md "TS-only intended differences"): a CPU player may field a base and an OSAT that is neither a
            // flight (a MicroSAT) nor a mine, so the port's cpuHullBlock answers null for them where frozen legacy still names "a
            // base" / "an OSAT". The legacy reference gets exactly that rule in front of its own cpuHullBlock (terrain still first);
            // every other blueprint - and everything downstream of the answer (data-cpu, the CPU filter) - is still compared.
            const legacyHull = gd.cpuHullBlock;
            gd.cpuHullBlock = function (ship: Any) {
                if (ship.shipSizeClass != 5 && (ship.base || ship.smallBase || (ship.osat && !ship.flight && !ship.mine))) return null;
                return legacyHull.call(this, ship);
            };
        }
        gd.thisplayer = ME;
        gd.gameid = 77;
        gd.slots = JSON.parse(JSON.stringify(fx.slots));
        gd.selectedSlot = fx.selectedSlot;
        gd.rules = fx.rules;
        gd.builderMaxPoints = fx.builderMaxPoints;
        gd.allShips = JSON.parse(JSON.stringify(fx.allShips));
        gd.ships = JSON.parse(JSON.stringify(fx.ships));
        gd.isCreator = fx.isCreator;
        gd.cpuSlots = fx.cpuSlots;
        gd.cpuFactions = fx.cpuFactions;
        if (fx.rules && fx.rules.allowReinforcements && seed % 3 === 0) (document.getElementById('reinforcementModeToggle') as HTMLInputElement).checked = true;
        const R = createRandom(seed * 13 + 1);
        if (family === 'fleet') runFleet(world, fx, log, st, R);
        else if (family === 'store') runStore(world, fx, log, st, R);
        else runSlots(world, fx, log, st, R);
        return { log, final: dataFields(world.g.gamedata) };
    } finally {
        stopCapture();
        spies.forEach((s) => s.mockRestore());
        jq(document).off('.lbmodal').off('.buytarget');
        world?.restore();
        delete (Element.prototype as Any).scrollIntoView;
        document.body.innerHTML = '';
    }
}

const SEEDS: Record<Family, number[]> = {
    fleet: Array.from({ length: 50 }, (_, i) => 2003 + i * 41),
    store: Array.from({ length: 30 }, (_, i) => 3011 + i * 43),
    slots: Array.from({ length: 30 }, (_, i) => 4019 + i * 47)
};

beforeAll(() => { loadJQuery(); (window as Any).jQuery.fx.off = true; });
afterAll(() => { (window as Any).jQuery.fx.off = false; });

function compare(family: Family, seed: number) {
    const legacy = run('legacy', family, seed);
    const ts = run('ts', family, seed);
    expect(ts.log.length).toBe(legacy.log.length);
    ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
    expect(ts.final).toEqual(legacy.final);
}

describe('client/gamelobby.js - fleet list, Store, slots, buy / bulk / copy dialogs', () => {
    for (const family of ['fleet', 'store', 'slots'] as const) {
        describe.each(SEEDS[family].map((s) => [`${family} seed ${s}`, s] as const))('%s', (_label, seed) => {
            it('gives the same results, DOM, call logs and final gamedata', () => compare(family, seed));
        });
    }

    it('guards: the scenarios reach the branches that matter', () => {
        const c: Record<string, number> = {};
        const add = (k: string, n = 1) => { c[k] = (c[k] || 0) + n; };
        for (const family of ['fleet', 'store', 'slots'] as const) {
            for (const seed of SEEDS[family]) {
                const { log } = run('legacy', family, seed);
                let calls: Any[] = [];
                for (const e of log as Any[]) {
                    if (e[0] === 'call') { calls.push(e); add(`${family}:calls`); add(`call:${e[1]}`); continue; }
                    if (e[0] === 'fact') {
                        const f = e[2];
                        if (e[1] === 'storeShips' && f > 0) add('shipFilter:loaded');
                        if (f && f.flight && f.enh) add(`${e[1]}:flightEnh`);
                        if (f && f.flight && f.missiles) add(`${e[1]}:missiles`);
                        if (f && !f.flight && (f.enh || f.enh2)) add(`${e[1]}:shipEnh`);
                        continue;
                    }
                    if (e[0] !== 'step') continue;
                    const label = e[1][0];
                    add(`${family}:steps`);
                    if ('threw' in e[2]) { add(`${family}:throws`); add(`threw:${label}`); if (process.env.FLEET_DEBUG) add(`msg:${label}:${e[2].threw}`); } else add(`ok:${label}`);
                    // The flight-size read the port hoists: enhRowCost handed the dialog's size, not 1.
                    if (label === 'doBuyShip' || label === 'doCopyShip') {
                        if (calls.some((x) => x[1] === 'confirm.enhRowCost' && x[2][1] !== 1)) add(`${label}:flightSize`);
                        if (calls.some((x) => x[1] === 'confirm.error')) add(`${label}:cannotAfford`);
                    }
                    if (calls.some((x) => x[1] === 'confirm.error' && /already/.test(x[2][0]))) add('alreadyReady');
                    if (calls.some((x) => x[1] === 'confirm.warning')) add(`warning:${label}`);
                    calls = [];
                }
            }
        }
        const ok = (k: string) => c[`ok:${k}`] || 0;
        if (process.env.FLEET_DEBUG) console.log(JSON.stringify(Object.entries(c).sort(), null, 0));
        for (const fam of ['fleet', 'store', 'slots']) {
            expect([fam, (c[`${fam}:throws`] || 0) <= c[`${fam}:steps`]! * 0.12]).toEqual([fam, true]);
            expect([fam, c[`${fam}:calls`]! >= (fam === 'store' ? 300 : 2000)]).toEqual([fam, true]);
        }
        const atLeast: Array<[string, number]> = [
            ['doBuyShip:flightSize', 15], ['doCopyShip:flightSize', 8], ['bought:flightEnh', 6], ['bought:missiles', 10], ['bought:shipEnh', 6],
            ['copied:flightEnh', 4], ['copied:shipEnh', 4], ['warning:doCopyShip', 3], ['shipFilter:loaded', 20], ['ok:tiePicker', 5], ['warning:doEditBulk', 1], ['doBuyShip:cannotAfford', 5], ['doCopyShip:cannotAfford', 3], ['alreadyReady', 10],
            ['call:confirm.showShipBuy', 40], ['call:confirm.showBuyBulk', 30], ['call:confirm.showShipEdit', 20], ['call:battleDamage.onShipRebuilt', 20],
            ['call:systemEnhancements.dropDestroyed', 5], ['call:officers.dropFleetBlockedPlaced', 3], ['call:ajaxInterface.getShipsForFaction', 20],
            ['call:ajaxInterface.autoComposeCpuFleet', 10], ['call:ajaxInterface.submitSlotAction', 10], ['call:mapPreview.paint', 30], ['call:updateTierFilter', 5],
            ['call:shipWindowManagerReact.open', 5], ['call:lobbyEnhancements.apply', 10],
            ...['doBuyShip', 'doBuyBulk', 'doEditBulk', 'doCopyShip', 'doCopyBulk', 'copyShip', 'readBulkPurchase', 'click', 'clickHeader', 'toggleChange', 'answer',
                'pickRow', 'choose', 'enter', 'escape', 'cat', 'catHead', 'shipFilter', 'storeLink', 'applyCpuSlotFilters', 'briefClick', 'width', 'poll', 'take', 'leave',
                'slotAnswer', 'offerYes', 'autoComposeCpuSlots', 'renderMapLegend', 'createNewSlot'].map((k) => [`ok:${k}`, 5] as [string, number])
        ];
        const low = atLeast.filter(([k, n]) => (k.startsWith('ok:') ? ok(k.slice(3)) : c[k] || 0) < n).map(([k, n]) => `${k}=${k.startsWith('ok:') ? ok(k.slice(3)) : c[k] || 0}<${n}`);
        expect(low).toEqual([]);
    });
});
