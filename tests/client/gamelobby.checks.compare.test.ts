/**
 * client/gamelobby.js, the lobby's window.gamedata - its fields and the methods from getPowerRating
 * through fleetCheckRowsHtml (points and affordability, reinforcements and fleet grouping, the fleet-list row
 * helpers, updateFleet, and mainly checkChoices, the Fleet Correctness Report, with fleetCheckRowsHtml).
 *
 * The TS gamelobby is loaded for real (published onto the real jsdom window by loadPortedFiles). Self-calls
 * (gamedata.X) go to the object under test; the methods OUTSIDE this part of the file (getShipByType, isTerrain,
 * constructFleetList, calculateFleet, openLobbyModal, editShip, ...) are replaced on that object by recorders, so their
 * calls are logged entry by entry and the other parts' tests cover their bodies. Still-legacy collaborators are
 * recorders built per run from the same answers: playerManager (slots with points / lastphase), shipManager.systems
 * (getDefaultShuttles), confirm (buySectionOf, error), lobbyEnhancements, officers, systemEnhancements,
 * battleDamage, scenarioCard, HangarShared (officers, systemEnhancements and battleDamage are absent in some
 * seeds). The real jQuery and one jsdom DOM, rebuilt per run from the seed; Date.now
 * and Math.random (updateFleet's row ids) are seeded per run.
 *
 * The fixture, rebuilt per run from the seed: a fleet of 1-28 units in the selected slot (a few in
 * another): ships of varied factions (incl. the Low-Crew-exempt ones and Shadows), ages (Ancients), sizes,
 * hulls and variants (variantOf, every occurence), deployment brackets (10/33/50, as numbers and strings),
 * catalog prices, custom / static / non-combat / unique units, out-of-tier entries (Warlock, EMines), jump
 * engines (also inside flight craft), hangars of every kind (incl. Breaching Pods racks, custom hangars,
 * shuttles, minesweeping / cargo shuttles, Mapmaker Probes, Fighter Squadrons), Docking Bays, enhancement rows
 * (LOW_TRAIN, HANG_BP / HANG_F / HANG_AS conversions, SHAD_FTRL, ammo, choices, officers, string counts), bulk
 * rows (mines, OSATs), default shuttles; flights of every size / jinking limit / hangar category, custom
 * fighters, small flights, noHangarRequired craft. Point limits from the slot or the Fleet Builder cap, at the
 * rule boundaries (2999 / 3000 / 5000 ...), and unlimited. A "clean" profile in some seeds gives legal fleets.
 *
 * Seeded steps: checkChoices first, then 25-45 of: checkChoices again (the _originalFighters restore), fleet
 * mutations, slot / rule / cap changes, and every other method with seeded arguments, updateFleet with clicks
 * on its row's links. After each: the result or error and the DOM (and the checkbox state); the call log
 * records every collaborator and out-of-range call; finally the whole gamedata (ships included).
 *
 * Against recorded results (data/recorded/gamelobby.checks.*.json: every seed as a digest, the first seed's log written
 * out as far as fits), recorded while still compared with the legacy client. The fleet rows' TS-only Appearance button
 * (450d7e7bc) is in the recordings, but this scenario never clicks it (left out of the row-link picker); the verify run
 * stripped it, and the Store row's data-shipclass and 3D tag (f471c0bad), from the TS markup.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder } from './support/recorder';
import { createRandom } from './support/random';
import { ABSENT, tsPageWorld, type PageWorld } from './support/pageWorlds';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

loadJQuery();
const $: Any = (window as Any).jQuery;

const LEGACY_FILE = 'client/gamelobby.js';
/** The TS gamelobby.ts source (its getPowerRating switch names the same factions, in the same order, as legacy's). */
const TS_SOURCE = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../source/public/client-ts/gamelobby.ts'), 'utf8');

/** The methods of this part of the file, in key order. Every other method is a recorder in both worlds. */
const IN_RANGE = ['getPowerRating', 'getMaxPoints', 'isBulkRow', 'bulkCount', 'rowPointCost', 'fleetCost', 'canAfford', 'canAffordEdit',
    'canAffordRefit', 'fleetIsCommitted', 'reinforcementsAllowed', 'applyReinforcementRule', 'buyingReinforcement', 'isReinforcementRow',
    'canBeReinforcement', 'hasArrivalJumpEngine', 'isJumpGateRow', 'toggleReinforcement', 'applyFleetGrouping', 'setBuyTarget',
    'readyReinforcementWarning', 'damagedShipBadge', 'enhancementListHtml', 'enhancementLines', 'enhancementRowCost', 'enhancementOptionCost',
    'formatEnhancementCost', 'refreshFleetRow', 'rowActionsHtml', 'rowDisplay', 'updateFleet', 'variantLetter', 'checkChoices',
    'fleetCheckRowsHtml'];

/** Every faction getPowerRating knows, read off its switch. */
const POWER_FACTIONS: string[] = (() => {
    const start = TS_SOURCE.indexOf('getPowerRating: function'), end = TS_SOURCE.indexOf('getMaxPoints: function');
    return [...TS_SOURCE.slice(start, end).matchAll(/case (['"])(.*?)\1:/g)].map((m) => m[2]!);
})();

const FACTIONS = ['Earth Alliance', 'Minbari Federation', 'Narn Regime', 'Alacan Republic', 'Small Races', 'Shadow Association', 'Vorlon Empire'];
const HULLS = ['Omega', 'Hyperion', 'Olympus', 'Assault Hyperion', 'Warlock', 'Sharlin', 'Tinashi', 'Gquan'];
const SHIP_ENH = ['LOW_TRAIN', 'LOW_TRAIN', 'HANG_BP', 'HANG_BP', 'HANG_F', 'HANG_AS', 'SHAD_FTRL', 'AMMO_B', 'AMMO_H', 'ELITE_CREW', 'POOR_CREW',
    'EXP_MOTIV', 'BREACH_EXP', 'RAM_PROW', 'DISGUISE', 'IMPR_ENG'];
const FTR_ENH = ['ELITE_SW', 'AMMO_FB', 'RAM_PROW', 'EXP_MOTIV', 'BREACH_EXP', 'LOW_TRAIN', 'NAVIGATOR'];
const HANGAR_KEYS = ['normal', 'heavy', 'medium', 'light', 'ultralight', 'assault shuttles', 'Breaching Pods', 'shuttles', 'minbari flyers',
    'minesweeping shuttles', 'cargo shuttles', 'Mapmaker Probes', 'Fighter Squadrons', 'Special craft'];
const FTR_CATEGORIES = ['fighters', 'fighters', 'fighters', 'fighters', 'fighters', 'assault shuttles', 'Breaching Pods', 'Breaching Pods', 'shuttles',
    'minbari flyers', 'Mapmaker Probes', 'Fighter Squadrons', 'Special craft'];
const BAY_CATEGORIES = ['Mapmaker Probes', 'Fighter Squadrons', 'Special craft'];
const CUSTOM_FTR = ['Special craft', 'Torvalus Stiletto', 'Nowhere Wing'];

/* ------------------------------------------------------------------ fixture */

interface Fixture {
    seed: number; clean: boolean; broken: boolean; units: Any[]; catalog: Record<string, Any>; slots: Record<string, Any>; selectedSlot: Any;
    rules: Any; builderMaxPoints: Any; officers: boolean; sysEnh: boolean; battleDamage: boolean; html: string;
}

function enhRow(R: Rand, id: string, mess: number): Any[] {
    const count = R.chance(0.05 * mess) ? R.pick<Any>(['2', -1, null, '0']) : R.pick([0, 0, 1, 1, 1, 2, 3]);
    const row: Any[] = [id, `${id} name`, count, R.pick([1, 3, 6]), R.pick<Any>([0, 1, 5, 12, 40, 2.5, '20', null]), R.pick<Any>([0, 0, 1, 5, '2'])];
    const option = id === 'HANG_F' || id === 'HANG_AS' || (id === 'DISGUISE' && R.chance(0.5)) || R.chance(0.04);
    row.push(option ? R.pick<Any>([1, true]) : R.pick<Any>([0, false, undefined]));
    if (id === 'DISGUISE' || R.chance(0.05)) {
        row.push([['NONE', 'None'], ['A', 'Alpha'], ['B', 'Beta']]);
        if (R.chance(0.7)) row.push([0, R.pick([5, 10]), R.pick<Any>([20, '15', 'x'])]);
    }
    return row;
}

function enhRows(R: Rand, pool: string[], mess: number): Any {
    if (R.chance(0.15)) return R.pick<Any>([undefined, []]);
    const out: Any[] = [];
    const n = R.int(0, mess ? 5 : 1);
    for (let i = 0; i < n; i++) out.push(enhRow(R, R.pick(mess ? pool : ['AMMO_B', 'IMPR_ENG']), mess));
    return out;
}

function makeShip(R: Rand, idx: number, fx: Fixture, mess: number): Any {
    const odd = (p: number) => R.chance(p * mess);
    const base = R.pick(HULLS);
    const isVariant = R.chance(0.45);
    const shipClass = isVariant ? `${base} ${R.pick(['Alpha', 'Beta', 'Gamma'])}` : base;
    const phpclass = odd(0.05) ? 'JumpgateCapital' : shipClass.replace(/\W/g, '');
    const occurence = mess ? R.pick<Any>(['common', 'common', 'common', 'uncommon', 'uncommon', 'rare', 'unique', 'special', 'limited', undefined])
        : R.pick(['common', 'common', 'common', 'common', 'common', 'uncommon']);
    const unitSize = odd(0.25) ? R.pick([0.5, 2, 6]) : 1;
    const fighters: Any = {};
    const nHangar = mess && R.chance(0.6) ? R.int(1, 4) : 0;
    for (let i = 0; i < nHangar; i++) {
        const key = mess ? R.pick(HANGAR_KEYS) : R.pick(['heavy', 'medium', 'light', 'shuttles']);
        fighters[key] = key === 'Fighter Squadrons' ? R.pick([0.5, 1, 1.5, 3]) : R.pick([1, 2, 4, 6, 12, 24]);
    }
    const ship: Any = {
        id: R.chance(0.5) ? 100 + idx : `u${idx}`,
        name: R.chance(0.6) ? `${shipClass} #${idx + 1}` : R.pick([shipClass, `${shipClass} <Mk ${idx}> &co`, `Ship${idx}#2`]),
        shipClass, variantOf: isVariant ? base : '', phpclass,
        slot: odd(0.08) ? 9 : fx.selectedSlot,
        faction: R.pick(FACTIONS), factionAge: odd(0.3) ? R.pick([2, 3, 3, 3, 4]) : 1,
        flight: false, occurence,
        limited: mess ? R.pick<Any>([0, 0, 0, 10, 33, 50, 50, '10', '33', undefined]) : R.pick([0, 0, 0, 33]),
        pointCost: R.chance(0.1) ? R.int(100, 900) + 0.5 : R.int(80, 1600),
        shipSizeClass: R.pick(mess ? [0, 1, 2, 3, 3, 4, 5] : [2, 3, 3]),
        unitSize, fighters,
        hangarRequired: mess ? (fx.broken && R.chance(0.1) ? undefined : R.pick(['', '', '', '', '', 'Breaching Pods', 'Special craft', 'Fighter Squadrons', 'shuttles', 'Mapmaker Probes']))
            : '',
        isCombatUnit: odd(0.1) ? R.pick<Any>([false, undefined, 1]) : true,
        unofficial: odd(0.15) ? R.pick<Any>([true, 'S', 1]) : false,
        reinforcement: R.chance(0.3),
        userid: odd(0.05) ? -5 : 1,
        systems: [] as Any[],
        enhancementOptions: enhRows(R, SHIP_ENH, mess),
        dsCount: R.pick([0, 0, 1, 2, 4]), dsKey: R.pick(['shuttles', 'shuttles', 'minbari flyers', 'minesweeping shuttles']),
        refits: R.pick([0, 0, 0, 1, 3]),
        officerRows: R.chance(0.15) ? [['OFF_A', 'Officer', 1, 0, R.pick<Any>([5, '7.5', 'x'])], ['OFF_A', 'Officer', 1, 0, 3], ['OFF_B', 'Officer B', 1, 0, 2]] : [],
        dmg: R.chance(0.15) ? { damage: R.chance(0.6), criticals: R.chance(0.6) } : null,
        advGrav: R.chance(0.5),
        prow: R.pick([0, 0, 1])
    };
    if (odd(0.06)) ship.base = true;
    if (odd(0.04)) ship.smallBase = true;
    if (odd(0.05)) ship.Enormous = true;
    if (odd(0.08)) { ship.osat = true; ship.bulkBuy = R.pick<Any>([1, 3, '5', 'x', 0]); }
    if (odd(0.08)) { ship.mine = true; ship.mineType = R.pick(['Gravitic', 'Fusion', 'Proximity']); ship.bulkBuy = R.pick<Any>([1, 4, '10', -2]); }
    if (odd(0.2)) ship.outOfTier = R.pick<Any>([{ WARLOCK: 1 }, { EMINE: R.int(0, 4) }, { EMINE: 3, WARLOCK: 0, OTHER: 2 }, {}]);
    if (!mess || R.chance(0.35)) ship.systems.push({ id: 1, name: 'jumpEngine' });
    ship.systems.push({ id: 2, name: 'engine' });
    if (odd(0.15)) {
        ship.systems.push({ id: 3, name: 'DockingBay', isDockingBay: R.chance(0.9), fleetCheckCategory: R.pick(BAY_CATEGORIES),
            maxhealth: R.pick<Any>([4, 12, '24', undefined]), dockableShipClasses: R.chance(0.9) ? HULLS.map((h) => h.replace(/\W/g, '')).filter(() => R.chance(0.5)) : undefined });
        if (R.chance(0.5)) fighters[R.pick(BAY_CATEGORIES)] = R.pick([2, 6, 12]);
    }
    if (odd(0.03)) ship.systems.push(null);
    if (odd(0.1)) {
        const copy = JSON.parse(JSON.stringify(fighters));
        for (const k of Object.keys(copy)) copy[k] += 1;
        ship._originalFighters = copy;
    }
    if (odd(0.15)) ship.customFighter = R.chance(0.7) ? { [R.pick(CUSTOM_FTR)]: R.int(1, 6) } : { 'Special craft': 2, 'Torvalus Stiletto': 3 };
    if (fx.broken && R.chance(0.1)) delete ship.fighters; // throws on the first check, not on later ones (_originalFighters)
    return ship;
}

function makeFlight(R: Rand, idx: number, fx: Fixture, mess: number): Any {
    const odd = (p: number) => R.chance(p * mess);
    const hull = R.pick(['Starfury', 'Nial', 'Thunderbolt', 'Frazi', 'Mapmaker', 'Breaching Pod']);
    const cat = mess ? R.pick(FTR_CATEGORIES) : 'fighters';
    const flightSize = R.pick(mess ? [1, 2, 3, 4, 6, 6, 6, 9, 12] : [6, 6, 6, 3]);
    const craft: Any[] = [];
    for (let i = 0; i < Math.min(flightSize, 3); i++) {
        craft.push({ id: 10 + i, name: 'fighter', fighter: true, systems: R.chance(0.15 * mess) ? [{ name: 'engine' }, { name: 'jumpEngine' }] : [{ name: 'engine' }] });
    }
    const f: Any = {
        id: R.chance(0.5) ? 100 + idx : `f${idx}`, name: `${hull} Flight #${idx + 1}`,
        shipClass: hull, variantOf: R.chance(0.2) ? 'Starfury' : '', phpclass: `${hull.replace(/\W/g, '')}Flight`,
        slot: odd(0.08) ? 9 : fx.selectedSlot,
        faction: odd(0.15) ? 'Shadow Association' : R.pick(FACTIONS), factionAge: odd(0.2) ? 3 : 1,
        flight: true, flightSize, maxFlightSize: R.pick([3, 6, 6, 9, 12]),
        jinkinglimit: R.pick([99, 12, 10, 9, 8, 7, 6, 5]),
        hangarRequired: cat, unitSize: odd(0.3) ? R.pick([0.5, 2, 3]) : 1,
        occurence: mess ? R.pick<Any>(['common', 'common', 'uncommon', 'rare', 'special']) : 'common',
        limited: odd(0.2) ? R.pick([10, 33]) : 0,
        pointCost: R.int(20, 400), shipSizeClass: -1,
        isCombatUnit: odd(0.05) ? false : true, unofficial: false, reinforcement: R.chance(0.3), userid: 1,
        systems: craft, enhancementOptions: enhRows(R, FTR_ENH, mess),
        dsCount: 0, dsKey: 'shuttles', refits: R.pick([0, 0, 2]), officerRows: [], dmg: null, advGrav: false, prow: R.pick([0, 1, 2])
    };
    if (cat === 'Mapmaker Probes' || odd(0.1)) f.noHangarRequired = R.pick([true, true, 1]);
    if (odd(0.2)) f.customFtrName = R.pick(CUSTOM_FTR);
    return f;
}

function makeFixture(seed: number): Fixture {
    const R = createRandom(seed);
    const clean = R.chance(0.2);
    const mess = clean ? 0 : 1;
    const selectedSlot = R.pick<Any>([1, 2, '1']);
    const fx: Fixture = {
        seed, clean, broken: !clean && R.chance(0.1), units: [], catalog: {}, slots: {}, selectedSlot,
        rules: R.chance(0.15) ? undefined : { allowReinforcements: R.pick<Any>([true, true, false, 1, 0]) },
        builderMaxPoints: R.pick<Any>([null, null, null, 2999, 3000, 5000]),
        officers: R.chance(0.8), sysEnh: R.chance(0.8), battleDamage: R.chance(0.8), html: ''
    };
    const slotPoints = R.pick<Any>([-1, -1, 3500, 3000, 2999, 5000, 4999, 15000, 1000, 9000, '-1']);
    for (const id of ['1', '2', '9']) fx.slots[id] = { id: Number(id), points: id === String(selectedSlot) ? slotPoints : 3500, lastphase: R.pick<Any>(['-3', '-2', '-1', -2, '-5']) };
    const n = R.int(clean ? 3 : 1, clean ? 8 : 28);
    for (let i = 0; i < n; i++) fx.units.push(R.chance(clean ? 0 : 0.35) ? makeFlight(R, i, fx, mess) : makeShip(R, i, fx, mess));
    // The catalog getShipByType answers from: base prices, most classes known.
    for (const u of fx.units) if (R.chance(0.85)) fx.catalog[u.phpclass] = { phpclass: u.phpclass, pointCost: u.flight ? R.int(120, 480) : Math.max(50, u.pointCost - R.int(0, 200)) };
    const confirmBox = R.pick(['', '', `<div class="confirm"><span class="totalUnitCostAmount" data-value="${R.int(50, 2000)}">x</span></div>`,
        `<div class="confirm"><input id="bulkQuantity"><span class="totalUnitCostAmount" data-value="${R.int(50, 900)}">x</span></div>`]);
    const rows = fx.units.filter(() => R.chance(0.7)).map((u) => `<div class="ship bought${u.reinforcement && R.chance(0.8) ? ' reinforcement' : ''}" data-shipindex="${u.id}">`
        + `<span class="shipname name">old</span><span class="boughtPointCost">0p</span>${R.chance(0.3) ? '<div class="ship-enhancements">old enh</div>' : ''}`
        + `${R.chance(0.8) ? '<div class="ship-actions"><button class="lb-linkbtn remove">Remove</button></div>' : ''}</div>`).join('');
    fx.html = `<div id="fleet">${R.chance(0.3) ? '<div class="fleet-group-header">stale</div>' : ''}${rows}</div>`
        + `<input type="checkbox" id="reinforcementModeToggle"${R.chance(0.4) ? ' checked' : ''}><div id="fleetchecktxt">old report</div>${confirmBox}`;
    return fx;
}

/* ------------------------------------------------------------------ collaborators */

function makeCollaborators(log: unknown[], fx: Fixture) {
    const enhCount = (u: Any, id: string) => (Array.isArray(u.enhancementOptions) ? u.enhancementOptions : []).filter((e: Any) => e[0] === id && e[2] > 0).length;
    const answers: Record<string, unknown> = {
        'playerManager.getSlotById()': (id: Any) => fx.slots[String(id)] || null,
        'shipManager.systems.getDefaultShuttles()': (ship: Any) => ({ count: ship.dsCount, key: ship.dsKey }),
        'confirm.buySectionOf()': (entry: Any) => (/^AMMO/.test(String(entry[0])) ? 'ammo' : entry[0] === 'EXP_MOTIV' ? 'officers' : 'enhancements'),
        'lobbyEnhancements.describeTaken()': (entry: Any) => (!(entry[2] > 0) ? null : /^AMMO/.test(entry[0]) ? `(AMMO) ${entry[1]} x${entry[2]}` : entry[6] ? `(Option) ${entry[1]}` : `${entry[1]} (${entry[2]})`),
        'lobbyEnhancements.isOrdnance()': (id: string) => /^AMMO/.test(id),
        'lobbyEnhancements.ordnanceCraft()': (crafts: number, prow: number) => Math.max(0, crafts - prow),
        'lobbyEnhancements.prowCount()': (ship: Any) => ship.prow,
        'lobbyEnhancements.isCraftCounted()': (id: string) => id === 'RAM_PROW',
        'officers.flightCost()': (_id: string, _count: Any, cost: number, crafts: number, extra: number, std: boolean) => cost * crafts + extra + (std ? 0 : 1),
        'officers.perCraftExtra()': (ship: Any) => (ship.flight ? 2 : 0),
        'officers.standardFlight()': (ship: Any) => ship.flightSize === 6,
        'officers.shipRowCost()': (_ship: Any, entry: Any, cost: number) => (entry[0] === 'EXP_MOTIV' ? cost - 5 : cost),
        'officers.breachingFleetCheck()': (units: Any[]) => {
            const pods = units.filter((u) => u.hangarRequired === 'Breaching Pods').reduce((a, u) => a + (u.flightSize || 1), 0);
            const experts = units.reduce((a, u) => a + enhCount(u, 'BREACH_EXP'), 0);
            return { experts, pods, allowed: Math.floor(pods * 0.2 + 0.5) };
        },
        'officers.fleetConflicts()': (units: Any[]) => {
            const n = units.reduce((a, u) => a + enhCount(u, 'EXP_MOTIV'), 0);
            return n ? [{ text: `Expert Political Officers: ${n} (allowed 1)`, ok: n <= 1 }] : [];
        },
        'officers.BREACH_FLEET_PCT': 20,
        'systemEnhancements.summaryLine()': (ship: Any) => (ship.refits ? `System Enhancements (${ship.refits})` : ''),
        'systemEnhancements.refitCost()': (ship: Any) => ship.refits * 7.5,
        'systemEnhancements.officerRows()': (ship: Any) => ship.officerRows,
        'systemEnhancements.label()': (id: string) => `Officer ${id}`,
        'systemEnhancements.carriesAdvGravShields()': (ship: Any) => ship.advGrav,
        'battleDamage.peek()': (ship: Any) => ship.dmg,
        'battleDamage.isEmpty()': (p: Any) => !p || (!p.damage && !p.criticals),
        'battleDamage.contents()': (p: Any) => p,
        'scenarioCard.escapeHtml()': (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
        'HangarShared.crewBlocksArmedShuttles()': (ship: Any) => enhCount(ship, 'POOR_CREW') > 0,
        'HangarShared.shipBoxesForUnitSize()': (u: Any) => ({ 1: 12, 0.5: 24, 2: 6, 6: 2 } as Any)[u] || 4,
        'gamedata.getShipByType()': (cls: string) => (fx.catalog[cls] ? { ...fx.catalog[cls] } : null),
        'gamedata.isTerrain()': (size: Any, userid: Any) => size == 5 || userid == -5
    };
    const make = createRecorder(log, answers);
    return {
        make,
        globals: {
            playerManager: make('playerManager'), shipManager: make('shipManager'), confirm: make('confirm'),
            lobbyEnhancements: make('lobbyEnhancements'), scenarioCard: make('scenarioCard'), HangarShared: make('HangarShared'),
            officers: fx.officers ? make('officers') : ABSENT,
            systemEnhancements: fx.sysEnh ? make('systemEnhancements') : ABSENT,
            battleDamage: fx.battleDamage ? make('battleDamage') : ABSENT
        } as Record<string, unknown>
    };
}

/* ------------------------------------------------------------------ steps */

const REPORT_LINES = ['<br><u><b>Deployment restrictions:</b></u><br><br>', ' - 10% bracket: 1/2: <span class=\'fc-ok\'>OK</span>', ' <b>Omega</b>',
    '<i>Hull</i>', '<i>Hull <b>x</b></i>', ' - Special: 1 <span class=\'fc-warn\'>CORRECTNESS NOT CHECKED!</span>', 'Jump engine: <span class=\'fc-bad\'>NOT</span>',
    '<b><u>Fighters:</u></b>  ', '-x', '- item', '   ', '<BR/>', '<br />', 'plain fc-ok fc-bad'];

function runSteps(world: PageWorld, fx: Fixture, log: unknown[]) {
    const R = createRandom(fx.seed * 13 + 7);
    const G = () => world.g.gamedata;
    const dom = () => [document.body.innerHTML, $('#reinforcementModeToggle').prop('checked')];
    const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), dom()]); };
    const units = (): Any[] => Object.keys(G().ships).map((k) => G().ships[k]);
    const anyUnit = () => R.pick(units());
    const check = (label: string) => step([label], () => { G().checkChoices(); return document.getElementById('fleetchecktxt')!.innerHTML; });

    check('checkChoices');
    const n = R.int(25, 45);
    for (let k = 0; k < n; k++) {
        const what = R.pick(['check', 'check', 'check', 'mutate', 'mutate', 'mutate', 'limits', 'power', 'points', 'points', 'afford', 'afford', 'reinf',
            'reinf', 'reinfRow', 'grouping', 'warning', 'rowHelpers', 'rowHelpers', 'refresh', 'optionCost', 'format', 'update', 'rows', 'variant', 'crafted']);
        if (what === 'check') check('checkChoices');
        else if (what === 'mutate') {
            const u = anyUnit();
            const field = R.pick(['limited', 'occurence', 'flightSize', 'enh', 'slot', 'jump', 'hangar', 'faction', 'pointCost', 'remove', 'add', 'pods']);
            step(['mutate', u && u.id, field], () => {
                if (!u) return null;
                if (field === 'limited') u.limited = R.pick([0, 10, 33, 50]);
                else if (field === 'occurence') u.occurence = R.pick(['common', 'uncommon', 'rare', 'unique', 'special']);
                else if (field === 'flightSize') u.flightSize = R.pick([1, 3, 6, 12]);
                else if (field === 'enh') { u.enhancementOptions = u.enhancementOptions || []; u.enhancementOptions.push(enhRow(R, R.pick(SHIP_ENH), 1)); }
                else if (field === 'slot') u.slot = R.pick([fx.selectedSlot, 9]);
                else if (field === 'jump') u.systems = R.chance(0.5) ? [{ id: 1, name: 'jumpEngine' }] : [{ id: 2, name: 'engine' }];
                else if (field === 'hangar') { if (u.fighters) u.fighters[R.pick(HANGAR_KEYS)] = R.pick([1, 6, 12]); }
                else if (field === 'faction') u.faction = R.pick(FACTIONS);
                else if (field === 'pointCost') u.pointCost = R.int(10, 3000);
                else if (field === 'remove') { const keys = Object.keys(G().ships); delete G().ships[R.pick(keys)]; }
                else if (field === 'pods') {
                    // Half-pod flights (1 craft, unitSize 2): a list entry each but half a pod of usage - unassigned pods within capacity.
                    for (let p = R.int(2, 6); p > 0; p--) G().ships.push({ ...makeFlight(R, 80 + k * 10 + p, fx, 0), hangarRequired: 'Breaching Pods', flightSize: 1, unitSize: 2 });
                } else G().ships.push(R.chance(0.5) ? makeShip(R, 50 + k, fx, 1) : makeFlight(R, 50 + k, fx, 1));
                return true;
            });
        } else if (what === 'limits') {
            const which = R.pick(['slot', 'builder', 'rules', 'selected']);
            step(['limits', which], () => {
                if (which === 'slot') fx.slots[String(fx.selectedSlot)].points = R.pick<Any>([-1, 2999, 3000, 4999, 5000, 15000, 30000, 1100, '5000']);
                else if (which === 'builder') G().builderMaxPoints = R.pick<Any>([null, 0, 2999, 3000, 6000]);
                else if (which === 'rules') G().rules = R.pick<Any>([undefined, null, {}, { allowReinforcements: true }, { allowReinforcements: 0 }]);
                else G().selectedSlot = R.pick<Any>([fx.selectedSlot, 9, 4]);
                return G().getMaxPoints();
            });
        } else if (what === 'power') {
            const f = R.chance(0.9) ? R.pick(POWER_FACTIONS) : R.pick<Any>(['Nobody', undefined, '', null]);
            step(['getPowerRating', f], () => G().getPowerRating(f));
        } else if (what === 'points') {
            const u = anyUnit();
            const pending = R.chance(0.5) ? undefined : R.pick<Any>([null, makeShip(R, 90 + k, fx, 1), makeFlight(R, 90 + k, fx, 1), u]);
            const exclude = R.chance(0.5) ? undefined : R.pick<Any>([u && u.id, 'nope', String(u && u.id)]);
            step(['points', u && u.id, exclude], () => [G().isBulkRow(u), G().bulkCount(u), u ? G().rowPointCost(u) : null, G().fleetCost(pending, exclude),
                G().isBulkRow(R.pick<Any>([null, undefined, { mine: 1 }, { osat: 1, flight: 1 }]))]);
        } else if (what === 'afford') {
            const u = anyUnit();
            const which = R.pick(['canAfford', 'canAffordEdit', 'canAffordRefit', 'committed', 'committedNoPM']);
            if (which === 'committedNoPM') {
                const pm = world.g.playerManager;
                step(['fleetIsCommitted without playerManager'], () => {
                    world.set('playerManager', R.pick<Any>([ABSENT, null]));
                    try { return G().fleetIsCommitted(); } finally { world.set('playerManager', pm); }
                });
            } else if (which === 'committed') {
                step(['fleetIsCommitted'], () => G().fleetIsCommitted());
            } else {
                step([which, u && u.id], () => G()[which](u && R.chance(0.8) ? u : makeShip(R, 95 + k, fx, 1)));
            }
        } else if (what === 'reinf') {
            const which = R.pick(['reinforcementsAllowed', 'applyReinforcementRule', 'buyingReinforcement', 'toggle', 'toggle', 'setBuyTarget']);
            if (which === 'toggle') {
                const id = R.chance(0.85) ? anyUnit()?.id : 'missing';
                step(['toggleReinforcement', id], () => G().toggleReinforcement(R.chance(0.2) ? String(id) : id));
            } else if (which === 'setBuyTarget') {
                const t = R.pick<Any>(['reinforcement', 'main', undefined]);
                step(['setBuyTarget', t], () => G().setBuyTarget(t));
            } else step([which], () => G()[which]());
        } else if (what === 'reinfRow') {
            const u = R.chance(0.85) ? anyUnit() : R.pick<Any>([null, { base: 1 }, { reinforcement: 1, shipSizeClass: 5 }, { systems: [null, { name: 'jumpEngine' }] }]);
            step(['reinfRow', u && u.id], () => [G().isReinforcementRow(u), G().canBeReinforcement(u), G().hasArrivalJumpEngine(u), G().isJumpGateRow(u)]);
        } else if (what === 'grouping') {
            step(['applyFleetGrouping'], () => G().applyFleetGrouping());
        } else if (what === 'warning') {
            if (R.chance(0.5)) units().forEach((u) => { if (R.chance(0.5)) u.reinforcement = R.chance(0.7); if (R.chance(0.2)) u.systems = [{ name: 'engine' }]; });
            step(['readyReinforcementWarning'], () => G().readyReinforcementWarning());
        } else if (what === 'rowHelpers') {
            const u = anyUnit();
            step(['rowHelpers', u && u.id], () => [G().damagedShipBadge(u), G().enhancementListHtml(u), G().enhancementLines(u), G().rowActionsHtml(u),
                G().rowDisplay(u), (u.enhancementOptions || []).map((e: Any) => G().enhancementRowCost(u, e))]);
        } else if (what === 'refresh') {
            const u = R.chance(0.9) ? anyUnit() : null;
            step(['refreshFleetRow', u && u.id], () => G().refreshFleetRow(u));
        } else if (what === 'optionCost') {
            const e = enhRow(R, R.pick(SHIP_ENH), 1);
            step(['enhancementOptionCost', e], () => G().enhancementOptionCost(e));
        } else if (what === 'format') {
            const c = R.pick<Any>([0, 1400, -20, 3.5, 2.345, -0.004, 1 / 3, '12', null]);
            step(['formatEnhancementCost', c], () => G().formatEnhancementCost(c));
        } else if (what === 'update') {
            const s = R.chance(0.5) ? makeShip(R, 70 + k, fx, 1) : makeFlight(R, 70 + k, fx, 1);
            step(['updateFleet', s.name], () => { G().updateFleet(s); return s.id; });
            const buttons: Any[] = $('#fleet .ship.bought .lb-linkbtn:not(.appearanceship)').toArray(); // the TS-only Appearance button (450d7e7bc) is not clicked
            for (let c = R.int(0, 2); c > 0 && buttons.length; c--) {
                const b = R.pick(buttons);
                step(['click', b.className, $(b).closest('.ship').attr('data-shipindex')], () => { $(b).trigger('click'); return Object.keys(G().ships).length; });
            }
        } else if (what === 'rows') {
            const text = Array.from({ length: R.int(0, 8) }, () => R.pick(REPORT_LINES)).join(R.pick(['<br>', '<BR/>', '']));
            step(['fleetCheckRowsHtml', text], () => G().fleetCheckRowsHtml(R.chance(0.05) ? R.pick<Any>([null, 42]) : text));
        } else if (what === 'crafted') {
            // Small hand-shaped fleets for the rarer verdicts, checked and then put back.
            const kind = R.pick(['halfPods', 'single50', 'lone10', 'shuttles']);
            const ship = (i: number, extra: Any) => ({ ...makeShip(R, 200 + i, fx, 0), slot: G().selectedSlot, ...extra });
            const saved = G().ships;
            const pods = (n: number) => Array.from({ length: n }, (_, i) => ({ ...makeFlight(R, 220 + i, fx, 0), slot: G().selectedSlot, hangarRequired: 'Breaching Pods', flightSize: 1, unitSize: 2 }));
            G().ships = kind === 'halfPods' ? [ship(0, { shipSizeClass: 3, fighters: { heavy: R.pick([1, 2]) } }), ...pods(R.int(3, 4))]
                : kind === 'single50' ? [ship(0, { limited: 50, pointCost: 3000 }), ship(1, { limited: 0, pointCost: R.pick([500, 4000]) })]
                    : kind === 'lone10' ? [ship(0, { limited: 10, pointCost: 900 })]
                        : [ship(0, { dsCount: 2, dsKey: 'shuttles', fighters: R.chance(0.5) ? {} : { light: 2 } }),
                            { ...makeFlight(R, 230, fx, 0), slot: G().selectedSlot, hangarRequired: 'shuttles', flightSize: R.pick([3, 4, 6]) }]; // 4 with light 2: overflow == spare
            check(`checkChoices crafted ${kind}`);
            G().ships = saved;
        } else if (what === 'variant') {
            const u = anyUnit();
            step(['variantLetter', u && u.occurence], () => G().variantLetter(u));
        }
    }
    check('checkChoices last');
}

/* ------------------------------------------------------------------ worlds */

interface Run { log: unknown[]; shape: unknown; final: unknown }

/** Deterministic Date.now / Math.random for updateFleet's row ids. Math.random answers from the last Date.now (the
 * test realm's Math.random has other callers, so a plain sequence would drift). */
function clockFor(seed: number) {
    let now = 1_700_000_000_000 + seed;
    return { now: () => (now += 1000), random: () => createRandom(now).next() };
}

function prepare(fx: Fixture, log: unknown[]): PageWorld {
    const collab = makeCollaborators(log, fx);
    const clock = clockFor(fx.seed);
    document.body.innerHTML = fx.html;
    const ready = (fn: unknown) => { log.push(['ready registered', typeof fn]); };
    // jQuery reads Date.now for event time stamps: the same clock everywhere.
    vi.spyOn(Date, 'now').mockImplementation(clock.now);
    vi.spyOn(Math, 'random').mockImplementation(clock.random);
    const world = tsPageWorld();
    world.set('gamedata', ABSENT);
    world.set('animation', ABSENT);
    world.set('$', $);
    world.set('jQuery', ready);
    loadPortedFiles([LEGACY_FILE], window);
    for (const [k, v] of Object.entries(collab.globals)) world.set(k, v);
    const g = world.g.gamedata;
    for (const key of Object.keys(g)) if (typeof g[key] === 'function' && !IN_RANGE.includes(key)) g[key] = collab.make(`gamedata.${key}`);
    g.ships = fx.units;
    g.selectedSlot = fx.selectedSlot;
    g.rules = fx.rules;
    g.builderMaxPoints = fx.builderMaxPoints;
    return world;
}

function run(seed: number): Run {
    const fx = makeFixture(seed);
    const log: unknown[] = [];
    let world: PageWorld | undefined;
    try {
        world = prepare(fx, log);
        const shape = { keys: forInKeys(world.g.gamedata), plain: toPlain(world.g.gamedata), animation: toPlain(world.g.animation) };
        runSteps(world, fx, log);
        return { log, shape, final: toPlain(world.g.gamedata) };
    } finally {
        world?.restore();
        vi.restoreAllMocks();
    }
}

const SEEDS = Array.from({ length: 100 }, (_, i) => 2201 + i * 41);
/** How many of the first seed's log entries are written out (the rest: a digest). */
const FIRST_SHOWN = 150;

afterEach(() => { document.body.innerHTML = ''; });

/* ------------------------------------------------------------------ guards: the report's verdicts */

const VERDICTS: Record<string, RegExp> = {
    jumpOk: /fc-ok'>present/, jumpMissing: /NOT present!/,
    capitalOk: /Capital ships: \d+: +\(min\. [1-9]\d*\) <span class='fc-ok'>/, capitalFail: /Capital ships:[^<]*<span class='fc-bad'>FAILED/,
    ancientWarn: /Ancient unit\(s\) present/, customWarn: /Custom unit\(s\) present/, enhWarn: /Enhancement\(s\) present! Seek opponent's permission first\. Total value: [1-9]/,
    uniqueWarn: /Unique unit\(s\) present/, specialWarn: /Special deployment unit/, staticBad: /Static structures present/, nonCombatBad: /Non-Combat units present/,
    warlock: /Warlock is above Tier 1/, emines: /Massed EMines/,
    advGravOk: /Advanced Gravitic Shields: [^<]*<span class='fc-ok'>/, advGravBad: /Advanced Gravitic Shields: [^<]*<span class='fc-bad'>TOO MANY/,
    b10ok: /10% bracket: [1-9]\d*(\.\d+)?\/\d+: +<span class='fc-ok'>OK<\/span><\/div>/, b10single: /10% bracket[^<]*<span class='fc-ok'>OK<\/span> \(one single/,
    b10fail: /10% bracket[^<]*<span class='fc-bad'>FAILED/,
    b33ok: /33% bracket: [1-9]\d*(\.\d+)?\/\d+: +<span class='fc-ok'>OK<\/span><\/div>/, b33single: /33% bracket[^<]*<span class='fc-ok'>OK<\/span> \(one single/,
    b33fail: /33% bracket[^<]*<span class='fc-bad'>FAILED/,
    b50ok: /50% bracket: [1-9]\d*(\.\d+)?\/\d+: +<span class='fc-ok'>OK<\/span><\/div>/, b50single: /50% bracket[^<]*<span class='fc-ok'>OK<\/span> \(one single/,
    b50fail: /50% bracket[^<]*<span class='fc-bad'>FAILED/,
    lowTrainOk: /Low Crew Training: [^<]*<span class='fc-ok'>OK<\/span><\/div>/, lowTrainSingle: /Low Crew Training[^<]*<span class='fc-ok'>OK<\/span> \(one single/,
    lowTrainFail: /Low Crew Training[^<]*<span class='fc-bad'>FAILED/, escort: /without escort/,
    hullOk: /Total: \d+ \(allowed \d+\) <span class='fc-ok'>/, hullTooMany: /Total: \d+ \(allowed \d+\) <span class='fc-bad'>TOO MANY/,
    hullNoLimit: /Total: \d+<\/div>/,
    uruOk: /Uncommon\/Rare\/Unique: [^<]*<span class='fc-ok'>/, uruBad: /Uncommon\/Rare\/Unique: [^<]*<span class='fc-bad'>/,
    ruOk: /- Rare\/Unique: [^<]*<span class='fc-ok'>|"> Rare\/Unique: [^<]*<span class='fc-ok'>|>Rare\/Unique: [^<]*<span class='fc-ok'>/,
    ruBad: />Rare\/Unique: [^<]*<span class='fc-bad'>/, specialRow: /Special: \d+ <span class='fc-warn'>/,
    totalUBad: /Total Uncommon units: [^<]*<span class='fc-bad'>/, totalUOk: /Total Uncommon units: [1-9][^<]*<span class='fc-ok'>/,
    totalRBad: /Total Rare\/Unique units: [^<]*<span class='fc-bad'>/, totalROk: /Total Rare\/Unique units: [1-9][^<]*<span class='fc-ok'>/,
    hangarUsageOk: /Total Hangar Usage: [1-9][^<]*<span class='fc-ok'>/, hangarUsageBad: /Total Hangar Usage: [^<]*<span class='fc-bad'>/,
    ulNote: /Ultralights only use half/,
    ulRow: /Ultralight Fighters: /, lightRow: /Light Fighters: /, mediumRowBad: /Medium Fighters: [^<]*<span class='fc-bad'>/,
    heavyRowBad: /Heavy Fighters: [^<]*<span class='fc-bad'>/, heavyRowOk: /Heavy Fighters: [^<]*<span class='fc-ok'>/,
    smallFlightsOk: /Small Flights \(&lt; 6 craft\): 1 <span class='fc-ok'>|Small Flights \(< 6 craft\): 1 <span class='fc-ok'>/,
    smallFlightsBad: /Small Flights[^<]*<span class='fc-bad'>TOO MANY/,
    specialFtrNoHangar: /\(allowed up to 0\) <span class='fc-bad'>FAILURE/, specialFtrOk: /(Special craft|Torvalus Stiletto|Nowhere Wing): [\d.]+ \(allowed up to [1-9]\d*\) <span class='fc-ok'>/,
    specialFtrBad: /(Special craft|Torvalus Stiletto|Nowhere Wing): [\d.]+ \(allowed up to [1-9]\d*\) <span class='fc-bad'>/,
    dockingBay: /Docking Bay boxes of ships/, noMaxRequired: /\(at least \d+ required, no maximum\)/, noHangarNeeded: /\(no hangar space required\)/,
    squadrons: /\(allowed between/, smallCraftTooMany: /\(allowed up to [\d.]+\) <span class='fc-bad'>TOO MANY/,
    smallCraftMinFail: /required, no maximum\) <span class='fc-bad'>FAILURE|\(allowed between [^<]*<span class='fc-bad'>FAILURE/,
    bpOk: /Total Breaching Pods: [1-9][^<]*<span class='fc-ok'>/, bpSlotsUsed: /fighters slot/, bpNoCapacity: /Not enough Breaching Pod Capacity/,
    bpNoSlots: /Not enough hangar slots on ships/, bpFail: /Total Breaching Pods: [^<]*<span class='fc-bad'>/,
    breachExpertOk: /Breaching Experts: [^<]*<span class='fc-ok'>/, breachExpertBad: /Breaching Experts: [^<]*<span class='fc-bad'>/,
    conflictOk: /Expert Political Officers: 1 \(allowed 1\) <span class='fc-ok'>/, conflictBad: /Expert Political Officers: [2-9][^<]*<span class='fc-bad'>/,
    asOk: /Total Assault Shuttles: [1-9][^<]*<span class='fc-ok'>/, asBad: /Total Assault Shuttles: [^<]*<span class='fc-bad'>/,
    shuttlesOk: /Shuttles: [1-9][\d.]* \(allowed up to [1-9]\d*\) <span class='fc-ok'>/, shuttlesSpare: /fighter slots? used\)/, shuttlesNeeds: /\(needs \d+ fighter slot/,
    overallOk: /fc-overall--ok/, overallBad: /fc-overall--bad/, caution: /fc-caution/,
    unlimitedCalc: /Total fleet limit: 0</
};


describe('client/gamelobby.js (window.gamedata: points, reinforcements, fleet rows, checkChoices)', () => {
    it('publishes the object (keys, fields, method names), with this part where expected', async () => {
        const ts = run(SEEDS[0]!);
        await expectRecorded(ts.shape, 'gamelobby.checks.shape');
        const keys = (ts.shape as Any).keys as string[];
        const start = keys.indexOf('getPowerRating');
        expect(keys.slice(start, start + IN_RANGE.length)).toEqual(IN_RANGE);
        expect(POWER_FACTIONS.length).toBe(96);
    });

    it('every seed: results, DOM, call logs and final gamedata', async () => {
        await expectRecordedForAll('gamelobby.checks.seeds', SEEDS, run, 0);
        const first = run(SEEDS[0]!);
        await expectRecordedForAll('gamelobby.checks.firstSeed', [...first.log, ['final', first.final]], (e) => e, FIRST_SHOWN);
    });

    it('guards: every report verdict is reached, results vary, few throws', () => {
        const hits: Record<string, number> = {};
        const results: Record<string, Set<string>> = {};
        const counts: Record<string, number> = {};
        let steps = 0, throws = 0, calls = 0, reports = 0, cleanOk = 0;
        for (const seed of SEEDS) {
            const fx = makeFixture(seed);
            const { log } = run(seed);
            for (const e of log as Any[]) {
                if (e[0] === 'call') calls++;
                if (e[0] !== 'step') continue;
                steps++;
                const label = String(e[1][0]);
                counts[label] = (counts[label] || 0) + 1;
                if ('threw' in e[2]) { throws++; (results[label] ||= new Set()).add('threw'); continue; }
                (results[label] ||= new Set()).add(JSON.stringify(e[2].ok));
                if (label.startsWith('checkChoices')) {
                    reports++;
                    const html = String(e[2].ok).replace(/"/g, "'");
                    for (const [k, re] of Object.entries(VERDICTS)) if (re.test(html)) hits[k] = (hits[k] || 0) + 1;
                    if (fx.clean && /fc-overall--ok/.test(html)) cleanOk++;
                }
            }
        }
        const low = Object.keys(VERDICTS).filter((k) => !((hits[k] || 0) >= 3)).map((k) => `${k}=${hits[k] || 0}`);
        expect(low).toEqual([]);
        expect(cleanOk).toBeGreaterThanOrEqual(10);
        expect(reports).toBeGreaterThanOrEqual(380);
        expect(results.checkChoices!.size).toBeGreaterThanOrEqual(150); // distinct reports
        // Each other method is called often, with varied results.
        for (const label of ['points', 'canAfford', 'canAffordEdit', 'canAffordRefit', 'fleetIsCommitted', 'reinfRow',
            'readyReinforcementWarning', 'rowHelpers', 'getPowerRating', 'formatEnhancementCost', 'enhancementOptionCost', 'fleetCheckRowsHtml', 'variantLetter',
            'limits', 'updateFleet', 'click', 'buyingReinforcement', 'reinforcementsAllowed']) {
            expect([label, (results[label]?.size || 0) >= 2]).toEqual([label, true]);
        }
        // The void ones are judged on the DOM they leave: each must run often.
        for (const label of ['toggleReinforcement', 'setBuyTarget', 'refreshFleetRow', 'applyFleetGrouping', 'applyReinforcementRule', 'mutate', 'fleetIsCommitted without playerManager']) {
            expect([label, counts[label]! >= 15]).toEqual([label, true]);
        }
        expect(calls).toBeGreaterThanOrEqual(30000);
        expect(throws).toBeGreaterThanOrEqual(1); // the broken fleets: the throw itself is compared
        expect(throws).toBeLessThanOrEqual(steps * 0.03);
    });
});
