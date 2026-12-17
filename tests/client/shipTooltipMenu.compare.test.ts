/**
 * client/UI/shipTooltipMenu (window.ShipTooltipMenu, the base menu every phase menu subclasses) and
 * client/UI/shipTooltipMovementMenu (its Jump out subclass), with shipTooltipInitialOrdersMenu.js and
 * shipTooltipFireMenu.js loaded on top (support/shipTooltipScenario), against recorded runs
 * (data/recorded/shipTooltipMenu.*.json, recorded while still compared with the legacy .js, so they hold what legacy did).
 *
 * The constructor shapes (names, arity, prototype keys in for...in order, statics, every button with its functions by
 * name, the prototype chain) are recorded in shipTooltip.compare.test.ts. Here a seeded driver builds menus of all four
 * classes for seeded units (or none) in every phase, with the late-EW window, the weapon selection and the rules
 * changing between steps, and calls every method: getAllButtons / getVisibleButtons (the buttons in full), isEmpty,
 * addButton / addLeadingButton (seeded buttons with null, empty, single and listed conditions, string and function
 * info, max-click or not), renderTo into a parent with a tooltip stub, bindAction / bindInfo on loose elements. Then
 * it dispatches real events on the rendered buttons: click, right-click, a touch long press with the clock stepped
 * around 500 ms (and the click it suppresses), touchmove / touchcancel, mouseover / mouseout. After every step: the
 * result or thrown error, the parent's DOM, the menu's fields and the call log of every collaborator.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { outcome } from './support/plain';
import { createRandom } from './support/random';
import {
    type Any, type Collaborators, type Env, type Fixture, type Spec, type World, bump, deepPlain, dispatchCollect, installLayout, jq, logFn, Offset,
    runTs, SPEC_DEFAULTS, summarise, uninstallLayout, Weapon
} from './support/shipTooltipScenario';
import { expectRecordedForAll } from './support/recorded';

beforeAll(installLayout);
afterAll(uninstallLayout);
afterEach(() => { vi.useRealTimers(); });

function drive(world: World, fx: Fixture, spec: Spec, C: Collaborators, env: Env) {
    const R = createRandom(spec.seed * 5 + 1);
    let menu: Any = null;
    let kind = '';
    let parent: Any = null;
    let flip = 0;
    const tooltip: Any = { update: logFn('tooltip.update'), refreshButtons: logFn('tooltip.refreshButtons') };

    const fields = () => (menu ? Object.fromEntries(Object.keys(menu).map((k) => [k, k === 'shipTooltip' ? (menu[k] === tooltip ? 'tooltip' : deepPlain(menu[k])) : deepPlain(menu[k])])) : null);
    const snap = () => [parent ? parent[0].innerHTML : null, fields(), kind];
    const names = (list: Any) => (Array.isArray(list) ? list.map((b: Any) => (b ? b.className : b)) : deepPlain(list));
    const record = (what: unknown, f: () => unknown) => {
        const o: Any = outcome(() => { const r: Any = f(); return r && r.jquery ? `$${r.length}` : deepPlain(r); });
        if ('threw' in o) { o.threw = String(o.threw).replace(/window\./g, ''); bump('throws'); bump(`throw:${o.threw.slice(0, 60)}`); }
        env.log.push(['step', what, o, snap()]);
        return o;
    };
    const dispatch = (el: Element | null, ev: Event, what: unknown) => { record(['dispatch', what, ev.type], () => dispatchCollect(el, ev)); };

    const setWorld = () => {
        C.answers['gamedata.gamephase'] = R.pick<Any>([1, 1, 2, 3, 3, '3', 5, -1]);
        C.state.weapons = R.chance(0.6);
        const pool = [new Weapon({ id: 1, name: 'laser', hextarget: false, canSplitShots: true, split: R.chance(0.6) }), new Weapon({ id: 2, name: 'SensorChargeTransceiver', hextarget: true }),
            { id: 3, name: 'plain', canTargetAllies: true }, new Weapon({ id: 4, name: 'support', canTargetAll: true, hextarget: false })];
        C.answers['gamedata.selectedSystems'] = pool.filter(() => R.chance(0.45));
        C.answers['gamedata.rules'] = R.pick<Any>([undefined, undefined, { friendlyFire: 1 }, { friendlyFire: 0 }]);
        C.answers['gamedata.isStealthPresent'] = R.chance(0.6);
        C.answers['gamedata.areMinesPresent'] = R.chance(0.5);
    };
    const unit = () => R.pick<Any>([...fx.ships, null]);
    const construct = () => {
        setWorld();
        kind = R.pick(['base', 'base', 'movement', 'movement', 'initial', 'initial', 'fire', 'fire']);
        const sel = R.chance(0.3) ? null : R.pick(fx.ships);
        const target = R.chance(0.35) && sel ? sel : unit();
        const turn = R.pick([C.answers['gamedata.turn'], undefined]);
        bump(`construct:${kind}`);
        record(['construct', kind, sel && sel.id, target && target.id], () => {
            menu = kind === 'base' ? new world.Menu(sel, target, turn) : kind === 'movement' ? new world.Move(sel, target, turn)
                : kind === 'initial' ? new world.Init(sel, target, turn, new Offset(2, 3)) : new world.Fire(sel, target, turn);
            return [menu instanceof world.Menu, menu.constructor === world.Menu, Object.getPrototypeOf(menu) === world.Menu.prototype];
        });
    };
    const cond = (name: string) => logFn(`cond.${name}`, function (this: Any) { return ((Number(this.targetedShip && this.targetedShip.id) || 0) + flip) % 3 !== 0; });
    const act = (name: string) => logFn(`act.${name}`, function (this: Any) { flip++; });
    const seededButton = (): Any => {
        const n = `b${R.int(1, 9)}`;
        return {
            className: n,
            condition: R.pick<Any>([null, undefined, [], cond(n), [cond(n), cond(`${n}x`)], [() => true], [() => false]]),
            action: act(n),
            info: R.pick<Any>(['Info ' + n, logFn(`info.${n}`, function (this: Any) { return `dyn ${this.selectedShip && this.selectedShip.id}`; }), undefined, '<b>bold</b>'])
        };
    };
    const render = () => {
        jq('.tparent').remove();
        parent = jq('<div class="tparent"></div>').appendTo('body');
        bump('renderTo');
        record(['renderTo'], () => menu.renderTo(parent, R.pick([tooltip, tooltip, null, undefined])));
    };
    const buttons = () => (parent ? [...parent[0].querySelectorAll('.action-buttons > *')] as HTMLElement[] : []);

    construct();
    for (let round = 0; round < spec.rounds; round++) {
        if (!menu) { construct(); continue; }
        const roll = R.next();
        if (roll < 0.1) { construct(); render(); }
        else if (roll < 0.2) render();
        else if (roll < 0.5) {
            const el = R.pick(buttons().concat([null as Any]));
            const how = R.pick(['click', 'click', 'context', 'context', 'long', 'long', 'move', 'move', 'hover']);
            if (el) bump(`event:${how}`);
            const ev = (type: string) => (/^touch/.test(type) ? new Event(type, { bubbles: true, cancelable: true }) : new MouseEvent(type, { bubbles: true, cancelable: true }));
            if (how === 'click') dispatch(el, ev('click'), ['click', el && el.className]);
            else if (how === 'context') dispatch(el, ev('contextmenu'), ['context', el && el.className]);
            else if (how === 'hover') { dispatch(el, ev('mouseover'), 'over'); if (R.chance(0.6)) dispatch(el, ev('mouseout'), 'out'); }
            else {
                dispatch(el, ev('touchstart'), 'touchstart');
                if (how === 'move') dispatch(el, ev(R.pick(['touchmove', 'touchcancel'])), 'touchmove');
                if (R.chance(0.2)) dispatch(el, ev('touchstart'), 'touchstart again');
                const wait = R.pick([0, 499, 500, 501, 800]);
                record(['wait', wait], () => { vi.advanceTimersByTime(wait); });
                if (R.chance(0.85)) dispatch(el, ev('touchend'), 'touchend');
                if (R.chance(0.3)) dispatch(el, ev('contextmenu'), 'context after');
                if (R.chance(0.8)) dispatch(el, ev('click'), 'click after');
                if (R.chance(0.4)) dispatch(el, ev('click'), 'second click');
            }
        } else if (roll < 0.62) {
            const k = R.pick(['phase', 'select', 'target', 'late', 'ew']);
            if (k === 'phase') setWorld();
            else if (k === 'select') menu.selectedShip = unit();
            else if (k === 'target') menu.targetedShip = unit();
            else if (k === 'late') { const s = R.pick(fx.ships); s.late = !s.late; }
            else C.state.weapons = !C.state.weapons;
            bump(`world:${k}`);
            record(['world', k], () => names(menu.getVisibleButtons()));
        } else {
            const name = R.pick(['getAllButtons', 'getAllButtons', 'getVisibleButtons', 'getVisibleButtons', 'isEmpty', 'addButton', 'addLeadingButton', 'bindAction', 'bindInfo', 'buttonsInFull']);
            bump(`m:${name}`);
            if (name === 'addButton' || name === 'addLeadingButton') {
                const b = seededButton();
                record(['method', name, b.className], () => menu[name](b.className, b.condition, b.action, b.info));
            } else if (name === 'bindAction') {
                const el = jq('<button class="loose"></button>').appendTo(parent || 'body');
                const b = { ...seededButton(), supportsMaxClick: R.chance(0.5) };
                record(['method', name, b.className, b.supportsMaxClick], () => menu.bindAction(el, b, R.pick([tooltip, null])));
                for (const type of R.pick([['click'], ['contextmenu'], ['touchstart', 'touchend', 'click']])) dispatch(el[0], new Event(type, { bubbles: true, cancelable: true }), ['loose', type]);
            } else if (name === 'bindInfo') {
                const menuEl = jq('<div class="menu"><div class="info"></div></div>').appendTo(parent || 'body');
                const el = jq('<button class="hov"></button>').appendTo(menuEl);
                record(['method', name], () => menu.bindInfo(el, menuEl, R.pick<Any>(['line', '<i>x</i>', undefined, ''])));
                dispatch(el[0], new MouseEvent('mouseover', { bubbles: true }), 'hov over');
                if (R.chance(0.5)) dispatch(el[0], new MouseEvent('mouseout', { bubbles: true }), 'hov out');
            } else if (name === 'buttonsInFull') {
                record(['method', name], () => menu.getAllButtons());
            } else {
                record(['method', name], () => (name === 'isEmpty' ? menu.isEmpty() : names(menu[name]())));
            }
        }
    }
    // A sweep: each class, each phase, own / ally / enemy / none, with every method.
    for (const k of ['base', 'movement', 'initial', 'fire']) {
        for (const phase of [1, 3, 5]) {
            C.answers['gamedata.gamephase'] = phase;
            for (const target of [fx.ships[0], fx.ships[1], fx.ships[4], null]) {
                const sel = R.pick([target, fx.ships[2], null]);
                kind = k;
                record(['sweep', k, phase, target && target.id, sel && sel.id], () => {
                    menu = k === 'base' ? new world.Menu(sel, target, 4) : k === 'movement' ? new world.Move(sel, target, 4) : k === 'initial' ? new world.Init(sel, target, 4, new Offset(0, 0)) : new world.Fire(sel, target, 4);
                    return [names(menu.getAllButtons()), names(menu.getVisibleButtons())];
                });
                bump(`sweep:${k}`);
                render();
                for (const el of buttons().slice(0, 6)) dispatch(el, new MouseEvent('click', { bubbles: true, cancelable: true }), ['sweep click', el.className]);
            }
        }
    }
    jq('.tparent, .loose, .menu').remove();
    void summarise;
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

const SPECS: Spec[] = Array.from({ length: Number(process.env.STM_N || 12) }, (_, i) => SPEC_DEFAULTS(i, 7301 + i * 37, 180));

describe('client/UI/shipTooltipMenu + shipTooltipMovementMenu (and the Initial Orders / Fire menus on top)', () => {
    it('every seed: buttons, results, DOM, events, call logs and menu state', async () => {
        // a seed's log is far too big to write out: all seeds only as a digest, and the first seed's log written out
        // as far as ~100 KB goes (the rest of it as a digest)
        await expectRecordedForAll('shipTooltipMenu.seeds', SPECS, (spec) => runTs(spec, drive).log, 0);
        const first = runTs(SPECS[0]!, drive).log;
        await expectRecordedForAll('shipTooltipMenu.firstSeed', first, (e) => e, fitting(first, 100_000, 1));
    }, 120_000);

    it('guards: every class and method, every event, long presses that fire, visible buttons of every menu, few throws', () => {
        const total: Record<string, number> = {};
        const steps: Any[] = [];
        const calls: Record<string, number> = {};
        for (const spec of SPECS) {
            const r = runTs(spec, drive);
            for (const [k, v] of Object.entries(r.stats)) total[k] = (total[k] ?? 0) + v;
            for (const e of r.log as Any[]) {
                if (e[0] === 'step') steps.push(e);
                else { const k = e[0] === 'call' ? e[1] : e[0]; calls[k] = (calls[k] ?? 0) + 1; }
            }
        }
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        for (const k of ['base', 'movement', 'initial', 'fire']) soft(`construct:${k}`, total[`construct:${k}`] ?? 0, 30);
        for (const k of ['getAllButtons', 'getVisibleButtons', 'isEmpty', 'addButton', 'addLeadingButton', 'bindAction', 'bindInfo', 'buttonsInFull']) soft(`m:${k}`, total[`m:${k}`] ?? 0, 20);
        for (const k of ['click', 'context', 'long', 'move', 'hover']) soft(`event:${k}`, total[`event:${k}`] ?? 0, 20);
        soft('renderTo', total.renderTo ?? 0, 100);
        // The buttons the four classes offer, as rendered.
        const html = steps.map((e) => String(e[3][0]));
        for (const cls of ['openSCS', 'jumpOut', 'addCCEW', 'removeCCEW', 'addOEW', 'addDIST', 'addBDEW', 'addDetectSEW', 'removeAllEW', 'targetWeapons', 'targetWeaponsHex', 'removeMultiOrder',
            'targetSuppWeapons', 'launchFighters', 'luckyCaptain', 'politicalSpeech', 'b1', 'b5']) soft(`button ${cls}`, html.filter((h) => h.includes(`class="${cls}"`)).length, 3);
        soft('info line shown', html.filter((h) => /<div class="info">[^<]+/.test(h)).length, 20);
        for (const k of ['webglScene.customEvent', 'shipManager.movement.doJumpOut', 'ew.assignEW', 'ew.AssignOEW', 'ew.deassignEW', 'ew.removeEW', 'weaponManager.targetShip', 'weaponManager.targetHex',
            'weaponManager.removeFiringOrderMulti', 'officers.toggleDeclaration', 'tooltip.update']) soft(k, calls[k] ?? 0, 3);
        const calledLike = (re: RegExp) => Object.entries(calls).filter(([k]) => re.test(k)).reduce((a, [, v]) => a + v, 0);
        soft('seeded actions', calledLike(/^act\.b/), 10);
        soft('seeded conditions', calledLike(/^cond\.b/), 30);
        soft('seeded dynamic info', calledLike(/^info\.b/), 10);
        const throws = steps.filter((e) => 'threw' in e[2]);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.2);
        const why: Record<string, number> = {};
        for (const e of throws) { const k = `${JSON.stringify(e[1]).slice(0, 30)}: ${e[2].threw}`.slice(0, 110); why[k] = (why[k] ?? 0) + 1; }
        console.log(JSON.stringify(counts), throws.length, steps.length, JSON.stringify(why));
    });
});
