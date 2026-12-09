/**
 * Legacy vs TS: the five officer picker popovers, client/UI/fighterMissionPicker.js (window.FighterMissionPicker),
 * analystPicker.js (AnalystPicker), electricianPicker.js (ElectricianPicker), luckyPicker.js (LuckyPicker) and
 * warLeaderPicker.js (WarLeaderPicker).
 *
 * The pickers build BODY-LEVEL popovers with document.createElement and listen on `document` (capture) for
 * pointerdown and keydown, so the two worlds run one after the other on a fresh document.body, sharing the real
 * jsdom DOM; each run closes every picker at its end. Their collaborators are hand-written logging stand-ins per
 * world, answering from that world's own copy of the same seeded fixture: fighterMissions (canChoose, isFreePick,
 * selected, pending, REGISTRY, keyShipCandidates, setPending), officers (the Analyst's, the Electrician's, the Lucky
 * Captain's and the War Leader's questions, constants and setters), gamedata (gamephase, getShip - or missing) and
 * webglScene (customEvent - or missing). The officers and fighterMissions globals can also go missing mid-run.
 * Layout: jsdom has none, so the viewport (documentElement.clientWidth/Height) and the popover's size (its rows and
 * text) are stubbed, and each anchor's getBoundingClientRect answers per variant: middle, near each edge, flipped
 * above and clamped, and EXACTLY on the flip and clamp boundaries (from the popover's own size).
 *
 * A seeded driver opens pickers for seeded units (with and without officers, own and enemy, ships and flights),
 * re-opens while open, clicks every kind of button (rows incl. disabled ones, back, close x, - / +, All to ..,
 * Cancel), pointerdowns inside / outside / on the anchor, presses Escape and other keys, calls close / isOpen / open
 * directly, and changes the phase, the fixture's choices, the viewport and the anchors between steps. After every
 * step: the result or thrown error (incl. errors thrown in listeners), document.body's HTML, every isOpen, the call
 * log and the fixture state.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAnalystPicker } from '../../source/public/client-ts/UI/analystPicker';
import { createElectricianPicker } from '../../source/public/client-ts/UI/electricianPicker';
import { createFighterMissionPicker } from '../../source/public/client-ts/UI/fighterMissionPicker';
import { createLuckyPicker } from '../../source/public/client-ts/UI/luckyPicker';
import { createWarLeaderPicker } from '../../source/public/client-ts/UI/warLeaderPicker';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { summarise } from './support/recorder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const FILES = ['fighterMissionPicker', 'analystPicker', 'electricianPicker', 'luckyPicker', 'warLeaderPicker'].map((f) => `client/UI/${f}.js`);
const NAMES = ['FighterMissionPicker', 'AnalystPicker', 'ElectricianPicker', 'LuckyPicker', 'WarLeaderPicker'] as const;
type PName = typeof NAMES[number];
const GLOBAL_KEYS = ['officers', 'fighterMissions', 'gamedata', 'webglScene'];

interface Env { log: unknown[]; stats: Record<string, number> }
let active: Env = { log: [], stats: {} };
const bump = (k: string) => { active.stats[k] = (active.stats[k] ?? 0) + 1; };
const logFn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (...args: Any[]) { active.log.push([name, summarise(args)]); if (/\.set/.test(name)) bump('choices'); return impl(...args); } })[name]!;

// ---- Layout stub ----
const vp = { w: 1600, h: 900 };
const INSET = 8;
const protoSaved: [string, PropertyDescriptor | undefined][] = [];
function boxOf(el: HTMLElement): { w: number; h: number } {
    if (!el.classList || !el.classList.contains('fv-missionpicker')) return { w: 0, h: 0 };
    const rows = el.querySelectorAll('.fv-missionpicker__row').length;
    const foot = el.querySelector('.fv-missionpicker__footer') ? 30 : 0;
    return { w: 200 + 3 * ((el.textContent || '').length % 50), h: 60 + 28 * rows + foot };
}
beforeAll(() => {
    const proto = HTMLElement.prototype as Any;
    for (const k of ['offsetWidth', 'offsetHeight']) protoSaved.push([k, Object.getOwnPropertyDescriptor(proto, k)]);
    Object.defineProperty(proto, 'offsetWidth', { configurable: true, get(this: HTMLElement) { return boxOf(this).w; } });
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return boxOf(this).h; } });
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, get: () => vp.w });
    Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, get: () => vp.h });
});
afterAll(() => {
    const proto = HTMLElement.prototype as Any;
    for (const [k, d] of protoSaved) { if (d) Object.defineProperty(proto, k, d); else delete proto[k]; }
    delete (document.documentElement as Any).clientWidth;
    delete (document.documentElement as Any).clientHeight;
});

// ---- The fixture ----
const REGISTRY = [
    { id: 'NONE', label: 'No mission', summary: 'Flies as ordered' },
    { id: 'CSP', label: 'Combat Space Patrol', summary: 'Guards a key ship' },
    { id: 'STRIKE', label: 'Strike', summary: 'Hits ships' },
    { id: 'ESCORT', label: 'Escort', summary: '' },
    { id: 'INTERCEPT', label: 'Intercept', summary: 'Hunts fighters' }
];
const LUCKY_ABILITIES = [
    { id: 'reroll', name: 'Reroll', note: 'Roll again' },
    { id: 'disengage', name: 'Disengage', note: 'Leave the board' },
    { id: 'dodge', name: 'Dodge', note: 'Avoid a shot' },
    { id: 'evade', name: 'Evade', note: '' },
    { id: 'focus', name: 'Focus', note: 'Aim well' },
    { id: 'second', name: 'Second wind', note: 'Recover' }
];
const LUCKY_IDS = ['reroll', 'disengage', 'dodge', 'evade', 'focus', 'second', 'ghost'];
const WARLEADER_MENU = [
    { id: 'TAUNT', name: 'Taunt', note: 'Enemies close', order: true },
    { id: 'ANTICIPATE', name: 'Anticipate', note: 'Ini bonus', order: true },
    { id: 'WRATH', name: 'Wrath', note: 'Firing bonus', order: false },
    { id: 'GLORY', name: 'Center of Glory', note: 'Firing', order: 0 }
];

function rerollShip(R: Rand, st: Any, ships: Any[], s: Any) {
    const id = String(s.id);
    const other = () => R.pick(ships).id;
    st.fm[id] = {
        can: R.chance(0.85), free: R.chance(0.5),
        sel: R.pick([{ m: 'NONE', k: 0 }, { m: 'STRIKE', k: 0 }, { m: 'CSP', k: Number(other()) }, {}]),
        pend: R.pick([null, null, { m: 'ESCORT', k: 0 }, { m: 'CSP', k: String(other()) }, { m: 'CSP', k: String(other()) }, { m: 'STRIKE', k: 0 }]),
        cands: R.chance(0.2) ? [] : ships.filter(() => R.chance(0.7)).map((c) => ({ id: c.id, distance: R.pick([0, 0.4, 0.6, 1, 1.4, 1.5, 2, 7.5, 12]), inZone: R.chance(0.6) }))
    };
    st.an[id] = { scan: R.pick<Any>([null, null, { t: R.pick([String, Number])(other()), a: R.pick(['A1', 'A3', 'A5']) }, { t: String(s.id), a: 'A2' }, { t: 999, a: 'A4' }]) };
    st.el[id] = { points: R.pick([0, 0, 1, 2, 5, -1]), ob: 0, thrust: 0, off: R.pick([0, 1, 1, 2, 3]), fried: R.pick([0, 0, 1, 2]) };
    if (st.el[id].points > 1 && R.chance(0.5)) { st.el[id].ob = 1; if (R.chance(0.5)) st.el[id].thrust = st.el[id].points - 1; }
    const spent: Any = {};
    for (const a of LUCKY_IDS) if (R.chance(0.15)) spent[a] = { turn: R.pick([1, 2, 3]), ability: R.pick(LUCKY_IDS) };
    const may: Any = {};
    for (const a of LUCKY_IDS) if (R.chance(0.15)) may[a] = false;
    st.lk[id] = {
        entry: { spent, may }, choice: R.pick<Any>([null, null, null, 'reroll', 'dodge', 'focus', 'ghost']), armed: R.pick<Any>([null, null, null, null, 'focus', 'second']),
        dis: R.pick<Any>([null, { ok: true, range: null }, { ok: true, range: R.pick([3, 19, 20, 25]) }, { ok: true, range: R.pick([19, 20, 20, 21]) }, { ok: false }, { ok: false, why: 'blocked by X' }, { ok: true }])
    };
    const wspent: Any = {};
    for (const a of WARLEADER_MENU) if (R.chance(0.2)) wspent[a.id] = R.pick([0, 1, 2]);
    const wmay: Any = {};
    for (const a of WARLEADER_MENU) if (R.chance(0.2)) wmay[a.id] = false;
    st.wl[id] = { entry: { spent: wspent, may: wmay }, order: R.pick<Any>([null, null, 'TAUNT', 'ANTICIPATE', 'WRATH']) };
}

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const n = R.int(4, 7);
    const ships: Any[] = [];
    for (let i = 0; i < n; i++) {
        const id = 10 + i;
        ships.push({
            id: R.chance(0.2) ? String(id) : id, name: R.pick(['Avenger', 'Omega', 'Sentri', 'Nial', 'Hyperion']) + ' ' + i,
            flight: R.chance(0.5), team: R.pick([1, 2]),
            analyst: R.chance(0.7), electrician: R.chance(0.7), lucky: R.chance(0.7), warLeader: R.chance(0.7)
        });
    }
    const st: Any = { phaseOver: false, gamephase: R.pick([1, 1, 3]), fm: {}, an: {}, el: {}, lk: {}, wl: {} };
    for (const s of ships) rerollShip(R, st, ships, s);
    const feats: Any = R.chance(0.5)
        ? { f1: ['reroll'], f2: ['disengage', 'dodge', 'evade', 'focus'], f3: ['second'], f4: ['ghost'] }
        : { f1: ['reroll', 'ghost'], f2: ['disengage', 'dodge'], f3: ['evade', 'focus', 'second'] };
    const featNames: Any = R.chance(0.7) ? { f2: 'Fortune', f3: 'Last stand' } : {};
    const featNotes: Any = R.chance(0.7) ? { f2: 'Using one uses them all' } : {};
    return { ships, st, feats, featNames, featNotes, noGetShip: R.chance(0.25) };
}
type Fixture = ReturnType<typeof makeFixture>;

function makeCollaborators(fx: Fixture) {
    const st = fx.st;
    const S = (ship: Any) => String(ship.id);
    const byId = (id: Any) => fx.ships.find((s) => String(s.id) === String(id)) ?? null;
    const fighterMissions = {
        CHANGE_PENALTY: 60, CSP_RANGE: 5, CSP_INI: 10, REGISTRY,
        canChoose: logFn('fm.canChoose', (ship) => !st.phaseOver && ship.flight && st.fm[S(ship)].can),
        isFreePick: logFn('fm.isFreePick', (ship) => st.fm[S(ship)].free),
        selected: logFn('fm.selected', (ship) => st.fm[S(ship)].sel),
        pending: logFn('fm.pending', (ship) => st.fm[S(ship)].pend),
        getLabel: logFn('fm.getLabel', (m) => 'Mission ' + m), // the Propagate notice (master sync 2026-11-30)
        keyShipCandidates: logFn('fm.keyShipCandidates', (ship) => st.fm[S(ship)].cands.map((c: Any) => ({ ship: byId(c.id), distance: c.distance, inZone: c.inZone }))),
        setPending: logFn('fm.setPending', (ship, m, k) => { st.fm[S(ship)].pend = { m, k }; })
    };
    const scans = ['A1', 'A2', 'A3', 'A4', 'A5'];
    const split = (ship: Any) => { const e = st.el[S(ship)]; return { points: e.points, ob: e.ob, thrust: e.thrust, free: e.points - e.ob - e.thrust }; };
    const officers = {
        FRY_DIE: 6, LUCKY_ABILITIES, LUCKY_FEATS: fx.feats, LUCKY_FEAT_NAMES: fx.featNames, LUCKY_FEAT_NOTES: fx.featNotes, WARLEADER_MENU,
        // Analyst
        canAnalyse: logFn('o.canAnalyse', (ship, target) => !st.phaseOver && ship.analyst && target.team !== ship.team),
        analystScan: logFn('o.analystScan', (ship) => st.an[S(ship)].scan),
        analystScansFor: logFn('o.analystScansFor', (target) => target.flight ? scans.slice(0, 2) : scans),
        analystScanLabel: logFn('o.analystScanLabel', (a, target) => `${a}@${target ? target.name : 'none'}`),
        analystScanNote: logFn('o.analystScanNote', (a) => a === 'A3' ? '' : `note ${a}`),
        setAnalystScan: logFn('o.setAnalystScan', (ship, target, a) => { if (!st.phaseOver) st.an[S(ship)].scan = a === null ? null : { t: target.id, a }; }),
        // Electrician
        canElectrify: logFn('o.canElectrify', (ship) => !st.phaseOver && ship.electrician),
        shuntSplit: logFn('o.shuntSplit', split),
        shuntState: logFn('o.shuntState', (ship) => ({ off: st.el[S(ship)].off, fried: st.el[S(ship)].fried })),
        stepShunt: logFn('o.stepShunt', (ship, field, d) => {
            const e = st.el[S(ship)], sp = split(ship);
            if (st.phaseOver || e[field] + d < 0 || sp.free - d < 0) return false;
            e[field] += d; return true;
        }),
        allShunt: logFn('o.allShunt', (ship, field) => {
            const e = st.el[S(ship)];
            if (st.phaseOver || e[field] === e.points) return false;
            e.ob = 0; e.thrust = 0; e[field] = e.points; return true;
        }),
        clearShunt: logFn('o.clearShunt', (ship) => {
            const e = st.el[S(ship)];
            if (st.phaseOver || e.ob + e.thrust === 0) return false;
            e.ob = 0; e.thrust = 0; return true;
        }),
        // Lucky Captain
        canLucky: logFn('o.canLucky', (ship) => !st.phaseOver && ship.lucky),
        luckyEntry: logFn('o.luckyEntry', (ship) => st.lk[S(ship)].entry),
        luckyChoice: logFn('o.luckyChoice', (ship) => st.lk[S(ship)].choice),
        luckyArmed: logFn('o.luckyArmed', (ship) => st.lk[S(ship)].armed),
        luckySpent: logFn('o.luckySpent', (entry, id) => entry.spent[id] ?? null),
        luckyPhaseAbilities: logFn('o.luckyPhaseAbilities', () => st.gamephase == 1 ? ['reroll', 'disengage', 'dodge', 'evade', 'ghost'] : ['focus', 'second', 'dodge']),
        luckyMay: logFn('o.luckyMay', (entry, id) => entry.may[id] !== false),
        luckyDisengage: logFn('o.luckyDisengage', (ship) => st.lk[S(ship)].dis),
        luckyAbilityName: logFn('o.luckyAbilityName', (id) => `N:${id}`),
        setLuckyChoice: logFn('o.setLuckyChoice', (ship, a) => { if (!st.phaseOver) st.lk[S(ship)].choice = a; }),
        // War Leader
        canWarLeaderOrder: logFn('o.canWarLeaderOrder', (ship) => !st.phaseOver && ship.warLeader),
        warLeaderEntry: logFn('o.warLeaderEntry', (ship) => st.wl[S(ship)].entry),
        warLeaderOrder: logFn('o.warLeaderOrder', (ship) => st.wl[S(ship)].order),
        spentTurn: logFn('o.spentTurn', (entry, id) => entry.spent[id] ?? null),
        warLeaderMay: logFn('o.warLeaderMay', (entry, id) => entry.may[id] !== false),
        label: logFn('o.label', (key, ship) => `${key}/${ship.id}`),
        warLeaderAbilityName: logFn('o.warLeaderAbilityName', (id) => `W:${id}`),
        setWarLeaderOrder: logFn('o.setWarLeaderOrder', (ship, a) => { if (!st.phaseOver) st.wl[S(ship)].order = a; })
    };
    const gamedata: Any = {};
    Object.defineProperty(gamedata, 'gamephase', { enumerable: true, get: () => st.gamephase });
    if (!fx.noGetShip) gamedata.getShip = logFn('gamedata.getShip', byId);
    gamedata.ships = fx.ships; // FighterMissionPicker's Propagate walks the fleet
    const webglScene = { customEvent: logFn('webglScene.customEvent') };
    return { officers, fighterMissions, gamedata, webglScene } as Record<string, Any>;
}

// ---- Events ----
function dispatchCollect(el: Element | Document | null, ev: Event): unknown {
    const errors: string[] = [];
    const onError = (err: ErrorEvent) => { errors.push(String(err.error && err.error.message).replace(/window\./g, '').replace(/__vite_ssr_import_\d+__\./g, '')); err.preventDefault(); };
    window.addEventListener('error', onError);
    try { if (el) el.dispatchEvent(ev); } finally { window.removeEventListener('error', onError); }
    if (errors.length) bump('listener throws');
    return [!!el, errors];
}

// ---- Driver ----
interface World { P: Record<PName, Any>; set: (k: string, v: unknown) => void }
type Snap = unknown[];

const ANCHORS = ['none', 'detached', 'mid', 'mid', 'right', 'left', 'bottom', 'topflip', 'edge', 'below', 'docked', 'docked'] as const;
function lastPopover(): HTMLElement | null {
    const all = document.body.querySelectorAll('.fv-missionpicker');
    return (all[all.length - 1] as HTMLElement) ?? null;
}
function makeAnchor(R: Rand, kind: string): Any {
    if (kind === 'none') return R.pick([undefined, null]);
    const a = document.createElement('button');
    a.className = 'anchor';
    a.setAttribute('data-kind', kind);
    const d = R.pick([-1, 0, 1]);
    const R2 = R.int(0, 12);
    a.getBoundingClientRect = () => {
        const pop = lastPopover();
        const w = pop ? pop.offsetWidth : 0, h = pop ? pop.offsetHeight : 0;
        let left = vp.w / 2, top = vp.h / 2;
        switch (kind) {
            case 'right': left = vp.w - 5; break;
            case 'left': left = -30; break;
            case 'bottom': top = vp.h - 30; break;
            case 'below': top = vp.h + R2; break;
            case 'topflip': top = 20; left = 3; break;
            case 'edge': left = vp.w - w - INSET + d; top = vp.h - INSET - h - 4 - 20 + d; break;
        }
        const r = { left, top, right: left + 40, bottom: top + 20, width: 40, height: 20 };
        return { ...r, x: left, y: top } as DOMRect;
    };
    if (kind === 'docked') {
        // FighterMissionPicker.clearSpot (master sync 2026-11-30): the anchor sits in a ship card docked LEFT of the
        // hex picker; the card and the picker are the boxes the menu must not cover. Seeded so every try can win or fail.
        const root = document.createElement('div');
        root.className = 'shipNameContainer';
        const side = document.createElement('div');
        side.className = 'fv-shipcard--side-left';
        const card = document.createElement('div');
        card.className = 'fv-shipcard__card';
        const box = (l: number, t: number, w: number, h: number) => () => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h, x: l, y: t }) as DOMRect;
        const cl = R.int(0, Math.max(0, vp.w - 300)), ct = R.int(0, Math.max(0, vp.h - 200));
        card.getBoundingClientRect = box(cl, ct, R.pick([180, 260, 400]), R.pick([120, 240, 500]));
        const picker = document.createElement('div');
        picker.className = 'fv-hexpicker';
        const shown = R.chance(0.7);
        picker.getClientRects = () => ({ length: shown ? 1 : 0 }) as DOMRectList;
        picker.getBoundingClientRect = box(cl + R.int(-50, 300), ct + R.int(-50, 200), R.pick([150, 220]), R.pick([90, 300]));
        side.appendChild(a);
        root.appendChild(side);
        if (R.chance(0.85)) root.appendChild(card);
        document.body.appendChild(root);
        if (R.chance(0.8)) document.body.appendChild(picker);
        // Half the time the tile sits at the card's top-right corner, as the real ORDERS tile does: the first try
        // (under the tile, running left) then lies over the card and a later try has to win.
        const onCard = R.chance(0.5);
        const ax = onCard ? cl + 140 : R.int(0, vp.w), ay = onCard ? ct + 10 : R.int(0, vp.h);
        a.getBoundingClientRect = box(ax, ay, 40, 20);
        return a;
    }
    if (kind !== 'detached') document.body.appendChild(a);
    return a;
}

function drive(world: World, fx: Fixture, seed: number, steps: number): Snap[] {
    const R = createRandom(seed * 7 + 1);
    const snaps: Snap[] = [];
    let doneN = 0;
    const onDone = () => {
        const k = R.int(0, 9);
        if (k < 2) return undefined;
        const name = `onDone${++doneN}`;
        if (k === 2) return () => { active.log.push([name, 'throws']); bump('onDone'); throw new Error('done boom'); };
        return () => { active.log.push([name]); bump('onDone'); };
    };
    const snap = (label: string, out: unknown) => {
        snaps.push([label, out, document.body.innerHTML, NAMES.map((n) => outcome(() => world.P[n].isOpen())), active.log.length, JSON.parse(JSON.stringify(fx.st))]);
    };
    const pickShip = () => R.pick(fx.ships);
    vp.w = 1600; vp.h = 900;
    for (let step = 0; step < steps; step++) {
        const roll = R.int(0, 99);
        if (roll < 28) {
            const name = R.pick(NAMES);
            const ship = pickShip();
            const anchor = makeAnchor(R, R.pick(ANCHORS));
            const cb = onDone();
            const args = name === 'AnalystPicker' ? [ship, pickShip(), anchor, cb] : [ship, anchor, cb];
            const out = outcome(() => world.P[name].open(...args));
            bump(world.P[name].isOpen() ? `open ${name}` : 'refused');
            snap(`open ${name} ${ship.id}`, out);
        } else if (roll < 62) {
            // Buttons, and the Fighter Mission picker's rows (div role=button since the 2026-11-30 master sync), by
            // click or (sometimes) by Enter / Space on the row itself.
            const buttons = Array.from(document.body.querySelectorAll('.fv-missionpicker button, .fv-missionpicker [role="button"]')) as HTMLButtonElement[];
            if (!buttons.length) { snap('no buttons', null); continue; }
            const b = R.pick(buttons);
            const kind = b.className + (b.disabled ? ' disabled' : '') + ' ' + b.textContent;
            if (/__row/.test(b.className)) bump('row clicks');
            if (/__propagate/.test(b.className)) bump('propagate clicks');
            const byKey = b.getAttribute('role') === 'button' && R.chance(0.25);
            const out = byKey
                ? dispatchCollect(b, new KeyboardEvent('keydown', { key: R.pick(['Enter', ' ', 'a']), bubbles: true, cancelable: true }))
                : dispatchCollect(b, new MouseEvent('click', { bubbles: true, cancelable: true }));
            snap(`click ${kind}`, out);
        } else if (roll < 70) {
            const where = R.pick(['outside', 'inside', 'anchor', 'popover']);
            const pop = lastPopover();
            let target: Element | null = document.body;
            if (where === 'inside') target = pop ? (pop.querySelector('.fv-missionpicker__label') ?? pop) : null;
            if (where === 'popover') target = pop;
            if (where === 'anchor') target = document.body.querySelector('.anchor');
            const before = NAMES.filter((n) => world.P[n].isOpen()).length;
            const out = dispatchCollect(target, new Event('pointerdown', { bubbles: true, cancelable: true }));
            if (NAMES.filter((n) => world.P[n].isOpen()).length < before) bump('pointer closes');
            snap(`pointerdown ${where}`, out);
        } else if (roll < 77) {
            const key = R.pick(['Escape', 'Escape', 'Enter', 'Esc', 'a']);
            const before = NAMES.filter((n) => world.P[n].isOpen()).length;
            const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
            const out = dispatchCollect(R.chance(0.5) ? document.body : lastPopover(), ev);
            if (NAMES.filter((n) => world.P[n].isOpen()).length < before) bump('key closes');
            snap(`key ${key}`, out);
        } else if (roll < 84) {
            const name = R.pick(NAMES);
            const m = R.pick(['close', 'isOpen', 'isOpen', 'openBare']);
            const out = outcome(() => m === 'openBare' ? world.P[name].open() : world.P[name][m]());
            snap(`${name}.${m}`, out);
        } else {
            const what = R.int(0, 9);
            let label = '';
            if (what === 0) { fx.st.phaseOver = R.chance(0.3); label = 'phase over ' + fx.st.phaseOver; }
            else if (what === 1) { fx.st.gamephase = fx.st.gamephase == 1 ? R.pick([3, '3']) : R.pick([1, '1']); label = 'gamephase'; }
            else if (what === 2) { const s = pickShip(); rerollShip(R, fx.st, fx.ships, s); label = 'reroll ' + s.id; }
            else if (what === 3) { const v = R.chance(0.5) ? undefined : makeCollaborators(fx).webglScene; world.set('webglScene', v); label = 'webglScene ' + !!v; }
            else if (what === 4) { const k = R.pick(['officers', 'fighterMissions']); const v = R.chance(0.3) ? undefined : makeCollaborators(fx)[k]; world.set(k, v); label = k + ' ' + !!v; }
            else if (what === 5) { const v = R.pick([{ w: 1600, h: 900 }, { w: 300, h: 250 }, { w: 800, h: 600 }, { w: 1024, h: 300 }]); vp.w = v.w; vp.h = v.h; label = `viewport ${v.w}x${v.h}`; }
            else if (what === 6) { const a = document.body.querySelector('.anchor'); if (a) a.remove(); label = 'detach anchor'; }
            else { const s = pickShip(); fx.st.el[String(s.id)].points = R.pick([0, 1, 3, 4]); fx.st.el[String(s.id)].ob = 0; fx.st.el[String(s.id)].thrust = 0; label = 'points ' + s.id; }
            snap(label, null);
        }
    }
    for (const n of NAMES) snap(`final close ${n}`, outcome(() => world.P[n].close()));
    snap('escape after close', dispatchCollect(document.body, new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    snap('pointer after close', dispatchCollect(document.body, new Event('pointerdown', { bubbles: true })));
    return snaps;
}

interface Result { snaps: Snap[]; log: unknown[]; stats: Record<string, number>; shape: unknown }
const shapeOf = (P: Record<PName, Any>) => NAMES.map((n) => Object.keys(P[n]).map((k) => [k, typeof P[n][k], P[n][k].length]));

function runLegacy(seed: number, steps: number): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    document.body.innerHTML = '';
    const fx = makeFixture(seed);
    const C = makeCollaborators(fx);
    const W = createLegacyWorld(FILES, { ...C, document });
    const P = Object.fromEntries(NAMES.map((n) => [n, W[n]])) as Record<PName, Any>;
    const snaps = drive({ P, set: (k, v) => { W[k] = v; } }, fx, seed, steps);
    document.body.innerHTML = '';
    return { snaps, log: env.log, stats: env.stats, shape: shapeOf(P) };
}

function runTs(seed: number, steps: number): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    document.body.innerHTML = '';
    const fx = makeFixture(seed);
    const C = makeCollaborators(fx);
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    const set = (k: string, v: unknown) => { Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    try {
        for (const k of GLOBAL_KEYS) set(k, C[k]);
        const P: Record<PName, Any> = {
            FighterMissionPicker: createFighterMissionPicker(), AnalystPicker: createAnalystPicker(), ElectricianPicker: createElectricianPicker(),
            LuckyPicker: createLuckyPicker(), WarLeaderPicker: createWarLeaderPicker()
        };
        const snaps = drive({ P, set }, fx, seed, steps);
        return { snaps, log: env.log, stats: env.stats, shape: shapeOf(P) };
    } finally {
        document.body.innerHTML = '';
        for (const k of GLOBAL_KEYS) { const d = saved.get(k); if (d) Object.defineProperty(w, k, d); else delete w[k]; }
    }
}

const SEEDS = Array.from({ length: 60 }, (_, i) => 1000 + i * 37);
const STEPS = 120;
const totals: Record<string, number> = {};

describe('client/UI officer pickers (fighterMission, analyst, electrician, lucky, warLeader)', () => {
    it('publish the same members', () => {
        const legacy = runLegacy(1, 0), ts = runTs(1, 0);
        expect(toPlain(ts.shape)).toEqual(toPlain(legacy.shape));
    });

    it.each(SEEDS)('seed %i: same results, DOM, open state, calls and fixture state after every step', (seed) => {
        const legacy = runLegacy(seed, STEPS);
        const ts = runTs(seed, STEPS);
        const n = Math.min(legacy.snaps.length, ts.snaps.length);
        for (let i = 0; i < n; i++) expect(toPlain(ts.snaps[i]), `step ${i}`).toEqual(toPlain(legacy.snaps[i]));
        expect(ts.snaps.length).toBe(legacy.snaps.length);
        ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
        expect(ts.log.length).toBe(legacy.log.length);
        for (const [k, v] of Object.entries(legacy.stats)) totals[k] = (totals[k] ?? 0) + v;
        totals.calls = (totals.calls ?? 0) + legacy.log.length;
    });

    it('guards: opens of every picker, refusals, row clicks, choices, closes, onDone, few throws', () => {
        if (process.env.PICKERS_STATS) console.log(JSON.stringify(totals));
        for (const n of NAMES) expect(totals[`open ${n}`] ?? 0, n).toBeGreaterThan(60);
        expect(totals.refused).toBeGreaterThan(100);
        expect(totals['row clicks']).toBeGreaterThan(300);
        expect(totals['pointer closes']).toBeGreaterThan(40);
        expect(totals['key closes']).toBeGreaterThan(40);
        expect(totals.choices).toBeGreaterThan(150);
        expect(totals['propagate clicks'] ?? 0).toBeGreaterThan(20);
        expect(totals.onDone).toBeGreaterThan(100);
        expect(totals.calls).toBeGreaterThan(5000);
        expect(totals['listener throws'] ?? 0).toBeLessThan(80);
    });
});
