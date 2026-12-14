/**
 * Ship editor, ship variants (SHIP_VARIANTS_PLAN.md step 5b): the draft (editor/variantModel.ts) makes the
 * definition the server takes (ShipVariant), minimal - nothing written for what is back to the class's own -
 * and the panel (editor/variantPanel.ts) turns what the player does into requests to shipVariantEdit.php.
 * The server side is tests/server/shipVariants.php and shipVariantStore.php.
 */
import { describe, expect, it } from 'vitest';
import { VariantDraft, bandsOf, chartOptions, dropBand, entryResolves, formatArg, normalizeChart, parseArg, rowsOf, setBandEnd, splitBand, startArgs, type ChartTargets, type DescribedShip } from '../../source/public/client-ts/editor/variantModel';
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
        chartTargets: targetsFor({ base: 'Gkarith' }),
    };
}

/** What the fixture's hit chart can name, as ShipVariant::chartTargets gives it for a draft of it. */
function targetsFor(def: Any): ChartTargets {
    const systems: [number, string, number][] = [[7, 'Light Pulse Cannon', 1], [9, 'Thruster', 1], [12, 'Thruster', 2], [23, 'Structure', 1], [27, 'Ramming Attack', 0]];
    const sections: Record<string, string[]> = { 0: [], 1: [], 2: [] };
    for (const [id, name, loc] of systems) if (!def.remove?.includes(id)) sections[loc]!.push(name);
    for (const a of def.add ?? []) sections[a.location]!.push(NAMES[a.class as keyof typeof NAMES]?.[0] ?? a.class);
    for (const loc of Object.keys(sections)) sections[loc] = [...new Set(sections[loc])];
    return { sections, tags: ['OUTER STRUCTURE'] };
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
                return { status: 200, body: { errors: bad ? ['remove 9: a problem'] : [], blueprint: bad ? null : { phpclass: def.base, shipClass: (body as Any).name, definition: def, systems }, chartTargets: bad ? null : targetsFor(def) } };
            }
            if (action === 'create') return { status: 200, body: { variant: 77, version: 1 } };
            if (action === 'save') return { status: 200, body: { version: 2 } };
            if (action === 'delete') return (body as Any).variant === 6 ? { status: 422, body: { error: 'The variant has problems.', errors: ['only its owner may delete a ship variant'] } }
                : { status: 200, body: { deleted: (body as Any).variant } };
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

    it('↺ on a field that differs from the base class: shown only then, and putting the class value back', async () => {
        const { root, p } = await panel();
        const revert = (label: Element) => label.querySelector<HTMLButtonElement>('.se-variant-revert')!;
        const defence = root.querySelector<HTMLInputElement>('input[data-value="forwardDefense"]')!;
        const defenceLabel = defence.closest('label')!;
        expect(revert(defenceLabel).hidden).toBe(true);
        defence.value = '14';
        defence.dispatchEvent(new Event('change', { bubbles: true }));
        expect(revert(defenceLabel).hidden).toBe(false);
        expect(defenceLabel.classList.contains('is-changed')).toBe(true);
        revert(defenceLabel).click();
        expect(defence.value).toBe('15');
        expect(revert(defenceLabel).hidden).toBe(true);
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith' });

        const health = field(root, 9, 1);
        const healthLabel = health.closest('label')!;
        expect(revert(healthLabel).hidden).toBe(true);
        health.value = '12';
        health.dispatchEvent(new Event('change', { bubbles: true }));
        expect(revert(healthLabel).hidden).toBe(false);
        expect(revert(field(root, 9, 0).closest('label')!).hidden).toBe(true); //only the field that differs
        revert(healthLabel).click();
        expect(health.value).toBe('10');
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith' });
    });

    it('Delete variant: only on a saved variant, asks first; Cancel deletes nothing, Delete removes it from the list', async () => {
        const mine = [{ id: 5, name: 'Old refit', base: 'Gkarith', problems: [], latestVersionId: 40, versions: 3, definition: { base: 'Gkarith', remove: [12] } }];
        const { root, p, log } = await panel(mine);
        expect(root.querySelector('.se-variant-delete')).toBeNull(); //a new variant: nothing to delete
        root.querySelector<HTMLButtonElement>('.se-variant-item[data-variant="5"]')!.click();
        click(root, 'Delete variant');
        expect(root.querySelector('.se-variant-delete')!.textContent).toContain('Delete "Old refit"?');
        expect(log.some((l) => l.action === 'delete')).toBe(false);
        click(root, 'Cancel', '.se-variant-delete');
        expect(log.some((l) => l.action === 'delete')).toBe(false);
        expect(root.querySelector('.se-variant-delete')!.textContent).toBe('Delete variant');
        click(root, 'Delete variant');
        click(root, 'Delete', '.se-variant-delete');
        await settle();
        expect(log.filter((l) => l.action === 'delete').map((l) => l.body)).toEqual([{ variant: 5 }]);
        expect(root.querySelector('.se-variant-item[data-variant="5"]')).toBeNull();
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith' }); //the class again, as a new variant
        expect(root.querySelector('.se-variant-status')!.textContent).toContain('Deleted "Old refit"');
    });

    it('Delete variant refused: the reason shown, the variant kept', async () => {
        const mine = [{ id: 6, name: 'Shared', base: 'Gkarith', problems: [], latestVersionId: 41, versions: 1, definition: { base: 'Gkarith' } }];
        const { root } = await panel(mine);
        root.querySelector<HTMLButtonElement>('.se-variant-item[data-variant="6"]')!.click();
        await settle(); //the check that picking starts has answered
        click(root, 'Delete variant');
        click(root, 'Delete', '.se-variant-delete');
        await settle();
        expect(root.querySelector('.se-variant-status')!.textContent).toContain('only its owner');
        expect(root.querySelector('.se-variant-item[data-variant="6"]')).not.toBeNull();
    });

    it('Reset to saved: a saved variant back to its last version; a new one back to the class, its name kept', async () => {
        const mine = [{ id: 5, name: 'Old refit', base: 'Gkarith', problems: [], latestVersionId: 40, versions: 3, definition: { base: 'Gkarith', remove: [12] } }];
        const { root, p } = await panel(mine);
        root.querySelector<HTMLButtonElement>('.se-variant-item[data-variant="5"]')!.click();
        const health = field(root, 9, 1);
        health.value = '12';
        health.dispatchEvent(new Event('change', { bubbles: true }));
        click(root, 'Restore', '.se-variant-system[data-id="12"]');
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith', change: { 9: { args: [4, 12, 0, 4, 1] } } });
        click(root, 'Reset to saved');
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith', remove: [12] });
        expect(field(root, 9, 1).value).toBe('10');

        click(root, 'New variant of this ship');
        const nameInput = root.querySelector<HTMLInputElement>('.se-variant-name')!;
        nameInput.value = 'Fresh';
        nameInput.dispatchEvent(new Event('input'));
        const f = field(root, 9, 1);
        f.value = '13';
        f.dispatchEvent(new Event('change', { bubbles: true }));
        click(root, 'Reset to the class');
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith' });
        expect(root.querySelector<HTMLInputElement>('.se-variant-name')!.value).toBe('Fresh');
    });

    it('a system clicked in the ship window: its row marked', async () => {
        const { root, p } = await panel();
        p.selectSystem(12);
        expect(root.querySelector('.se-variant-system[data-id="12"]')!.classList.contains('is-picked')).toBe(true);
        p.selectSystem(9);
        expect([...root.querySelectorAll<HTMLElement>('.is-picked')].map((n) => n.dataset.id)).toEqual(['9']);
        p.close();
    });

    it('the hit chart as bands: rename, move a top roll (never over a neighbour), split, drop, reset', async () => {
        const { root, p } = await panel();
        const front = () => root.querySelector<HTMLElement>('.se-variant-chart-location[data-location="1"]')!;
        const rowsOfFront = () => [...front().querySelectorAll<HTMLElement>('.se-variant-chart-row')];
        const names = () => rowsOfFront().map((r) => r.querySelector<HTMLSelectElement>('.se-variant-chart-name')!.value);
        expect(names()).toEqual(['Thruster', 'Light Pulse Cannon', 'Structure', 'Primary']);
        expect(rowsOfFront().map((r) => r.querySelector('.se-variant-roll-from')!.textContent)).toEqual(['1–', '7–', '11–', '19–']);
        const groups = [...rowsOfFront()[0]!.querySelectorAll('optgroup')].map((g) => [g.label, [...g.querySelectorAll('option')].map((o) => o.value)]);
        expect(groups[0]).toEqual(['In this section', ['Structure', 'Primary', 'Light Pulse Cannon', 'Thruster']]);
        expect(groups[1]![1]).toEqual(['0:Ramming Attack', '2:Thruster']);
        expect(groups[2]![1]).toContain('TAG:OUTER STRUCTURE');
        const pick = (row: number, value: string) => { const sel = rowsOfFront()[row]!.querySelector<HTMLSelectElement>('select')!; sel.value = value; sel.dispatchEvent(new Event('change')); };
        const end = (row: number, value: number) => { const inp = rowsOfFront()[row]!.querySelector<HTMLInputElement>('.se-variant-roll')!; inp.value = String(value); inp.dispatchEvent(new Event('change')); };
        pick(1, '2:Thruster');
        expect(p.draft()!.chart()['1']).toEqual({ 6: 'Thruster', 10: '2:Thruster', 18: 'Structure', 20: 'Primary' });
        end(0, 15); //past the next band's rolls: stops one short of its top
        expect(p.draft()!.chart()['1']).toEqual({ 9: 'Thruster', 10: '2:Thruster', 18: 'Structure', 20: 'Primary' });
        expect(rowsOfFront()[3]!.querySelector<HTMLInputElement>('.se-variant-roll')!.disabled).toBe(true); //the last band ends at 20
        click(root, 'Split', '.se-variant-chart-location[data-location="1"] .se-variant-chart-row[data-band="2"]');
        expect(p.draft()!.chart()['1']).toEqual({ 9: 'Thruster', 10: '2:Thruster', 14: 'Structure', 18: 'Structure', 20: 'Primary' });
        expect(rowsOfFront()[1]!.querySelector<HTMLButtonElement>('.se-variant-chart-split')!.disabled).toBe(true); //one roll
        click(root, '×', '.se-variant-chart-location[data-location="1"] .se-variant-chart-row[data-band="0"]');
        expect(p.draft()!.chart()['1']).toEqual({ 10: '2:Thruster', 14: 'Structure', 18: 'Structure', 20: 'Primary' });
        expect(rowsOfFront()[0]!.classList.contains('is-changed')).toBe(true);
        expect(rowsOfFront()[3]!.classList.contains('is-changed')).toBe(false); //19-20 Primary, as in the class
        click(root, '↺', '.se-variant-chart-location[data-location="1"] h4');
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith' });
        expect(front().querySelector('.se-variant-chart-reset')).toBeNull();
        pick(0, 'TAG:OUTER STRUCTURE');
        click(root, "Use the class's hit chart");
        expect(p.draft()!.definition()).toEqual({ base: 'Gkarith' });
    });

    it('removing a system the chart names: once checked, its band marked and a warning under the chart', async () => {
        const { root } = await panel();
        expect(root.querySelector('.se-variant-warning')).toBeNull();
        click(root, 'Remove', '.se-variant-system[data-id="7"]');
        await settle();
        expect(root.querySelector('.se-variant-warning')!.textContent).toBe('Finds no system: Front: Light Pulse Cannon');
        const band = root.querySelector('.se-variant-chart-location[data-location="1"] .se-variant-chart-row[data-band="1"]')!;
        expect(band.classList.contains('is-broken')).toBe(true);
        expect(band.querySelector<HTMLSelectElement>('select')!.value).toBe('Light Pulse Cannon'); //kept, marked
        expect(band.querySelector('option')!.textContent).toBe('Light Pulse Cannon (finds nothing)');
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

    it('chartWarnings: entries finding nothing, loc:name and TAG: too; broken in the class already: let be', () => {
        const d = new VariantDraft(gkarith());
        d.remove(12);
        const t = targetsFor(d.definition());
        expect(d.chartWarnings(t)).toEqual(['2: Thruster']); //C&C (location 0) finds nothing in the class either: let be
        d.setChart({ ...d.chart(), 2: { 10: '1:Thruster', 20: 'TAG:Outer Structure' } });
        expect(d.chartWarnings(t)).toEqual([]);
        d.setChart({ ...d.chart(), 2: { 5: '0:Thruster', 10: 'TAG:Warp Core', 20: 'Warp Core' } });
        expect(d.chartWarnings(t)).toEqual(['2: 0:Thruster', '2: TAG:Warp Core', '2: Warp Core']);
    });

    it('resetChartLocation: one location back to the class', () => {
        const d = new VariantDraft(gkarith());
        d.setChartLocation('1', { 20: 'Structure' });
        d.setChartLocation('2', { 20: 'Structure' });
        d.resetChartLocation('1');
        expect(d.definition().ship!.hitChart).toEqual({ ...normalizeChart(gkarith().ship.hitChart), 2: { 20: 'Structure' } });
    });
});

describe('the hit chart model: bands and what an entry finds', () => {
    const rows = { 6: 'Thruster', 10: 'Light Pulse Cannon', 18: 'Structure', 20: 'Primary' };
    it('bands from rows and back', () => {
        expect(bandsOf(rows)).toEqual([{ from: 1, to: 6, name: 'Thruster' }, { from: 7, to: 10, name: 'Light Pulse Cannon' }, { from: 11, to: 18, name: 'Structure' }, { from: 19, to: 20, name: 'Primary' }]);
        expect(rowsOf(bandsOf(rows))).toEqual(rows);
    });
    it('setBandEnd moves one boundary, each neighbour keeping a roll; the last band stays at 20', () => {
        const b = bandsOf(rows);
        expect(rowsOf(setBandEnd(b, 0, 8))).toEqual({ 8: 'Thruster', 10: 'Light Pulse Cannon', 18: 'Structure', 20: 'Primary' });
        expect(rowsOf(setBandEnd(b, 0, 30))).toEqual({ 9: 'Thruster', 10: 'Light Pulse Cannon', 18: 'Structure', 20: 'Primary' });
        expect(rowsOf(setBandEnd(b, 1, 2))).toEqual({ 6: 'Thruster', 7: 'Light Pulse Cannon', 18: 'Structure', 20: 'Primary' });
        expect(rowsOf(setBandEnd(b, 3, 15))).toEqual(rows);
        expect(rowsOf(setBandEnd(b, 0, NaN))).toEqual(rows);
    });
    it('splitBand halves a band; dropBand gives its rolls to the band above (below, for the last)', () => {
        const b = bandsOf(rows);
        expect(rowsOf(splitBand(b, 2))).toEqual({ 6: 'Thruster', 10: 'Light Pulse Cannon', 14: 'Structure', 18: 'Structure', 20: 'Primary' });
        expect(splitBand(bandsOf({ 5: 'A', 6: 'B', 20: 'C' }), 1)).toEqual(bandsOf({ 5: 'A', 6: 'B', 20: 'C' }));
        expect(rowsOf(dropBand(b, 1))).toEqual({ 6: 'Thruster', 18: 'Structure', 20: 'Primary' });
        expect(rowsOf(dropBand(b, 3))).toEqual({ 6: 'Thruster', 10: 'Light Pulse Cannon', 20: 'Structure' });
        expect(dropBand(bandsOf({ 20: 'A' }), 0)).toEqual(bandsOf({ 20: 'A' }));
    });
    it('entryResolves: a name there, n:name in section n, TAG: a tag or any name; Structure and Primary', () => {
        const t = targetsFor({ base: 'Gkarith' });
        expect(entryResolves(1, 'thruster', t)).toBe(true);
        expect(entryResolves(2, 'Light Pulse Cannon', t)).toBe(false);
        expect(entryResolves(2, '1:Light Pulse Cannon', t)).toBe(true);
        expect(entryResolves(2, '0:Light Pulse Cannon', t)).toBe(false);
        expect(entryResolves(2, '1:Structure', t)).toBe(true);
        expect(entryResolves(1, 'TAG:outer structure', t)).toBe(true);
        expect(entryResolves(1, 'TAG:Ramming Attack', t)).toBe(true);
        expect(entryResolves(1, 'TAG:Warp Core', t)).toBe(false);
        expect(entryResolves(1, 'Primary', t)).toBe(true);
        expect(entryResolves(0, 'Primary', t)).toBe(false);
        expect(entryResolves(1, 'a:b:c', t)).toBe(false);
    });
    it('chartOptions: this section, the others as n:name, every tag and name as TAG:', () => {
        const o = chartOptions(2, targetsFor({ base: 'Gkarith' }), (l) => ['Primary', 'Front', 'Aft'][l]!);
        expect(o.here).toEqual(['Structure', 'Primary', 'Thruster']);
        expect(o.elsewhere).toEqual([{ value: '0:Ramming Attack', label: 'Ramming Attack (in Primary)' },
            { value: '1:Light Pulse Cannon', label: 'Light Pulse Cannon (in Front)' }, { value: '1:Thruster', label: 'Thruster (in Front)' },
            { value: '1:Structure', label: 'Structure (in Front)' }]);
        expect(o.tags).toEqual(['TAG:OUTER STRUCTURE', 'TAG:Ramming Attack', 'TAG:Light Pulse Cannon', 'TAG:Thruster']);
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
