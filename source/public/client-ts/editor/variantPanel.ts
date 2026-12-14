// Ship editor: the Ship variant panel (#seVariant, SHIP_VARIANTS_PLAN.md step 5b). For a player allowed to
// make ship variants (window.editorCanMakeVariants): the shown class's systems with their constructor
// arguments, to remove, change, replace (another class under the same id) or add systems, and its ship
// values; Check asks the server for every problem; Save makes a new variant or a new version of the one
// picked. The hit chart: each location's rows (highest roll, system name), names offered from the systems
// there. A variant the server finds broken against today's classes is marked in the list, and picking it
// shows its problems. The draft and the definition it makes are variantModel.ts; the server's side is
// shipVariantEdit.php (ShipVariantStore::editorRequest).
//
// The panel fills the screen (body.se-variant-mode hides the 3D view and the other panels): the player's
// variants on the left (any of them opens with its base class), the form in the middle, and the right
// kept free for the ship window (shipWindow), which shows the draft as the server builds it - rechecked
// a moment after each change. A system clicked in the ship window is picked in the form (selectSystem).
import {
    SHIP_VALUE_KINDS, VariantDraft, bandsOf, chartOptions, dropBand, entryResolves, formatArg, normalizeChart, parseArg, renameBand,
    rowsOf, setBandEnd, splitBand, startArgs,
    type Band, type ChartTargets, type DescribedShip, type DescribedSystem, type VariantDefinition, type VariantParam,
} from './variantModel';

/** A request to shipVariantEdit.php: the HTTP status and the JSON reply. */
export type VariantRequest = (action: string, body?: Record<string, unknown>) => Promise<{ status: number; body: Record<string, unknown> }>;

/** The real one: POST JSON to shipVariantEdit.php. */
export const postVariantRequest: VariantRequest = async (action, body = {}) => {
    const response = await fetch('shipVariantEdit.php', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ ...body, action }),
    });
    let reply: Record<string, unknown> = {};
    try { reply = await response.json() as Record<string, unknown>; } catch { reply = { error: 'The server sent no answer.' }; }
    return { status: response.status, body: reply };
};

/** One of the player's variants, as "mine" lists it. */
export interface MyVariant { id: number; name: string; base: string; problems: string[]; latestVersionId: number | null; versions: number; definition: VariantDefinition | null }

const SHOWS_LAST = 'The ship window shows the last version without problems.';

/** Hull locations by number, as the game names them. */
const LOCATION_NAMES: Readonly<Record<number, string>> = { 0: 'Primary', 1: 'Front', 2: 'Aft', 3: 'Left', 4: 'Right', 31: 'Front left', 32: 'Front right', 41: 'Aft left', 42: 'Aft right' };
export const locationName = (loc: number) => LOCATION_NAMES[loc] ?? `Location ${loc}`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text?: string): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function button(text: string, onClick: () => void, className = 'se-small'): HTMLButtonElement {
    const b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
}

/** Fields for a constructor's arguments, one per parameter (its name as the label); onChange gets them all. */
/** A field's ↺ (the ship editor's use-default button, .se-mw-default): shown while the field differs from the base
 *  class's value, and putting that value back. `differs` is asked again after each change of the field. */
export function revertButton(label: HTMLElement, input: HTMLInputElement, differs: () => boolean, revert: () => void): () => void {
    const back = button('↺', () => { revert(); update(); }, 'se-mw-default se-variant-revert');
    back.title = "Back to the base class's value";
    label.append(back);
    const update = () => {
        const changed = differs();
        back.hidden = !changed;
        label.classList.toggle('is-changed', changed);
    };
    input.addEventListener('change', update);
    update();
    return update;
}

/** `base`: the base class's arguments, for a ↺ on each field that differs from them (left out: no ↺). */
export function argFields(params: readonly VariantParam[], args: readonly unknown[], onChange: (args: unknown[]) => void, disabled = false, base?: readonly unknown[]): HTMLElement {
    const box = el('div', 'se-variant-args');
    const inputs: HTMLInputElement[] = [];
    const count = Math.max(params.length, args.length, base?.length ?? 0);
    for (let i = 0; i < count; i++) {
        const label = el('label', 'se-variant-arg');
        label.append(el('span', '', params[i]?.name ?? `#${i + 1}`));
        const input = el('input');
        input.value = formatArg(args[i]);
        input.disabled = disabled;
        if (params[i] && 'default' in params[i]!) input.placeholder = formatArg(params[i]!.default);
        input.dataset.arg = String(i);
        input.addEventListener('change', () => {
            //trailing empty optional fields are left out: the constructor's defaults apply
            const values = inputs.map((x) => parseArg(x.value));
            let n = values.length;
            while (n > 0 && inputs[n - 1]!.value.trim() === '' && params[n - 1] && 'default' in params[n - 1]!) n--;
            onChange(values.slice(0, n));
        });
        inputs.push(input);
        label.append(input);
        if (base && !disabled) {
            revertButton(label, input, () => formatArg(parseArg(input.value)) !== formatArg(base[i]), () => {
                input.value = formatArg(base[i]);
                input.dispatchEvent(new Event('change', { bubbles: true }));
            });
        }
        box.append(label);
    }
    return box;
}

/** Room the variant editor keeps beside the ship window: its list column, the form at its narrowest, the gaps
 *  and the page's padding (shipEditor.css .se-variant-columns). */
export const VARIANT_FORM_ROOM = 220 + 360 + 2 * 16 + 2 * 16 + 24;
/** The smallest zoom the ship window is shrunk to; below it the window covers the form instead. */
export const MIN_SHIP_WINDOW_SCALE = 0.6;

/** The docked ship window's zoom and the right column it needs: the window's own zoom (its UI scale), shrunk
 *  only as far as it takes to leave the form its room in a `viewport`-wide page. */
export function fitShipWindow(width: number, ownScale: number, viewport: number): { scale: number; column: number } {
    const fits = (viewport - VARIANT_FORM_ROOM) / width;
    const scale = Math.max(Math.min(ownScale, fits), Math.min(ownScale, MIN_SHIP_WINDOW_SCALE));
    return { scale, column: Math.ceil(width * scale) + 24 };
}

/** A system's icon as the ship window draws it (SystemIcon.tsx getBackgroundImage): its iconPath, else a thruster's
 *  by its direction, else its name. `system`: the system in a blueprint the server built. */
export function systemIconPath(system: { name?: unknown; iconPath?: unknown; direction?: unknown }): string | null {
    if (typeof system.iconPath === 'string' && system.iconPath) return `./img/systemicons/${system.iconPath}`;
    if (typeof system.name !== 'string' || !system.name) return null;
    if (system.name === 'thruster') return `./img/systemicons/thruster${String(system.direction)}.png`;
    return `./img/systemicons/${system.name}.png`;
}

/** Each system's icon, by id, in a blueprint the server built. */
export function blueprintIcons(blueprint: Record<string, unknown>): Map<number, string> {
    const out = new Map<number, string>();
    const systems = blueprint.systems;
    if (!systems || typeof systems !== 'object') return out;
    for (const system of Object.values(systems as Record<string, Record<string, unknown>>)) {
        const path = system && typeof system === 'object' ? systemIconPath(system) : null;
        if (path !== null && typeof system.id === 'number') out.set(system.id, path);
    }
    return out;
}

/** Where the draft's ship is shown: the ship window, given the ship the server built (a lobby blueprint). */
export interface VariantShipWindow {
    show(blueprint: Record<string, unknown>): void;
    close(): void;
}

export interface VariantPanelOptions {
    root: HTMLElement;
    request?: VariantRequest;
    shipWindow?: VariantShipWindow;
    /** How long after a change the draft is rechecked and its ship shown again (ms). */
    recheckDelay?: number;
}

/** The panel's controller: setShip follows the editor's shown class; open/close show the panel. */
export function editVariant({ root, request = postVariantRequest, shipWindow, recheckDelay = 400 }: VariantPanelOptions) {
    let phpclass: string | null = null;
    let described: DescribedShip | null = null;
    let draft: VariantDraft | null = null;
    let mine: MyVariant[] | null = null;
    let classes: Record<string, VariantParam[]> | null = null;
    /** What the hit chart can name: the class's (describe), then the last ship the server built from the draft. */
    let targets: ChartTargets = { sections: {}, tags: [] };
    let picked: MyVariant | null = null; //null: a new variant
    let name = '';
    let note = '';
    let messages: { text: string; error: boolean }[] = [];
    let loadToken = 0;

    const say = (text: string, error = false) => { messages = [{ text, error }]; renderStatus(); };
    const body = el('div', 'se-variant-body');
    const status = el('div', 'se-save-status se-variant-status');
    const list = el('nav', 'se-variant-list');
    const main = el('div', 'se-variant-main');
    const shipArea = el('div', 'se-variant-ship', 'The ship window shows the variant here.');
    main.append(body, status);
    const columns = el('div', 'se-variant-columns');
    columns.append(list, main, shipArea);
    root.append(columns);

    // ── the draft rechecked a moment after each change (any field changed, any button), its ship shown
    let recheckTimer: ReturnType<typeof setTimeout> | null = null;
    let lastChecked = '';
    const scheduleRecheck = () => {
        if (recheckTimer) clearTimeout(recheckTimer);
        recheckTimer = setTimeout(() => { recheckTimer = null; void recheck(); }, recheckDelay);
    };
    root.addEventListener('change', scheduleRecheck);
    root.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('button')) scheduleRecheck(); });

    /** The icons of the last ship the server built from the draft, by system id; shown at the front of each row. */
    let icons = new Map<number, string>();
    function iconFor(id: number): HTMLElement {
        const icon = el('span', 'se-variant-icon');
        icon.dataset.icon = String(id);
        setIcon(icon);
        return icon;
    }
    function setIcon(icon: HTMLElement): void {
        const path = icons.get(Number(icon.dataset.icon));
        const smart = path && window.AssetManager?.getSmartImagePath ? window.AssetManager.getSmartImagePath(path) : path;
        icon.style.backgroundImage = smart ? `url("${smart}")` : '';
    }
    function showIcons(): void {
        for (const icon of root.querySelectorAll<HTMLElement>('.se-variant-icon')) setIcon(icon);
    }

    /** Checks the draft if it changed since the last check: its problems shown, its ship in the window. */
    async function recheck(): Promise<void> {
        if (!draft || root.hidden) return;
        const key = JSON.stringify([draft.definition(), name]);
        if (key === lastChecked) return;
        lastChecked = key;
        const r = await request('check', { definition: draft.definition(), name: name || described?.ship.shipClass });
        if (key !== lastChecked) return; //a later change is being checked
        const errors = (r.body.errors as string[] | undefined) ?? [];
        if (r.status !== 200) return;
        if (errors.length) {
            messages = [...errors.map((text) => ({ text, error: true })), { text: SHOWS_LAST, error: false }];
        } else {
            messages = messages.filter((m) => !m.error && m.text !== SHOWS_LAST); //a "Saved." stays
            if (r.body.chartTargets && JSON.stringify(r.body.chartTargets) !== JSON.stringify(targets)) {
                targets = r.body.chartTargets as ChartTargets;
                renderChart();
            }
            if (r.body.blueprint) {
                icons = blueprintIcons(r.body.blueprint as Record<string, unknown>);
                showIcons();
                shipWindow?.show(r.body.blueprint as Record<string, unknown>);
            }
        }
        renderStatus();
    }

    /** The player's variants, every class: one opens with its base class. */
    function renderList() {
        list.textContent = '';
        list.append(el('h3', 'se-variant-title', 'My variants'));
        if (phpclass) list.append(button('New variant of this ship', () => { if (described && picked) pick(null); }, 'se-small se-variant-new'));
        if (!mine?.length) { list.append(el('p', 'se-help', mine ? 'None yet.' : 'Loading…')); return; }
        for (const v of [...mine].sort((a, b) => a.name.localeCompare(b.name))) {
            const item = button('', () => openVariant(v), 'se-variant-item');
            item.dataset.variant = String(v.id);
            item.classList.toggle('is-current', picked?.id === v.id);
            item.classList.toggle('is-broken', v.problems.length > 0);
            item.append(el('strong', '', v.name), el('span', 'se-help', ` ${v.base} · v${v.versions}${v.problems.length ? ' · broken' : ''}`));
            list.append(item);
        }
    }

    /** One of the player's variants, with its base class (another class than the one shown: described first). */
    function openVariant(v: MyVariant) {
        if (described && described.base === v.base) { pick(v); return; }
        phpclass = v.base;
        void load(v);
    }

    function renderStatus() {
        status.textContent = '';
        for (const m of messages) status.append(el('div', m.error ? 'se-variant-error' : '', m.text));
    }

    async function load(then: MyVariant | null = null) {
        const token = ++loadToken;
        body.textContent = '';
        if (!mine) {
            renderList();
            const m = await request('mine');
            if (token !== loadToken) return;
            mine = m.status === 200 ? (m.body.variants as MyVariant[]) : [];
        }
        renderList();
        if (!phpclass) { body.append(el('p', 'se-help', 'Pick one of your variants, or a ship in the editor to make a variant of it.')); return; }
        body.append(el('p', 'se-help', 'Loading…'));
        const d = await request('describe', { phpclass });
        if (token !== loadToken) return;
        if (d.status !== 200) { body.textContent = ''; say(String(d.body.error ?? 'The class could not be described.'), true); return; }
        described = d.body as unknown as DescribedShip;
        pick(then);
    }

    function pick(variant: MyVariant | null) {
        if (!described) return;
        picked = variant;
        name = variant ? variant.name : '';
        note = '';
        draft = new VariantDraft(described, variant?.definition ?? null);
        targets = described.chartTargets ?? { sections: {}, tags: [] };
        //a broken variant: what today's classes find wrong with it, to fix and save
        messages = variant?.problems.length ? variant.problems.map((text) => ({ text, error: true })) : [];
        render();
        renderList();
        lastChecked = '';
        scheduleRecheck();
    }

    async function ensureClasses() {
        if (classes) return classes;
        const r = await request('classes');
        classes = r.status === 200 ? (r.body.classes as Record<string, VariantParam[]>) : {};
        return classes;
    }

    function render() {
        body.textContent = '';
        renderStatus();
        if (!described || !draft) return;
        const d = draft;

        // what is being edited: a new variant of the class, or one of the player's (picked in the list)
        const head = el('div', 'se-variant-head');
        head.append(el('h2', 'se-variant-editing', picked
            ? `${picked.name} - version ${picked.versions + 1} of ${String(described.ship.shipClass)}`
            : `New variant of ${String(described.ship.shipClass)}`));
        const nameInput = el('input', 'se-variant-name');
        nameInput.placeholder = 'Variant name';
        nameInput.value = name;
        nameInput.disabled = picked !== null; //a variant keeps its name
        nameInput.addEventListener('input', () => { name = nameInput.value; });
        head.append(nameInput);
        body.append(head);

        // ship values
        const values = el('div', 'se-variant-values');
        for (const [key, kind] of Object.entries(SHIP_VALUE_KINDS)) {
            const label = el('label', 'se-variant-arg');
            label.append(el('span', '', key));
            const input = el('input');
            input.value = formatArg(d.value(key));
            input.dataset.value = key;
            if (kind !== 'string') input.type = 'number';
            input.addEventListener('change', () => d.setValue(key, kind === 'string' ? input.value : Number(input.value)));
            label.append(input);
            revertButton(label, input, () => d.value(key) !== described!.ship[key], () => {
                input.value = formatArg(described!.ship[key]);
                input.dispatchEvent(new Event('change', { bubbles: true }));
            });
            values.append(label);
        }
        body.append(el('h3', 'se-variant-title', 'Ship values'), values);

        // the class's systems, by location
        body.append(el('h3', 'se-variant-title', 'Systems'));
        for (const loc of described.locations) {
            const group = el('div', 'se-variant-location');
            group.append(el('h4', '', locationName(loc)));
            for (const s of described.systems.filter((x) => x.location === loc)) group.append(systemRow(s));
            for (const a of d.addedSystems().filter((x) => x.location === loc)) group.append(addedRow(a.id));
            body.append(group);
        }
        body.append(addRow());
        body.append(el('h3', 'se-variant-title', 'Hit chart'), chartBox);
        renderChart();

        const noteInput = el('input', 'se-variant-note');
        noteInput.placeholder = 'Note for this version (optional)';
        noteInput.value = note;
        noteInput.addEventListener('input', () => { note = noteInput.value; });
        body.append(noteInput, el('div', 'se-variant-buttons'));
        const reset = button(picked ? 'Reset to saved' : 'Reset to the class', () => resetToSaved());
        reset.title = picked ? 'Drop every change since the last saved version' : 'Drop every change: the base class again';
        body.lastElementChild!.append(button('Check', () => void check()), reset, button(picked ? 'Save version' : 'Save new variant', () => void save(), 'se-save'));
        if (picked) body.append(deleteBox(picked));
    }

    /** Delete variant, at the bottom: asks first, in place (Delete / Cancel). */
    function deleteBox(variant: MyVariant): HTMLElement {
        const box = el('div', 'se-variant-delete');
        const ask = () => {
            box.textContent = '';
            box.classList.add('is-asking');
            box.append(el('p', '', `Delete "${variant.name}"? It can no longer be edited or bought. Games that already have it keep their ships.`));
            box.append(button('Delete', () => void remove(variant), 'se-small se-variant-delete-yes'), button('Cancel', idle, 'se-small'));
        };
        const idle = () => {
            box.textContent = '';
            box.classList.remove('is-asking');
            box.append(button('Delete variant', ask, 'se-small se-variant-delete-ask'));
        };
        idle();
        return box;
    }

    async function remove(variant: MyVariant): Promise<void> {
        const r = await request('delete', { variant: variant.id });
        if (r.status !== 200) {
            messages = ((r.body.errors as string[] | undefined) ?? [String(r.body.error ?? 'Deleting failed.')]).map((text) => ({ text, error: true }));
            renderStatus();
            return;
        }
        mine = (mine ?? []).filter((v) => v.id !== variant.id);
        pick(null); //the class again, as a new variant
        say(`Deleted "${variant.name}".`);
    }

    const chartBox = el('div', 'se-variant-chart');

    /** Back to the saved version (a new variant: to the class), the name typed kept. */
    function resetToSaved(): void {
        const keepName = name;
        pick(picked);
        if (!picked) { name = keepName; render(); }
        say(picked ? 'Back to the saved version.' : 'Back to the base class.');
    }

    /** The hit chart: per location its rows (highest roll, name); any change rewrites the draft's chart. */
    /* The hit chart as bands of rolls per location (variantModel bandsOf): each band's top roll moves only as far as
       its neighbours keep a roll each, so no entry can overwrite another; Split halves a band, × gives its rolls to
       the band above. Names are picked from what the draft's ship has: this section's systems, another section's
       ("n:name"), or a tag ("TAG:name"). A band not in the class's chart is marked changed. */
    function renderChart() {
        chartBox.textContent = '';
        if (!draft) return;
        const d = draft;
        const classChart = normalizeChart(d.described.ship.hitChart);
        for (const [loc, rows] of Object.entries(d.chart())) {
            const bands = bandsOf(rows);
            const own = bandsOf(classChart[loc] ?? {});
            const write = (next: Band[]) => { d.setChartLocation(loc, rowsOf(next)); renderChart(); };
            const group = el('div', 'se-variant-chart-location');
            group.dataset.location = loc;
            const head = el('h4', '', locationName(Number(loc)));
            if (JSON.stringify(bands) !== JSON.stringify(own)) {
                const back = button('↺', () => { d.resetChartLocation(loc); renderChart(); }, 'se-mw-default se-variant-chart-reset');
                back.title = "This section back to the base class's hit chart";
                head.append(back);
            }
            group.append(head);
            const options = chartOptions(Number(loc), targets, locationName);
            bands.forEach((b, i) => {
                const row = el('div', 'se-variant-chart-row');
                row.dataset.band = String(i);
                row.classList.toggle('is-changed', !own.some((o) => o.from === b.from && o.to === b.to && o.name === b.name));
                row.classList.toggle('is-broken', !entryResolves(Number(loc), b.name, targets));
                row.append(el('span', 'se-variant-roll-from', b.to === b.from ? `${b.from}` : `${b.from}–`));
                if (b.to !== b.from || i < bands.length - 1) {
                    const end = el('input', 'se-variant-roll');
                    end.type = 'number';
                    end.min = String(b.from);
                    end.max = String(i < bands.length - 1 ? bands[i + 1]!.to - 1 : 20);
                    end.value = String(b.to);
                    end.title = 'The highest roll that hits this';
                    end.disabled = i === bands.length - 1; //the last band ends at 20
                    end.addEventListener('change', () => write(setBandEnd(bands, i, Number(end.value))));
                    row.append(end);
                }
                row.append(namePicker(b.name, options, (name) => write(renameBand(bands, i, name))));
                const split = button('Split', () => write(splitBand(bands, i)), 'se-small se-variant-chart-split');
                split.disabled = b.to === b.from;
                split.title = 'Split this band in two';
                const drop = button('×', () => write(dropBand(bands, i)), 'se-small se-variant-chart-drop');
                drop.disabled = bands.length < 2;
                drop.title = i === bands.length - 1 ? 'Remove: the band below takes its rolls' : 'Remove: the band above takes its rolls';
                row.append(split, drop);
                group.append(row);
            });
            chartBox.append(group);
        }
        const warnings = d.chartWarnings(targets);
        if (warnings.length) chartBox.append(el('p', 'se-help se-variant-warning', 'Finds no system: ' + warnings.map((w) => {
            const [loc, ...name] = w.split(': ');
            return `${locationName(Number(loc))}: ${name.join(': ')}`;
        }).join(', ')));
        chartBox.append(button("Use the class's hit chart", () => { d.resetChart(); renderChart(); }));
    }

    /** A hit chart entry's name, picked from what the ship has; a name that finds nothing stays as it is, marked. */
    function namePicker(current: string, options: ReturnType<typeof chartOptions>, onPick: (name: string) => void): HTMLSelectElement {
        const select = el('select', 'se-variant-chart-name');
        const known = [...options.here, ...options.elsewhere.map((o) => o.value), ...options.tags];
        if (!known.some((k) => k.toLowerCase() === current.toLowerCase())) select.append(new Option(`${current} (finds nothing)`, current));
        const group = (label: string, entries: { value: string; label: string }[]) => {
            if (!entries.length) return;
            const g = document.createElement('optgroup');
            g.label = label;
            for (const e of entries) g.append(new Option(e.label, e.value));
            select.append(g);
        };
        group('In this section', options.here.map((n) => ({ value: n, label: n })));
        group('In another section', options.elsewhere);
        group('By direction of the hit (tag)', options.tags.map((t) => ({ value: t, label: t })));
        //the option matching the entry, whatever its case
        const match = [...select.options].find((o) => o.value === current) ?? [...select.options].find((o) => o.value.toLowerCase() === current.toLowerCase());
        if (match) match.selected = true;
        select.addEventListener('change', () => onPick(select.value));
        return select;
    }

    function systemRow(s: DescribedSystem): HTMLElement {
        const d = draft!;
        const row = el('div', 'se-variant-system');
        row.dataset.id = String(s.id);
        const state = d.stateOf(s.id);
        row.classList.add('is-' + state);
        const title = el('div', 'se-variant-system-name');
        title.append(el('strong', '', `${s.id} ${s.name}`), el('span', 'se-help', ' ' + s.class));
        row.append(iconFor(s.id), title);
        if (s.locked !== null) {
            row.classList.add('is-locked');
            row.title = 'Locked: ' + s.locked;
            title.append(el('span', 'se-help', ' (locked)'));
            return row;
        }
        if (state === 'removed') {
            row.append(button('Restore', () => { d.restore(s.id); row.replaceWith(systemRow(s)); renderChart(); }));
            return row;
        }
        if (state === 'replaced') {
            const r = d.replacementOf(s.id)!;
            row.append(el('div', 'se-help', `Replaced by ${r.class}`));
            void ensureClasses().then((c) => {
                row.append(argFields(c[r.class] ?? [], r.args, (args) => d.replace(s.id, r.class, args, r.location)));
            });
        } else {
            row.append(argFields(s.params, d.argsOf(s.id), (args) => {
                d.setArgs(s.id, args);
                row.classList.toggle('is-changed', d.stateOf(s.id) === 'changed');
                row.classList.toggle('is-kept', d.stateOf(s.id) === 'kept');
            }, false, s.args ?? []));
        }
        const actions = el('div', 'se-variant-actions');
        if (!s.changeOnly) actions.append(button('Remove', () => { d.remove(s.id); row.replaceWith(systemRow(s)); renderChart(); }));
        if (state !== 'kept') actions.append(button('Undo', () => { d.restore(s.id); row.replaceWith(systemRow(s)); renderChart(); }));
        if (!s.changeOnly) actions.append(button('Replace…', () => void classPicker(actions, (cls, params) => {
            d.replace(s.id, cls, startArgs(params));
            row.replaceWith(systemRow(s));
            renderChart();
        })));
        else title.append(el('span', 'se-help', ' (armour and boxes only)'));
        if (actions.childElementCount) row.append(actions);
        return row;
    }

    function addedRow(id: number): HTMLElement {
        const d = draft!;
        const a = d.addedSystems().find((x) => x.id === id)!;
        const row = el('div', 'se-variant-system is-added');
        row.dataset.id = String(id);
        const title = el('div', 'se-variant-system-name');
        title.append(el('strong', '', `${id} ${a.class}`), el('span', 'se-help', ' added'));
        row.append(iconFor(id), title);
        void ensureClasses().then((c) => {
            row.insertBefore(argFields(c[a.class] ?? [], a.args, (args) => d.setAdded(id, args)), row.lastElementChild);
        });
        const actions = el('div', 'se-variant-actions');
        actions.append(button('Remove', () => { d.dropAdded(id); row.remove(); renderChart(); }));
        row.append(actions);
        return row;
    }

    function addRow(): HTMLElement {
        const row = el('div', 'se-variant-add');
        const where = el('select', 'se-variant-add-location');
        for (const loc of described!.locations) where.append(new Option(locationName(loc), String(loc)));
        row.append(el('span', '', 'Add a system at'), where);
        row.append(button('Add…', () => void classPicker(row, (cls, params) => {
            draft!.add(cls, startArgs(params), Number(where.value));
            render();
        })));
        return row;
    }

    /** A searchable list of the system classes the server offers; onPick gets the one picked. */
    async function classPicker(where: HTMLElement, onPick: (cls: string, params: VariantParam[]) => void) {
        const c = await ensureClasses();
        where.querySelector('.se-variant-classes')?.remove();
        const box = el('div', 'se-variant-classes');
        const input = el('input');
        const listId = 'seVariantClassList';
        input.setAttribute('list', listId);
        input.placeholder = 'System class';
        if (!document.getElementById(listId)) {
            const list = el('datalist');
            list.id = listId;
            for (const name of Object.keys(c)) list.append(new Option(name, name));
            root.append(list);
        }
        box.append(input, button('OK', () => {
            const params = c[input.value];
            if (!params) { say(`No system class "${input.value}".`, true); return; }
            box.remove();
            onPick(input.value, params);
        }), button('Cancel', () => box.remove()));
        where.append(box);
        input.focus();
    }

    /** Check: the recheck now, saying so when nothing is wrong. */
    async function check(): Promise<void> {
        if (!draft) return;
        if (recheckTimer) { clearTimeout(recheckTimer); recheckTimer = null; }
        lastChecked = '';
        messages = [];
        await recheck();
        if (!messages.some((m) => m.error)) say('No problems found.');
    }

    async function save() {
        if (!draft) return;
        if (!picked && name.trim() === '') { say('Give the variant a name.', true); return; }
        const r = picked
            ? await request('save', { variant: picked.id, definition: draft.definition(), note })
            : await request('create', { name, definition: draft.definition(), note });
        if (r.status !== 200) {
            messages = ((r.body.errors as string[] | undefined) ?? [String(r.body.error ?? 'Saving failed.')]).map((text) => ({ text, error: true }));
            renderStatus();
            return;
        }
        const keep = picked?.id ?? (r.body.variant as number);
        const m = await request('mine');
        mine = m.status === 200 ? (m.body.variants as MyVariant[]) : mine;
        pick((mine ?? []).find((v) => v.id === keep) ?? null);
        say(picked ? `Saved: version ${picked.versions}.` : 'Saved.');
    }

    return {
        setShip(next: { phpclass: string } | null): void {
            phpclass = next?.phpclass ?? null;
            described = null;
            draft = null;
            if (!root.hidden) void load();
        },
        open(): void {
            root.hidden = false;
            document.body.classList.add('se-variant-mode');
            if (!described || described.base !== phpclass) void load();
            else { lastChecked = ''; scheduleRecheck(); }
        },
        close(): void {
            root.hidden = true;
            document.body.classList.remove('se-variant-mode');
            shipWindow?.close();
        },
        /** A system picked in the ship window: its settings in the form, scrolled to and marked. */
        selectSystem(id: number): void {
            body.querySelectorAll('.se-variant-system.is-picked').forEach((n) => n.classList.remove('is-picked'));
            const row = body.querySelector<HTMLElement>(`.se-variant-system[data-id="${id}"]`);
            if (!row) return;
            row.classList.add('is-picked');
            row.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
            row.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
        },
        /** For tests: the draft being edited. */
        draft: () => draft,
        /** Resolves when the last load is done (tests). */
        reload: load,
    };
}
