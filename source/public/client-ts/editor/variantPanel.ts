// Ship editor: the Ship variant panel (#seVariant, SHIP_VARIANTS_PLAN.md step 5b). For a player allowed to
// make ship variants (window.editorCanMakeVariants): the shown class's systems with their constructor
// arguments, to remove, change, replace (another class under the same id) or add systems, and its ship
// values; Check asks the server for every problem; Save makes a new variant or a new version of the one
// picked. The draft and the definition it makes are variantModel.ts; the server's side is
// shipVariantEdit.php (ShipVariantStore::editorRequest). Hit chart editing: step 5c.
import {
    SHIP_VALUE_KINDS, VariantDraft, formatArg, parseArg, startArgs,
    type DescribedShip, type DescribedSystem, type VariantDefinition, type VariantParam,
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
export interface MyVariant { id: number; name: string; base: string; broken: string | null; latestVersionId: number | null; versions: number; definition: VariantDefinition | null }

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
export function argFields(params: readonly VariantParam[], args: readonly unknown[], onChange: (args: unknown[]) => void, disabled = false): HTMLElement {
    const box = el('div', 'se-variant-args');
    const inputs: HTMLInputElement[] = [];
    const count = Math.max(params.length, args.length);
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
        box.append(label);
    }
    return box;
}

export interface VariantPanelOptions {
    root: HTMLElement;
    request?: VariantRequest;
}

/** The panel's controller: setShip follows the editor's shown class; open/close show the panel. */
export function editVariant({ root, request = postVariantRequest }: VariantPanelOptions) {
    let phpclass: string | null = null;
    let described: DescribedShip | null = null;
    let draft: VariantDraft | null = null;
    let mine: MyVariant[] | null = null;
    let classes: Record<string, VariantParam[]> | null = null;
    let picked: MyVariant | null = null; //null: a new variant
    let name = '';
    let note = '';
    let messages: { text: string; error: boolean }[] = [];
    let loadToken = 0;

    const say = (text: string, error = false) => { messages = [{ text, error }]; renderStatus(); };
    const body = el('div', 'se-variant-body');
    const status = el('div', 'se-save-status se-variant-status');
    root.append(body, status);

    function renderStatus() {
        status.textContent = '';
        for (const m of messages) status.append(el('div', m.error ? 'se-variant-error' : '', m.text));
    }

    async function load() {
        const token = ++loadToken;
        body.textContent = '';
        if (!phpclass) { body.append(el('p', 'se-help', 'Pick a ship.')); return; }
        body.append(el('p', 'se-help', 'Loading…'));
        const [d, m] = await Promise.all([
            request('describe', { phpclass }),
            mine ? Promise.resolve(null) : request('mine'),
        ]);
        if (token !== loadToken) return;
        if (d.status !== 200) { body.textContent = ''; say(String(d.body.error ?? 'The class could not be described.'), true); return; }
        if (m) mine = m.status === 200 ? (m.body.variants as MyVariant[]) : [];
        described = d.body as unknown as DescribedShip;
        pick(null);
    }

    function pick(variant: MyVariant | null) {
        if (!described) return;
        picked = variant;
        name = variant ? variant.name : '';
        note = '';
        draft = new VariantDraft(described, variant?.definition ?? null);
        messages = [];
        render();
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

        // which variant: a new one, or one of the player's of this class
        const head = el('div', 'se-variant-head');
        const select = el('select', 'se-variant-pick');
        select.append(new Option('New variant', ''));
        for (const v of (mine ?? []).filter((x) => x.base === described!.base)) {
            select.append(new Option(`${v.name} (v${v.versions})${v.broken ? ' - broken' : ''}`, String(v.id)));
        }
        select.value = picked ? String(picked.id) : '';
        select.addEventListener('change', () => pick((mine ?? []).find((v) => String(v.id) === select.value) ?? null));
        const nameInput = el('input', 'se-variant-name');
        nameInput.placeholder = 'Variant name';
        nameInput.value = name;
        nameInput.disabled = picked !== null; //a variant keeps its name
        nameInput.addEventListener('input', () => { name = nameInput.value; });
        head.append(select, nameInput);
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
            input.addEventListener('change', () => {
                const v = kind === 'string' ? input.value : Number(input.value);
                d.setValue(key, v);
                label.classList.toggle('is-changed', d.value(key) !== described!.ship[key]);
            });
            label.classList.toggle('is-changed', d.value(key) !== described.ship[key]);
            label.append(input);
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

        const noteInput = el('input', 'se-variant-note');
        noteInput.placeholder = 'Note for this version (optional)';
        noteInput.value = note;
        noteInput.addEventListener('input', () => { note = noteInput.value; });
        body.append(noteInput, el('div', 'se-variant-buttons'));
        body.lastElementChild!.append(button('Check', () => void check()), button(picked ? 'Save version' : 'Save new variant', () => void save(), 'se-save'));
    }

    function systemRow(s: DescribedSystem): HTMLElement {
        const d = draft!;
        const row = el('div', 'se-variant-system');
        row.dataset.id = String(s.id);
        const state = d.stateOf(s.id);
        row.classList.add('is-' + state);
        const title = el('div', 'se-variant-system-name');
        title.append(el('strong', '', `${s.id} ${s.name}`), el('span', 'se-help', ' ' + s.class));
        row.append(title);
        if (s.locked !== null) {
            row.classList.add('is-locked');
            row.title = 'Locked: ' + s.locked;
            title.append(el('span', 'se-help', ' (locked)'));
            return row;
        }
        if (state === 'removed') {
            row.append(button('Restore', () => { d.restore(s.id); row.replaceWith(systemRow(s)); }));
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
            }));
        }
        const actions = el('div', 'se-variant-actions');
        actions.append(button('Remove', () => { d.remove(s.id); row.replaceWith(systemRow(s)); }));
        if (state !== 'kept') actions.append(button('Undo', () => { d.restore(s.id); row.replaceWith(systemRow(s)); }));
        actions.append(button('Replace…', () => void classPicker(actions, (cls, params) => {
            d.replace(s.id, cls, startArgs(params));
            row.replaceWith(systemRow(s));
        })));
        row.append(actions);
        return row;
    }

    function addedRow(id: number): HTMLElement {
        const d = draft!;
        const a = d.addedSystems().find((x) => x.id === id)!;
        const row = el('div', 'se-variant-system is-added');
        row.dataset.id = String(id);
        const title = el('div', 'se-variant-system-name');
        title.append(el('strong', '', `${id} ${a.class}`), el('span', 'se-help', ' added'));
        row.append(title);
        void ensureClasses().then((c) => {
            row.insertBefore(argFields(c[a.class] ?? [], a.args, (args) => d.setAdded(id, args)), row.lastElementChild);
        });
        const actions = el('div', 'se-variant-actions');
        actions.append(button('Remove', () => { d.dropAdded(id); row.remove(); }));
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

    async function check(): Promise<boolean> {
        if (!draft) return false;
        const r = await request('check', { definition: draft.definition(), name });
        const errors = (r.body.errors as string[] | undefined) ?? [];
        if (r.status !== 200) { say(String(r.body.error ?? 'The check failed.'), true); return false; }
        messages = errors.length ? errors.map((text) => ({ text, error: true })) : [{ text: 'No problems found.', error: false }];
        renderStatus();
        return errors.length === 0;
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
            if (!described) void load();
        },
        close(): void { root.hidden = true; },
        /** For tests: the draft being edited. */
        draft: () => draft,
        /** Resolves when the last load is done (tests). */
        reload: load,
    };
}
