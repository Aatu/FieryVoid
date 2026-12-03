/**
 * Legacy vs TS: client/lobbyEnhancements.js (window.lobbyEnhancements, the lobby's purchased-enhancement pass).
 *
 * Only lobbyEnhancements.js is loaded for real; its self-calls (this.X) go to the object under test in each
 * world. The legacy file runs in a sandbox; the port is published onto the real jsdom window by
 * loadPortedFiles. Its collaborators are recorders built per world from the same answers, so the call logs
 * compare entry by entry: shipManager.systems.getScannerList / getStructureSystem answer from the ship each
 * world passes in (its own copy), officers.isOfficerId / troopBulkheads and systemEnhancements.summaryLine
 * likewise (officers and systemEnhancements are absent in some seeds). gamedata (for ramProwAllowed) is a
 * plain per-world object, sometimes absent, with rules.desperate in several shapes.
 *
 * The fixture, rebuilt per world from the same seed: lobby ships with systems of every kind the file touches
 * (engines with boost data, scanners, reactors fixed and not, thrusters, jump drives with tooltip prose,
 * Energy Draining Fields fixed and variable, grappling claws, psychic fields, shields and shield generators,
 * diffusers, structures, hangars (shadow and plain), mines and the DEW controller, spark fields, adaptive
 * armour, capacitors, Bulkheads) and an ammo magazine whose Special text lists basic missiles / mines /
 * shells and Interceptor Missiles, with sizes, a "Total rounds: x/y" line close to full, ammoCountArray /
 * ammoSizeArray; flights whose craft carry Marines, every ammunition gun, shields and fighter magazines.
 * enhancementOptions rows cover every id either setEnhancements* handles (and choice rows, SHAD_TEND,
 * RAM_PROW, officer ids, unknown ids), counts 0 / 1 / several / string, duplicate rows, pre-set markers.
 *
 * Seeded steps: apply() on every unit (twice: the once-only guard), resets followed by apply, direct calls of
 * setEnhancements* (the marker guards), and every helper with seeded arguments. After each: the result or
 * error and the full unit (toPlain); the call log records every collaborator call.
 */
import fs from 'node:fs';
import { legacySource } from './support/legacyFixes';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, PUBLIC_DIR, runInWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder } from './support/recorder';
import { createRandom } from './support/random';
import { ABSENT, legacyPageWorld, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const LEGACY_FILE = 'client/lobbyEnhancements.js';

const SHIP_IDS = ['ADV_ENG', 'EDF_RANGE', 'ELITE_CREW', 'ELT_MRN', 'EXT_MRN', 'GUNSIGHT', 'HANG_F', 'HANG_AS', 'OFF_TROOP', 'HANG_BP',
    'HANG_MSW', 'HANG_ORD', 'MAR_CONT', 'IFF_SYS', 'IMPR_ENG', 'IMPR_PSY', 'IMPR_REA', 'IMPR_SENS', 'IMPR_SR', 'IMPR_THSD', 'IMPR_TS',
    'IPSH_EETH', 'IPSH_ESSAN', 'JUMP_ACC', 'MARK_FERV', 'MINE_ACC', 'MINE_ARM', 'MINE_DMG', 'MINE_RANG', 'MINE_SIGN', 'POOR_CREW',
    'SHAD_DIFF', 'SHAD_FTRL', 'SPARK_CURT', 'SLUGGISH', 'VOR_AMETHS', 'VOR_AZURS', 'VOR_CRIMS', 'VULN_CRIT'];
const AMMO_IDS = ['AMMO_B', 'AMMO_L', 'AMMO_H', 'AMMO_F', 'AMMO_A', 'AMMO_P', 'AMMO_D', 'AMMO_I', 'AMMO_C', 'AMMO_J', 'AMMO_K', 'AMMO_M',
    'AMMO_KK', 'AMMO_S', 'AMMO_HM', 'AMMO_X', 'AMMO_Z', 'MINE_BLB', 'MINE_BLH', 'MINE_BLW', 'MINE_MLB', 'MINE_MLW', 'MINE_AML', 'MINE_BML',
    'MINE_CML', 'SHELL_HBSC', 'SHELL_MBSC', 'SHELL_LBSC', 'SHELL_HFLH', 'SHELL_MFLH', 'SHELL_LFLH', 'SHELL_HSCT', 'SHELL_MSCT', 'SHELL_LSCT',
    'SHELL_HHVY', 'SHELL_MHVY', 'SHELL_LHVY', 'SHELL_HLR', 'SHELL_MLR', 'SHELL_HULR'];
const FIGHTER_IDS = ['ELT_MAR', 'ELITE_SW', 'EXT_AMMO', 'EXT_HAMMO', 'EXT_MAR', 'FTR_FERV', 'IMPR_OB', 'IMPR_THR', 'NAVIGATOR', 'POOR_TRAIN',
    'SHAD_CTRL', 'VOR_AZURF', 'AMMO_FB', 'AMMO_FH', 'AMMO_FL', 'AMMO_FY', 'AMMO_FD', 'AMMO_DUM'];
const OTHER_IDS = ['RAM_PROW', 'SHAD_TEND', 'EXP_MOTIV', 'OFF_LEAD', 'DEPLOY', 'UNKNOWN_X', 'DISGUISE'];
const OFFICER_IDS = ['EXP_MOTIV', 'OFF_LEAD', 'OFF_TROOP'];
const FTR_GUNS = ['PairedGatlingGun', 'LtGatlingGun', 'MatterGun', 'SlugCannon', 'GatlingGunFtr', 'NexusAutogun', 'NexusMinigunFtr',
    'NexusShatterGunFtr', 'NexusLightDefenseGun', 'NexusAutocannonFtr', 'NexusLightGasGunFtr', 'FighterLaser'];

/* ------------------------------------------------------------------ fixture */

function makeRow(R: Rand, id: string): Any[] {
    const count = R.chance(0.03) ? R.pick<Any>(['2', -1, null]) : R.pick([0, 1, 1, 1, 2, 2, 3, 4, 6]);
    const row: Any[] = [id, `${id} name`, count, R.pick([1, 3, 6]), R.int(1, 40), R.int(0, 5)];
    if (id === 'DISGUISE' || R.chance(0.03)) {
        // the fourth choice also comes as null or a plain number: describeTaken's guard must give null for both, as legacy
        row.push(0, [['NONE', 'None'], ['A', 'Alpha'], ['B', 'Beta'], R.pick<Any>([['', 'Blank'], ['C', 'Gamma'], ['C', 'Gamma'], null, 7])]);
    }
    return row;
}

function rows(R: Rand, pool: string[], min: number, max: number): Any[][] {
    const out: Any[][] = [];
    const n = R.int(min, max);
    for (let i = 0; i < n; i++) {
        const id = R.chance(0.85) ? R.pick(pool) : R.pick([...OTHER_IDS, ...(pool === FIGHTER_IDS ? SHIP_IDS : FIGHTER_IDS)]);
        out.push(makeRow(R, id));
        if (R.chance(0.05)) out.push(makeRow(R, id)); // a duplicate row: the marker guard
    }
    return out;
}

function shipSpecial(R: Rand, total: number, max: number, ints: number, withInt: boolean): string {
    const lines: string[] = [];
    const size = () => (R.chance(0.3) ? ` (size: ${R.pick([1, 2, 3])})` : '');
    const basic = R.pick(['Basic Missile', 'Basic Missile', 'Basic Mine', 'Basic Heavy Shell', 'Basic Medium Shell', 'Basic Light Shell', 'Heavy (Mk2) Missile']);
    const basicLine = `- ${basic}: ${R.int(0, 30)}${size()}`;
    const intLine = `- Interceptor Missile: ${ints}${size()}`;
    if (!withInt) lines.push(basicLine);
    else if (R.chance(0.3)) lines.push(intLine, basicLine); // Interceptor first: the "not Basic" skip
    else if (R.chance(0.1)) lines.push(intLine);           // only interceptors
    else lines.push(basicLine, intLine);
    const head = R.chance(0.85) ? `Total rounds: ${total}/${max}` : R.pick(['Total rounds: lots', 'No totals here']);
    return [R.pick(['Stores ammunition', 'Magazine']), head, ...lines].join('<br>');
}

function system(R: Rand, id: number, name: string): Any {
    const s: Any = { id, name, output: R.pick([0, 1, 2, 3, 4, 5, 6, 8]), maxhealth: R.pick([0, 4, 6, 8, 12, 20]), critRollMod: 0, data: {} };
    if (R.chance(0.03)) delete s.data;
    switch (name) {
        case 'engine':
            s.boostable = R.chance(0.7);
            s.boostEfficiency = R.pick<Any>([1, 2, 3, 4, '3', undefined]);
            if (s.data) { s.data['Own thrust'] = s.output; s.data.Efficiency = s.boostEfficiency; }
            break;
        case 'reactor': s.fixedPower = R.chance(0.3); s.output = R.int(-2, 6); if (R.chance(0.1)) s.maxhealth = R.pick([-1, -5]); break;
        case 'jumpEngine': {
            s.loadingtime = R.pick<Any>([0, 1, 2, 3, 4, 5, 7, 10, 20, 50, '4', undefined]);
            s.turnsloaded = s.loadingtime;
            s.range = R.pick<Any>([0, 15, 20, '25', undefined]);
            s.powerReq = R.pick<Any>([0, 2, 4, '3']);
            if (s.data) {
                s.data.Range = s.range;
                s.data['Power Used'] = s.powerReq;
                s.data.Special = R.chance(0.85) ? `Opens a jump point within ${s.range} hexes.` : 17;
            }
            break;
        }
        case 'EnergyDrainingField':
            s.radius = R.pick<Any>([0, 1, 2, 3, '2', undefined]); s.boostRadiusBonus = R.pick<Any>([0, 1, 2, 3, undefined]); s.variable = R.chance(0.5);
            break;
        case 'GrapplingClaw': s.ammunition = R.int(0, 4); if (s.data) { s.data.Ammunition = s.ammunition; s.data.Elite = 'No'; } break;
        case 'PsychicField': s.range = R.int(1, 8); if (s.data) s.data.Range = s.range; break;
        case 'structure': s.armour = R.int(0, 6); s.location = R.pick([0, 0, 1, 2]); break;
        case 'hangar': s.isShadowHangar = R.chance(0.3); break;
        case 'ProximityMine': case 'CaptorMine':
            s.minDamage = R.int(1, 10); s.maxDamage = s.minDamage + R.pick([0, 0, 2, 5]); s.range = R.int(1, 5);
            if (s.data && R.chance(0.8)) { s.data.Damage = `${s.minDamage}-${s.maxDamage}`; s.data.Range = s.range; }
            break;
        case 'MineControllerDEW': s.rangeSetting = R.int(1, 6); if (s.data) s.data['Max Range'] = R.pick<Any>([s.rangeSetting, '?', undefined]); break;
        case 'SparkField': s.baseOutput = R.int(1, 4); break;
        case 'adaptiveArmorController': s.AAtotal = R.int(0, 6); break;
        case 'powerCapacitor': s.powerMax = R.int(4, 12); break;
    }
    return s;
}

const SHIP_SYSTEMS = ['engine', 'engine', 'scanner', 'elintScanner', 'reactor', 'reactor', 'thruster', 'thruster', 'jumpEngine', 'EnergyDrainingField',
    'GrapplingClaw', 'PsychicField', 'SelfRepair', 'ThirdspaceShield', 'ThirdspaceShieldGenerator', 'ThoughtShield', 'ThoughtShieldGenerator',
    'EnergyDiffuser', 'eMShield', 'structure', 'structure', 'hangar', 'ProximityMine', 'CaptorMine', 'MineControllerDEW', 'SparkField',
    'adaptiveArmorController', 'powerCapacitor', 'Bulkhead', 'Weapon'];

function makeShip(R: Rand, id: number): Any {
    const systems: Any[] = [];
    let sid = 1;
    const n = R.int(6, 22);
    for (let i = 0; i < n; i++) systems.push(system(R, sid++, R.pick(SHIP_SYSTEMS)));
    if (R.chance(0.2)) systems.push(system(R, sid++, 'jumpEngine'));
    if (R.chance(0.4)) { const h = system(R, sid++, 'hangar'); h.output = R.pick([3, 5, 7, 12]); systems.push(h); }
    const hasMag = R.chance(0.6);
    if (hasMag) {
        const max = R.pick([12, 20, 40, 60]);
        const total = Math.max(0, max - R.pick([0, 0, 1, 2, 4, 8, 30]));
        const start = R.pick([0, 4, 6, 7, 8, 10, 12, 15, 20]);
        const mag: Any = { id: sid++, name: 'ammoMagazine', output: total, data: {} };
        mag.data.Special = R.chance(0.03) ? undefined : shipSpecial(R, total, max, R.chance(0.5) ? Math.floor(start / 4) + R.int(0, 2) : R.int(Math.floor(start / 4), start), R.chance(0.8));
        if (R.chance(0.85)) mag.ammoCountArray = start || R.chance(0.5) ? { Interceptor: start, Basic: 10 } : {};
        if (R.chance(0.75)) mag.ammoSizeArray = { Interceptor: R.pick([1, 2, 3]) };
        systems.splice(R.int(0, systems.length), 0, mag);
        if (R.chance(0.1)) systems.push({ ...mag, id: sid++, data: { Special: 'Second magazine. Total rounds: 1/2' } });
    }
    const ship: Any = {
        id, name: `Ship ${id}`, flight: false, systems,
        forwardDefense: R.int(10, 18), sideDefense: R.int(10, 18), iniativebonus: R.pick([0, 5, 30, 60]), critRollMod: 0, toHitBonus: 0,
        turndelaycost: R.pick([0.5, 1, 1.33]), Enormous: R.chance(0.1), shipSizeClass: R.pick([0, 1, 2, 3]), factionAge: R.pick<Any>([1, 2, 3, undefined]),
        signature: R.int(1, 6), detectedSignature: R.int(1, 6), mineType: R.pick<Any>(['DEW', 'Proximity', undefined]),
        enhancementOptions: hasMag ? [...rows(R, SHIP_IDS, 2, 12), ...rows(R, AMMO_IDS, 2, 10)] : rows(R, SHIP_IDS, 0, 14)
    };
    // Antifighter / Chaff rows feed the interceptor pool deduction.
    if (hasMag && R.chance(0.75)) ship.enhancementOptions.push(makeRow(R, R.pick(['AMMO_A', 'AMMO_C'])));
    if (R.chance(0.08)) ship.enhancementsApplied = true;
    if (R.chance(0.1)) ship[R.pick(['eliteEnh', 'poorEnh', 'engEnh', 'ammoAEnh', 'jumpAccEnh', 'edfRangeEnh'])] = true;
    if (R.chance(0.03)) delete ship.enhancementOptions;
    return ship;
}

function fighterSpecial(R: Rand): string {
    const max = R.pick([2, 4, 6, 8]);
    const total = Math.max(0, max - R.pick([0, 0, 1, 2, 4]));
    const first = R.pick(['Basic Missile', 'Dogfight Missile', 'Heavy Missile']);
    const lines = [`- ${first}: ${R.int(0, 40)}${R.chance(0.5) ? ` (size: ${R.pick([1, 2, 3])})` : ''}`];
    if (R.chance(0.3)) lines.push(`- Dogfight Missile: ${R.int(0, 4)}`);
    return [R.chance(0.9) ? `Total rounds: ${total}/${max}` : 'No total', ...lines].join('<br>');
}

function makeFlight(R: Rand, id: number): Any {
    const craft: Any[] = [];
    const n = R.int(1, 6);
    const kinds = ['Marines', 'FtrShield', 'ammoMagazine', ...FTR_GUNS];
    const template: string[] = [];
    for (let k = R.int(1, 5); k > 0; k--) template.push(R.pick(kinds));
    for (let c = 0; c < n; c++) {
        const systems = template.map((name, i) => {
            const s: Any = { id: i + 1, name, data: {} };
            if (name === 'Marines') { s.data.Elite = 'No'; s.data.Ammunition = R.int(0, 3); }
            else if (name === 'FtrShield') s.data['Basic Strength'] = R.int(1, 3);
            else if (name === 'ammoMagazine') { s.data.Special = fighterSpecial(R); s.output = 0; }
            else s.data.Ammunition = R.int(0, 6);
            return s;
        });
        craft.push({ id: c + 1, name: `Craft ${c + 1}`, systems });
    }
    const flight: Any = {
        id, name: `Flight ${id}`, flight: true, systems: craft, flightSize: n,
        offensivebonus: R.int(2, 6), iniativebonus: R.pick([60, 80, 90]), forwardDefense: R.int(5, 9), sideDefense: R.int(5, 9),
        critRollMod: 0, freethrust: R.int(6, 12), pivotcost: R.pick([1, 2]), notes: R.pick(['', 'Agile']),
        enhancementOptions: rows(R, FIGHTER_IDS, 0, 9)
    };
    if (R.chance(0.08)) flight.enhancementsApplied = true;
    if (R.chance(0.1)) flight[R.pick(['swEnh', 'fbEnh', 'poorTrEnh'])] = true;
    return flight;
}

interface Fixture { seed: number; units: Any[]; officers: boolean; sysEnh: boolean; gamedata: Any }

function makeGamedata(R: Rand): Any {
    const shape = R.pick(['rules', 'rules', 'rules', 'noRules', 'absent']);
    if (shape === 'absent') return ABSENT;
    if (shape === 'noRules') return { turn: 1 };
    return { rules: R.chance(0.15) ? {} : { desperate: R.pick<Any>([-1, 1, 2, '1', '-1', null, 'x']) } };
}

function makeFixture(seed: number): Fixture {
    const R = createRandom(seed);
    const units: Any[] = [];
    const nShips = R.int(2, 5), nFlights = R.int(1, 3);
    for (let i = 0; i < nShips; i++) units.push(makeShip(R, 100 + i));
    for (let i = 0; i < nFlights; i++) units.push(makeFlight(R, 200 + i));
    return { seed, units, officers: R.chance(0.8), sysEnh: R.chance(0.8), gamedata: makeGamedata(R) };
}

/* ------------------------------------------------------------------ collaborators */

function makeCollaborators(log: unknown[]) {
    const answers: Record<string, unknown> = {
        'shipManager.systems.getScannerList()': (ship: Any) => ship.systems.filter((s: Any) => s.name === 'scanner' || s.name === 'elintScanner'),
        'shipManager.systems.getStructureSystem()': (ship: Any, loc: number) => ship.systems.find((s: Any) => s.name === 'structure' && s.location === loc) || null,
        'officers.isOfficerId()': (id: string) => OFFICER_IDS.includes(id) && id !== 'OFF_TROOP',
        'officers.troopBulkheads()': (ship: Any, n: number) => { ship.systems.forEach((s: Any) => { if (s.name === 'Bulkhead') s.maxhealth += n; }); },
        'systemEnhancements.summaryLine()': (ship: Any) => (ship.id % 2 ? `Refits (${ship.systems.length})` : '')
    };
    const make = createRecorder(log, answers);
    return { shipManager: make('shipManager'), officers: make('officers'), systemEnhancements: make('systemEnhancements') };
}

/* ------------------------------------------------------------------ steps */

function runSteps(world: PageWorld, fx: Fixture, log: unknown[]) {
    const R = createRandom(fx.seed * 13 + 7);
    const L = () => world.g.lobbyEnhancements;
    const step = (label: unknown[], unit: Any, fn: () => unknown) => { log.push(['step', label, outcome(fn), toPlain(unit)]); };
    const units = fx.units;
    const anyUnit = () => R.pick(units);
    const anyShip = () => R.pick(units.filter((u) => !u.flight));

    // apply() on every unit, twice (the once-only guard).
    units.forEach((u, i) => {
        step(['apply', i], u, () => L().apply(u));
        step(['apply again', i], u, () => L().apply(u));
    });
    step(['apply null'], null, () => L().apply(null));
    step(['apply empty'], null, () => L().apply({ id: 1, name: 'x' }));

    const n = R.int(25, 40);
    for (let k = 0; k < n; k++) {
        const what = R.pick(['reset', 'reset', 'setDirect', 'setDirect', 'describeTaken', 'describeTaken', 'isCraftCounted', 'isOrdnance', 'prowCount',
            'ordnanceCraft', 'ramProw', 'ramProw', 'edfRadius', 'syncEdf', 'crewJump', 'crewJump', 'accJump', 'accJumpShip', 'strongestOf', 'strongestOf',
            'crewStats', 'gamedata']);
        if (what === 'reset') {
            const u = anyUnit();
            step(['reset', u.id], u, () => (u.flight ? L().resetEnhancementMarkersFighter(u) : L().resetEnhancementMarkersShip(u)));
            step(['apply after reset', u.id], u, () => L().apply(u));
        } else if (what === 'setDirect') {
            const u = R.chance(0.95) ? anyUnit() : anyShip();
            const asFighter = R.chance(0.95) ? !!u.flight : !u.flight;
            step(['setDirect', u.id, asFighter], u, () => (asFighter ? L().setEnhancementsFighter(u) : L().setEnhancementsShip(u)));
        } else if (what === 'describeTaken') {
            const u = anyUnit();
            const opts = u.enhancementOptions || [];
            const entry = opts.length && R.chance(0.7) ? R.pick(opts) : makeRow(R, R.pick([...SHIP_IDS, ...OTHER_IDS, 'SHAD_TEND']));
            step(['describeTaken', toPlain(entry)], null, () => L().describeTaken(entry));
        } else if (what === 'isCraftCounted' || what === 'isOrdnance') {
            const id = R.pick<Any>(['RAM_PROW', 'AMMO_FB', 'MINE_BLB', 'xAMMO_', 'IMPR_OB', null, 12, 'MINE_']);
            step([what, id], null, () => L()[what](id));
        } else if (what === 'prowCount') {
            const u = R.chance(0.9) ? anyUnit() : R.pick<Any>([null, {}, { enhancementOptions: [['RAM_PROW', 'Prow', R.pick<Any>(['3', -2, 'x', 2])]] }]);
            step(['prowCount'], u, () => L().prowCount(u));
        } else if (what === 'ordnanceCraft') {
            const a = R.pick<Any>([0, 1, 3, 6, '6', 'x', null]), b = R.pick<Any>([0, 1, 2, 7, '2', undefined]);
            step(['ordnanceCraft', a, b], null, () => L().ordnanceCraft(a, b));
        } else if (what === 'ramProw') {
            const team = R.pick<Any>([1, 2, '1', '2', 3, undefined]);
            step(['ramProwAllowed', team], null, () => L().ramProwAllowed(team));
        } else if (what === 'gamedata') {
            world.set('gamedata', makeGamedata(R));
            step(['gamedata'], null, () => 'ok');
        } else if (what === 'edfRadius') {
            const r = R.pick<Any>([0, 1, 2, '3', -2, null, 'x', 5.7, 10]);
            step(['describeEdfRadius', r], null, () => L().describeEdfRadius(r));
        } else if (what === 'syncEdf') {
            const u = anyShip();
            const s = R.chance(0.9) ? R.pick<Any>(u.systems) : null;
            step(['syncEdfFieldData', s && s.id], u, () => L().syncEdfFieldData(s));
        } else if (what === 'crewJump') {
            const u = anyShip();
            const lv = R.pick<Any>([-3, -2, -1, 0, 1, 2, 3, '2', null]);
            step(['applyCrewJumpDelay', u.id, lv], u, () => L().applyCrewJumpDelay(u, lv));
        } else if (what === 'accJump') {
            const d = R.pick<Any>([0, 1, 2, 3, 4, 5, 6, 7, 10, 15, 50, 150, '9', null, -4]);
            step(['acceleratedJumpDelay', d], null, () => L().acceleratedJumpDelay(d));
        } else if (what === 'accJumpShip') {
            const u = anyShip();
            u.systems.forEach((s: Any) => { if (s.name === 'jumpEngine' && R.chance(0.6)) s.jumpAccelerated = true; });
            step(['applyJumpAcceleratorDelay', u.id], u, () => L().applyJumpAcceleratorDelay(u));
        } else if (what === 'strongestOf') {
            const u = anyShip();
            const kind = R.pick(['engine', 'reactor', 'scanner', 'structure', 'all']);
            const list = u.systems.filter((s: Any) => kind === 'all' || s.name === kind);
            const field = R.pick(['output', 'maxhealth', 'armour']);
            const floor = R.pick<Any>([undefined, -1000, -1, 0, 3, 8]);
            step(['strongestOf', u.id, kind, field, floor], u, () => { const s = L().strongestOf(list, field, floor); return s ? s.id : s; });
        } else if (what === 'crewStats') {
            const u = anyShip();
            const lv = R.pick([-3, -2, -1, 1, 2, 3]);
            step(['applyCrewStats', u.id, lv], u, () => L().applyCrewStats(u, lv, lv > 0 ? -lv : -lv * 2));
        }
    }
}

interface Run { log: unknown[]; shape: unknown; final: unknown }

function run(kind: 'legacy' | 'ts', seed: number): Run {
    const fx = makeFixture(seed);
    const log: unknown[] = [];
    const collab = makeCollaborators(log);
    const globals: Any = {
        shipManager: collab.shipManager,
        officers: fx.officers ? collab.officers : ABSENT,
        systemEnhancements: fx.sysEnh ? collab.systemEnhancements : ABSENT,
        gamedata: fx.gamedata
    };
    let world: PageWorld | undefined;
    try {
        if (kind === 'legacy') {
            world = legacyPageWorld(createLegacyWorld([LEGACY_FILE]));
            for (const [k, v] of Object.entries(globals)) world.set(k, v);
        } else {
            world = tsPageWorld();
            world.set('lobbyEnhancements', ABSENT);
            for (const [k, v] of Object.entries(globals)) world.set(k, v);
            loadPortedFiles([LEGACY_FILE], window);
        }
        const shape = { keys: forInKeys(world.g.lobbyEnhancements), plain: toPlain(world.g.lobbyEnhancements) };
        runSteps(world, fx, log);
        return { log, shape, final: toPlain(fx.units) };
    } finally {
        world?.restore();
    }
}

/* ------------------------------------------------------------------ guards: an instrumented legacy copy */

function instrumented(): string {
    let code = legacySource(LEGACY_FILE);
    const sub = (from: string | RegExp, to: string) => {
        const before = code;
        code = code.replace(from, to);
        if (code === before) throw new Error(`instrumentation pattern not found: ${from}`);
    };
    // Cases inside setEnhancementsShip / setEnhancementsFighter only (not the resets).
    const start = code.indexOf('setEnhancementsShip: function'), end = code.indexOf('resetEnhancementMarkersShip: function');
    code = code.slice(0, start) + code.slice(start, end).replace(/case '(\w+)':/g, "case '$1': __hit('case:$1');") + code.slice(end);
    // Effects applied (the marker was clear).
    code = code.replace(/if \(!(ship|flight)\.(\w+Enh\w*)/g, "if (!$1.$2 && __hit('enh:$2')");
    sub('if (ship.enhancementsApplied) return;', "if (ship.enhancementsApplied) { __hit('applyGuard'); return; }");
    sub('remainingExcess -= deductCount * intSize;', "remainingExcess -= deductCount * intSize; __hit('intPool'); if (intSize > 1) __hit('intPoolSized');");
    sub('remainingExcess -= actualDeduct * basicSize;', "remainingExcess -= actualDeduct * basicSize; __hit('basic'); if (basicSize > 1) __hit('basicSized'); if (newBasicCount === 0) __hit('basicEmptied');");
    sub('remainingExcess -= actualDeduct * intSize;', "remainingExcess -= actualDeduct * intSize; __hit('remainder');");
    sub('if (basicName !== "Interceptor Missile") {', "if (basicName === \"Interceptor Missile\") __hit('basicIsInt'); if (basicName !== \"Interceptor Missile\") {");
    sub('var newBasicCount = Math.max(0, basicCount - deductCount);', "var newBasicCount = Math.max(0, basicCount - deductCount); __hit('ftrBasic');");
    sub(/extractedValueBefore \+= totalRounds;/g, "extractedValueBefore += totalRounds; __hit('noExcess');");
    sub(/if \(excess > 0\) \{(\s*extractedValueBefore = extractedValueAfter;\s*var remainingExcess)/, "if (excess > 0) { __hit('shipExcess');$1");
    return code;
}

const SEEDS = Array.from({ length: 60 }, (_, i) => 1103 + i * 37);

describe('client/lobbyEnhancements.js (window.lobbyEnhancements)', () => {
    it('publishes the same members', () => {
        const legacy = run('legacy', SEEDS[0]!);
        const ts = run('ts', SEEDS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(20);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, mutated units and call logs', () => {
            const legacy = run('legacy', seed);
            const ts = run('ts', seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.final).toEqual(legacy.final);
        });
    });

    it('guards: every enhancement and deduction branch is reached, the guards are hit, few throws', () => {
        const hits: Record<string, number> = {};
        const hit = (k: string) => { hits[k] = (hits[k] || 0) + 1; return true; };
        const code = instrumented();
        let steps = 0, throws = 0, calls = 0;
        for (const seed of SEEDS) {
            const fx = makeFixture(seed);
            const log: unknown[] = [];
            const collab = makeCollaborators(log);
            const W = createLegacyWorld([], { __hit: hit });
            const world = legacyPageWorld(W);
            world.set('shipManager', collab.shipManager);
            world.set('officers', fx.officers ? collab.officers : ABSENT);
            world.set('systemEnhancements', fx.sysEnh ? collab.systemEnhancements : ABSENT);
            world.set('gamedata', fx.gamedata);
            runInWorld(W, code);
            runSteps(world, fx, log);
            for (const e of log as Any[]) {
                if (e[0] === 'step') { steps++; if ('threw' in e[2]) throws++; }
                if (e[0] === 'call') calls++;
            }
        }
        const low: string[] = [];
        for (const id of [...SHIP_IDS, ...AMMO_IDS, ...FIGHTER_IDS]) if (!((hits[`case:${id}`] || 0) >= 4)) low.push(`case:${id}=${hits[`case:${id}`] || 0}`);
        const enhKeys = Object.keys(hits).filter((k) => k.startsWith('enh:'));
        for (const k of enhKeys) if (hits[k]! < 3) low.push(`${k}=${hits[k]}`);
        expect(low).toEqual([]);
        expect(enhKeys.length).toBe(97); // every marker-guarded effect in the file
        const caseHits = Object.keys(hits).filter((k) => k.startsWith('case:')).reduce((a, k) => a + hits[k]!, 0);
        const enhHits = enhKeys.reduce((a, k) => a + hits[k]!, 0);
        const c = {
            steps, throws, calls, caseHits, enhHits, markerSkips: caseHits - enhHits,
            applyGuard: hits.applyGuard || 0, shipExcess: hits.shipExcess || 0, noExcess: hits.noExcess || 0,
            intPool: hits.intPool || 0, intPoolSized: hits.intPoolSized || 0, basic: hits.basic || 0, basicSized: hits.basicSized || 0,
            basicEmptied: hits.basicEmptied || 0, basicIsInt: hits.basicIsInt || 0, remainder: hits.remainder || 0, ftrBasic: hits.ftrBasic || 0
        };
        expect(c.applyGuard).toBeGreaterThanOrEqual(80);
        expect(c.markerSkips).toBeGreaterThanOrEqual(100);
        expect(c.shipExcess).toBeGreaterThanOrEqual(30);
        expect(c.noExcess).toBeGreaterThanOrEqual(30);
        for (const k of ['intPool', 'intPoolSized', 'basic', 'basicSized', 'basicEmptied', 'basicIsInt', 'remainder', 'ftrBasic'] as const) expect([k, c[k] >= 5]).toEqual([k, true]);
        expect(c.calls).toBeGreaterThanOrEqual(300);
        expect(c.throws).toBeLessThanOrEqual(c.steps * 0.08);
    });
});
