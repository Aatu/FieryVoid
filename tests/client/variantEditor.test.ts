/**
 * Ship editor, ship variants (SHIP_VARIANTS_PLAN.md step 5b): the draft (editor/variantModel.ts) makes the
 * definition the server takes (ShipVariant), minimal - nothing written for what is back to the class's own -
 * and the panel (editor/variantPanel.ts) turns what the player does into requests to shipVariantEdit.php.
 * The server side is tests/server/shipVariants.php and shipVariantStore.php.
 */
import { describe, expect, it } from 'vitest';
import { VariantDraft, formatArg, normalizeChart, parseArg, startArgs, type DescribedShip } from '../../source/public/client-ts/editor/variantModel';
import { MIN_SHIP_WINDOW_SCALE, VARIANT_FORM_ROOM, argFields, blueprintIcons, editVariant, fitShipWindow, systemIconPath, type VariantRequest } from '../../source/public/client-ts/editor/variantPanel';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const THRUSTER = [{ name: 'armour' }, { name: 'maxhealth' }, { name: 'powerReq' }, { name: 'output' }, { name: 'direction' }, { name: 'thrustused', default: 0 }];
const NAMES = { LightPulse: ['Light Pulse Cannon', null], MediumPulse: ['Medium Pulse Cannon', null], Thruster: ['Thruster', null] };
const PULSE = [{ name: 'armour' }, { name: 'maxhealth' }, { name: 'powerReq' }, { name: 'startArc' }, { name: 'endArc' }];

/** A G'Karith in short, as describe() gives it. */
function gkarith(): DescribedShip {
    return {
        base: 'Gkarith', faction: 'Narn Regime',
        ship: { shipClass: "G'Karith Patrol Cruiser", pointCost: 500, forwardDefense: 15, sideDefense: 16, turncost: 0.66,
            //as PHP's JSON gives it: a list of locations, each roll -> name
            hitChart: [{ 8: 'Structure', 20: 'C&C' }, { 6: 'Thruster', 10: 'Light Pulse Cannon', 18: 'Structure', 20: 'Primary' }, { 10: 'Thruster', 20: 'Structure' }] },
        locations: [0, 1, 2],
        systems: [
            { id: 7, class: 'LightPulse', name: 'Light Pulse Cannon', location: 1, args: [2, 4, 2, 270, 90], params: PULSE, locked: null },
            { id: 9, class: 'Thruster', name: 'Thruster', location: 1, args: [4, 10, 0, 4, 1], params: THRUSTER, locked: null },
            { id: 12, class: 'Thruster', name: 'Thruster', location: 2, args: [4, 16, 0, 6, 2], params: THRUSTER, locked: null },
            { id: 23, class: 'Structure', name: 'Structure', location: 1, args: [5, 54], params: [{ name: 'armour' }, { name: 'maxhealth' }, { name: 'isIndestructible', default: false }], locked: null, changeOnly: true },
            { id: 27, class: 'RammingAttack', name: 'Ramming Attack', location: 0, args: [0, 0, 360, 0, 0], params: [], locked: 'its kind of system is locked' },
        ],
    };
}

describe('VariantDraft: the definition', () => {
    it('an untouched draft is the base alone', () => {
        const d = new VariantDraft(gkarith());
        expect(d.definition()).toEqual({ base: 'Gkarith' });
        expect(d.isEmpty()).toBe(true);
    });

    it('remove, change, replace, add and ship values, each in its place', () => {
        const d = new VariantDraft(gkarith());
        d.remove(12);
        d.setArgs(9, [4, 12, 0, 5, 1]);
        d.replace(7, 'MediumPulse', [3, 6, 3, 270, 90]);
        expect(d.add('LightPulse', [2, 4, 2, 0, 90], 2)).toBe(500);
        expect(d.add('LightPulse', [2, 4, 2, 270, 0], 1)).toBe(501);
        d.setValue('forwardDefense', 14);
        expect(d.definition()).toEqual({
            base: 'Gkarith',
            ship: { forwardDefense: 14 },
            remove: [12],
            change: { 9: { args: [4, 12, 0, 5, 1] } },
            replace: { 7: { class: 'MediumPulse', args: [3, 6, 3, 270, 90] } },
            add: [
                { id: 500, class: 'LightPulse', args: [2, 4, 2, 0, 90], location: 2 },
                { id: 501, class: 'LightPulse', args: [2, 4, 2, 270, 0], location: 1 },
            ],
        });
    });

    it("back to the class's own: no change written (arguments, values, a restored system)", () => {
        const d = new VariantDraft(gkarith());
        d.setArgs(9, [4, 12, 0, 5, 1]);
        d.setArgs(9, [4, 10, 0, 4, 1]);
        d.setValue('pointCost', 520);
        d.setValue('pointCost', 500);
        d.remove(12);
        d.restore(12);
        expect(d.definition()).toEqual({ base: 'Gkarith' });
        expect(d.stateOf(9)).toBe('kept');
    });

    it('one operation per system: the last one wins', () => {
        const d = new VariantDraft(gkarith());
        d.setArgs(9, [4, 12, 0, 5, 1]);
        d.remove(9);
        expect(d.definition()).toEqual({ base: 'Gkarith', remove: [9] });
        d.replace(9, 'Thruster', [4, 10, 0, 4, 1], 2);
        expect(d.definition()).toEqual({ base: 'Gkarith', replace: { 9: { class: 'Thruster', args: [4, 10, 0, 4, 1], location: 2 } } });
        d.replace(9, 'Thruster', [4, 10, 0, 4, 1], 1); //its own location: not written
        expect(d.definition().replace).toEqual({ 9: { class: 'Thruster', args: [4, 10, 0, 4, 1] } });
    });

    it('a locked system cannot be touched; unknown values cannot be set', () => {
        const d = new VariantDraft(gkarith());
        expect(() => d.remove(27)).toThrow(/locked/);
        expect(() => d.setArgs(27, [0, 0, 360, 0, 1])).toThrow(/locked/);
        expect(() => d.setValue('faction', 'Mine')).toThrow(/not a ship value/);
    });

    it('a change-only system (a Structure): new arguments, but no remove or replace', () => {
        const d = new VariantDraft(gkarith());
        d.setArgs(23, [6, 60]);
        expect(d.definition().change).toEqual({ 23: { args: [6, 60] } });
        expect(() => d.remove(23)).toThrow(/may only be changed/);
        expect(() => d.replace(23, 'LightPulse', [2, 4, 2, 0, 120])).toThrow(/may only be changed/);
        expect(d.stateOf(23)).toBe('changed');
    });

    it('a loaded definition round-trips, the hit chart carried over as it is', () => {
        const def = {
            base: 'Gkarith', ship: { pointCost: 520, hitChart: { 0: { 20: 'Structure' } } }, remove: [12],
            change: { 9: { args: [4, 12, 0, 5, 1] } }, add: [{ id: 503, class: 'LightPulse', args: [2, 4, 2, 0, 90], location: 2 }],
        };
        const d = new VariantDraft(gkarith(), def);
        expect(d.definition()).toEqual({ ...def, ship: { pointCost: 520, hitChart: { 0: { 20: 'Structure' } } } });
        expect(JSON.parse(JSON.stringify(d.definition()))).toEqual(JSON.parse(JSON.stringify(def)));
        expect(d.add('Thruster', [1, 2, 0, 1, 1], 1)).toBe(504); //after the highest added id
        expect(d.value('pointCost')).toBe(520);
        expect(d.value('sideDefense')).toBe(16);
    });

    it('dropping an added system', () => {
        const d = new VariantDraft(gkarith());
        const id = d.add('LightPulse', [2, 4, 2, 0, 90], 2);
        d.setAdded(id, [2, 5, 2, 0, 90], 1);
        expect(d.definition().add).toEqual([{ id: 500, class: 'LightPulse', args: [2, 5, 2, 0, 90], location: 1 }]);
        d.dropAdded(id);
        expect(d.definition()).toEqual({ base: 'Gkarith' });
    });
});

describe('arguments as typed', () => {
    it('parseArg: numbers, booleans, null, JSON, else text', () => {
        expect([parseArg('4'), parseArg('-2.5'), parseArg('true'), parseArg('null'), parseArg('[1,2]'), parseArg('Laser'), parseArg('[oops')])
            .toEqual([4, -2.5, true, null, [1, 2], 'Laser', '[oops']);
        for (const v of [4, -2.5, true, null, [1, 2], 'Laser']) expect(parseArg(formatArg(v))).toEqual(v);
    });

    it('startArgs: defaults, else empty', () => {
        expect(startArgs(THRUSTER)).toEqual(['', '', '', '', '', 0]);
    });

    it('argFields: one field per parameter; trailing empty optional ones left out', () => {
        let got: unknown[] = [];
        const box = argFields(THRUSTER, [4, 10, 0, 4, 1], (a) => { got = a; });
        const inputs = box.querySelectorAll('input');
        expect([...box.querySelectorAll('span')].map((s) => s.textContent)).toEqual(THRUSTER.map((p) => p.name));
        inputs[1]!.value = '12';
        inputs[1]!.dispatchEvent(new Event('change'));
        expect(got).toEqual([4, 12, 0, 4, 1]);
        inputs[5]!.value = '2';
        inputs[5]!.dispatchEvent(new Event('change'));
        expect(got).toEqual([4, 12, 0, 4, 1, 2]);
    });
});

describe('systemIconPath: the ship window\'s icon rule', () => {
    it('iconPath first, a thruster by its direction, else the name; nothing without a name', () => {
        expect(systemIconPath({ name: 'thruster', direction: 3, iconPath: 'thrusterX.png' })).toBe('./img/systemicons/thrusterX.png');
        expect(systemIconPath({ name: 'thruster', direction: 3 })).toBe('./img/systemicons/thruster3.png');
        expect(systemIconPath({ name: 'heavyLaser' })).toBe('./img/systemicons/heavyLaser.png');
        expect(systemIconPath({})).toBeNull();
        expect([...blueprintIcons({ systems: { 4: { id: 4, name: 'scanner' }, 5: { id: 5 } } })]).toEqual([[4, './img/systemicons/scanner.png']]);
        expect(blueprintIcons({}).size).toBe(0);
    });
});

describe('the panel: what the player does, as requests', () => {
    /** A fake shipVariantEdit.php: answers from fixtures and logs each request. */
    function server(mine: Any[] = []) {
        const log: { action: string; body: Any }[] = [];
        const request: VariantRequest = async (action, body = {}) => {
            log.push({ action, body });
            if (action === 'describe') return { status: 200, body: { ...gkarith(), base: (body as Any).phpclass } as Any };
            if (action === 'mine') return { status: 200, body: { variants: mine } };
            if (action === 'classes') return { status: 200, body: { classes: { LightPulse: PULSE, Thruster: THRUSTER, MediumPulse: PULSE }, names: NAMES } };
            if (action === 'check') {
                const def = (body as Any).definition;
                const bad = def.remove?.includes(9);
                //the ship as the server builds it: here only what tells drafts apart
                const systems: Any = { 7: { id: 7, name: 'lightPulse' }, 9: { id: 9, name: 'thruster', direction: 1 }, 23: { id: 23, name: 'structure', iconPath: 'structure2.png' } };
                for (const a of def.add ?? []) systems[a.id] = { id: a.id, name: 'heavyLaser' };
                return { status: 200, body: { errors: bad ? ['remove 9: a problem'] : [], blueprint: bad ? null : { phpclass: def.base, shipClass: (body as Any).name, definition: def, systems } } };
            }
            if (action === 'create') return { status: 200, body: { variant: 77, version: 1 } };
            if (action === 'save') return { status: 200, body: { version: 2 } };
            return { status: 400, body: { error: 'Unknown action.' } };
        };
        return { log, request };
    }
    const flush = () => new Promise((r) => setTimeout(r, 0));
    const settle = async () => { for (let i = 0; i < 6; i++) await flush(); };
    async function panel(mine: Any[] = []) {
        const root = document.createElement('aside');
        root.hidden = true;
        document.body.append(root);
        const s = server(mine);
        const shown: Any[] = [];
        const shipWindow = { show: (bp: Any) => { shown.push(bp); }, close: () => { shown.push('closed'); } };
        const p = editVariant({ root, request: s.request, shipWindow, recheckDelay: 0 });
        p.setShip({ phpclass: 'Gkarith' });
        p.open();
        await settle();
        return { root, p, shown, ...s };
    }
    const field = (root: HTMLElement, id: number, arg: number) => root.querySelector<HTMLInputElement>(`.se-variant-system[data-id="${id}"] input[data-arg="${arg}"]`)!;
    const click = (root: HTMLElement, text: string, scope = '') => [...root.querySelectorAll<HTMLButtonElement>(`${scope} button`)].find((b) => b.textContent === text)!.click();

    it('opening describes the shown class; locked systems get no fields', async () => {
        const { root, log } = await panel();
        expect(log.map((l) => l.action).slice(0, 2)).toEqual(['mine', 'describe']);
        expect(log[1]!.body).toEqual({ phpclass: 'Gkarith' });
        expect(field(root, 9, 1).value).toBe('10');
        expect(root.querySelector('.se-variant-system[data-id="27"]')!.classList.contains('is-locked')).toBe(true);
        expect(root.querySelector('.se-variant-system[data-id="27"] input')).toBeNull();
    });

    it('a Structure row: armour and boxes to edit, no Remove or Replace', async () => {
        const { root } = await panel();
        const row = root.querySelector('.se-variant-system[data-id="23"]')!;
        expect(row.classList.contains('is-locked')).toBe(false);
        expect(field(root, 23, 1).value).toBe('54');
        const buttons = [...row.querySelectorAll('button')].map((b) => b.textContent);
        expect(buttons).not.toContain('Remove');
        expect(buttons).not.toContain('Replace…');
        expect(buttons).not.toContain('Restore');
    });

    it('edits, then Save new variant: create with the name and the definition', async () => {
        const { root, log } = await panel();
        const health = field(root, 9, 1);
        health.value = '12';
        health.dispatchEvent(new Event('change'));
        click(root, 'Remove', '.se-variant-system[data-id="12"]');
        const value = root.querySelector<HTMLInputElement>('input[data-value="forwardDefense"]')!;
        value.value = '14';
        value.dispatchEvent(new Event('change'));
        const name = root.querySelector<HTMLInputElement>('.se-variant-name')!;
        name.value = 'Refit';
        name.dispatchEvent(new Event('input'));
        click(root, 'Save new variant');
        await flush(); await flush();
        const create = log.find((l) => l.action === 'create')!;
        expect(create.body.name).toBe('Refit');
        expect(create.body.definition).toEqual({ base: 'Gkarith', ship: { forwardDefense: 14 }, remove: [12], change: { 9: { args: [4, 12, 0, 4, 1] } } });
    });

    it('Save without a name asks for one, and sends nothing', async () => {
        const { root, log } = await panel();
        click(root, 'Save new variant');
        await flush();
        expect(log.some((l) => l.action === 'create')).toBe(false);
        expect(root.querySelector('.se-variant-error')!.textContent).toMatch(/name/);
    });

    it("Check shows the server's problems", async () => {
        const { root } = await panel();
        click(root, 'Remove', '.se-variant-system[data-id="9"]');
        click(root, 'Check');
        await flush();
        expect([...root.querySelectorAll('.se-variant-error')].map((e) => e.textContent)).toEqual(['remove 9: a problem']);
    });

    it('Add… a system: the picked class at the picked location, its next id', async () => {
        const { root, p } = await panel();
        root.querySelector<HTMLSelectElement>('.se-variant-add-location')!.value = '2';
        click(root, 'Add…', '.se-variant-add');
        await flush();
        const input = root.querySelector<HTMLInputElement>('.se-variant-classes input')!;
        input.value = 'LightPulse';
        click(root, 'OK', '.se-variant-classes');
        expect(p.draft()!.definition().add).toEqual([{ id: 500, class: 'LightPulse', args: ['', '', '', '', ''], location: 2 }]);
    });

    it("picking one of the player's variants loads it; Save version saves to it", async () => {
        const mine = [{ id: 5, name: 'Old refit', base: 'Gkarith', problems: [], latestVersionId: 40, versions: 3, definition: { base: 'Gkarith', remove: [12] } },
            { id: 6, name: 'Other ship', base: 'Bintak', problems: [], latestVersionId: 41, versions: 1, definition: { base: 'Bintak' } }];
        const { root, p, log } = await panel(mine);
        //the list: every variant of the player's, any class
        expect([...root.querySelectorAll<HTMLElement>('.se-variant-item')].map((b) => b.dataset.variant)).toEqual(['5', '6']);
        root.querySelector<HTMLButtonElement>('.se-variant-item[data-variant="5"]')!.click();
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith', remove: [12] });
        expect(root.querySelector('.se-variant-item[data-variant="5"]')!.classList.contains('is-current')).toBe(true);
        expect(root.querySelector<HTMLInputElement>('.se-variant-name')!.disabled).toBe(true);
        click(root, 'Save version');
        await flush();
        expect(log.find((l) => l.action === 'save')!.body).toEqual({ variant: 5, definition: { base: 'Gkarith', remove: [12] }, note: '' });
    });

    it('a broken variant: marked in the list, its problems shown when picked', async () => {
        const mine = [{ id: 5, name: 'Old refit', base: 'Gkarith', problems: ['change 99: the ship has no system 99'], latestVersionId: 40, versions: 3,
            definition: { base: 'Gkarith', change: { 99: { args: [1] } } } }];
        const { root } = await panel(mine);
        const item = root.querySelector<HTMLButtonElement>('.se-variant-item[data-variant="5"]')!;
        expect(item.classList.contains('is-broken')).toBe(true);
        expect(item.textContent).toMatch(/broken/);
        item.click();
        expect([...root.querySelectorAll('.se-variant-error')].map((e) => e.textContent)).toEqual(['change 99: the ship has no system 99']);
    });

    it("a variant of another class: its class described, then the variant loaded", async () => {
        const mine = [{ id: 6, name: 'Bintak refit', base: 'Bintak', problems: [], latestVersionId: 41, versions: 1, definition: { base: 'Bintak', remove: [9] } }];
        const { root, p, log } = await panel(mine);
        root.querySelector<HTMLButtonElement>('.se-variant-item[data-variant="6"]')!.click();
        await settle();
        expect(log.filter((l) => l.action === 'describe').map((l) => l.body.phpclass)).toEqual(['Gkarith', 'Bintak']);
        expect(p.draft()!.definition()).toEqual({ base: 'Bintak', remove: [9] });
        expect(root.querySelector('.se-variant-editing')!.textContent).toMatch(/^Bintak refit - version 2/);
    });

    it('opened with no ship: the list, and a hint to pick', async () => {
        const root = document.createElement('aside');
        root.hidden = true;
        document.body.append(root);
        const s = server([{ id: 5, name: 'Old refit', base: 'Gkarith', problems: [], latestVersionId: 40, versions: 3, definition: { base: 'Gkarith' } }]);
        const p = editVariant({ root, request: s.request, recheckDelay: 0 });
        p.open();
        await settle();
        expect(s.log.map((l) => l.action)).toEqual(['mine']);
        expect(root.querySelectorAll('.se-variant-item').length).toBe(1);
        expect(root.querySelector('.se-variant-body')!.textContent).toMatch(/Pick one of your variants/);
        p.close();
    });

    it('full screen while open; closing closes the ship window', async () => {
        const { p, shown } = await panel();
        expect(document.body.classList.contains('se-variant-mode')).toBe(true);
        p.close();
        expect(document.body.classList.contains('se-variant-mode')).toBe(false);
        expect(shown[shown.length - 1]).toBe('closed');
    });

    it('the ship window follows the draft: rechecked after a change, the last good ship kept on a problem', async () => {
        const { root, shown, log } = await panel();
        expect(shown.length).toBe(1); //the class as opened
        const health = field(root, 12, 1);
        health.value = '20';
        health.dispatchEvent(new Event('change', { bubbles: true }));
        await settle();
        expect(shown.length).toBe(2);
        expect(shown[1].definition).toEqual({ base: 'Gkarith', change: { 12: { args: [4, 20, 0, 6, 2] } } });
        click(root, 'Remove', '.se-variant-system[data-id="9"]');
        await settle();
        expect(shown.length).toBe(2); //a problem: no new ship
        expect([...root.querySelectorAll('.se-variant-error')].map((e) => e.textContent)).toEqual(['remove 9: a problem']);
        const checks = log.filter((l) => l.action === 'check').length;
        click(root, 'Restore', '.se-variant-system[data-id="9"]');
        await settle();
        expect(shown.length).toBe(3);
        click(root, 'Check'); //nothing changed: checked again on request only
        await settle();
        expect(log.filter((l) => l.action === 'check').length).toBe(checks + 2);
        expect(root.querySelector('.se-variant-status')!.textContent).toBe('No problems found.');
    });

    it('each row starts with its system\'s icon, from the ship the server built (added systems too)', async () => {
        const { root, p } = await panel();
        const icon = (id: number) => (root.querySelector(`.se-variant-system[data-id="${id}"] .se-variant-icon`) as HTMLElement).style.backgroundImage;
        expect(icon(7)).toBe('url("./img/systemicons/lightPulse.png")');
        expect(icon(9)).toBe('url("./img/systemicons/thruster1.png")');
        expect(icon(12)).toBe(''); //not in the built ship: none
        root.querySelector<HTMLSelectElement>('.se-variant-add-location')!.value = '1';
        click(root, 'Add…', '.se-variant-add');
        await flush();
        root.querySelector<HTMLInputElement>('.se-variant-classes input')!.value = 'LightPulse';
        click(root, 'OK', '.se-variant-classes');
        await settle();
        expect(p.draft()!.definition().add?.[0]?.id).toBe(500);
        expect(icon(500)).toBe('url("./img/systemicons/heavyLaser.png")');
    });

    it('a system clicked in the ship window: its row marked', async () => {
        const { root, p } = await panel();
        p.selectSystem(12);
        expect(root.querySelector('.se-variant-system[data-id="12"]')!.classList.contains('is-picked')).toBe(true);
        p.selectSystem(9);
        expect([...root.querySelectorAll<HTMLElement>('.is-picked')].map((n) => n.dataset.id)).toEqual(['9']);
        p.close();
    });

    it('the hit chart: a row renamed, one dropped, one added - written to the definition', async () => {
        const { root, p } = await panel();
        const front = () => root.querySelector<HTMLElement>('.se-variant-chart-location[data-location="1"]')!;
        const names = () => [...front().querySelectorAll<HTMLInputElement>('.se-variant-chart-name')].map((i) => i.value);
        expect(names()).toEqual(['Thruster', 'Light Pulse Cannon', 'Structure', 'Primary']);
        expect([...front().querySelectorAll('datalist option')].map((o) => (o as HTMLOptionElement).value))
            .toEqual(['Structure', 'Primary', 'Light Pulse Cannon', 'Thruster']);
        const name = front().querySelectorAll<HTMLInputElement>('.se-variant-chart-name')[1]!;
        name.value = 'Thruster';
        name.dispatchEvent(new Event('change'));
        expect(p.draft()!.definition().ship!.hitChart).toEqual({ ...normalizeChart(gkarith().ship.hitChart), 1: { 6: 'Thruster', 10: 'Thruster', 18: 'Structure', 20: 'Primary' } });
        click(root, '×', '.se-variant-chart-location[data-location="1"] .se-variant-chart-row:nth-of-type(1)');
        expect(Object.keys(p.draft()!.chart()['1']!)).toEqual(['10', '18', '20']);
        click(root, '+ row', '.se-variant-chart-location[data-location="2"]');
        expect(p.draft()!.chart()['2']).toEqual({ 10: 'Thruster', 19: 'Structure', 20: 'Structure' });
        click(root, "Use the class's hit chart");
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith' });
    });

    it('removing a system the chart names: a warning under the chart', async () => {
        const { root } = await panel();
        expect(root.querySelector('.se-variant-warning')).toBeNull();
        click(root, 'Remove', '.se-variant-system[data-id="7"]');
        expect(root.querySelector('.se-variant-warning')!.textContent).toBe('Names no system there: Front: Light Pulse Cannon');
    });
});

describe('VariantDraft: the hit chart', () => {
    it("the class's chart until set; set back to it, nothing written", () => {
        const d = new VariantDraft(gkarith());
        expect(d.chart()['1']).toEqual({ 6: 'Thruster', 10: 'Light Pulse Cannon', 18: 'Structure', 20: 'Primary' });
        const edited = { ...d.chart(), 2: { 20: 'Structure' } };
        d.setChart(edited);
        expect(d.definition().ship!.hitChart).toEqual(edited);
        d.setChart(normalizeChart(gkarith().ship.hitChart));
        expect(d.definition()).toEqual({ base: 'Gkarith' });
    });

    it('chartNames: the systems at a location in the draft, by their names', () => {
        const d = new VariantDraft(gkarith());
        d.remove(9);
        d.replace(7, 'MediumPulse', [3, 6, 3, 270, 90]);
        d.add('LightPulse', [2, 4, 2, 0, 90], 1);
        d.replace(12, 'Thruster', [4, 16, 0, 6, 2], 1); //moved to the front
        expect(d.chartNames(1, NAMES as Any)).toEqual(['Structure', 'Primary', 'Medium Pulse Cannon', 'Thruster', 'Light Pulse Cannon']);
        expect(d.chartNames(2, NAMES as Any)).toEqual(['Structure', 'Primary']);
        expect(d.chartNames(0)).toEqual(['Structure', 'Ramming Attack']);
    });

    it("chartWarnings: entries naming nothing there; loc:name and TAG: entries are the server's to judge", () => {
        const d = new VariantDraft(gkarith());
        d.remove(12);
        expect(d.chartWarnings()).toEqual(['2: Thruster']); //C&C (location 0) names nothing in the class either: let be
        d.setChart({ ...d.chart(), 2: { 10: '1:Thruster', 20: 'TAG:Weapon' } });
        expect(d.chartWarnings()).toEqual([]);
        d.setChart({ ...d.chart(), 2: { 20: 'Warp Core' } }); //a new name nothing has, here or in the class: warned
        expect(d.chartWarnings()).toEqual(['2: Warp Core']);
    });
});


describe('fitShipWindow: the docked ship window beside the form', () => {
    it('its own zoom when there is room; the column as wide as the zoomed window', () => {
        expect(fitShipWindow(484, 1.75, 2560)).toEqual({ scale: 1.75, column: Math.ceil(484 * 1.75) + 24 });
        expect(fitShipWindow(484, 1, 1920)).toEqual({ scale: 1, column: 508 });
    });
    it('shrunk to leave the form its room on a narrower page, never below the floor', () => {
        const fit = fitShipWindow(484, 1.75, 1400);
        expect(fit.scale).toBeCloseTo((1400 - VARIANT_FORM_ROOM) / 484);
        expect(fit.column - 24 + VARIANT_FORM_ROOM).toBeLessThanOrEqual(1401);
        expect(fitShipWindow(484, 1.75, 700).scale).toBe(MIN_SHIP_WINDOW_SCALE);
        expect(fitShipWindow(484, 0.5, 700).scale).toBe(0.5); //never zoomed above its own
    });
});
