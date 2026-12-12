/**
 * client/UI/ShipTooltipBallisticsMenu (window.ShipTooltipBallisticsMenu, the INCOMING list on the ship card), the
 * TS port UI/ShipTooltipBallisticsMenu.ts, against recorded runs (data/recorded/shipTooltipBallisticsMenu.*.json,
 * recorded while still compared with the legacy .js, so they hold what legacy did).
 *
 * Each run gets its own copy of one seeded fixture: target ships, shooters (one sometimes with no ship icon), weapons
 * with firing modes and the optional per-weapon hooks (mode/display name, shot count, dice text, Offensive Dice with
 * set damage, split hit-chance), and ballistic fire orders against each target (string and number ids, chance or only
 * needed, ballistic or normal, homing launch hexes, matching or mismatched weaponid/shooterid, identical shots that
 * group). Collaborators are recorders (support/recorder) answering from that copy: weaponManager (ballistics, mode set
 * / restore, ballistic and full hit chances, the declared-interception ledger, intercept reasons that flip as orders
 * are made, targetBallistic / allocateIntercept writing the ledger, tooltip text and a real hover delegation),
 * gamedata (phase, isMyShip, getShip), shipManager.isDestroyed and the shipIconContainer passed in.
 *
 * The driver constructs menus with seeded args (allowIntercept true / truthy / false, own / enemy / destroyed / no
 * selected ship, turn or none), calls canOfferIntercept, refresh (before and after a render), renderTo into a card
 * element, and dispatches real clicks on the expand toggles, hit-chance cells and their inner spans, and mouseover /
 * mouseout on the cells. After every step: the result or thrown error, the card's DOM, the hover tooltip, the menu's
 * fields, the fixture state (weapon modes, order positions, the interception ledger) and the call log.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { outcome } from './support/plain';
import { createRandom } from './support/random';
import { createRecorder, summarise } from './support/recorder';
import { expectRecordedForAll } from './support/recorded';
import { type Any, deepPlain, installLayout, jq, uninstallLayout } from './support/shipTooltipScenario';

beforeAll(installLayout);
afterAll(uninstallLayout);

interface Env { log: unknown[]; stats: Record<string, number> }
let active: Env = { log: [], stats: {} };
const bump = (k: string, n = 1) => { active.stats[k] = (active.stats[k] ?? 0) + n; };
const logFn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (this: Any, ...args: Any[]) { active.log.push([name, summarise(args)]); return impl.apply(this, args); } })[name]!;
const clean = (s: string) => s.replace(/window\./g, '').replace(/__vite_ssr_import_\d+__\./g, '');

// ---- Fixture ----
function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = 4;
    const ship = (id: Any, name: string, extra: Record<string, unknown> = {}): Any => ({
        id, name, kind: 'ship', userid: R.pick([1, 1, 2]), destroyed: R.chance(0.15),
        pos: { q: R.int(-3, 3), r: R.int(-3, 3) }, start: { q: R.int(-3, 3), r: R.int(-3, 3) }, ...extra
    });
    const targets = [ship(100, 'Target A'), ship(101, 'Target <b>B</b>'), ship(102, 'Target C'), ship('103', 'Target D')];
    const shooters = [ship(200, 'Shooter One'), ship(201, 'Shooter Two'), ship('202', 'Shooter Three'), ship(203, 'Shooter Four'),
        ship(204, 'Ghost', { noIcon: true })];
    const weapons: Any[] = [];
    let nextW = 1;
    const weapon = (): Any => {
        const w: Any = {
            id: nextW++, name: 'weapon', displayName: R.pick(['Missile Rack', 'Torpedo', 'Slicer', 'Lightning Array']),
            firingMode: R.pick([1, 2, 1]), firingModes: R.pick<Any>([{ 1: 'Standard', 2: 'Pulse', 3: 'Wide' }, { 1: 'Basic' }, undefined]),
            specialHitChanceCalculation: R.chance(0.4)
        };
        if (R.chance(0.25)) w.getFiringModeDisplayName = logFn('w.getFiringModeDisplayName', (fo: Any) => `Mode${fo.firingMode}${w.wide ? '-Wide' : ''}`);
        if (R.chance(0.2)) w.getIncomingDisplayName = logFn('w.getIncomingDisplayName', (fo: Any) => `Cutter${fo.firingMode > 1 ? '+' : ''}`);
        if (R.chance(0.25)) w.getIncomingShotCount = logFn('w.getIncomingShotCount', (fo: Any) => R2(fo));
        if (R.chance(0.2)) w.getIncomingDiceText = logFn('w.getIncomingDiceText', (fos: Any[]) => (fos.length > 1 ? `${fos.length * 5}d10` : ''));
        else if (R.chance(0.3)) {
            w.data = { 'Offensive Dice': R.pick([0, 3, 5]) };
            if (R.chance(0.5)) w.getOrderSetDamage = logFn('w.getOrderSetDamage', (fo: Any) => (fo.shots || 0) * 2 || null);
        }
        w.wide = R.chance(0.3);
        weapons.push(w);
        return w;
    };
    // A seeded shot-count answer: numbers, numeric strings, junk, zero and negatives.
    const R2 = (fo: Any) => [2, '3', 'x', 0, -1, 1, undefined][Number(String(fo.id).replace(/\D/g, '')) % 7];
    for (const s of shooters) s.weapons = Array.from({ length: R.int(1, 3) }, weapon);

    const ballistics: Record<string, Any[]> = {};
    let nextFo = 1;
    for (const t of targets) {
        const list: Any[] = [];
        const n = R.pick([0, 1, 3, 5, 7, 9]);
        for (let i = 0; i < n; i++) {
            const shooter = R.chance(0.03) ? shooters[4] : R.pick(shooters.slice(0, 4));
            const w = R.pick<Any>(shooter.weapons);
            const repeat = R.pick([1, 1, 2, 3]);
            const mode = R.pick([1, 1, 2, 3]);
            const chance = R.pick<Any>([undefined, 0, 40, 55, 70, 85]);
            for (let k = 0; k < repeat; k++) {
                const id = R.chance(0.3) ? String(nextFo++) : nextFo++;
                const fo: Any = {
                    id, targetid: t.id, firingMode: mode, type: R.pick(['ballistic', 'ballistic', 'normal']),
                    chance: k === 0 ? chance : R.pick<Any>([chance, chance, undefined, null, 30, 0]), needed: R.pick([0, 45, 60]),
                    weaponid: R.chance(0.85) ? w.id : String(w.id), shooterid: R.chance(0.85) ? shooter.id : 999,
                    shots: R.pick([0, 1, 2, 4]), setDam: R.pick<Any>([undefined, 3, 'x']),
                    homing: R.chance(0.15) ? { q: R.int(-2, 2), r: R.int(-2, 2) } : null,
                    base: R.pick([40, 55, 65, 80, 95]), bias: R.chance(0.1) ? 5 : 0,
                    hcr: R.chance(0.06) ? null : {
                        hitChance: R.pick([50, 60, undefined]),
                        modifiers: R.chance(0.1) ? undefined : [
                            ...(R.chance(0.6) ? [{ key: 'range', label: 'Range', value: -1 }] : []),
                            ...(R.chance(0.6) ? [{ key: 'other', label: 'Other', value: R.pick([0, -1, -2, 1]) }] : [])
                        ],
                        _otherDetail: R.pick<Any>([undefined, [], [{ label: 'Weapon Special', value: -1 }], [{ label: 'Jammer', value: -2 }, { label: 'Weapon Special', value: 0 }]]),
                        note: R.pick<Any>([undefined, '', 'Locked at launch'])
                    }
                };
                list.push({ shooter, weapon: w, fireOrder: fo });
            }
        }
        // Shuffle a little so groups are not always adjacent.
        for (let i = list.length - 1; i > 0; i--) { if (R.chance(0.4)) { const j = R.int(0, i); [list[i], list[j]] = [list[j], list[i]]; } }
        ballistics[String(t.id)] = list;
    }
    const intercept: Record<string, number> = {};
    for (const list of Object.values(ballistics)) for (const b of list) if (R.chance(0.15)) intercept[String(b.fireOrder.id)] = R.pick([1, 2, 5, 20]);
    const state: Any = { flip: 0, capacity: R.int(1, 4), intercept, phase: 3, refuse: R.pick([0, 1, 2]) };
    return { targets, shooters, weapons, ballistics, state, turn, all: [...targets, ...shooters] };
}
type Fixture = ReturnType<typeof makeFixture>;

function collaborators(fx: Fixture, env: Env) {
    const byId = (id: Any) => fx.all.find((s) => String(s.id) === String(id)) ?? null;
    const st = fx.state;
    const num = (fo: Any) => Number(String(fo.id).replace(/\D/g, ''));
    const answers: Record<string, unknown> = {
        'gamedata.turn': fx.turn,
        'gamedata.isMyShip()': (s: Any) => { const v = !!s && s.userid === 1; bump(`isMyShip:${v}`); return v; },
        'gamedata.getShip()': (id: Any) => byId(id),
        'shipManager.isDestroyed()': (s: Any) => !!s.destroyed,
        'weaponManager.getAllBallisticsAgainst()': (ship: Any) => fx.ballistics[String(ship.id)] ?? [],
        'weaponManager.getHomingLaunchHex()': (fo: Any) => fo.homing,
        'weaponManager.setModeForFireOrder()': (w: Any, fo: Any) => { const prev = w.firingMode; w.firingMode = fo.firingMode; return prev; },
        'weaponManager.restoreFiringMode()': (w: Any, m: Any) => { w.firingMode = m; },
        'weaponManager.calculataBallisticHitChange()': (e: Any) => {
            const w = fx.weapons.find((x) => x.id === e.weaponid);
            return 50 + (w ? w.firingMode * 5 : 0) + (e.position ? e.position.q * 2 : 0) + e.fireOrder.bias + (e.fireOrder.chance === 30 ? -3 : 0);
        },
        'weaponManager.calculateHitChange()': (_s: Any, _t: Any, _w: Any, _u: Any, fo: Any) => (fo.hcr ? JSON.parse(JSON.stringify(fo.hcr)) : null),
        'weaponManager.getDeclaredInterception()': (id: Any) => st.intercept[String(id)] ?? 0,
        'weaponManager.getIncomingShotHitChance()': (m: Any) => m.fireOrder.base,
        'weaponManager.getInterceptDisabledReason()': (sel: Any, m: Any) => {
            const k = (num(m.fireOrder) + st.flip + st.refuse) % 3;
            return k === 0 ? `Out of arc of ${sel && sel.name}` : null;
        },
        'weaponManager.buildHitChanceTooltipText()': (r: Any) => (r && r.hitChance !== undefined ? `HC ${r.hitChance}|${JSON.stringify(r.modifiers)}|${r.note ?? ''}` : ''),
        'weaponManager.targetBallistic()': (_sel: Any, m: Any) => { const k = String(m.fireOrder.id); st.intercept[k] = (st.intercept[k] ?? 0) + 1; st.flip++; },
        'weaponManager.allocateIntercept()': (_sel: Any, members: Any[]) => {
            for (let i = 0; i < Math.min(st.capacity, members.length); i++) { const k = String(members[i].fireOrder.id); st.intercept[k] = (st.intercept[k] ?? 0) + 1; }
            st.flip++;
        },
        'weaponManager.attachHitChanceTooltipDelegation()': ($inc: Any) => {
            $inc.off('.hitchance')
                .on('mouseover.hitchance', '.hit-chance-tooltip', function (this: HTMLElement) { jq('#custom-hit-chance-tooltip').text(this.getAttribute('data-tooltip')).show(); })
                .on('mouseout.hitchance', '.hit-chance-tooltip', () => { jq('#custom-hit-chance-tooltip').hide(); });
        },
        'shipIconContainer.getByShip()': (s: Any) => (s.noIcon ? null : {
            getFirstMovementOnTurn: logFn('icon.getFirstMovementOnTurn', (t: Any) => ({ position: { ...(t === fx.turn ? s.pos : s.start) } }))
        })
    };
    const make = createRecorder(env.log, answers);
    const gamedata = make('gamedata');
    return { globals: { gamedata, shipManager: make('shipManager'), weaponManager: make('weaponManager') }, icons: make('shipIconContainer'), gamedata, answers };
}

interface Spec { seed: number; rounds: number }
type Driver = (Menu: Any, fx: Fixture, C: ReturnType<typeof collaborators>, env: Env) => void;

function prepare() {
    document.body.innerHTML = '<div id="custom-hit-chance-tooltip" style="display: none"></div>';
}

function drive(Menu: Any, fx: Fixture, C: ReturnType<typeof collaborators>, env: Env, spec: Spec) {
    const R = createRandom(spec.seed * 3 + 7);
    let menu: Any = null;
    let card: Any = null;
    const setPhase = (p: Any) => { C.answers['gamedata.gamephase'] = p; };
    setPhase(3);
    const fields = () => (menu ? Object.fromEntries(Object.keys(menu).map((k) => [k, k === 'shipIconContainer' ? (menu[k] === C.icons ? 'icons' : String(menu[k])) : deepPlain(menu[k])])) : null);
    const fixtureState = () => ({
        modes: fx.weapons.map((w) => w.firingMode),
        orders: Object.values(fx.ballistics).flat().map((b) => [b.fireOrder.id, deepPlain(b.position)]),
        state: deepPlain(fx.state)
    });
    const tip = () => { const t = document.getElementById('custom-hit-chance-tooltip')!; return [t.textContent, t.style.display]; };
    const snap = () => [card ? card[0].innerHTML : null, tip(), fields(), fixtureState()];
    const record = (what: unknown, f: () => unknown) => {
        const o: Any = outcome(() => { const r: Any = f(); return r && r.jquery ? `$${r.length}` : deepPlain(r); });
        if ('threw' in o) { o.threw = clean(String(o.threw)); bump('throws'); }
        env.log.push(['step', what, o, snap()]);
        return o;
    };
    const dispatch = (el: Element | null, type: string, what: unknown) => {
        record(['dispatch', what, type], () => {
            const errors: string[] = [];
            const onError = (err: ErrorEvent) => { errors.push(clean(String(err.error && err.error.message))); err.preventDefault(); };
            window.addEventListener('error', onError);
            const ev = new MouseEvent(type, { bubbles: true, cancelable: true });
            try { if (el) el.dispatchEvent(ev); } finally { window.removeEventListener('error', onError); }
            if (errors.length) bump('dispatch errors');
            return [!!el, errors];
        });
    };
    const construct = () => {
        const sel = R.chance(0.15) ? null : R.pick<Any>([...fx.targets, ...fx.shooters]);
        const allow = R.pick<Any>([true, true, true, false, 'true', 1, undefined]);
        const turn = R.pick<Any>([fx.turn, fx.turn, fx.turn, 3, undefined]);
        bump('construct');
        record(['construct', sel && sel.id, allow, turn], () => { menu = new Menu(C.icons, turn, allow, sel); return menu instanceof Menu; });
    };
    const render = () => {
        jq('.bcard').remove();
        card = jq('<div class="bcard"><div class="ballistics" style="display: none"><div class="incoming"></div></div></div>').appendTo('body');
        card.on('click', () => { active.log.push(['card.click']); });
        const t = R.pick(fx.targets);
        bump('renderTo');
        record(['renderTo', t.id], () => menu.renderTo(t, card));
        const rows = card[0].querySelectorAll('.ballrow').length;
        bump('rows', rows);
        if (rows) bump('renders with rows');
        bump('subrows', card[0].querySelectorAll('.ballsub').length);
        if (card[0].querySelector('.intercept-ready')) bump('intercept-ready shown');
        if (card[0].querySelector('.intercepted')) bump('intercepted shown');
        if (/Cannot intercept/.test(card[0].innerHTML)) bump('refusal shown');
        if (/\d-\d+%|%-/.test(card[0].innerHTML)) bump('range shown');
        if (/%-/.test(card[0].innerHTML)) bump('negative range shown');
    };
    const cells = (sel: string) => (card ? [...card[0].querySelectorAll(sel)] as Element[] : []);

    construct();
    for (let round = 0; round < spec.rounds; round++) {
        const roll = R.next();
        if (roll < 0.1) { construct(); if (R.chance(0.3)) { bump('refresh before render'); record(['refresh early'], () => menu.refresh()); } render(); }
        else if (roll < 0.25) render();
        else if (roll < 0.33) { bump('refresh'); record(['refresh'], () => menu.refresh()); }
        else if (roll < 0.4) { bump('canOfferIntercept'); record(['canOfferIntercept'], () => menu.canOfferIntercept()); }
        else if (roll < 0.55) {
            const el = R.pick(cells(R.chance(0.7) ? '.ballexpand-active' : '.ballexpand').concat([null as Any]));
            if (el && el.classList.contains('ballexpand-active')) bump('expand click');
            dispatch(el, 'click', ['expand', el && el.className]);
            bump('subrows', cells('.ballsub').length);
        } else if (roll < 0.78) {
            const pool = cells(R.pick(['.hitchange', '.hitvalue', '.ballsub .hitchange', '.ballsub .hitvalue']));
            const el = R.pick(pool.length ? pool : cells('.hitchange')) ?? null;
            if (el) {
                const cell = el.closest('.hitchange')!;
                bump(cell.classList.contains('intercept-ready') ? 'click ready' : /Cannot intercept/.test(cell.getAttribute('data-tooltip') || '') ? 'click refused' : 'click inert');
                if (el.closest('.ballsub')) bump('click sub');
            }
            dispatch(el, 'click', ['hit', el && el.className]);
        } else if (roll < 0.88) {
            const el = R.pick(cells('.hitchange, .hitvalue, .weapon'));
            if (el) bump('hover');
            dispatch(el, 'mouseover', 'over');
            if (R.chance(0.5)) dispatch(el, 'mouseout', 'out');
        } else {
            const k = R.pick(['phase', 'phase', 'select', 'destroy', 'refuse', 'capacity', 'drop']);
            if (k === 'phase') setPhase(R.pick<Any>([3, 3, 2, '3', 4, 1]));
            else if (k === 'select') menu.selectedShip = R.pick<Any>([...fx.shooters, ...fx.targets, null]);
            else if (k === 'destroy') { const s = R.pick(fx.all); s.destroyed = !s.destroyed; }
            else if (k === 'refuse') fx.state.refuse++;
            else if (k === 'drop') { const list = R.pick(Object.values(fx.ballistics)); if (list.length) list.splice(R.int(0, list.length - 1), 1); }
            else fx.state.capacity = R.int(0, 3);
            bump(`world:${k}`);
            record(['world', k], () => menu.canOfferIntercept());
        }
    }
    // A sweep: every target, phase 3 with an own ship selected and every group opened, then every cell clicked.
    const own = fx.all.find((s) => s.userid === 1 && !s.destroyed);
    for (const t of fx.targets) {
        for (const phase of [3, 2]) {
            setPhase(phase);
            record(['sweep', t.id, phase], () => { menu = new Menu(C.icons, fx.turn, true, own); return menu.canOfferIntercept(); });
            jq('.bcard').remove();
            card = jq('<div class="bcard"><div class="ballistics"><div class="incoming"></div></div></div>').appendTo('body');
            record(['sweep render', t.id], () => menu.renderTo(t, card));
            for (let i = 0; i < 6; i++) {
                const el = cells('.ballexpand-active')[i];
                if (!el) break;
                if (el.innerHTML === '▶') { bump('expand click'); dispatch(el, 'click', ['sweep expand', i]); }
            }
            for (let i = 0; i < 12; i++) {
                const el = cells('.hitchange')[i];
                if (!el) break;
                dispatch(el, 'mouseover', ['sweep over', i]);
                dispatch(el, 'click', ['sweep hit', i]);
            }
            // Shots leave the list (destroyed, resolved) while groups are open: shrink it under the open menu.
            if (phase === 2) {
                const list = fx.ballistics[String(t.id)]!;
                while (list.length) { list.splice(R.int(0, list.length - 1), 1); bump('shrink'); record(['shrink', list.length], () => menu.refresh()); }
            }
        }
    }
    jq('.bcard').remove();
}

// ---- The TS world ----
const GLOBAL_KEYS = ['ShipTooltipBallisticsMenu', 'gamedata', 'shipManager', 'weaponManager'];

function runTs(spec: Spec): Env {
    const env: Env = { log: [], stats: {} };
    active = env;
    const fx = makeFixture(spec.seed);
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    const set = (k: string, v: unknown) => { Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    try {
        prepare();
        const C = collaborators(fx, env);
        for (const [k, v] of Object.entries(C.globals)) set(k, v);
        loadPortedFiles(['client/UI/ShipTooltipBallisticsMenu.js'], window);
        drive(w.ShipTooltipBallisticsMenu, fx, C, env, spec);
        return env;
    } finally {
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

/** How many of `items`, written out whole, fit in `budget` bytes of JSON (at least `min`). */
function fitting(items: readonly unknown[], budget: number, min = 0): number {
    let used = 0, n = 0;
    for (const item of items) {
        used += (JSON.stringify(item) ?? '').length + 2;
        if (used > budget && n >= min) break;
        n++;
    }
    return n;
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.BM_N || 14) }, (_, i) => ({ seed: 4101 + i * 53, rounds: 160 }));

describe('client/UI/ShipTooltipBallisticsMenu.js', () => {
    it('every seed: results, DOM, hover tooltip, menu fields, fixture state and call log', async () => {
        // a seed's log is far too big to write out: all seeds as a digest, and the first seed's log written out as far
        // as ~100 KB goes (the rest of it as a digest)
        await expectRecordedForAll('shipTooltipBallisticsMenu.seeds', SPECS, (spec) => runTs(spec).log, 0);
        const first = runTs(SPECS[0]!).log;
        await expectRecordedForAll('shipTooltipBallisticsMenu.firstSeed', first, (e) => e, fitting(first, 100_000, 1));
    }, 120_000);

    it('guards: rows, groups opened, interception offered / refused / declared, hovers, few throws', () => {
        const total: Record<string, number> = {};
        const calls: Record<string, number> = {};
        let steps = 0;
        let throws = 0;
        for (const spec of SPECS) {
            const r = runTs(spec);
            for (const [k, v] of Object.entries(r.stats)) total[k] = (total[k] ?? 0) + v;
            for (const e of r.log as Any[]) {
                if (e[0] === 'step') { steps++; if ('threw' in e[2]) throws++; } else { const k = e[0] === 'call' ? e[1] : e[0]; calls[k] = (calls[k] ?? 0) + 1; }
            }
        }
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        soft('steps', steps, 2000);
        for (const k of ['construct', 'renderTo', 'renders with rows', 'refresh', 'refresh before render', 'canOfferIntercept', 'expand click', 'click ready', 'click refused', 'click inert', 'click sub', 'hover',
            'intercept-ready shown', 'intercepted shown', 'refusal shown', 'range shown', 'negative range shown', 'isMyShip:true', 'isMyShip:false']) soft(k, total[k] ?? 0, 10);
        soft('rows', total.rows ?? 0, 500);
        soft('subrows', total.subrows ?? 0, 100);
        for (const k of ['weaponManager.targetBallistic', 'weaponManager.allocateIntercept', 'weaponManager.getInterceptDisabledReason', 'weaponManager.calculateHitChange',
            'weaponManager.setModeForFireOrder', 'weaponManager.restoreFiringMode', 'weaponManager.getHomingLaunchHex', 'shipManager.isDestroyed', 'gamedata.getShip',
            'w.getFiringModeDisplayName', 'w.getIncomingDisplayName', 'w.getIncomingShotCount', 'w.getIncomingDiceText', 'w.getOrderSetDamage', 'card.click']) soft(k, calls[k] ?? 0, 10);
        expect.soft(throws / steps, 'throw rate').toBeLessThan(0.1);
        console.log(JSON.stringify(counts), throws, steps);
    });
});
