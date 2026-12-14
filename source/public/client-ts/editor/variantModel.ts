// Ship editor, ship variants (SHIP_VARIANTS_PLAN.md step 5b): a draft of a variant, kept as edits over the
// class the server described (shipVariantEdit.php "describe", ShipVariant::describe), and the definition it
// makes - the form ShipVariant::check/build take. Pure: no DOM, no requests (variantPanel.ts does those).
//
// The definition stays minimal: a system whose arguments are set back to the class's is no change, a ship
// value set back to the class's is not written, and a removed system that is restored drops its remove.

/** One constructor parameter: its name, and its default when it is optional. */
export interface VariantParam { name: string; default?: unknown }

/** A class's system as describe() gives it. `locked`: why a variant may not touch it, or null. */
export interface DescribedSystem {
    id: number; class: string; name: string; location: number;
    args: unknown[] | null; params: VariantParam[]; locked: string | null;
}

/** describe()'s reply: the class's ship values, hull locations and systems. */
export interface DescribedShip {
    base: string; faction: string;
    ship: Record<string, unknown>;
    locations: number[];
    systems: DescribedSystem[];
}

export interface AddedSystem { id: number; class: string; args: unknown[]; location: number }
export interface ReplacedSystem { class: string; args: unknown[]; location?: number }

/** The stored form (ShipVariant). Keys present only when they hold something. */
export interface VariantDefinition {
    base: string;
    ship?: Record<string, unknown>;
    remove?: number[];
    change?: Record<string, { args: unknown[] }>;
    replace?: Record<string, ReplacedSystem>;
    add?: AddedSystem[];
}

/** Ids a variant's added systems take (ShipClasses MAX_CLASS_SYSTEM_ID + 1 .. MAX_SYSTEM_ID). */
export const FIRST_ADDED_ID = 500;
export const LAST_ADDED_ID = 999;

/** Ship values a variant may set (ShipVariant::SHIP_VALUES), but the hit chart (step 5c), with their kinds. */
export const SHIP_VALUE_KINDS: Readonly<Record<string, 'string' | 'int' | 'number'>> = {
    shipClass: 'string', pointCost: 'int', forwardDefense: 'int', sideDefense: 'int',
    turncost: 'number', turndelaycost: 'number', accelcost: 'number', rollcost: 'number', pivotcost: 'number',
    iniativebonus: 'int',
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** An argument as typed in a field: a number, true/false/null, a JSON array or object, else the text itself. */
export function parseArg(text: string): unknown {
    const t = text.trim();
    if (t === '') return '';
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (t === 'null') return null;
    if (/^[[{]/.test(t)) {
        try { return JSON.parse(t); } catch { /* typed as text */ }
    }
    return text;
}

/** An argument as shown in a field: parseArg's inverse for what it reads back. */
export function formatArg(value: unknown): string {
    if (value === undefined) return '';
    if (typeof value === 'string') return value;
    return JSON.stringify(value);
}

/** A draft of one variant over a described class. */
export class VariantDraft {
    readonly described: DescribedShip;
    private removed = new Set<number>();
    private changed = new Map<number, unknown[]>();
    private replaced = new Map<number, ReplacedSystem>();
    private added: AddedSystem[] = [];
    private values: Record<string, unknown> = {};
    /** The hit chart as the loaded definition had it (edited in step 5c): carried over as it is. */
    private hitChart: unknown = undefined;

    constructor(described: DescribedShip, definition?: VariantDefinition | null) {
        this.described = described;
        if (!definition) return;
        for (const id of definition.remove ?? []) this.removed.add(id);
        for (const [id, c] of Object.entries(definition.change ?? {})) this.changed.set(Number(id), c.args);
        for (const [id, r] of Object.entries(definition.replace ?? {})) this.replaced.set(Number(id), r);
        this.added = (definition.add ?? []).map((a) => ({ ...a }));
        for (const [name, value] of Object.entries(definition.ship ?? {})) {
            if (name === 'hitChart') this.hitChart = value;
            else this.values[name] = value;
        }
    }

    system(id: number): DescribedSystem | undefined {
        return this.described.systems.find((s) => s.id === id);
    }

    /** What the draft does to a class system. */
    stateOf(id: number): 'kept' | 'removed' | 'changed' | 'replaced' {
        if (this.removed.has(id)) return 'removed';
        if (this.replaced.has(id)) return 'replaced';
        if (this.changed.has(id)) return 'changed';
        return 'kept';
    }

    /** The arguments a class system has in the draft (its own when kept or removed). */
    argsOf(id: number): unknown[] {
        return this.changed.get(id) ?? this.replaced.get(id)?.args ?? this.system(id)?.args ?? [];
    }

    replacementOf(id: number): ReplacedSystem | undefined { return this.replaced.get(id); }

    private editable(id: number): DescribedSystem {
        const s = this.system(id);
        if (!s) throw new Error(`no system ${id}`);
        if (s.locked !== null) throw new Error(`system ${id} is locked: ${s.locked}`);
        return s;
    }

    remove(id: number): void {
        this.editable(id);
        this.changed.delete(id);
        this.replaced.delete(id);
        this.removed.add(id);
    }

    /** Back to the class's own system. */
    restore(id: number): void {
        this.removed.delete(id);
        this.changed.delete(id);
        this.replaced.delete(id);
    }

    /** New arguments for a class system (same class); its own arguments again make it unchanged. */
    setArgs(id: number, args: unknown[]): void {
        const s = this.editable(id);
        this.removed.delete(id);
        this.replaced.delete(id);
        if (same(args, s.args)) this.changed.delete(id);
        else this.changed.set(id, [...args]);
    }

    /** Another system under a class system's id; location only when it moves. */
    replace(id: number, cls: string, args: unknown[], location?: number): void {
        const s = this.editable(id);
        this.removed.delete(id);
        this.changed.delete(id);
        const r: ReplacedSystem = { class: cls, args: [...args] };
        if (location !== undefined && location !== s.location) r.location = location;
        this.replaced.set(id, r);
    }

    addedSystems(): readonly AddedSystem[] { return this.added; }

    /** A new system, with the next id after every added one. Returns its id. */
    add(cls: string, args: unknown[], location: number): number {
        const id = Math.max(FIRST_ADDED_ID - 1, ...this.added.map((a) => a.id)) + 1;
        if (id > LAST_ADDED_ID) throw new Error('no more ids for added systems');
        this.added.push({ id, class: cls, args: [...args], location });
        return id;
    }

    setAdded(id: number, args: unknown[], location?: number): void {
        const a = this.added.find((x) => x.id === id);
        if (!a) throw new Error(`no added system ${id}`);
        a.args = [...args];
        if (location !== undefined) a.location = location;
    }

    dropAdded(id: number): void {
        this.added = this.added.filter((a) => a.id !== id);
    }

    /** A ship value in the draft (the class's when not set). */
    value(name: string): unknown {
        return name in this.values ? this.values[name] : this.described.ship[name];
    }

    /** Sets a ship value; the class's own value clears it. */
    setValue(name: string, value: unknown): void {
        if (!(name in SHIP_VALUE_KINDS)) throw new Error(`${name} is not a ship value a variant sets`);
        if (same(value, this.described.ship[name])) delete this.values[name];
        else this.values[name] = value;
    }

    /** The definition, as shipVariantEdit.php check / create / save take it. */
    definition(): VariantDefinition {
        const def: VariantDefinition = { base: this.described.base };
        const ship: Record<string, unknown> = { ...this.values };
        if (this.hitChart !== undefined) ship.hitChart = this.hitChart;
        if (Object.keys(ship).length) def.ship = ship;
        if (this.removed.size) def.remove = [...this.removed].sort((a, b) => a - b);
        if (this.changed.size) def.change = Object.fromEntries([...this.changed].sort((a, b) => a[0] - b[0]).map(([id, args]) => [String(id), { args }]));
        if (this.replaced.size) def.replace = Object.fromEntries([...this.replaced].sort((a, b) => a[0] - b[0]).map(([id, r]) => [String(id), r]));
        if (this.added.length) def.add = this.added.map((a) => ({ ...a }));
        return def;
    }

    /** Whether the draft changes anything. */
    isEmpty(): boolean {
        return Object.keys(this.definition()).length === 1;
    }
}

/** The arguments a new system of a class starts with: each parameter's default, else empty. */
export function startArgs(params: readonly VariantParam[]): unknown[] {
    return params.map((p) => ('default' in p ? p.default : ''));
}
