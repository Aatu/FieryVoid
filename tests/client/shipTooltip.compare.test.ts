/**
 * client/UI/ShipTooltip (window.ShipTooltip, the ship card, TS) against recorded runs (data/recorded/shipTooltip.*.json,
 * recorded while still compared with the legacy .js, so they hold what legacy did), driven with the real menus
 * (support/shipTooltipScenario: ShipTooltipMenu / ShipTooltipMovementMenu, the Initial Orders and Fire menus on top)
 * and recorders for everything else.
 *
 * A seeded driver builds cards for seeded units (ships, bases, OSATs, flights with destroyed and damaged fighters,
 * mines masked or not, terrain and gates; own / ally / enemy; crits on C&C, engines, thrusters, scanners and a
 * flight's sample craft; every EW type; cloaked / stealthy / Torvalus; attached, boarded, docking riders) and
 * stacks, with every menu flavour (none = the peek, the base menu, the base menu with seeded extra buttons of every
 * kind - tiles, dynamic labels and info, primary, clear, footer, EW stepper halves of every group and an unknown one -,
 * Movement, Initial Orders, Fire), every position kind, and options (none, a dock beside a fake hex picker, a dock
 * inside its sheet). Then it presses the card's interactive bits (tiles, EW -/+ steppers, Target, Clear EW, Ship
 * details, fold toggles, the ORDERS toggle, the X, image errors, mouse events on the root) by click / right-click /
 * touch long press, drags the head band, hovers tiles, steps the viewport edges and the docked placement boundaries
 * through a layout stub, changes the world (phase, turn, weapon selection, TARGETING rows, rules, translucency, the
 * picker moving / scrolling / closing, zoom) and calls every method and static. After every step: the result or
 * thrown error, the DOM, the card's own fields (its model in full) and the menu's.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { outcome } from './support/plain';
import { createRandom } from './support/random';
import {
    type Any, type Collaborators, type Env, type Fixture, type Spec, type World, bump, deepPlain, dispatchCollect, installLayout, jq, layout, logFn, Offset,
    pointer, runTs, SPEC_DEFAULTS, summarise, uninstallLayout, Weapon
} from './support/shipTooltipScenario';
import { expectRecorded, expectRecordedForAll } from './support/recorded';
import { compareView, QUERY_VERBS, type LogPolicy } from './support/recorder';

beforeAll(installLayout);
afterAll(uninstallLayout);
afterEach(() => { vi.useRealTimers(); });

const VIEWPORTS: [number, number][] = [[1600, 900], [1024, 768], [700, 900], [1280, 300], [380, 640], [300, 200], [900, 500]];

function drive(world: World, fx: Fixture, spec: Spec, C: Collaborators, env: Env) {
    const R = createRandom(spec.seed * 7 + 3);
    document.documentElement.style.removeProperty('--tt-scale'); // each world's applyScale starts from nothing written
    const tags = new WeakMap<object, string>();
    let tagN = 0;
    const tag = (o: Any, t: string) => { if (o && typeof o === 'object') tags.set(o, `${t}${++tagN}`); return o; };
    const tips: Any[] = [];
    let current: Any = null;
    let menu: Any = null;
    let picker: Any = null;
    let viewW = 1600;
    let viewH = 900;
    let flip = 0;

    const fieldOf = (k: string, v: Any): unknown => {
        if (v && typeof v === 'object' && tags.has(v)) return tags.get(v);
        if (k === 'dock') return v && { shipId: v.shipId, picker: v.picker ? tags.get(v.picker) ?? '?' : v.picker, container: v.container ? deepPlain(v.container) : v.container };
        if (k === 'options') return v && { ...v, dock: v.dock ? 'dock' : v.dock };
        if (k === 'ships') return v.map((s: Any) => s.id);
        if (k === 'selectedShip') return v ? v.id : v;
        return deepPlain(v);
    };
    const fields = (o: Any) => (o ? Object.fromEntries(Object.keys(o).map((k) => [k, fieldOf(k, o[k])])) : null);
    // The EW ledger the menus spend from is an outcome too (the audit's pilot: without it, a max-click removal that stops after
    // one point differed only in the lookups after it, which boundary mode drops). Non-zero entries, sorted.
    const ledger = () => [...C.state.ew].filter(([, v]) => v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const snap = () => [document.body.innerHTML, fields(current), menu ? fields(menu) : null, tips.length, picker ? [picker.destroyed, picker.placement] : null, ledger()];
    const fix = (o: Any) => ('threw' in o ? { threw: String(o.threw).replace(/window\./g, '') } : o);
    const record = (what: unknown, f: () => unknown) => {
        const o = fix(outcome(() => {
            const r: Any = f();
            if (r && typeof r === 'object' && tags.has(r)) return tags.get(r);
            return r && r.jquery ? `$${r.length}` : deepPlain(r);
        }));
        if ('threw' in o) bump('throws');
        env.log.push(['step', what, o, snap()]);
        return o;
    };
    const dispatch = (el: Element | Document | null, ev: Event, what: unknown) => {
        record(['dispatch', what, ev.type], () => dispatchCollect(el, ev));
    };
    const within = (sel: string): HTMLElement[] => (current ? [...current.element[0].querySelectorAll(sel)] : []);
    const anyCard = (sel: string): HTMLElement[] => [...document.querySelectorAll(sel)] as HTMLElement[];

    const setPhase = () => { C.answers['gamedata.gamephase'] = R.pick<Any>([-1, -1, 1, 1, 2, 3, 3, '3', 5, 4]); };
    const setViewport = () => { [viewW, viewH] = R.pick(VIEWPORTS); world.set('innerWidth', viewW); world.set('innerHeight', viewH); };
    const setSelection = () => {
        C.state.weapons = R.chance(0.6);
        C.state.targeting = R.int(0, 6);
        const pool = [new Weapon({ id: 1, name: 'laser', hextarget: false, canSplitShots: R.chance(0.5), split: R.chance(0.5) }), new Weapon({ id: 2, name: 'SensorChargeTransceiver', hextarget: true }),
            { id: 3, name: 'plain', canTargetAllies: true }, new Weapon({ id: 4, name: 'support', canTargetAll: true, hextarget: false })];
        C.answers['gamedata.selectedSystems'] = pool.filter(() => R.chance(0.4));
        C.answers['gamedata.rules'] = R.pick<Any>([undefined, undefined, { friendlyFire: 1 }, { friendlyFire: 0 }, { friendlyFire: '1' }]);
        C.state.projection = R.pick<Any>([null, null, {}, Object.fromEntries(fx.ships.map((s) => [s.id, { iniative: Number(s.id) % 7 - 3 }]))]);
    };

    // Extra buttons of every placement kind, for the base menu.
    const cond = (name: string, p: number) => logFn(`cond.${name}`, function (this: Any) { return ((Number(this.targetedShip && this.targetedShip.id) || 0) + flip) % 10 < p * 10; });
    const act = (name: string) => logFn(`act.${name}`, function (this: Any) {
        const k = (flip + name.length) % 5;
        if (k === 0 && this.shipTooltip) this.shipTooltip.refreshButtons();
        else if (k === 1 && this.shipTooltip) this.shipTooltip.update(this.targetedShip, R.pick([null, this.selectedShip]));
        else if (k === 2) flip++;
    });
    const extras = (all: boolean): Any[] => {
        const keepAll = all;
        const list: Any[] = [
            { className: 'tA', condition: null, action: act('tA'), info: 'Tile A' },
            { className: 'tB', label: 'Bee', condition: [cond('b', 0.7)], action: act('tB'), info: logFn('info.tB', function (this: Any) { return `dyn ${this.targetedShip && this.targetedShip.id}`; }), supportsMaxClick: true },
            { className: 'tC', label: logFn('label.tC', function (this: Any) { return this.selectedShip ? 'Sel' : ''; }), condition: [cond('c', 0.6), cond('c2', 0.9)], action: act('tC'), info: 'Cee' },
            { className: 'tD', condition: [], action: act('tD') },
            { className: 'pri', kind: 'primary', condition: [cond('p', 0.8)], action: act('pri'), info: 'Fire!' },
            { className: 'pri2', kind: 'primary', label: 'Custom', condition: null, action: act('pri2'), info: logFn('info.pri2', () => '') },
            { className: 'clr', kind: 'clear', label: '', condition: [cond('clr', 0.6)], action: act('clr'), info: 'Clear it' },
            { className: 'clr2', kind: 'clear', condition: null, action: act('clr2') },
            { className: 'foot2', kind: 'footer', label: logFn('label.foot2', () => 'Foot'), condition: [cond('f', 0.5)], action: act('foot2'), info: 'Foot info' }
        ];
        for (const [g, roles] of [['OEW', ['add', 'remove']], ['CCEW', ['add', 'remove']], ['DIST', ['remove']], ['SDEW', ['add']], ['BDEW', ['add', 'remove']], ['Detect Mines', ['add']],
            ['Support DEW', ['add']], ['Detect Stealth', ['remove']], ['JAM', ['add']], ['SOEW', ['add', 'remove']], ['XEW', ['add']]] as [string, string[]][]) {
            for (const role of roles) list.push({ className: `${role}${g.replace(/ /g, '')}x`, group: g, role, condition: [cond(`${g}${role}`, 0.6)], action: act(`${g}${role}`), info: R.chance(0.5) ? `${role} ${g}` : undefined, supportsMaxClick: true });
        }
        list.push({ className: 'noRole', group: 'OEW', condition: null, action: act('noRole') });
        return list.filter(() => R.chance(keepAll ? 0.9 : 0.6));
    };

    const makePicker = (ships: Any[], dockId: Any) => {
        jq('.tpick').remove();
        const L = R.pick([0, 20, 300, 700, 1200, 1500]);
        const T = R.pick([0, 40, 300, 600]);
        const W = R.pick([200, 260]);
        const rowH = 28;
        const scroll = R.pick([0, 0, 28, 14, 56]);
        const ids = [...new Set([...ships.map((s) => s.id), ...(R.chance(0.8) ? [dockId] : [])])].slice(0, 6);
        const LH = rowH * R.pick([2, 3, 5]);
        const rows = ids.map((id, i) => `<div class="fv-hexpicker__row" data-ship-id="${id}" data-w="${W}" data-h="${rowH}" style="left: ${L}px; top: ${T + 30 + i * rowH - scroll}px;"></div>`).join('');
        const el = jq(`<div class="fv-hexpicker tpick" data-w="${W}" data-h="${LH + 40}" style="left: ${L}px; top: ${T}px;"><div class="fv-hexpicker__list" data-w="${W}" data-h="${LH}" style="left: ${L}px; top: ${T + 30}px;">${rows}</div><div class="tslot"></div></div>`).appendTo('body');
        const p: Any = { element: el, placement: R.pick<Any>(['left', 'right', undefined, 'below']), destroyed: false, onCardDocked: logFn('picker.onCardDocked') };
        if (R.chance(0.8)) p.listElement = el.find('.fv-hexpicker__list');
        if (R.chance(0.8)) p.onCardGone = logFn('picker.onCardGone');
        tag(p, 'picker');
        picker = p;
        return p;
    };

    const makeMenu = (kind: string, sel: Any, target: Any, all: boolean): Any => {
        const turn = C.answers['gamedata.turn'];
        if (kind === 'none') return null;
        if (kind === 'movement') return new world.Move(sel, target, turn);
        if (kind === 'initial') return new world.Init(sel, target, turn, new Offset(1, 2));
        if (kind === 'fire') return new world.Fire(sel, target, turn);
        const m = new world.Menu(sel, target, turn);
        if (kind === 'extra') {
            for (const b of extras(all)) {
                const where = R.pick(['extra', 'extra', 'leading', 'add', 'addLeading']);
                if (where === 'extra') m.extraButtons.push(b);
                else if (where === 'leading') m.leadingButtons.push(b);
                else if (where === 'add') m.addButton(b.className, b.condition, b.action, b.info);
                else m.addLeadingButton(b.className, b.condition, b.action, b.info);
            }
        }
        return m;
    };

    interface Forced { menu: string; sel: string; phase: number; opt: string }
    const construct = (forced?: Forced) => {
        setPhase();
        setViewport();
        setSelection();
        if (forced) {
            C.answers['gamedata.gamephase'] = forced.phase;
            C.state.weapons = R.chance(0.8);
            if (R.chance(0.7)) C.answers['gamedata.rules'] = { friendlyFire: 1 };
        }
        layout.cardW = R.pick([220, 260, 300]);
        const n = R.pick([1, 1, 1, 1, 1, 2, 3, 0]);
        const start = R.int(0, fx.ships.length - 1);
        let ships: Any = Array.from({ length: n }, (_, i) => fx.ships[(start + i) % fx.ships.length]);
        if (forced) ships = [R.pick(fx.ships.filter((s) => (forced.sel === 'same' ? s.kind === 'ship' || s.kind === 'base' : s.kind !== 'terrain')))];
        else if (n === 1 && R.chance(0.15)) ships = ships[0];
        const first = Array.isArray(ships) ? ships[0] : ships;
        const selKind = R.pick(['none', 'same', 'same', 'other', 'other', 'other']);
        const sel = forced ? (forced.sel === 'same' ? first : R.pick(fx.ships.filter((s) => s !== first && s.kind !== 'terrain')))
            : selKind === 'none' ? R.pick([null, undefined]) : selKind === 'same' ? first : R.pick(fx.ships);
        const menuKind = forced ? forced.menu : R.pick(['none', 'base', 'extra', 'extra', 'movement', 'initial', 'initial', 'fire', 'fire']);
        if (current && R.chance(0.6)) { const t = current; record(['destroy old'], () => t.destroy()); }
        // Keep the page small: at most three cards stay in it.
        const live = tips.filter((t) => t.element[0].isConnected);
        for (const t of live.slice(0, Math.max(0, live.length - 2))) record(['destroy oldest'], () => t.destroy());
        menu = null;
        const mo = record(['menu', menuKind, sel && sel.id, first && first.id], () => { menu = makeMenu(menuKind, sel, first, !!forced); return tag(menu, menuKind); });
        if ('threw' in mo) menu = null;
        const position = R.pick<Any>([new Offset(R.int(-3, 3), R.int(-3, 3)), { x: R.int(-50, 1700), y: R.int(-50, 950) }, null, undefined, { x: 400, y: 300 }]);
        const ballistics = tag({ renderTo: logFn('ballistics.renderTo', (ship: Any, el: Any) => { el.find('.incoming').html(`<div class="inc">${ship.id}</div>`); }), selectedShip: sel }, 'ballistics');
        const optKind = forced ? forced.opt : R.pick(['none', 'empty', 'dock', 'dock', 'sheet']);
        let options: Any;
        if (optKind === 'empty') options = {};
        else if (optKind === 'dock' || optKind === 'sheet') {
            const p = makePicker(Array.isArray(ships) ? ships : [ships], first && first.id);
            options = { dock: { picker: R.chance(0.9) ? p : null, shipId: first && first.id } };
            if (optKind === 'sheet') options.dock.container = R.pick([p.element.find('.tslot'), p.element.find('.tslot')[0], null]);
        }
        bump(`construct:${menuKind}:${optKind}`);
        const o = record(['construct', Array.isArray(ships) ? ships.map((s: Any) => s.id) : first && first.id, sel && sel.id, menuKind, optKind, summarise(position), C.answers['gamedata.gamephase']], () => {
            const t = new world.ST(sel, ships, position, R.chance(0.5), menu, new Offset(0, 0), ballistics, options);
            tag(t, 'tip');
            tips.push(t);
            current = t;
            return t.constructor === world.ST && t instanceof world.ST;
        });
        if ('ok' in o) {
            if (R.chance(0.5)) current.onClose = logFn('onClose', function (this: Any) { this.destroy(); });
            const h = document.body.innerHTML;
            if (h.includes('fv-shipcard--has-side')) bump('has-side');
            if (h.includes('fv-shipcard__sb')) bump('steppers');
            if (h.includes('fv-shipcard__ewr--off')) bump('ewr-off');
            if (h.includes('fv-shipcard__fire"')) bump('primary');
            if (h.includes('fv-shipcard__clear')) bump('clear');
            if (h.includes('fv-shipcard__tile')) bump('tile');
            if (h.includes('fv-shipcard-caret') && !h.includes('caret" style="display: none')) bump('caret');
            if (h.includes('--tt-ew-indent')) bump('indent');
            if (h.includes('fv-shipcard__cells--widedef')) bump('wide defence'); // a decimal profile widens the Defence column (was a split line)
            if (h.includes('tt-stack__cell')) bump('stack');
            if (h.includes('fv-shipcard__chip')) bump('chips');
            if (h.includes('fv-shipcard__relew')) bump('relew');
            if (h.includes('fv-shipcard__sec--fire')) bump('fire orders');
            if (h.includes('fv-shipcard--insheet')) bump('insheet');
            if (h.includes('fv-shipcard--docked')) bump('docked');
        }
    };

    const clickable = ['.fv-shipcard__tile', '.fv-shipcard__sb:not([disabled])', '.fv-shipcard__fire', '.fv-shipcard__btn', '.fv-shipcard__clear', '.fv-shipcard__fold', '.fv-shipcard__sidetoggle', '.tt-close', 'img', '.fv-shipcard__card'];
    // A button of the menu's: a kind first (tile, stepper half, Target, Clear EW, Ship details), so the footer does not crowd the rest out.
    const pickButton = (): HTMLElement | null => {
        const kinds = ['.fv-shipcard__tile', '.fv-shipcard__sb:not([disabled])', '.fv-shipcard__fire', '.fv-shipcard__clear', '.fv-shipcard__btn'].filter((k) => within(k).length);
        return kinds.length ? R.pick(within(R.pick(kinds))) : null;
    };

    const press = (el: HTMLElement | null, how: string) => {
        if (el) bump(`press:${how}`);
        if (how === 'click') {
            dispatch(el, new MouseEvent('click', { bubbles: true, cancelable: true }), ['button', el && el.getAttribute('data-action')]);
        } else if (how === 'touch' || how === 'move') {
            dispatch(el, new Event('touchstart', { bubbles: true, cancelable: true }), 'touchstart');
            if (how === 'move') dispatch(el, new Event(R.pick(['touchmove', 'touchcancel']), { bubbles: true, cancelable: true }), 'touchmove');
            const wait = R.pick([0, 499, 500, 501, 900]);
            record(['wait', wait], () => { vi.advanceTimersByTime(wait); });
            dispatch(el, new Event('touchend', { bubbles: true, cancelable: true }), 'touchend');
            if (R.chance(0.7)) dispatch(el, new MouseEvent('click', { bubbles: true, cancelable: true }), 'click after touch');
        } else if (how === 'context') {
            dispatch(el, new MouseEvent('contextmenu', { bubbles: true, cancelable: true }), 'contextmenu');
        } else {
            dispatch(el, new MouseEvent('mouseover', { bubbles: true, cancelable: true }), 'over');
            if (R.chance(0.6)) dispatch(el, new MouseEvent('mouseout', { bubbles: true, cancelable: true }), 'out');
        }
    };
    // Free placement at its exact boundaries.
    const edge = (mode: string) => {
        const d = R.pick([-1, 0, 1]);
        C.state.hexH = 60;
        const h = current.element[0].offsetHeight;
        const w = current.element[0].offsetWidth;
        let x = R.int(100, 600);
        let y = 300;
        if (mode === 'below') y = viewH - 8 - h - 30 + d;
        else if (mode === 'above') y = 38 + h + d;
        else if (mode === 'xclamp') x = viewW - w - 8 + layout.cardW / 2 + d;
        else { world.set('innerHeight', h + 40); viewH = h + 40; y = 50; }
        current.verticalSide = R.pick<Any>([null, 'below', 'above']);
        bump(`edge:${mode}`);
        record(['edge', mode, d], () => current.reposition({ x, y }));
    };
    // Docked placement at its exact boundaries.
    const dockEdge = (mode: string) => {
        if (!current.dock || !current.dock.picker || current.inSheet) { record(['dock edge skipped'], () => current.place()); return; }
        const p = current.dock.picker;
        const w = current.element[0].offsetWidth;
        const h = current.element[0].offsetHeight;
        const pw = Number(p.element[0].dataset.w);
        const d = R.pick([-1, 0, 1]);
        const left = mode === 'right' ? viewW - 16 - w - pw + d : mode === 'left' ? 16 + w + d : parseFloat(p.element[0].style.left);
        p.element[0].style.left = `${left}px`;
        const row = [...p.element[0].querySelectorAll('.fv-hexpicker__row')].find((r: Any) => r.getAttribute('data-ship-id') === String(current.dock.shipId)) as HTMLElement | undefined;
        if (row && mode === 'caretLow') { row.style.top = `${R.pick([0, 4, 8])}px`; row.dataset.h = String(R.pick([4, 16, 28])); }
        if (row && mode === 'caretHigh') { row.style.top = '200px'; row.dataset.h = String(2 * (h - 16) + d * 2); }
        if (row && mode === 'listEdge' && p.listElement) {
            const list = p.listElement[0];
            const lt = parseFloat(list.style.top);
            row.style.top = `${R.pick([lt - Number(row.dataset.h) + d, lt + Number(list.dataset.h) + d])}px`;
        }
        current.dockSide = R.pick<Any>([null, null, 'left', 'right']);
        bump(`dockedge:${mode}`);
        record(['dock edge', mode, d], () => current.place());
    };

    const methodArgs: Record<string, () => unknown[]> = {
        reposition: () => [R.pick<Any>([undefined, null, new Offset(R.int(-2, 2), R.int(-2, 2)), { x: R.int(-50, 1700), y: R.int(-50, 950) }])],
        undock: () => [R.pick([undefined, true, false])],
        addEntryElement: () => [R.pick(['x', '<b>y</b>']), R.pick<Any>([false, 0, null, true, undefined, '', NaN, 1])],
        update: () => [R.pick(fx.ships), R.pick<Any>([null, undefined, R.pick(fx.ships), current.ships[0]])],
        isForAnyOf: () => [R.pick<Any>([current.ships[0], current.ships, [R.pick(fx.ships)], null, []])]
    };
    const protoMethods = Object.keys(world.ST.prototype);

    construct();
    for (let round = 0; round < spec.rounds; round++) {
        if (!current) { construct(); continue; }
        const roll = R.next();
        if (roll < 0.1) {
            construct();
        } else if (roll < 0.22) {
            // Press one of the menu's buttons, wherever the card put it.
            const el = pickButton();
            if (el) bump(`button:${el.className}`);
            dispatch(el, new MouseEvent(R.chance(0.8) ? 'click' : 'contextmenu', { bubbles: true, cancelable: true }), ['button', el && el.getAttribute('data-action')]);
        } else if (roll < 0.36) {
            const present = clickable.filter((s) => within(s).length);
            const sel = present.length && R.chance(0.92) ? R.pick(present) : R.pick(clickable);
            const el = R.pick(within(sel).concat(anyCard(sel)).concat([null as Any]));
            if (el) bump(`click:${sel}`);
            if (sel === 'img' && el) dispatch(el, new Event('error'), ['img error', el.className, el.getAttribute('src')]);
            else if (sel === '.fv-shipcard__card') dispatch(el, new MouseEvent(R.pick(['mousedown', 'mouseup', 'mouseover', 'mousemove', 'mouseout']), { bubbles: true, cancelable: true }), 'root mouse');
            else dispatch(el, new MouseEvent(R.chance(0.85) ? 'click' : 'contextmenu', { bubbles: true, cancelable: true }), [sel, el && el.getAttribute('data-action')]);
        } else if (roll < 0.42) {
            // Touch long press / right-click max / hover on the menu's buttons.
            press(R.chance(0.9) ? pickButton() : R.pick(within('.fv-shipcard__sb[disabled]').concat([null as Any])), R.pick(['touch', 'touch', 'context', 'hover', 'move']));
        } else if (roll < 0.5) {
            // Head drag.
            const el = R.pick(within('.namecontainer, .fv-shipcard__sidehead, .tt-close, .fv-shipcard__sidetoggle, .fv-shipcard__sidetitle').concat([null as Any]));
            const x = R.int(0, 400);
            const y = R.int(0, 300);
            dispatch(el, pointer('pointerdown', 'mouse', x, y, R.pick<Any>([0, 0, 0, 1, undefined])), 'drag down');
            for (let i = R.int(0, 3); i > 0; i--) dispatch(el, pointer('pointermove', 'mouse', x + R.pick([0, 2, 3, -3, 40, -500, 2000]), y + R.pick([0, 2, 3, 60, -400])), 'drag move');
            if (R.chance(0.8)) dispatch(el, pointer(R.pick(['pointerup', 'pointercancel']), 'mouse', x, y), 'drag end');
            if (current.dragged) bump('dragged');
        } else if (roll < 0.56) {
            edge(R.pick(['below', 'above', 'xclamp', 'neither']));
        } else if (roll < 0.62) {
            dockEdge(R.pick(['right', 'left', 'caretLow', 'caretHigh', 'listEdge']));
        } else if (roll < 0.72) {
            // The world changes under the card; then the owner refreshes it.
            const k = R.pick(['phase', 'turn', 'selection', 'viewport', 'zoom', 'translucent', 'pickerMove', 'pickerGone', 'select']);
            if (k === 'phase') setPhase();
            else if (k === 'turn') C.answers['gamedata.turn'] = R.pick([3, 4, 5]);
            else if (k === 'selection') setSelection();
            else if (k === 'viewport') setViewport();
            else if (k === 'zoom') C.state.hexH = R.pick([10, 40, 60, 210, 260]);
            else if (k === 'translucent') C.state.translucent = R.pick<Any>([true, false, undefined]);
            else if (k === 'pickerMove' && picker) { picker.element[0].style.left = `${R.pick([0, 300, 1400])}px`; picker.placement = R.pick(['left', 'right']); }
            else if (k === 'pickerGone' && picker) picker.destroyed = R.chance(0.8);
            else if (k === 'select' && menu) menu.selectedShip = R.pick([null, ...fx.ships]);
            const then = R.pick(['update', 'refreshButtons', 'refreshTargeting', 'reposition', 'place', 'keepInView']);
            bump(`world:${k}:${then}`);
            record(['world', k, then], () => current[then](...(methodArgs[then] ? methodArgs[then]!() : [])));
        } else if (roll < 0.78) {
            // Statics.
            const which = R.pick(['buildModel', 'buildModel', 'applyTranslucency', 'lastReadError']);
            bump(`static:${which}`);
            if (which === 'buildModel') { const s = R.pick(fx.ships); const sel = R.pick([null, s, R.pick(fx.ships)]); record(['buildModel', s.id, sel && sel.id], () => world.ST.buildModel(s, sel)); }
            else if (which === 'applyTranslucency') record(['applyTranslucency'], () => world.ST.applyTranslucency(R.pick<Any>([true, false, 0, 'x'])));
            else record(['lastReadError'], () => world.ST.lastReadError);
        } else {
            const name = R.pick(protoMethods);
            const args = methodArgs[name] ? methodArgs[name]!() : [];
            bump(`m:${name}`);
            record(['method', name, summarise(args)], () => current[name](...args));
            if (name === 'destroy' && R.chance(0.5)) current = R.pick(tips);
        }
    }
    // Forced cards: every menu with its buttons pressed every way, a selected unit that is the card's or another,
    // in Initial Orders / Firing / Pre-Firing, free, docked and in the sheet; and every placement boundary.
    const MENUS = ['extra', 'initial', 'fire', 'extra', 'initial', 'movement', 'base', 'none'];
    for (let i = 0; i < 16; i++) {
        construct({ menu: MENUS[i % MENUS.length]!, sel: i % 2 ? 'same' : 'other', phase: [1, 3, 5][i % 3]!, opt: ['none', 'dock', 'sheet', 'none'][i % 4]! });
        if (!current) continue;
        for (let k = 0; k < 6; k++) {
            const el = pickButton();
            if (!el) break;
            bump(`button:${el.className}`);
            press(el, R.pick(['click', 'click', 'click', 'context', 'touch', 'hover']));
        }
        for (const sel of ['.fv-shipcard__fold', '.fv-shipcard__fold', '.fv-shipcard__sidetoggle', 'img']) {
            const el = R.pick(within(sel).concat([null as Any]));
            if (!el) continue;
            bump(`click:${sel}`);
            dispatch(el, sel === 'img' ? new Event('error') : new MouseEvent('click', { bubbles: true, cancelable: true }), ['forced', sel, el.className]);
        }
        if (current.dock) for (const m of ['right', 'left', 'caretLow', 'caretHigh', 'listEdge']) dockEdge(m);
        else for (const m of ['below', 'above', 'xclamp', 'neither']) edge(m);
    }
    // A sweep: every method on a fresh card per menu flavour, then tear everything down.
    for (let i = 0; i < 4; i++) {
        construct();
        if (!current) continue;
        for (const name of protoMethods) {
            const args = methodArgs[name] ? methodArgs[name]!() : [];
            bump(`m:${name}`);
            record(['sweep', name, summarise(args)], () => current[name](...args));
        }
    }
    // The model of every unit, from nothing selected, itself and another, in Deployment, Initial Orders and Firing.
    for (const phase of [-1, 1, 3]) {
        C.answers['gamedata.gamephase'] = phase;
        for (const s of fx.ships) {
            const sel = R.pick([null, s, R.pick(fx.ships)]);
            bump('static:buildModel');
            record(['model sweep', phase, s.id, sel && sel.id], () => world.ST.buildModel(s, sel));
        }
    }
    for (const t of tips) record(['teardown'], () => t.destroy());
    // The card's size (upstream 2026-12-02): the map-zoom shrink x the player's slider, written on <html>.
    // A fixed sweep after the random rounds, so it does not shift their draws.
    for (const zoom of [undefined, 0.5, 1, 1.5, 2.25, 3.4, 5, 7, 12, 'x', 2.25] as Any[]) {
        record(['applyScale', zoom], () => { world.ST.applyScale(zoom); return document.documentElement.style.getPropertyValue('--tt-scale'); });
    }
    record(['statics'], () => ({ lastReadError: world.ST.lastReadError, EDF: world.ST.EDF_PURPLE }));
}

/**
 * Boundary mode (the test-dependability audit): every step's result and snapshot (the whole DOM, the card's
 * and menu's fields, open cards, the picker) is compared, so the lookups the card makes to draw itself are
 * inputs, not outcomes. Compared of the call log: what the card DOES - scene events, EW and fire orders, jump
 * orders, officer declarations, hangar launches, the menu buttons' actions, onClose and the picker's docking
 * hooks, the TARGETING rows and ballistics it asks to be drawn - in order. Dropped: the collaborators' lookups,
 * mathlib and coordinateConverter (pure), and the button definitions' own conditions, labels and info texts.
 * FV_LOG_MODE=strict compares the whole log as before.
 */
const POLICY: LogPolicy = {
    mode: 'boundary',
    queries: [QUERY_VERBS, 'mathlib', 'coordinateConverter', 'gameOptions.get', 'cond', 'label', 'info', 'isMineRevealed',
        'shipManager.movement.applyCrewTurnDelay', 'shipManager.movement.combatPivotPenalty', 'shipManager.systems.selectedShipHasSelectedWeapons',
        'JumpEngine.formatAbductionHalves', 'fighterMissions.tooltipLine', 'fighterMissions.profileModifier', 'fighterMissions.iniativeModifier',
        'officers.declarationCnc', 'officers.declared', 'officers.declarationInfo', 'officers.luckyButtonInfo', 'officers.luckyPick',
        'officers.redlineThrustBonus', 'officers.mayRedlineLand', 'ew.elintRange', 'HangarShared.bayClaimedByShips', 'HangarShared.categoryForFlight']
};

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

const SPECS: Spec[] = Array.from({ length: Number(process.env.ST_N || 20) }, (_, i) => SPEC_DEFAULTS(i, 9101 + i * 53, 110));

describe('client/UI/ShipTooltip', () => {
    it('publishes the constructors, prototypes, statics and buttons (incl. the menus on top)', async () => {
        const ts = runTs({ ...SPECS[0]!, rounds: 0 }, () => undefined);
        await expectRecorded(ts.shape, 'shipTooltip.shape');
        const shape = ts.shape as Any;
        expect(shape.ST.name).toBe('ShipTooltip');
        expect(shape.ST.keys.length).toBeGreaterThan(10);
        expect(shape.chain).toEqual([true, true, true]);
        expect(shape.Init.statics.ewButtons.length).toBeGreaterThan(15);
    });

    it('every seed: results, call logs (boundary view), DOM and card state', async () => {
        // a seed's log is far too big to write out: all seeds only as a digest, and the first seed's log written out
        // as far as ~100 KB goes (the rest of it as a digest)
        await expectRecordedForAll('shipTooltip.seeds', SPECS, (spec) => compareView(runTs(spec, drive).log, POLICY), 0);
        const first = compareView(runTs(SPECS[0]!, drive).log, POLICY);
        await expectRecordedForAll('shipTooltip.firstSeed', first, (e) => e, fitting(first, 100_000, 1));
    }, 120_000);

    it('guards: every method, every menu flavour and slot, docking, edges, folds, few throws', () => {
        const total: Record<string, number> = {};
        const steps: Any[] = [];
        const calls: Record<string, number> = {};
        for (const spec of SPECS.slice(0, 6)) {
            const r = runTs(spec, drive);
            for (const [k, v] of Object.entries(r.stats)) total[k] = (total[k] ?? 0) + v;
            for (const e of r.log as Any[]) {
                if (e[0] === 'step') steps.push(e);
                else { const k = e[0] === 'call' ? e[1] : e[0]; calls[k] = (calls[k] ?? 0) + 1; }
            }
        }
        const kept: Record<string, number> = {};
        for (const spec of SPECS.slice(0, 6)) {
            for (const e of compareView(runTs(spec, drive).log, { ...POLICY, mode: 'boundary' }) as Any[]) {
                if (e[0] !== 'step') { const k = e[0] === 'call' ? e[1] : e[0]; kept[k] = (kept[k] ?? 0) + 1; }
            }
        }
        if (process.env.ST_STATS) process.stderr.write('boundary keeps ' + JSON.stringify(kept) + '\n');
        for (const k of ['webglScene.customEvent', 'ew.assignEW', 'weaponManager.targetShip', 'weaponManager.targetingShipTooltip', 'onClose']) {
            expect.soft(kept[k] ?? 0, `boundary keeps ${k}`).toBeGreaterThanOrEqual(5);
        }
        expect.soft(Object.keys(kept).filter((k) => k.startsWith('act.')).length, 'boundary keeps the buttons\' actions').toBeGreaterThanOrEqual(3);
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        const sum = (re: RegExp) => Object.entries(total).filter(([k]) => re.test(k)).reduce((a, [, v]) => a + v, 0);
        const shape = runTs({ ...SPECS[0]!, rounds: 0 }, () => undefined).shape as Any;
        for (const k of shape.ST.keys) soft(`m:${k}`, total[`m:${k}`] ?? 0, 30);
        for (const k of ['none', 'base', 'extra', 'movement', 'initial', 'fire']) soft(`menu ${k}`, sum(new RegExp(`^construct:${k}:`)), 10);
        for (const k of ['none', 'empty', 'dock', 'sheet']) soft(`options ${k}`, sum(new RegExp(`^construct:\\w+:${k}$`)), 10);
        for (const k of ['has-side', 'steppers', 'ewr-off', 'primary', 'clear', 'tile', 'caret', 'indent', 'wide defence', 'stack', 'chips', 'relew', 'fire orders', 'insheet', 'docked']) soft(k, total[k] ?? 0, 5);
        //.tt-close 8, was 10: since 2026-12-08 the Target Hex button and the faded steppers change what the seeded clicks land on (9 now)
        for (const k of ['.fv-shipcard__fold', '.fv-shipcard__sidetoggle', '.tt-close', 'img']) soft(`click:${k}`, total[`click:${k}`] ?? 0, k === '.tt-close' ? 8 : 10);
        for (const k of ['tile', 'sb', 'fire', 'btn', 'clear']) soft(`button ${k}`, sum(new RegExp(`^button:fv-shipcard__${k}$`)) + (total[`click:.fv-shipcard__${k}`] ?? 0), 8);
        for (const k of ['touch', 'context', 'hover', 'move']) soft(`press:${k}`, total[`press:${k}`] ?? 0, 5);
        for (const k of ['below', 'above', 'xclamp', 'neither']) soft(`edge:${k}`, total[`edge:${k}`] ?? 0, 5);
        for (const k of ['right', 'left', 'caretLow', 'caretHigh', 'listEdge']) soft(`dockedge:${k}`, total[`dockedge:${k}`] ?? 0, 3);
        soft('dragged', total.dragged ?? 0, 6);
        soft('isMyShip true', total['isMyShip:true'] ?? 0, 50);
        soft('isMyShip false', total['isMyShip:false'] ?? 0, 50);
        const calledLike = (re: RegExp) => Object.entries(calls).filter(([k]) => re.test(k)).reduce((a, [, v]) => a + v, 0);
        for (const [k, re] of [['tile actions', /^act\.t[A-D]$/], ['primary actions', /^(act\.pri2?|weaponManager\.targetShip)$/], ['clear actions', /^act\.clr2?$/], ['footer actions', /^act\.foot2$/],
            ['stepper actions', /^act\.(OEW|CCEW|DIST|SDEW|BDEW|Detect|Support|JAM|SOEW)/]] as [string, RegExp][]) soft(k, calledLike(re), 3);
        for (const k of ['ballistics.renderTo', 'weaponManager.targetingShipTooltip', 'picker.onCardDocked', 'picker.onCardGone', 'onClose', 'isMineRevealed', 'cond.b', 'info.tB', 'label.tC',
            'ew.assignEW', 'ew.AssignOEW', 'ew.deassignEW', 'webglScene.customEvent', 'weaponManager.targetShip', 'mathlib.isInArc', 'weaponManager.getShipHittingSide', 'shipManager.criticals.getAllCriticals',
            'shipManager.getStealthToggleForecast', 'CnC.getIniativeProjection', 'fighterMissions.tooltipLine', 'JumpEngine.getAbductionChain', 'gameOptions.get', 'AssetManager.getSmartImagePath']) {
            //ew.AssignOEW 1, was 3: most of its calls were + clicks the stub refused for an empty pool; since 2026-12-08 that + is
            //drawn disabled (stepperCanAct), so only the clicks that act are left. The fade itself is guarded by 'ewr-off' / mutations.
            soft(k, calls[k] ?? 0, k === 'ew.AssignOEW' ? 1 : 3);
        }
        const html = steps.map((e) => e[3][0] as string);
        const shown = steps.map((e) => (e[3][0] as string) + JSON.stringify(e[2]));
        for (const chip of ['Detected', 'Undetected', 'Deploying', 'Evasion', 'Pivoting', 'Has rolled', 'Rolling', 'Half-phased', 'Turn delay', 'Skin dancing', 'Jumping', 'Abducted', 'Attached to', 'Being boarded',
            'Just launched', 'Hangar operations', 'Arrival scatter', 'Firing ', 'Navigator', 'Agile', 'OB ', 'Ini ', 'Uncontrolled', 'Energy drained', 'Rotating', 'Command node', 'Patrol', '(Teams: ']) {
            soft(`chip ${chip}`, shown.filter((h) => h.includes(chip)).length, 3);
        }
        soft('crit value', html.filter((h) => h.includes('fv-shipcard__crit"') || h.includes('fv-shipcard__cv--crit')).length, 20);
        soft('facing hot', html.filter((h) => h.includes('fv-shipcard__def--hot')).length, 20);
        soft('folded', html.filter((h) => h.includes('fv-shipcard__sec--folded')).length, 20);
        soft('side folded', html.filter((h) => h.includes('fv-shipcard--side-folded')).length, 20);
        soft('translucent', html.filter((h) => h.includes('fv-shipcard--translucent')).length, 20);
        soft('team colour', html.filter((h) => h.includes('style="color:rgb(')).length, 20);
        soft('unknown EW', html.filter((h) => h.includes('≤ ')).length, 5);
        const throws = steps.filter((e) => 'threw' in e[2]);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.15);
        const why: Record<string, number> = {};
        for (const e of throws) { const k = `${JSON.stringify(e[1]).slice(0, 40)}: ${e[2].threw}`.slice(0, 120); why[k] = (why[k] ?? 0) + 1; }
        console.log(JSON.stringify(counts), throws.length, steps.length, JSON.stringify(why));
    });
});
