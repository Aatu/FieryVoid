/**
 * React UI (Phase 4): system/ApplyDamageMenu, system/CriticalEffectsSection and system/SystemEnhancementsSection (.tsx)
 * against recorded runs (data/recorded/reactApplyDamageMenu.*.json, recorded while still compared with the legacy .js,
 * so they hold what legacy rendered and called).
 *
 * ApplyDamageMenu is the lobby's pre-battle editor for ONE system of a bought ship: refits and placed officers
 * (SystemEnhancementsSection), the damage row (remaining health, Destroy) and the critical effects
 * (CriticalEffectsSection, editable). Both sections are the REAL ones. Each run uses its own
 * real battleDamage (the ported createBattleDamage via loadPortedFiles), installed as the window's `battleDamage` while its run lasts, and its own seeded fixture: two ships (systems with
 * maxhealth 0/1/N/string, structure blocks for the cascade, a reactor and a SubReactorUniversal, existing payload
 * entries with d/k/c/p as objects or PHP-style arrays, preBattleCritDesc/preBattleCritTransient, param criticals,
 * excluded criticals, catalogue limits), and seeded fakes built from the seed:
 * systemEnhancements (menuRowsFor/taken/set/apply/dropDestroyed/describeRemoved, refit and officer rows with
 * fixed/moveTo/sides/blocked/note), officers (dropDestroyedPosts, lobbyEntryAt, lobbyDestinations, startPick,
 * lobbySwitchSide), gamedata (absent, bare, full, non-function members; lobby phase or not; a budget that may refuse a
 * refit), confirm (absent, jsdom's native function, fake, half), uiEvents.relay, shipWindowManagerReact.update and the
 * critical catalogue (ajaxInterface.getSystemCriticals absent, answering at once, failing, answering later).
 *
 * Steps: damage -/+ (disabled ones too: the buttons are divs, a click still lands), typing (digits, junk, empty, over
 * max), wheel, Destroy tick/untick, refit tickers/typing/wheel, Move and side buttons, crit tickers and wheel, the
 * add-effect select, a budget change, a late catalogue delivery, clicks on the parent, and a switch to another
 * system/ship INTO THE SAME INSTANCE (componentDidUpdate's fetch, the ship-keyed health memory), followed by a wheel on
 * the inputs stashed before the switch. Recorded: DOM after each step, outgoing calls (in order, with arguments),
 * wheel defaultPrevented, React errors, and the final ships, payloads and battleDamage caches.
 *
 * The two sections are also rendered on their own (read-only criticals, fighter flights, onMove/onSide absent or not
 * functions), and critRowsFromMap is recorded directly on seeded inputs.
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { describe, expect, it } from 'vitest';
import TsApplyDamageMenu from '../../source/public/client-ts/UI/reactJs/system/ApplyDamageMenu';
import TsCriticalEffectsSection, { critRowsFromMap as tsCritRowsFromMap } from '../../source/public/client-ts/UI/reactJs/system/CriticalEffectsSection';
import TsSystemEnhancementsSection from '../../source/public/client-ts/UI/reactJs/system/SystemEnhancementsSection';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import {
    changeValue, click, runComponent, snapshotText, withGlobals,
    type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;
type Mode = 'menu' | 'crit' | 'enh';


// ── Order-sensitive plain copy (works on either realm) ──────────────────────────────────────────

function snap(v: unknown, depth = 0): unknown {
    if (depth > 9) return '…';
    if (v === undefined) return '<undef>';
    if (typeof v === 'number' && Number.isNaN(v)) return '<NaN>';
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? `fn:${(v as Any).name}` : v;
    if (Array.isArray(v)) {
        const items: unknown[] = [];
        for (let i = 0; i < v.length; i++) items.push(i in v ? snap(v[i], depth + 1) : '<hole>');
        const extra = Object.keys(v).filter((k) => !/^\d+$/.test(k));
        return extra.length ? { __array: items, ...Object.fromEntries(extra.map((k) => [k, snap((v as Any)[k], depth + 1)])) } : items;
    }
    const keys = Object.keys(v);
    const out: Record<string, unknown> = {};
    if (keys.length > 1) out.__order = keys.join('|');
    for (const k of keys) out[k] = snap((v as Any)[k], depth + 1);
    return out;
}

// ── Worlds ──────────────────────────────────────────────────────────────────────────────────────

function makeBattleDamage(): Any {
    const target: Any = {};
    loadPortedFiles(['client/battleDamage.js'], target);
    return target.battleDamage;
}

interface Current {
    tools: WorldTools;
    styleHost: HTMLElement;
    ships: Any[];
    targets: Any[];
    bd: Any;
    stash: Element[];
    pending: Array<() => void>;
    budget: { value: number };
    setProps?: (props: Any) => void;
    shown?: Any;
}
let current: Current | undefined;

const log = (...entry: unknown[]) => current?.tools.log.push(entry);

/* Queries the fakes answered, counted outside the log (they are not outcomes) for the guards. */
const stats = { emptyDestinations: 0, untickNoMemory: 0 };

/* The component under a parent that logs clicks reaching it, inside its own style host (dropped when the run ends), with
   a hook that lets a step re-render it with new props: the same instance is reused, as UIManager.showSystemInfoMenu's
   re-render into #systemInfoReact does. */
function hosted(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Host(props: Any) {
        const [override, setOverride] = React.useState<Any>(null);
        if (current) current.setProps = (next: Any) => setOverride({ props: next });
        if (current) current.shown = override ? override.props : props;
        const inner = React.createElement(Component, override ? override.props : props);
        return React.createElement('div', { 'data-parent': '1', onClick: () => log('parent click') },
            current ? React.createElement(StyleSheetManager, { target: current.styleHost }, inner) : inner);
    };
}

const TsMenu = hosted(TsApplyDamageMenu);
const TsCrit = hosted(TsCriticalEffectsSection);
const TsEnh = hosted(TsSystemEnhancementsSection);

// ── Fixtures ────────────────────────────────────────────────────────────────────────────────────

const CRIT_POOL = ['OutputReduced1', 'GunLost', 'DamageReductionReduced', 'ForcedOfflineOneTurn', 'ArmorReduced', 'ReducedRange',
    'ShipDisabled', 'ChargeEmpty', 'AmmoExplosion', 'PenaltyToHit'];

function subset(R: Random, pool: readonly string[], max: number): string[] {
    const out: string[] = [];
    for (let n = R.int(0, max); n > 0; n--) {
        const t = R.pick(pool);
        if (!out.includes(t)) out.push(t);
    }
    return out;
}

function critMap(R: Random): Any {
    const c: Any = {};
    for (let n = R.int(1, 3); n > 0; n--) c[R.pick(CRIT_POOL)] = R.pick<Any>([1, 1, 2, '3', 0, 4, 'x', 9]);
    return c;
}

interface Offer {
    enhID: string; label: string; max: number; prices: number[]; officer: boolean; note: string; blocked: string | null;
    fixed?: boolean; mover?: 'move' | 'sides' | 'broken';
}

function offersFor(R: Random, systemIds: number[]): Record<number, Offer[]> {
    const out: Record<number, Offer[]> = {};
    for (const id of systemIds) {
        if (!R.chance(0.8)) continue;
        const list: Offer[] = [];
        for (let n = R.int(0, 3); n > 0; n--) {
            const max = R.pick([1, 1, 2, 3]);
            list.push({
                enhID: `REF${id}_${n}`, label: R.pick(['Gunsights', 'Hardened Armour', 'Improved Thrust Rating', 'Advanced Defensive Targeting']),
                max, prices: Array.from({ length: max }, () => R.pick([0, 6, 12, 14, 16])),
                officer: false, note: R.chance(0.2) ? 'Excludes Gunsights' : '', blocked: R.chance(0.1) ? 'Not with this' : null
            });
        }
        if (R.chance(0.45)) {
            const kind = R.pick(['move', 'move', 'sides', 'sides', 'fixed', 'plain', 'broken', 'blocked'] as const);
            list.push({
                enhID: `OFF${id}`, label: R.pick(['Expert Gunner', 'Expert Targeter', 'Helmsman']), max: 1, prices: [R.pick([45, 93])],
                officer: true, note: '', blocked: kind === 'blocked' ? 'One officer per post' : null,
                fixed: kind === 'fixed' || undefined,
                mover: kind === 'move' || kind === 'fixed' ? 'move' : kind === 'sides' ? 'sides' : kind === 'broken' ? 'broken' : undefined
            });
        }
        out[id] = list;
    }
    return out;
}

function makeShip(R: Random, index: number): Any {
    const sysEntry = (): Any => {
        const e: Any = {};
        if (R.chance(0.7)) e.d = R.pick<Any>([0, 1, 2, '3', 5, 99, 'x']);
        if (R.chance(0.4)) e.k = R.pick<Any>([1, 1, true, 0]);
        if (R.chance(0.45)) e.c = critMap(R);
        if (R.chance(0.4)) e.p = { DamageReductionReduced: R.pick<Any>([20, '40', 99, 100, 120, 300, 'x', 0]) };
        return e;
    };
    const systems: Any[] = [
        { id: 0, name: 'thruster', location: 1, maxhealth: 3 },
        { id: 1, name: 'structure', location: 0, maxhealth: R.pick([30, 36]) },
        { id: 2, name: 'structure', location: 1, maxhealth: 20 },
        { id: 3, name: 'reactor', displayName: 'Reactor', location: 0, maxhealth: R.pick([1, 2, 12]) },
        { id: 4, name: 'SubReactorUniversal', location: 1, maxhealth: R.pick([1, 6]) },
        { id: 5, name: 'cnc', displayName: 'C&C', location: 0, maxhealth: 8 },
        { id: 6, name: 'mediumLaser', displayName: R.pick([undefined, 'Medium Laser', 'Antimatter Shredder of Unusual Length']), location: 1, maxhealth: R.pick<Any>([1, 6, 6, '6']) },
        { id: 7, name: 'jammer', location: 1, maxhealth: R.pick<Any>([0, -1, undefined, 'x']) },
        { id: 8, name: 'shieldGenerator', location: 1, maxhealth: 4, survivesStructureDestruction: R.chance(0.3) || undefined, structureHomeLocation: R.pick<Any>([undefined, undefined, [0, 1], 0]) }
    ];
    for (const s of systems) { s.damage = []; s.criticals = []; }
    const ids = systems.map((s) => s.id);
    const ship: Any = {
        id: 10 + index, name: `Ship${index}`, phpclass: R.pick(['Omega', 'Omega', 'Hyperion', 'Avioki']), userid: R.pick([0, 3, 3]),
        flight: false, systems,
        pointCost: R.pick<Any>([500, '500', undefined, 480, 1000]),
        pointCostSysEnh: R.pick<Any>([0, 12, '12', undefined, 30]),
        helm: R.chance(0.4), side: R.pick<Any>(['F', 'A', undefined]), sideLocked: R.chance(0.25),
        destinations: R.pick<Any>([[], [6], [6, 8], [8]]), entryMissing: R.chance(0.15),
        // what officers.lobbyDestinations answers: usually the row's moveTo, sometimes not (a stale row)
        lobbyDest: R.pick<Any>([undefined, undefined, [], [], [3]])
    };
    if (R.chance(0.5)) ship.preBattleCritDesc = { GunLost: 'Gun destroyed', OutputReduced1: 'Output -1', ArmorReduced: '' };
    if (R.chance(0.5)) ship.preBattleCritTransient = { ForcedOfflineOneTurn: true, GunLost: R.chance(0.5), OutputReduced1: R.chance(0.5), ArmorReduced: R.pick<Any>([1, 0, '']) };
    ship.enhOffers = offersFor(R, ids);
    const taken: Any = {};
    for (const [id, list] of Object.entries(ship.enhOffers as Record<string, Offer[]>)) {
        for (const o of list) if (R.chance(o.officer ? 0.8 : 0.4)) (taken[id] ??= {})[o.enhID] = R.int(1, o.max);
    }
    ship.sysEnh = taken;
    const roll = R.next();
    if (roll < 0.15) return ship;
    if (roll < 0.22) { ship.preBattleDamage = []; return ship; }
    const asArray = R.chance(0.2);
    const sys: Any = asArray ? [] : {};
    for (const id of ids) if (R.chance(0.35)) sys[id] = sysEntry();
    ship.preBattleDamage = { sys };
    return ship;
}

function catalogueFor(R: Random): Any {
    const meta: Any = {};
    for (const t of CRIT_POOL) {
        if (!R.chance(0.7)) continue;
        meta[t] = { limit: R.pick<Any>([undefined, 0, 1, 2, 3, 7]) };
        if (R.chance(0.6)) meta[t].label = `${t} (catalogue)`;
    }
    const systems: Any = {};
    for (let id = 0; id <= 8; id++) {
        if (!R.chance(0.75)) continue;
        systems[id] = { crits: subset(R, CRIT_POOL, 4), ssd: R.chance(0.2) };
    }
    return { success: true, systems, fighters: { 1: subset(R, CRIT_POOL, 3) }, meta, all: subset(R, CRIT_POOL, 4) };
}

interface Env {
    enh: boolean;
    officers: 'none' | 'full' | 'noDrop';
    gamedata: 'none' | 'bare' | 'full' | 'notFn';
    lobby: boolean;
    confirm: 'none' | 'native' | 'fake' | 'half';
    uiEvents: boolean;
    swm: boolean;
    ajax: 'none' | 'sync' | 'fail' | 'never';
    budget: number;
}

function envFor(R: Random): Env {
    return {
        enh: R.chance(0.85),
        officers: R.pick(['none', 'full', 'full', 'full', 'noDrop'] as const),
        gamedata: R.pick(['none', 'bare', 'full', 'full', 'full', 'notFn'] as const),
        lobby: R.chance(0.7),
        confirm: R.pick(['none', 'native', 'fake', 'fake', 'fake', 'half'] as const),
        uiEvents: R.chance(0.8),
        swm: R.chance(0.75),
        ajax: R.pick(['none', 'sync', 'sync', 'sync', 'fail', 'never'] as const),
        budget: R.pick([400, 480, 500, 520, 2000])
    };
}

function findSystem(ship: Any, id: unknown): Any {
    for (const s of ship.systems || []) if (s && s.id == id) return s; // eslint-disable-line eqeqeq
    return null;
}

function priceOf(o: Offer, n: number): number {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += o.prices[Math.min(i, o.prices.length - 1)] ?? 0;
    return sum;
}

function makeEnhancements(): Any {
    const offer = (ship: Any, sysid: unknown, enhID: string): Offer | undefined =>
        (ship.enhOffers?.[String(sysid)] as Offer[] | undefined)?.find((o) => o.enhID === enhID);
    const takenOf = (ship: Any, sysid: unknown, enhID: string): number => ship.sysEnh?.[String(sysid)]?.[enhID] || 0;
    const recompute = (ship: Any) => {
        let total = 0;
        for (const [id, list] of Object.entries((ship.enhOffers || {}) as Record<string, Offer[]>)) {
            for (const o of list) if (!o.officer) total += priceOf(o, takenOf(ship, id, o.enhID));
        }
        ship.pointCostSysEnh = total;
    };
    return {
        taken: takenOf,
        set(ship: Any, sysid: unknown, enhID: string, count: number) {
            log('enh.set', sysid, enhID, count);
            const o = offer(ship, sysid, enhID);
            if (o && o.blocked && count > takenOf(ship, sysid, enhID)) return;
            const map = (ship.sysEnh ??= {})[String(sysid)] ??= {};
            if (count > 0) map[enhID] = count; else delete map[enhID];
            recompute(ship);
        },
        apply(ship: Any) { log('enh.apply', ship.id); },
        dropDestroyed(ship: Any) {
            log('enh.dropDestroyed', ship.id);
            const removed: string[] = [];
            for (const [id, map] of Object.entries((ship.sysEnh || {}) as Record<string, Record<string, number>>)) {
                const system = findSystem(ship, id);
                if (!system || !system.destroyed) continue;
                for (const enhID of Object.keys(map)) {
                    if (!(map[enhID]! > 0)) continue;
                    removed.push(`${offer(ship, id, enhID)?.label ?? enhID} on #${id}`);
                    delete map[enhID];
                }
            }
            recompute(ship);
            return removed;
        },
        describeRemoved(removed: string[]) { return `Removed: ${removed.join(', ')}`; },
        menuRowsFor(ship: Any, system: Any) {
            const list = (ship.enhOffers?.[String(system.id)] || []) as Offer[];
            return list.map((o) => {
                const count = takenOf(ship, system.id, o.enhID);
                const row: Any = {
                    enhID: o.enhID, label: o.label, count, max: o.max, systemid: system.id,
                    price: priceOf(o, count), nextPrice: count < o.max ? priceOf(o, count + 1) - priceOf(o, count) : undefined,
                    note: o.note, officer: o.officer, blocked: o.blocked
                };
                if (o.fixed) row.fixed = true;
                if (o.mover === 'move') row.moveTo = ship.destinations;
                if (o.mover === 'sides') row.sides = [{ id: 'F', name: 'Front', current: ship.side === 'F' }, { id: 'A', name: 'Aft', current: ship.side === 'A' }];
                if (o.mover === 'broken') row.moveTo = 'nowhere';
                return row;
            });
        }
    };
}

function makeOfficers(kind: Env['officers']): Any {
    if (kind === 'none') return undefined;
    const officers: Any = {
        lobbyEntryAt: (ship: Any, sysid: unknown, enhID: string) => (ship.entryMissing ? null : { sysid, enhID }),
        lobbyDestinations: (ship: Any) => {
            const list = ship.lobbyDest ?? ship.destinations ?? [];
            if (!list.length) stats.emptyDestinations++;
            return list;
        },
        startPick: (ship: Any, entry: Any) => log('officers.startPick', ship.id, entry),
        lobbySwitchSide(ship: Any, entry: Any) {
            log('officers.lobbySwitchSide', ship.id, entry);
            if (ship.sideLocked) return false;
            ship.side = ship.side === 'F' ? 'A' : 'F';
            return true;
        }
    };
    if (kind === 'full') {
        officers.dropDestroyedPosts = (ship: Any) => {
            log('officers.dropDestroyedPosts', ship.id);
            if (!ship.helm || !findSystem(ship, 5)?.destroyed) return [];
            ship.helm = false;
            ship.pointCost = (parseFloat(ship.pointCost) || 0) - 40;
            return ['Helmsman'];
        };
    }
    return officers;
}

// ── Steps ───────────────────────────────────────────────────────────────────────────────────────

const TYPED = ['3', '0', '', 'abc', '12x', 'ab3', '1a2', '999', '-2', '1.5', '7', '2', '1', '10', '11'];

function wheel(el: Element, deltaY: number) {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    el.dispatchEvent(event);
    log('wheel', deltaY, event.defaultPrevented);
}

/** The damage row: [label, -, input, +, Destroy]. */
function damageRow(c: HTMLElement): Element | null {
    return c.querySelector('input[type=checkbox]')?.closest('label')?.parentElement ?? null;
}

function enhInputs(c: HTMLElement): HTMLInputElement[] {
    const dmg = damageRow(c)?.querySelector('input[type=text]');
    return Array.from(c.querySelectorAll<HTMLInputElement>('input[type=text]')).filter((i) => i !== dmg);
}

const CRIT_MINUS = '[title="One fewer"], [title="Reduce"]';

function pick<T>(list: ArrayLike<T>, i: number, what: string): T | undefined {
    const el = list[i];
    if (!el) log('missing', what, i);
    return el;
}

function makeSteps(seed: number, mode: Mode): Step[] {
    const R = createRandom(seed * 31 + 7);
    const steps: Step[] = [];
    const idx = () => R.pick([0, 0, 0, 1, 1, 2, 3]);
    const menuOnly = mode === 'menu' ? ['dmg-', 'dmg-', 'dmg+', 'dmgType', 'dmgType', 'dmgWheel', 'destroy', 'destroy', 'switch', 'switch', 'budget', 'move', 'move', 'move', 'move', 'side', 'side', 'side', 'enh+'] : [];
    const critOnly = mode === 'crit' ? ['critWheel', 'crit+'] : [];
    const enhOnly = mode === 'enh' ? ['side', 'side', 'side', 'move'] : [];
    const crit = mode !== 'enh' ? ['crit-', 'crit+', 'crit+', 'critWheel', 'add', 'add', 'deliver'] : [];
    const enh = mode !== 'crit' ? ['enh-', 'enh+', 'enh+', 'enhType', 'enhWheel', 'move', 'side', 'side'] : [];
    const pool = [...menuOnly, ...critOnly, ...enhOnly, ...crit, ...enh, 'parent', 'self'];
    for (let n = R.int(8, 20); n > 0; n--) {
        const what = R.pick(pool);
        const times = R.pick([1, 1, 2, 3, 12]);
        const i = idx();
        if (what === 'dmg-' || what === 'dmg+') {
            steps.push({
                label: `${what} x${times}`,
                run: (c) => {
                    for (let t = 0; t < times; t++) {
                        const row = damageRow(c);
                        // ts-client-fixes reactSystem: on a destroyed system the TS Repair (+) no longer acts (legacy's revived it at 1)
                        if (what === 'dmg+' && row?.querySelector('input[type=text]')?.hasAttribute('disabled')) { log('destroyed', what); continue; }
                        const el = row ? pick(row.children, what === 'dmg-' ? 1 : 3, what) : pick([], 0, what);
                        if (el) click(el);
                    }
                }
            });
        } else if (what === 'dmgType') {
            const text = R.pick(TYPED);
            steps.push({ label: `dmgType "${text}"`, run: (c) => { const el = damageRow(c)?.querySelector('input[type=text]'); if (el) changeValue(el as HTMLInputElement, text); else log('missing', what); } });
        } else if (what === 'dmgWheel') {
            const deltas = Array.from({ length: R.pick([1, 2, 4, 12]) }, () => R.pick([-100, -3, 0, 3, 100]));
            steps.push({ label: `dmgWheel ${deltas.join(',')}`, run: (c) => { const el = damageRow(c)?.querySelector('input[type=text]'); if (el) deltas.forEach((d) => wheel(el, d)); else log('missing', what); } });
        } else if (what === 'destroy') {
            steps.push({
                label: 'destroy',
                run: (c) => {
                    const el = c.querySelector<HTMLInputElement>('input[type=checkbox]');
                    if (!el) { log('missing', what); return; }
                    const shown = current?.shown;
                    if (el.checked && !el.disabled && shown?.ship && !shown.ship.preBattleHealthSeen?.[`sys:${shown.system?.id}`]) stats.untickNoMemory++;
                    click(el);
                }
            });
        } else if (what === 'enh-' || what === 'enh+') {
            steps.push({
                label: `${what} ${i} x${times}`,
                run: (c) => {
                    for (let t = 0; t < times; t++) {
                        const input = pick(enhInputs(c), i, what);
                        if (!input) return;
                        click(what === 'enh-' ? input.previousElementSibling! : input.nextElementSibling!);
                    }
                }
            });
        } else if (what === 'enhType') {
            const text = R.pick(TYPED);
            steps.push({ label: `enhType ${i} "${text}"`, run: (c) => { const el = pick(enhInputs(c), i, what); if (el) changeValue(el, text); } });
        } else if (what === 'enhWheel') {
            const deltas = Array.from({ length: R.pick([1, 2, 5]) }, () => R.pick([-100, 0, 100]));
            steps.push({ label: `enhWheel ${i} ${deltas.join(',')}`, run: (c) => { const el = pick(enhInputs(c), i, what); if (el) deltas.forEach((d) => wheel(el, d)); } });
        } else if (what === 'move') {
            steps.push({ label: 'move', run: (c) => { const el = pick(c.querySelectorAll('[title^="Move the"], [title^="There is no other"]'), 0, what); if (el) click(el); } });
        } else if (what === 'side') {
            const s = R.pick([0, 1]);
            steps.push({ label: `side ${s}`, run: (c) => { const el = pick(c.querySelectorAll('[title^="Cover the"], [title*=" covers the "]'), s, what); if (el) click(el); } });
        } else if (what === 'crit-' || what === 'crit+') {
            steps.push({
                label: `${what} ${i} x${times}`,
                run: (c) => {
                    for (let t = 0; t < times; t++) {
                        const minus = pick(c.querySelectorAll(CRIT_MINUS), i, what);
                        if (!minus) return;
                        click(what === 'crit-' ? minus : minus.nextElementSibling!.nextElementSibling!);
                    }
                }
            });
        } else if (what === 'critWheel') {
            const deltas = Array.from({ length: R.pick([1, 2, 6]) }, () => R.pick([-100, 0, 100]));
            steps.push({ label: `critWheel ${i} ${deltas.join(',')}`, run: (c) => { const m = pick(c.querySelectorAll(CRIT_MINUS), i, what); if (m) deltas.forEach((d) => wheel(m.nextElementSibling!, d)); } });
        } else if (what === 'add') {
            const o = R.pick([0, 1, 1, 2, 3]);
            steps.push({
                label: `add ${o}`,
                run: (c) => {
                    const select = c.querySelector('select');
                    if (!select) { log('missing', what); return; }
                    const option = pick(select.options, o, what);
                    if (!option) return;
                    select.value = option.value;
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        } else if (what === 'deliver') {
            steps.push({ label: 'deliver', run: () => { const p = current?.pending.shift(); if (p) p(); else log('nothing pending'); } });
        } else if (what === 'budget') {
            const value = R.pick([300, 500, 900, 5000]);
            steps.push({ label: `budget ${value}`, run: () => { if (current) current.budget.value = value; } });
        } else if (what === 'switch') {
            const t = R.int(0, 99);
            const deltaY = R.pick([-100, 100]);
            steps.push({
                label: `switch ${t}`,
                run: (c) => {
                    if (!current?.setProps) return;
                    current.stash = Array.from(c.querySelectorAll('input[type=text], ' + CRIT_MINUS)).map((el) => el.tagName === 'INPUT' ? el : el.nextElementSibling!);
                    current.setProps(current.targets[t % current.targets.length]);
                }
            });
            steps.push({ label: 'wheel stashed', run: (c) => current?.stash.forEach((el) => { if (!c.contains(el)) wheel(el, deltaY); }) });
        } else if (what === 'parent') {
            steps.push({ label: 'parent', run: (c) => click(c.querySelector('[data-parent]')!) });
        } else {
            // A click inside the component that hits no control: the menu stops it, the bare sections do not.
            steps.push({ label: 'self', run: (c) => { const el = c.querySelector('[data-parent] > *'); if (el) click(el); else log('missing', what); } });
        }
    }
    return steps;
}

// ── Scenarios ───────────────────────────────────────────────────────────────────────────────────

function installEnv(R: Random, tools: WorldTools, ships: Any[]): { globals: Record<string, unknown>; env: Env; pending: Array<() => void>; budget: { value: number }; bd: Any } {
    const env = envFor(R);
    const catalogues: Record<string, Any> = {};
    for (const phpclass of ['Omega', 'Hyperion', 'Avioki', 'Thunderbolt']) catalogues[phpclass] = catalogueFor(R);
    const pending: Array<() => void> = [];
    const budget = { value: env.budget };

    const gamedata: Any = env.gamedata === 'none' ? undefined : { gamephase: env.lobby ? -2 : 1 };
    if (env.gamedata === 'full') {
        gamedata.calculateFleet = () => log('gamedata.calculateFleet');
        gamedata.refreshFleetRow = (s: Any) => log('gamedata.refreshFleetRow', ships.indexOf(s));
        gamedata.canAffordRefit = (s: Any) => {
            const ok = (parseFloat(s.pointCost) || 0) <= budget.value;
            log('gamedata.canAffordRefit', ships.indexOf(s), ok);
            return ok;
        };
    } else if (env.gamedata === 'notFn') {
        gamedata.calculateFleet = 'no';
        gamedata.refreshFleetRow = 1;
        gamedata.canAffordRefit = true;
    }
    const ajaxInterface = env.ajax === 'none' ? undefined : {
        getSystemCriticals: (phpclass: string, size: unknown, cb: (r: Any) => void) => {
            log('ajax.getSystemCriticals', phpclass, size);
            const answer = () => cb(JSON.parse(JSON.stringify(catalogues[phpclass] ?? { success: false })));
            if (env.ajax === 'sync') answer();
            else if (env.ajax === 'fail') cb({ success: false });
            else pending.push(answer);
        }
    };
    const confirm = env.confirm === 'fake'
        ? { warning: (text: string) => log('confirm.warning', text), error: (text: string, fn: unknown) => log('confirm.error', text, typeof fn) }
        : env.confirm === 'half' ? { warning: (text: string) => log('confirm.warning', text), error: 'nope' } : undefined;

    const globals: Record<string, unknown> = {
        shipWindowManagerReact: env.swm ? { update: () => log('shipWindowManagerReact.update') } : undefined,
        gamedata, ajaxInterface,
        systemEnhancements: env.enh ? makeEnhancements() : undefined,
        officers: makeOfficers(env.officers),
        uiEvents: env.uiEvents ? { relay: (name: string) => log('uiEvents.relay', name) } : undefined
    };
    if (env.confirm !== 'native') globals.confirm = confirm;
    const bd = makeBattleDamage();
    return { globals: { ...globals, battleDamage: bd }, env, pending, budget, bd };
}

function menuTargets(R: Random, ships: Any[]): Any[] {
    const targets: Any[] = [];
    for (const ship of ships) {
        for (const system of ship.systems) {
            targets.push({ ship, system });
            const offers: Offer[] = ship.enhOffers[system.id] ?? [];
            if (offers.length) targets.push({ ship, system });
            if (offers.some((o) => o.officer)) targets.push({ ship, system }, { ship, system });
        }
    }
    targets.push({ ship: ships[0], system: { id: 42, name: 'foreign', maxhealth: 5 } });
    targets.push({ ship: ships[1], system: undefined });
    // shuffle deterministically
    for (let i = targets.length - 1; i > 0; i--) {
        const j = R.int(0, i);
        [targets[i], targets[j]] = [targets[j], targets[i]];
    }
    return targets;
}

function flightShip(R: Random): Any {
    const ship: Any = {
        id: 30, name: 'Flight', phpclass: 'Thunderbolt', userid: 3, flight: true, flightSize: R.pick<Any>([0, 1, 3, 3, '2']),
        systems: [{ id: 1, name: 'Fighter', maxhealth: 6, damage: [], criticals: [], systems: [] }]
    };
    if (R.chance(0.5)) ship.preBattleCritDesc = { GunLost: 'Gun destroyed' };
    if (R.chance(0.4)) ship.preBattleCritTransient = { ForcedOfflineOneTurn: true };
    const ftr: Any = {};
    for (const o of [1, 2, 3]) if (R.chance(0.5)) ftr[o] = { c: critMap(R), ...(R.chance(0.4) ? { p: { DamageReductionReduced: R.pick([20, 60, 99, 100, 150]) } } : {}) };
    ship.preBattleDamage = { ftr };
    return ship;
}

function seededCritRows(R: Random): Any {
    const roll = R.next();
    if (roll < 0.1) return R.pick([undefined, null]);
    if (roll < 0.2) return [];
    const rows: Any[] = [];
    for (const type of subset(R, CRIT_POOL, 4)) {
        const isParam = type === 'DamageReductionReduced';
        const param = isParam ? R.pick([0, 20, 60, 100, 150]) : 0;
        rows.push({
            type, isParam, paramLabel: isParam ? 'Damage reduction reduced by' : null,
            label: isParam ? `Damage reduction reduced by ${param}` : `${type} label`,
            count: R.pick([0, 1, 2, 3]), param, transient: R.chance(0.3)
        });
    }
    return rows;
}

function seededEnhRows(R: Random): Any {
    if (R.chance(0.08)) return R.pick([undefined, null, []]);
    const rows: Any[] = [];
    for (let n = R.int(1, 4); n > 0; n--) {
        const max = R.pick([1, 1, 2, 3]);
        const count = R.int(0, max);
        const officer = R.chance(0.5);
        const row: Any = {
            enhID: `E${n}`, label: officer ? 'Expert Targeter' : 'Gunsights', count, max, systemid: 6,
            price: R.pick([0, 12, 26]), nextPrice: R.pick([undefined, 12, 14]), note: R.chance(0.2) ? 'Excludes X' : '', officer,
            blocked: R.chance(0.15) ? 'Blocked here' : null
        };
        if (officer) {
            const kind = R.pick(['move', 'sides', 'sides', 'fixed', 'none']);
            if (kind === 'move' || kind === 'fixed') row.moveTo = R.pick([[], [3]]);
            if (kind === 'fixed') row.fixed = true;
            if (kind === 'sides') row.sides = [{ id: 'L', name: 'Left', current: R.chance(0.5) }, { id: 'R', name: 'Right', current: R.chance(0.5) }];
        }
        rows.push(row);
    }
    return rows;
}

function scenarioFor(seed: number, mode: Mode): ComponentScenario {
    return {
        label: `${mode} seed ${seed}`,
        setup(tools) {
            const R = createRandom(seed);
            const ships = [makeShip(R, 0), makeShip(R, 1), flightShip(R)];
            current = { tools, styleHost: document.createElement('div'), ships, targets: [], bd: undefined, stash: [], pending: [], budget: { value: 0 } };
            document.head.appendChild(current.styleHost);
            const { globals, pending, budget, bd } = installEnv(R, tools, ships);
            Object.assign(current, { pending, budget, bd });
            let props: Record<string, unknown>;
            if (mode === 'menu') {
                current.targets = menuTargets(R, ships.slice(0, 2));
                const killed = (t: Any) => t.system && t.system.maxhealth > 0 && t.system.name !== 'reactor' && t.system.name !== 'SubReactorUniversal'
                    && t.ship.preBattleDamage?.sys?.[t.system.id]?.k;
                const first = (R.chance(0.35) ? current.targets.find(killed) : undefined) ?? current.targets.find((t) => t.system && t.system.maxhealth > 0 && (R.chance(0.1) || (t.ship.enhOffers[t.system.id] ?? []).some((o: Offer) => o.officer || R.chance(0.3)))) ?? current.targets[0];
                props = { ...first };
            } else if (mode === 'crit') {
                const flight = R.chance(0.35);
                const ship = flight ? ships[2] : ships[0];
                const kind = flight ? 1 : 0;
                const reference = flight ? R.pick([0, 0, 1, 2]) : R.pick([1, 3, 6, 8, 42]);
                const editable = R.pick<Any>([true, true, true, false, undefined]);
                props = { ship, kind, reference, rows: seededCritRows(R), editable };
                if (R.chance(0.8)) props.onChange = tools.spy('onChange');
                // Switching to another target (or the same ship again) reuses this instance.
                current.targets = [{ ...props, ship: ships[1], reference: 6 }, { ...props, ship: ships[2], kind: 1, reference: 0 }, { ...props }];
            } else {
                const fnOrNot = (path: string) => R.pick<Any>([tools.spy(path), tools.spy(path), undefined, 'nope']);
                props = { rows: seededEnhRows(R), onChange: tools.spy('onChange'), onMove: fnOrNot('onMove'), onSide: fnOrNot('onSide') };
                current.targets = [];
            }
            return { props, globals };
        },
        steps: makeSteps(seed, mode)
    };
}

// ── One run ─────────────────────────────────────────────────────────────────────────────

interface Run extends ComponentRun { final: unknown; text: string[]; labels: string[] }

/* A styled component whose rules all sit behind a prop (SideButton when not lit) still gets a generated class that
   carries no CSS, so the harness leaves its build-specific hash as it is. No component here uses a plain class name,
   so a bare token is always such a hash. */
function dropEmptyClasses(dom: unknown): unknown {
    if (Array.isArray(dom)) return dom.map(dropEmptyClasses);
    if (!dom || typeof dom !== 'object') return dom;
    const node = { ...(dom as Any) };
    if (node.attrs && Array.isArray(node.attrs.class)) {
        node.attrs = { ...node.attrs, class: node.attrs.class.map((t: string) => (/^[A-Za-z]+$/.test(t) ? '<rule-less class>' : t)) };
    }
    if (node.children) node.children = dropEmptyClasses(node.children);
    return node;
}

const COMPONENTS: Record<Mode, React.ComponentType<Any>> = {
    menu: TsMenu, crit: TsCrit, enh: TsEnh
};

function runTs(seed: number, mode: Mode): Run {
    const Component = COMPONENTS[mode];
    try {
        const raw = runComponent(Component, scenarioFor(seed, mode));
        const run = { ...raw, snapshots: raw.snapshots.map((s) => ({ label: s.label, dom: dropEmptyClasses(s.dom) })) };
        const c = current!;
        const final = snap({ ships: c.ships, catalogues: c.bd.catalogues, requests: c.bd.catalogueRequests, index: c.bd.critMetaIndex });
        return { ...run, final, text: run.snapshots.map((s) => snapshotText(s.dom)), labels: run.snapshots.map((s) => s.label) };
    } finally {
        current?.styleHost.remove();
        current = undefined;
    }
}

/** What a run is recorded as: the values the legacy comparison compared (recorded while still compared with legacy). */
const recordedView = (r: Run) => ({ errors: r.errors, calls: r.calls, snapshots: r.snapshots, final: r.final });

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

/** How many of `items`, written out whole, fit in `budget` bytes of JSON (at least `min`); a recording takes that many
 *  written out and the rest as a count and a digest. */
function fitting(items: readonly unknown[], budget: number, min = 0): number {
    let used = 0, n = 0;
    for (const item of items) {
        used += (JSON.stringify(item) ?? '').length + 2;
        if (used > budget && n >= min) break;
        n++;
    }
    return n;
}

/** Recorded runs: every seed's TS run in `<name>.seeds` (as many written out whole as fit in `budget`, the rest as a
 *  digest); when not even the first fits, `<name>.firstSeed` writes out the first seed's snapshots, calls, errors (and
 *  final state) line by line, as far as `budget` goes, so a change there shows as a readable diff. */
async function recordRuns(name: string, runs: ReadonlyArray<{ snapshots: unknown[]; calls: unknown[]; errors: unknown[]; final?: unknown }>, budget = 30_000): Promise<void> {
    const shown = fitting(runs, budget);
    await expectRecordedForAll(`${name}.seeds`, runs, (r) => r, shown);
    if (shown > 0) return;
    const r = runs[0]!;
    const lines = [...r.snapshots, ...r.calls.map((call) => ({ call })), { errors: r.errors }, ...('final' in r ? [{ final: r.final }] : [])];
    await expectRecordedForAll(`${name}.firstSeed`, lines, (e) => e, fitting(lines, budget, 1));
}

function guardsFor(runs: Run[]) {
    const calls = runs.flatMap((r) => r.calls);
    const count = (name: string, pred: (e: LogEntry) => boolean = () => true) => calls.filter((e) => e[0] === name && pred(e)).length;
    const texts = runs.flatMap((r) => r.text);
    return {
        rendered: runs.filter((r) => r.text[0]!.length > 0).length,
        emptyRender: texts.filter((t) => t === '').length,
        destroyedShown: texts.filter((t) => t.includes('Destroy')).length,
        critSection: texts.filter((t) => t.includes('Critical Effects')).length,
        transient: texts.filter((t) => t.includes('(turn 1 only)')).length,
        readOnlyCount: texts.filter((t) => /\(x\d+\)/.test(t)).length,
        refitTotal: texts.filter((t) => t.includes('Refits:')).length,
        officerTotal: texts.filter((t) => t.includes('Officers:')).length,
        enhSet: count('enh.set'),
        refused: count('gamedata.canAffordRefit', (e) => e[2] === false),
        afforded: count('gamedata.canAffordRefit', (e) => e[2] === true),
        confirmError: count('confirm.error'),
        confirmWarning: count('confirm.warning'),
        calculateFleet: count('gamedata.calculateFleet'),
        refreshRow: count('gamedata.refreshFleetRow'),
        update: count('shipWindowManagerReact.update'),
        startPick: count('officers.startPick'),
        relay: count('uiEvents.relay'),
        switchSide: count('officers.lobbySwitchSide'),
        ajax: count('ajax.getSystemCriticals'),
        onChange: count('call', (e) => e[1] === 'onChange'),
        onMove: count('call', (e) => e[1] === 'onMove'),
        onSide: count('call', (e) => e[1] === 'onSide'),
        parentClick: count('parent click'),
        wheelPrevented: count('wheel', (e) => e[2] === true),
        wheelIgnored: count('wheel', (e) => e[2] === false),
        missing: count('missing'),
        addOffered: texts.filter((t) => t.includes('+ Add effect')).length,
        nothingToAdd: texts.filter((t) => t.includes('Nothing to add')).length,
        destroyedTicked: runs.reduce((n, r) => n + r.snapshots.filter((s) => JSON.stringify(s.dom).includes('"checked":true')).length, 0),
        steps: runs.reduce((n, r) => n + r.snapshots.length, 0),
        errors: runs.reduce((n, r) => n + r.errors.length, 0)
    };
}

const SEEDS = Number(process.env.ADM_N || 120);

describe('ApplyDamageMenu (with the real sections): recorded TS runs', () => {
    it(`matches on ${SEEDS} seeded systems`, async () => {
        const runs: Run[] = [];
        stats.emptyDestinations = 0;
        stats.untickNoMemory = 0;
        for (let seed = 1; seed <= SEEDS; seed++) runs.push(runTs(seed, 'menu'));
        await recordRuns('reactApplyDamageMenu.menu', runs.map(recordedView));
        const g = guardsFor(runs);
        if (process.env.ADM_GUARDS) console.log('menu guards', g, stats);
        expect(stats.emptyDestinations).toBeGreaterThanOrEqual(4);
        expect(stats.untickNoMemory).toBeGreaterThanOrEqual(6);
        expect(g.rendered).toBeGreaterThan(SEEDS * 0.9);
        expect(g.emptyRender).toBeGreaterThan(SEEDS * 0.4);
        expect(g.critSection).toBeGreaterThan(SEEDS * 8);
        expect(g.addOffered).toBeGreaterThan(SEEDS * 3);
        expect(g.destroyedTicked).toBeGreaterThan(SEEDS * 2);
        expect(g.transient).toBeGreaterThan(SEEDS * 0.2);
        expect(g.refitTotal).toBeGreaterThan(SEEDS * 3);
        expect(g.officerTotal).toBeGreaterThan(SEEDS * 3);
        expect(g.enhSet).toBeGreaterThan(SEEDS * 0.5);
        expect(g.refused).toBeGreaterThan(SEEDS * 0.15);
        expect(g.afforded).toBeGreaterThan(SEEDS * 0.05);
        expect(g.confirmError).toBeGreaterThan(SEEDS * 0.06);
        expect(g.confirmWarning).toBeGreaterThan(SEEDS * 0.2);
        expect(g.calculateFleet).toBeGreaterThan(SEEDS * 0.6);
        expect(g.refreshRow).toBeGreaterThan(SEEDS * 3);
        expect(g.update).toBeGreaterThan(SEEDS * 5);
        expect(g.startPick).toBeGreaterThanOrEqual(8);
        expect(g.relay).toBeGreaterThanOrEqual(2);
        expect(g.switchSide).toBeGreaterThanOrEqual(3);
        expect(g.ajax).toBeGreaterThan(SEEDS * 0.6);
        expect(g.wheelPrevented).toBeGreaterThan(SEEDS * 1.5);
        expect(g.wheelIgnored).toBeGreaterThan(SEEDS * 0.8);
        expect(g.missing).toBeLessThan(g.steps * 0.6);
        // the one expected error: officers remove a Helmsman while systemEnhancements is absent (legacy oddity)
        expect(g.errors).toBeLessThanOrEqual(3);
    });
});

describe('CriticalEffectsSection on its own: recorded TS runs', () => {
    it(`matches on ${SEEDS} seeded targets`, async () => {
        const runs: Run[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) runs.push(runTs(2000 + seed, 'crit'));
        await recordRuns('reactApplyDamageMenu.crit', runs.map(recordedView));
        const g = guardsFor(runs);
        if (process.env.ADM_GUARDS) console.log('crit guards', g);
        expect(g.rendered).toBeGreaterThan(SEEDS * 0.5);
        expect(g.critSection).toBeGreaterThan(SEEDS * 8);
        expect(g.addOffered + g.nothingToAdd).toBeGreaterThan(SEEDS * 2);
        expect(g.readOnlyCount).toBeGreaterThan(SEEDS * 0.8);
        expect(g.transient).toBeGreaterThan(SEEDS * 1.2);
        expect(g.onChange).toBeGreaterThan(SEEDS * 3);
        expect(g.ajax).toBeGreaterThan(SEEDS * 0.3);
        expect(g.parentClick).toBeGreaterThan(SEEDS * 4);
        expect(g.wheelPrevented).toBeGreaterThan(SEEDS);
        expect(g.errors).toBe(0);
    });
});

describe('SystemEnhancementsSection on its own: recorded TS runs', () => {
    it(`matches on ${SEEDS} seeded row sets`, async () => {
        const runs: Run[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) runs.push(runTs(4000 + seed, 'enh'));
        await recordRuns('reactApplyDamageMenu.enh', runs.map(recordedView));
        const g = guardsFor(runs);
        if (process.env.ADM_GUARDS) console.log('enh guards', g);
        expect(g.rendered).toBeGreaterThan(SEEDS * 0.8);
        expect(g.refitTotal).toBeGreaterThan(SEEDS * 3);
        expect(g.officerTotal).toBeGreaterThan(SEEDS * 3);
        expect(g.onChange).toBeGreaterThan(SEEDS * 3);
        expect(g.onMove).toBeGreaterThanOrEqual(5);
        expect(g.onSide).toBeGreaterThanOrEqual(6);
        expect(g.parentClick).toBeGreaterThan(SEEDS * 5);
        expect(g.wheelPrevented).toBeGreaterThan(SEEDS);
        expect(g.errors).toBe(0);
    });
});

// ── critRowsFromMap ─────────────────────────────────────────────────────────────────────────────

function critRowsInputs(R: Random): unknown[] {
    const value = () => R.pick<Any>([1, 2, '3', 0, -1, 'x', '2abc', null, 7.9]);
    const map = (): Any => {
        const roll = R.next();
        if (roll < 0.08) return R.pick([undefined, null]);
        if (roll < 0.14) return R.pick([[], ['GunLost', 'ArmorReduced'], {}]);
        const out: Any = roll < 0.24 ? Object.create({ Inherited: 2 }) : {};
        for (let n = R.int(1, 4); n > 0; n--) out[R.pick([...CRIT_POOL, 'Bogus'])] = value();
        return out;
    };
    const desc = R.pick<Any>([undefined, null, { GunLost: 'Gun destroyed', ArmorReduced: '', DamageReductionReduced: 'nope' }]);
    const transient = R.pick<Any>([undefined, null, { ForcedOfflineOneTurn: true, GunLost: 0, ArmorReduced: 'yes' }]);
    const params = R.pick<Any>([undefined, null, { DamageReductionReduced: R.pick<Any>(['40', 'x', 0, -5, 999, 20]) }, { GunLost: 3 }]);
    return [map(), desc, transient, params];
}

function critRowsOutcome(seed: number): unknown {
    const R = createRandom(seed);
    const args = critRowsInputs(R);
    const catalogue = catalogueFor(R);
    const ajaxInterface = { getSystemCriticals: (_p: unknown, _s: unknown, cb: (r: Any) => void) => cb(JSON.parse(JSON.stringify(catalogue))) };
    const withCatalogue = R.chance(0.6);
    const bd = makeBattleDamage();
    let out: unknown;
    withGlobals({ battleDamage: bd, ajaxInterface }, () => {
        if (withCatalogue) bd.loadCatalogue({ phpclass: 'Omega' }, null);
        const fn = tsCritRowsFromMap as Any;
        try {
            out = snap(fn(...args));
        } catch (e) {
            out = { threw: `${(e as Error).name}: ${(e as Error).message}` };
        }
    });
    return out;
}

describe('critRowsFromMap: recorded TS runs', () => {
    it('matches on seeded maps', async () => {
        const outcomes: unknown[] = [];
        let rows = 0, params = 0, transient = 0, catalogueLabels = 0, threw = 0;
        for (let seed = 1; seed <= 400; seed++) {
            const expected = critRowsOutcome(seed);
            outcomes.push(expected);
            if (Array.isArray(expected)) {
                rows += expected.length;
                for (const r of expected as Any[]) {
                    if (r.isParam && r.param > 0) params++;
                    if (r.transient) transient++;
                    if (String(r.label).includes('(catalogue)')) catalogueLabels++;
                }
            } else threw++;
        }
        expect(rows).toBeGreaterThan(500);
        expect(params).toBeGreaterThan(10);
        expect(transient).toBeGreaterThan(30);
        expect(catalogueLabels).toBeGreaterThan(50);
        expect(threw).toBeLessThan(20);
        await expectRecordedForAll('reactApplyDamageMenu.critRows', outcomes, (o) => o, 60);
    });
});
