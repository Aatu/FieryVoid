/**
 * Legacy vs TS: client/systemEnhancements.js (window.systemEnhancements).
 *
 * Only systemEnhancements.js is loaded for real. Its self-calls (this.X, self.X, and the bare
 * systemEnhancements.copyValue) go to the real object under test in each world. Its collaborators are
 * still legacy and optional on the page: officers (menuRowUnavailable, placedBlock, refitBlock,
 * decorateMenuRows, priceFreeRefits, quartermasterShipSaving, settleQuartermaster), lobbyEnhancements
 * (strongestOf; lobby only), shipManager.systems.getScannerList and SystemFactory.createSystemFromJson
 * (apply's swap refits build a replacement system through it). Each world gets the SAME hand-written
 * stubs, which log every call and answer from a per-world answer stream built from the same seed, so
 * the call logs compare entry by entry. Each collaborator is absent in some specs.
 *
 * The fixture: varied lobby ships whose systems (weapons with intercept / fire-control arrays and maps,
 * fixed fire-control modes, info-window data; shields with penalties; structures; thrusters; scanners;
 * Kirishiac orbitals with swap previews) share field references the way same-class client systems do;
 * offers for every enhID in LABELS (plus an unknown one), with string, zero and junk limits/prices;
 * pre-bought rows (valid, stale sysname, nameless, string counts, over the limit, unknown systems).
 * Then a long seeded sequence of calls of every method, with buy / un-buy / apply / revert / dropDestroyed
 * interleaved, and systems destroyed along the way.
 *
 * Results (including thrown errors), call logs (with the ship's full state after every mutating step)
 * and the final fixture state must match.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };

const ENH = ['SYS_ADT', 'SYS_GSGT', 'SYS_RGSGT', 'SYS_HSHLD', 'SYS_HARM', 'SYS_THR', 'SYS_WBLA', 'SYS_WBMLA', 'SYS_AGS', 'SYS_AGS2', 'SYS_ELINT',
    'OFF_GUN', 'OFF_MWEW', 'OFF_RELIP', 'OFF_TARG', 'OFF_TARG2', 'OFF_TURR', 'OFF_EVANP'];
const ORBITAL_ENH = ['SYS_AGS', 'SYS_AGS2', 'SYS_ELINT'];
const DATA_IC = 'Intercept';
const DATA_FC = 'Fire control (fighter/med/cap)';

/** Which enhIDs a system kind is usually offered (the server pre-filters; the client never checks). */
const KIND_ENH: Record<string, string[]> = {
    weapon: ['SYS_ADT', 'SYS_GSGT', 'SYS_RGSGT', 'SYS_WBLA', 'SYS_WBMLA', 'OFF_GUN', 'OFF_MWEW', 'OFF_TURR'],
    shield: ['SYS_HSHLD', 'SYS_HARM', 'OFF_EVANP'],
    structure: ['SYS_HARM', 'OFF_TARG', 'OFF_TARG2', 'OFF_EVANP'],
    thruster: ['SYS_THR', 'SYS_HARM'],
    scanner: ['SYS_HARM', 'OFF_RELIP'],
    orbital: ORBITAL_ENH,
    cnc: ['OFF_RELIP', 'OFF_EVANP', 'OFF_GUN']
};
const NAMES: Record<string, string[]> = {
    weapon: ['TwinArray', 'HeavyLaser', 'AntimatterShredder', 'LightningArray', 'TwinArray'],
    shield: ['GraviticShield', 'EMShield'], structure: ['Structure'], thruster: ['Thruster'],
    scanner: ['Scanner', 'ElintScanner'], orbital: ['KirishiacOrbital'], cnc: ['CnC']
};

function makeFixture(seed: number) {
    const R = createRandom(seed);
    // Field references shared between systems, as same-phpclass client systems share them.
    const pool = {
        fc: [[null, 2, 4], [1, '3', null], [0, 0, 0], [-1, 2, 3], [3, 3, 3]] as Any[],
        data: [{ [DATA_IC]: '-10', [DATA_FC]: '10/20/-', Range: 5 }, { [DATA_FC]: '0/0/0' }, { Damage: '2d10' }, { [DATA_IC]: '-5' }] as Any[]
    };
    const pickFc = (): Any => R.chance(0.6) ? R.pick(pool.fc) : R.pick<Any>([[null, null, 1], 'x', undefined, [2, undefined, '4']]);

    const makeSystem = (id: number, kind: string): Any => {
        const s: Any = {
            id: R.chance(0.15) ? String(id) : id, name: R.pick(NAMES[kind]!),
            displayName: R.chance(0.1) ? undefined : (kind === 'orbital' ? 'Orbital ' + R.pick(['A', 'B', 'C']) : kind.toUpperCase() + ' ' + id),
            location: R.pick([0, 1, 2, 3, 4]), startArc: R.pick([0, 60, 300]), endArc: R.pick([60, 120, 360]),
            destroyed: R.chance(0.08)
        };
        if (R.chance(0.15)) s.structureHomeLocation = R.pick<Any>([1, 2, null, undefined]);
        if (kind === 'weapon') {
            s.intercept = R.pick<Any>([0, 1, 2, '2', undefined, 3]);
            s.interceptArray = R.pick<Any>([undefined, undefined, [0, 2, '1'], { 1: 2, 2: 0, 3: '3' }, [1, 1], 'x']);
            s.fireControl = pickFc();
            if (R.chance(0.6)) {
                s.fireControlArray = R.chance(0.5) ? [pickFc(), pickFc(), pickFc()] : { 1: pickFc(), 2: pickFc(), 3: R.pick<Any>(['n/a', pickFc()]) };
            }
            s.firingMode = R.pick<Any>([1, 2, '1', 3, 0]);
            s.fixedFireControlModes = R.pick<Any>([undefined, undefined, [2], ['1', '3'], 'x', [0]]);
            if (R.chance(0.3)) s.canSplitShots = false;
            if (R.chance(0.2)) s.wideBeamFitted = R.pick<Any>([false, 0, undefined]);
        } else if (kind === 'shield') {
            s.output = R.pick<Any>([1, 2, 3, '2', undefined]);
            if (R.chance(0.7)) s.tohitPenalty = R.pick<Any>([1, 2, '3', null]);
            if (R.chance(0.7)) s.damagePenalty = R.pick<Any>([1, 2, '1', 0]);
            s.armour = R.pick([2, 3, 4]);
        } else if (kind === 'structure') {
            s.armour = R.pick<Any>([3, 4, 5, '4', undefined]);
        } else if (kind === 'thruster' || kind === 'scanner') {
            s.output = R.pick<Any>([2, 3, 4, 5, 6, '5', 7]);
            s.armour = R.pick([2, 3]);
        } else if (kind === 'orbital') {
            s.armour = R.pick([2, 4]);
        }
        if (kind === 'scanner') s.isScanner = true;
        if (R.chance(0.7)) s.data = R.chance(0.7) ? R.pick(pool.data) : { [DATA_IC]: '-0', [DATA_FC]: 'a', Other: R.int(0, 9) };
        else if (R.chance(0.2)) s.data = 'not an object';
        return s;
    };

    const ships: Any[] = [];
    const nShips = R.int(3, 6);
    for (let si = 1; si <= nShips; si++) {
        const ship: Any = { id: si, name: `Ship ${si}`, enhancementTooltip: R.pick<Any>(['', 'Improved Reactor<br>System Enhancements (2)', 'A<br><br>B', undefined, 'System Enhancements (1)']) };
        const kirishiac = R.chance(0.6);
        const kinds: string[] = ['cnc', 'structure', 'structure', 'scanner', 'thruster', 'shield'];
        const nWeapons = R.int(2, 6);
        for (let i = 0; i < nWeapons; i++) kinds.push('weapon');
        if (kirishiac) for (let i = R.int(1, 3); i > 0; i--) kinds.push('orbital', 'weapon');
        if (R.chance(0.3)) kinds.push('scanner');
        const systems: Any[] = [];
        kinds.forEach((kind, i) => {
            const id = i + 1;
            systems[id] = R.chance(0.04) ? null : makeSystem(id, kind);
            if (systems[id]) systems[id].kind = kind;
        });
        ship.systems = systems;
        if (R.chance(0.04)) ship.systems = undefined;
        const live = systems.filter(Boolean);

        // Offers: the kind's usual enhIDs (orbitals: all three, so the group clashes), some others, some stale ids.
        const offers: Any[] = [];
        const offer = (enh: string, sid: Any) => offers.push([enh, R.pick<Any>([1, 1, 2, 3, 3, '2', 5, 0, undefined, 'x']),
            R.pick<Any>([1, 2, 4, 6, '3', 10, 0, 'x']), R.pick<Any>([0, 0, 1, 2, '1', 3, -1]), sid]);
        for (const s of live) {
            const options = KIND_ENH[s.kind]!;
            for (const enh of options) if (R.chance(s.kind === 'orbital' ? 0.85 : 0.45)) offer(enh, R.chance(0.15) ? String(s.id) : s.id);
            if (R.chance(0.1)) offer(R.pick(ENH), s.id);
        }
        if (R.chance(0.3)) offer('SYS_FOO', R.pick(live).id);
        if (R.chance(0.3)) offer(R.pick(ENH), 99);
        if (R.chance(0.1)) offers.push(offers[0] ? [...offers[0]] : ['SYS_HARM', 1, 2, 0, 2]); // a duplicate
        ship.systemEnhancementOffers = R.chance(0.04) ? undefined : offers;

        // Swap previews: orbital -> mount (the weapon after it), and the templates.
        if (kirishiac && R.chance(0.85)) {
            const mounts: Any = {};
            for (const s of live) if (s.kind === 'orbital') {
                const mountId = parseInt(s.id, 10) + 1;
                mounts[parseInt(s.id, 10)] = R.pick<Any>([mountId, mountId, String(mountId), 'x', mountId]);
            }
            const templates: Any = {};
            if (R.chance(0.9)) templates.KirishiacAdvGravShield = { name: 'KirishiacAdvGravShield', displayName: R.pick(['Adv. Gravitic Shield X', 'AGS']), output: 0,
                structureHomeLocation: 3, data: R.chance(0.7) ? { 'Shield rating': 'old', Arc: '?' } : undefined, fireControl: [1, 2, 3] };
            if (R.chance(0.9)) templates.KirishiacElintModule = { name: 'KirishiacElintModule', displayName: 'ELINT Sensor Module X', output: 2, data: { a: 1 } };
            ship.systemEnhancementSwapPreviews = R.pick<Any>([{ mounts, templates }, { mounts, templates }, { mounts, templates }, { mounts }, { templates }]);
        }

        // Pre-bought rows.
        if (R.chance(0.75) && offers.length) {
            const rows: Any[] = [];
            for (let k = R.int(1, 6); k > 0; k--) {
                const o = R.pick(offers);
                const sys = live.find((s) => parseInt(s.id, 10) === parseInt(o[4], 10));
                rows.push([o[0], 'old label', R.pick<Any>([1, 1, 2, '1', '3', 0, 5, 'x']), o[1], R.pick<Any>([4, '7', 'x', 12, 0]), o[3],
                    R.chance(0.2) ? String(o[4]) : o[4], R.pick<Any>([sys?.name, sys?.name, sys?.name, 'WrongName', '', undefined])]);
            }
            if (R.chance(0.2)) rows.push(['SYS_HARM', 'x', 1, 1, 3, 0, 77, 'Gone']);
            // A stale list naming one orbital's generators twice (the id once as a string): a third generator must not join.
            const orb = live.find((s) => s.kind === 'orbital');
            if (orb && R.chance(0.5)) {
                for (const [e, sid] of [['SYS_AGS', orb.id], ['SYS_AGS2', orb.id], [R.pick(['SYS_AGS', 'SYS_AGS2']), String(orb.id)]] as const) {
                    rows.push([e, 'AGS', R.pick([1, 2, '3']), 3, 5, 1, sid, R.pick<Any>([orb.name, undefined])]);
                }
            }
            ship.systemEnhancements = rows;
        } else if (R.chance(0.2)) ship.systemEnhancements = R.pick<Any>([undefined, 'junk', null]);
        ships.push(ship);
    }
    return { ships };
}
type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; officers: boolean; lobby: boolean; shipManager: boolean; factory: boolean }

/** The collaborators, the same in both worlds. Answers come from a stream seeded per world. */
function makeCollaborators(spec: Spec) {
    const A = createRandom(spec.seed ^ 0x5eed);
    const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };
    const globals: Record<string, unknown> = {};
    if (spec.officers) {
        globals.officers = {
            menuRowUnavailable: logged('officers.menuRowUnavailable', () => A.chance(0.15)),
            placedBlock: logged('officers.placedBlock', () => A.chance(0.3) ? A.pick(['Cap reached', 'Weapon taken']) : A.pick<Any>([null, '', null])),
            refitBlock: logged('officers.refitBlock', () => A.chance(0.12) ? 'Not free' : null),
            decorateMenuRows: logged('officers.decorateMenuRows', (_s: Any, _sys: Any, rows: Any[]) => {
                if (A.chance(0.3)) rows.forEach((r) => { r.movable = A.chance(0.5); });
                return rows;
            }),
            priceFreeRefits: logged('officers.priceFreeRefits', (ship: Any) => {
                if (ship && Array.isArray(ship.systemEnhancements) && A.chance(0.25)) {
                    for (const row of ship.systemEnhancements) if (row && row[0] === 'SYS_HARM' && A.chance(0.5)) row[4] = 0;
                }
            }),
            quartermasterShipSaving: logged('officers.quartermasterShipSaving', () => A.pick([0, 0, 2, 5])),
            settleQuartermaster: logged('officers.settleQuartermaster', (ship: Any, saving: Any) => { if (ship && saving) ship.qmSettled = (ship.qmSettled || 0) + saving; })
        };
    }
    if (spec.lobby) {
        globals.lobbyEnhancements = {
            strongestOf: logged('lobbyEnhancements.strongestOf', (list: Any[], field: string) => {
                if (A.chance(0.1) || !Array.isArray(list)) return null;
                let best: Any = null;
                for (const s of list) if (!best || (parseInt(s[field], 10) || 0) > (parseInt(best[field], 10) || 0)) best = s;
                return best;
            })
        };
    }
    if (spec.shipManager) {
        globals.shipManager = {
            systems: {
                getScannerList: logged('shipManager.systems.getScannerList', (ship: Any) =>
                    ((ship && Array.isArray(ship.systems)) ? ship.systems : []).filter((s: Any) => s && s.isScanner))
            }
        };
    }
    if (spec.factory) {
        globals.SystemFactory = {
            createSystemFromJson: (json: Any, again: Any, ship: Any) => {
                note('SystemFactory.createSystemFromJson', [json && json.displayName, json && json.output, again === json, ship]);
                if (A.chance(0.08)) return null;
                return { ...json, built: true, onShip: ship ? ship.id : null };
            }
        };
    }
    return globals;
}
const GLOBAL_KEYS = ['officers', 'lobbyEnhancements', 'shipManager', 'SystemFactory'];

const MUTATING = new Set(['rows', 'totalCost', 'set', 'clear', 'rememberBase', 'revert', 'revertSwaps', 'applySwaps', 'apply', 'syncInterceptData',
    'syncFireControlData', 'setDataEntry', 'dropDestroyed', 'syncTooltip', 'menuRowsFor', 'buildSwapSystem']);

/** The seeded call sequence. Args depend only on the step stream and the (identical) fixture state. */
function runSteps(P: Any, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 7 + 3);
    const step = (ship: Any, name: string, args: Any[]) => {
        const out = outcome(() => P[name](...args));
        const entry: Any[] = ['step', name, summarise(args), out];
        if (MUTATING.has(name) && ship) entry.push(toPlain(ship));
        env.log.push(entry);
        return out;
    };
    const removedLists: Any[] = [];
    for (const ship of fx.ships) {
        const sysList = (): Any[] => (Array.isArray(ship.systems) ? ship.systems.filter(Boolean) : []);
        const offers = (): Any[] => (Array.isArray(ship.systemEnhancementOffers) ? ship.systemEnhancementOffers : []);
        const anySys = (): Any => { const l = sysList(); return l.length && R.chance(0.95) ? R.pick(l) : R.pick<Any>([null, undefined, { id: 99, name: 'Ghost' }]); };
        const sysid = (): Any => {
            const o = offers();
            if (o.length && R.chance(0.6)) return R.pick(o)[4];
            const s = anySys();
            return s ? (R.chance(0.2) ? String(s.id) : s.id) : R.pick<Any>([99, undefined, 'x']);
        };
        const enh = (): Any => R.chance(0.92) ? R.pick(ENH) : R.pick<Any>(['SYS_FOO', undefined, 5]);
        const anyShip = (): Any => R.chance(0.96) ? ship : R.pick<Any>([null, undefined, {}]);
        const anOffer = (): Any => { const o = offers(); return o.length && R.chance(0.9) ? R.pick(o) : R.pick<Any>([null, ['X', 2, '5', '2', 1], ['X', 1]]); };
        const value = (d = 0): Any => {
            if (d > 2 || R.chance(0.4)) return R.pick<Any>([1, 'a', null, undefined, 0, true]);
            if (R.chance(0.5)) return [value(d + 1), value(d + 1)];
            return { a: value(d + 1), b: value(d + 1) };
        };
        const ops: [number, () => void][] = [
            [10, () => { const o = anOffer(); const id = o && R.chance(0.85) ? o[4] : sysid(); step(ship, 'set', [anyShip(), id, o && R.chance(0.9) ? o[0] : enh(), R.pick<Any>([0, 1, 1, 2, 3, '2', -1, 10, 'x', undefined, 1])]); }],
            [6, () => { // the orbital group: buy one rank, then another (or both generators), then preview
                const orb = sysList().filter((s) => s.kind === 'orbital');
                if (!orb.length) return;
                const o = R.pick(orb);
                const pair = R.chance(0.35) ? ['SYS_AGS', 'SYS_AGS2'] : [R.pick(ORBITAL_ENH), R.pick(ORBITAL_ENH)];
                step(ship, 'set', [ship, o.id, pair[0], R.pick<Any>([1, 2, 1, 0])]);
                step(ship, 'set', [ship, o.id, pair[1], R.pick<Any>([1, 2, 3])]);
                if (R.chance(0.5)) step(ship, 'apply', [ship]);
            }],
            [6, () => step(ship, 'apply', [anyShip()])],
            [2, () => step(ship, 'revert', [anyShip()])],
            [1, () => step(ship, 'revertSwaps', [R.chance(0.95) ? ship : undefined])],
            [1, () => step(ship, 'applySwaps', [ship])],
            [1, () => step(ship, 'clear', [R.chance(0.9) ? ship : null])],
            [2, () => { // a system is destroyed, then the sweep
                const l = sysList();
                if (l.length && R.chance(0.7)) R.pick(l).destroyed = true;
                const out = step(ship, 'dropDestroyed', [anyShip()]);
                if ('ok' in out && Array.isArray(out.ok) && out.ok.length) removedLists.push(out.ok);
            }],
            [1, () => step(ship, 'describeRemoved', [R.chance(0.6) && removedLists.length ? R.pick(removedLists)
                : R.pick<Any>([[], null, [{ enhID: 'OFF_GUN', label: 'Expert Gunner', points: 5, systemid: 3, systemName: 'W' }, { enhID: 'SYS_HARM', label: 'HA', points: 2, systemid: 4, systemName: '', grantorLabel: 'Expert Gambler' }],
                    [{ enhID: 'SYS_GSGT', label: 'G', points: 1, systemid: 4, systemName: 'X', grantorLabel: 'QM' }]])])],
            [3, () => step(ship, 'menuRowsFor', [anyShip(), anySys()])],
            [2, () => { const s = anySys(); step(ship, 'groupNote', [R.chance(0.8) && s ? P.offersFor(ship, s) : offers(), R.chance(0.8) ? R.pick(ORBITAL_ENH) : enh()]); }],
            [2, () => step(ship, 'offersFor', [anyShip(), anySys()])],
            [2, () => step(ship, 'offerFor', [anyShip(), sysid(), enh()])],
            [2, () => step(ship, 'rowFor', [anyShip(), sysid(), enh()])],
            [3, () => step(ship, 'taken', [anyShip(), sysid(), enh()])],
            [3, () => step(ship, 'priceForLevel', [anOffer(), R.pick<Any>([0, 1, 2, 3, 4, '1'])])],
            [3, () => step(ship, 'priceFor', [anOffer(), R.pick<Any>([0, 1, 2, 3, 4, '3', -1, 'x'])])],
            [2, () => step(ship, 'totalCost', [anyShip()])],
            [2, () => step(ship, 'refitCost', [anyShip()])],
            [2, () => step(ship, 'officerRows', [anyShip()])],
            [2, () => step(ship, 'count', [anyShip()])],
            [2, () => step(ship, 'systemsEnhanced', [anyShip()])],
            [4, () => step(ship, 'hasAny', [anyShip(), sysid()])],
            [1, () => step(ship, 'rows', [anyShip()])],
            [2, () => step(ship, 'systemById', [anyShip(), sysid()])],
            [1, () => step(ship, 'isOfficer', [enh()])],
            [1, () => step(ship, 'groupOf', [enh()])],
            [1, () => step(ship, 'rankOf', [enh()])],
            [1, () => step(ship, 'label', [enh()])],
            [1, () => step(ship, 'clone', [R.chance(0.7) ? ship.systemEnhancements : value()])],
            [1, () => step(ship, 'copyValue', [value()])],
            [1, () => { const s = anySys(); step(ship, 'rememberBase', [s, R.pick(['armour', 'output', 'fireControl', 'data', 'nothing'])]); }],
            [1, () => { const s = sysList().find((x) => x.kind === 'orbital'); const o = sysList().find((x) => x.kind === 'weapon');
                if (s && o) step(ship, 'buildSwapSystem', [ship, s, o, R.pick(['KirishiacAdvGravShield', 'KirishiacElintModule', 'Nope']), R.int(20, 30), R.pick<Any>([1, 2, '3']), R.pick([1, 2, 3])]); }],
            [1, () => step(ship, 'agsRatingLine', [R.pick<Any>([0, 1, 2, '3', 'x', undefined])])],
            [2, () => step(ship, 'mountedName', [ship, sysid()])],
            [2, () => step(ship, 'carriesAdvGravShields', [anyShip()])],
            [2, () => step(ship, 'hasFixedFireControl', [anySys(), R.pick<Any>([0, 1, 2, 3, '1', '2', undefined])])],
            [1, () => step(ship, 'bumpFireControl', [R.pick<Any>([[null, 1, '2'], [0, undefined, -2], 'x', null, [3]]), R.pick([1, 2, 3])])],
            [1, () => step(ship, 'syncInterceptData', [anySys()])],
            [1, () => step(ship, 'syncFireControlData', [anySys()])],
            [1, () => step(ship, 'formatFC', [R.pick<Any>([null, undefined, 0, 2, '3', 'x', -1])])],
            [1, () => step(ship, 'setDataEntry', [anySys(), R.pick([DATA_IC, DATA_FC, 'Range', 'New']), R.pick(['v', '-20'])])],
            [1, () => step(ship, 'bumpMap', [R.pick<Any>([{ 1: 2, 2: 0, 3: 'x' }, [0, 3, '2'], null, 'x']), R.pick([1, 2]), function positive(v: Any) { return (parseInt(v, 10) || 0) > 0; }])],
            [1, () => step(ship, 'summaryLine', [anyShip()])],
            [2, () => { // someone else writes a shared blueprint array or map IN PLACE (the stash must be a copy, not this reference)
                const s = anySys();
                if (!s) return;
                for (const f of ['fireControl', 'interceptArray', 'fireControlArray']) {
                    const v = s[f];
                    if (Array.isArray(v) && v.length) v[0] = R.pick<Any>([7, null, '1']);
                    else if (v && typeof v === 'object') v[1] = R.pick<Any>([9, 0, [5, 5, 5]]);
                }
                if (s.data && typeof s.data === 'object') s.data.Range = R.int(1, 20);
                env.log.push(['external write', summarise([s])]);
            }],
            [1, () => step(ship, 'syncTooltip', [anyShip()])]
        ];
        const total = ops.reduce((n, [w]) => n + w, 0);
        const nSteps = R.int(80, 130);
        for (let k = 0; k < nSteps; k++) {
            let roll = R.next() * total;
            for (const [w, op] of ops) { roll -= w; if (roll < 0) { op(); break; } }
        }
        step(ship, 'apply', [ship]);
    }
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const W: LegacyWorld = createLegacyWorld(['client/systemEnhancements.js'], makeCollaborators(spec));
    const P = W.systemEnhancements;
    const shape = { keys: forInKeys(P), plain: toPlain(P) };
    runSteps(P, fx, spec, env);
    return { log: env.log, state: toPlain(fx.ships), shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const globals = makeCollaborators(spec);
    const w = window as Any;
    const g = globalThis as Any;
    const keys = [...GLOBAL_KEYS, 'systemEnhancements'];
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of keys) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    try {
        for (const k of GLOBAL_KEYS) {
            for (const obj of [w, g]) {
                if (k in globals) Object.defineProperty(obj, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        loadPortedFiles(['client/systemEnhancements.js'], window);
        const P = w.systemEnhancements;
        const shape = { keys: forInKeys(P), plain: toPlain(P) };
        runSteps(P, fx, spec, env);
        return { log: env.log, state: toPlain(fx.ships), shape };
    } finally {
        for (const k of keys) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.SE_N || 40) }, (_, i) => ({
    seed: 9101 + i * 37, officers: i % 4 !== 3, lobby: i % 5 !== 4, shipManager: i % 7 !== 6, factory: i % 6 !== 5
}));

const allLegacyLog: Any[] = [];

describe('client/systemEnhancements.js (window.systemEnhancements)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(51);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}${s.officers ? '' : ' no officers'}${s.lobby ? '' : ' no lobbyEnhancements'}${s.shipManager ? '' : ' no shipManager'}${s.factory ? '' : ' no SystemFactory'}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs and final fixture state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
            allLegacyLog.push(...legacy.log);
        });
    });

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allLegacyLog.filter((e) => e[0] === 'step');
        const stats = new Map<string, { n: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) st.threw++; else st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 400));
            stats.set(e[1], st);
        }
        const calls = (name: string) => allLegacyLog.filter((e) => e[0] === name).length;
        const W = createLegacyWorld(['client/systemEnhancements.js']);
        const methods = Object.keys(W.systemEnhancements).filter((k) => typeof W.systemEnhancements[k] === 'function');
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        const g = {
            steps: steps.length,
            threw: steps.filter((e) => 'threw' in e[3]).length,
            setStored: new Set(okOf('set').map(String)).size,
            prices: new Set(okOf('priceFor')).size,
            levelPrices: new Set(okOf('priceForLevel')).size,
            clashNotes: [...okOf('groupNote'), ...okOf('menuRowsFor').flat().map((r: Any) => r && r.note)].filter((v) => typeof v === 'string' && v.includes('cannot share')).length,
            blockedRows: okOf('menuRowsFor').flat().filter((r: Any) => r && r.blocked).length,
            factory: calls('SystemFactory.createSystemFromJson'),
            strongest: calls('lobbyEnhancements.strongestOf'),
            placedBlock: calls('officers.placedBlock'),
            refitBlock: calls('officers.refitBlock'),
            settle: calls('officers.settleQuartermaster'),
            dropped: okOf('dropDestroyed').filter((v) => Array.isArray(v) && v.length).length,
            hasAnyTrue: okOf('hasAny').filter((v) => v === true).length,
            hasAnyFalse: okOf('hasAny').filter((v) => v === false).length,
            agsSecond: allLegacyLog.filter((e) => e[0] === 'SystemFactory.createSystemFromJson' && /2$/.test(String(e[1]?.[0]))).length
        };
        if (process.env.SE_STATS) {
            console.info(JSON.stringify(g));
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} threw=${s.threw} vals=${s.values.size}`).join('\n'));
        }
        expect.soft(g.steps).toBeGreaterThan(15000);
        expect.soft(g.threw / g.steps).toBeLessThan(0.05);
        for (const m of methods) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(m === 'buildSwapSystem' ? 30 : 100);
        for (const m of methods.filter((x) => !['isOfficer', 'groupOf', 'carriesAdvGravShields', 'hasAny', 'hasFixedFireControl', 'revert', 'revertSwaps', 'applySwaps', 'apply',
            'syncInterceptData', 'syncFireControlData', 'setDataEntry', 'syncTooltip', 'rememberBase'].includes(x))) {
            expect.soft(stats.get(m)?.values.size ?? 0, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        expect.soft(g.setStored).toBeGreaterThanOrEqual(4);
        expect.soft(g.prices).toBeGreaterThanOrEqual(10);
        expect.soft(g.levelPrices).toBeGreaterThanOrEqual(8);
        expect.soft(g.clashNotes).toBeGreaterThanOrEqual(100);
        expect.soft(g.blockedRows).toBeGreaterThanOrEqual(30);
        expect.soft(g.factory).toBeGreaterThanOrEqual(200);
        expect.soft(g.agsSecond).toBeGreaterThanOrEqual(20);
        expect.soft(g.strongest).toBeGreaterThanOrEqual(30);
        expect.soft(g.placedBlock).toBeGreaterThanOrEqual(50);
        expect.soft(g.refitBlock).toBeGreaterThanOrEqual(50);
        expect.soft(g.settle).toBeGreaterThanOrEqual(200);
        expect.soft(g.dropped).toBeGreaterThanOrEqual(30);
        expect.soft(g.hasAnyTrue).toBeGreaterThanOrEqual(50);
        expect.soft(g.hasAnyFalse).toBeGreaterThanOrEqual(50);
    });
});
