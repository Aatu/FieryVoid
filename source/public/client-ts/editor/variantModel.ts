// Ship editor, ship variants (SHIP_VARIANTS_PLAN.md step 5b): a draft of a variant, kept as edits over the
// class the server described (shipVariantEdit.php "describe", ShipVariant::describe), and the definition it
// makes - the form ShipVariant::check/build take. Pure: no DOM, no requests (variantPanel.ts does those).
//
// The definition stays minimal: a system whose arguments are set back to the class's is no change, a ship
// value set back to the class's is not written, and a removed system that is restored drops its remove.

/** One constructor parameter: its name, and its default when it is optional. */
export interface VariantParam { name: string; default?: unknown }

/** A class's system as describe() gives it. `locked`: why a variant may not touch it, or null. `changeOnly`: its
 *  arguments may change, but it may not be removed or replaced (a section's Structure; ShipVariant::CHANGE_ONLY_CLASSES). */
export interface DescribedSystem {
    id: number; class: string; name: string; hitChartName?: string | null; location: number;
    args: unknown[] | null; params: VariantParam[]; locked: string | null; changeOnly?: boolean;
}

/** describe()'s reply: the class's ship values, hull locations and systems, and what its hit chart can name. */
export interface DescribedShip {
    base: string; faction: string;
    ship: Record<string, unknown>;
    locations: number[];
    systems: DescribedSystem[];
    chartTargets?: ChartTargets;
}

/** What a hit chart entry can name on a built ship (ShipVariant::chartTargets): each hull location's system names,
 *  and the systems' tags. */
export interface ChartTargets { sections: Record<string, string[]>; tags: string[] }

const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Whether a hit chart entry at `loc` finds a system (BaseShip::getSystemsByNameLoc / getSystemsByTag): a name there
 *  (Structure, and Primary off the primary section, always), "n:name" as that name in section n, "TAG:name" as a
 *  system's tag or a system's name anywhere. Names match without case. */
export function entryResolves(loc: number, name: string, targets: ChartTargets): boolean {
    const parts = name.split(':');
    if (parts.length === 2) {
        const [where, what] = parts as [string, string];
        if (where === 'TAG') return targets.tags.some((t) => sameText(t, what)) || Object.values(targets.sections).some((names) => names.some((n) => sameText(n, what)));
        if (what === 'Structure') return true; //that section's Structure, else the primary one (getStructureSystem)
        return (targets.sections[where] ?? []).some((n) => sameText(n, what));
    }
    if (parts.length > 2) return false;
    if (name === 'Structure') return String(loc) in targets.sections;
    if (name === 'Primary') return loc !== 0;
    return (targets.sections[String(loc)] ?? []).some((n) => sameText(n, name));
}

/** The entries a picker offers at `loc`: names there, "n:name" for each other section's systems, "TAG:" each tag and
 *  name. `value` is the entry, `label` how to show it. */
export function chartOptions(loc: number, targets: ChartTargets, locationName: (loc: number) => string): { here: string[]; elsewhere: { value: string; label: string }[]; tags: string[] } {
    const uniq = (names: string[]) => [...new Map(names.map((n) => [n.toLowerCase(), n])).values()];
    const here = uniq(['Structure', ...(loc !== 0 ? ['Primary'] : []), ...(targets.sections[String(loc)] ?? []).filter((n) => n !== 'Structure')]);
    const elsewhere: { value: string; label: string }[] = [];
    for (const [other, names] of Object.entries(targets.sections)) {
        if (Number(other) === loc) continue;
        for (const n of uniq(names)) elsewhere.push({ value: `${other}:${n}`, label: `${n} (in ${locationName(Number(other))})` });
    }
    const tags = uniq([...targets.tags, ...Object.values(targets.sections).flat()].filter((n) => n !== 'Structure')).map((n) => `TAG:${n}`);
    return { here, elsewhere, tags };
}

/** A run of rolls a hit chart entry covers: `from`..`to` hits `name`. */
export interface Band { from: number; to: number; name: string }

/** A location's hit chart rows (highest roll -> name) as bands, low rolls first. */
export function bandsOf(rows: Record<string, string>): Band[] {
    const out: Band[] = [];
    let from = 1;
    for (const [roll, name] of Object.entries(rows).map(([r, n]) => [Number(r), n] as const).sort((a, b) => a[0] - b[0])) {
        out.push({ from, to: roll, name });
        from = roll + 1;
    }
    return out;
}

/** Bands back as hit chart rows. */
export function rowsOf(bands: readonly Band[]): Record<string, string> {
    return Object.fromEntries(bands.map((b) => [String(b.to), b.name]));
}

/** Moves the top of band `i` to `to`, only as far as its neighbours keep a roll each: it can never take over another
 *  band. The last band always ends at 20. */
export function setBandEnd(bands: readonly Band[], i: number, to: number): Band[] {
    if (i >= bands.length - 1 || !Number.isFinite(to)) return [...bands];
    const top = Math.max(bands[i]!.from, Math.min(Math.round(to), bands[i + 1]!.to - 1));
    return bands.map((b, j) => (j === i ? { ...b, to: top } : j === i + 1 ? { ...b, from: top + 1 } : b));
}

/** Splits band `i` in two of the same name, the lower half its first rolls; a one-roll band is left. */
export function splitBand(bands: readonly Band[], i: number): Band[] {
    const b = bands[i]!;
    if (b.to === b.from) return [...bands];
    const mid = Math.floor((b.from + b.to) / 2);
    return [...bands.slice(0, i), { ...b, to: mid }, { ...b, from: mid + 1 }, ...bands.slice(i + 1)];
}

/** Drops band `i`: the band above takes its rolls (the band below, for the last one). The only band stays. */
export function dropBand(bands: readonly Band[], i: number): Band[] {
    if (bands.length < 2) return [...bands];
    if (i === bands.length - 1) return [...bands.slice(0, i - 1), { ...bands[i - 1]!, to: bands[i]!.to }];
    return [...bands.slice(0, i), { ...bands[i + 1]!, from: bands[i]!.from }, ...bands.slice(i + 2)];
}

export function renameBand(bands: readonly Band[], i: number, name: string): Band[] {
    return bands.map((b, j) => (j === i ? { ...b, name } : b));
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

/** A hit chart: location -> highest roll (1..20) -> the system name a hit there finds. */
export type HitChart = Record<string, Record<string, string>>;

/** A system class's names a hit chart can use: [displayName, hitChartName | null] ("classes" reply's `names`). */
export type ClassNames = Record<string, [string, string | null]>;

/** A hit chart as PHP's JSON gives it (a list when the locations are 0..n, else an object), keyed by location. */
export function normalizeChart(raw: unknown): HitChart {
    const out: HitChart = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [loc, rows] of Object.entries(raw as Record<string, unknown>)) {
        if (!rows || typeof rows !== 'object') continue;
        out[loc] = {};
        for (const [roll, name] of Object.entries(rows as Record<string, unknown>)) out[loc]![roll] = String(name);
    }
    return out;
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
    /** The draft's own hit chart; undefined: the class's. */
    private hitChart: HitChart | undefined = undefined;

    constructor(described: DescribedShip, definition?: VariantDefinition | null) {
        this.described = described;
        if (!definition) return;
        for (const id of definition.remove ?? []) this.removed.add(id);
        for (const [id, c] of Object.entries(definition.change ?? {})) this.changed.set(Number(id), c.args);
        for (const [id, r] of Object.entries(definition.replace ?? {})) this.replaced.set(Number(id), r);
        this.added = (definition.add ?? []).map((a) => ({ ...a }));
        for (const [name, value] of Object.entries(definition.ship ?? {})) {
            if (name === 'hitChart') this.hitChart = normalizeChart(value);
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

    /** `whole`: removing or replacing it, which a change-only system refuses. */
    private editable(id: number, whole = false): DescribedSystem {
        const s = this.system(id);
        if (!s) throw new Error(`no system ${id}`);
        if (s.locked !== null) throw new Error(`system ${id} is locked: ${s.locked}`);
        if (whole && s.changeOnly) throw new Error(`system ${id} may only be changed`);
        return s;
    }

    remove(id: number): void {
        this.editable(id, true);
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
        const s = this.editable(id, true);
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

    /** The hit chart in the draft (the class's when not set). */
    chart(): HitChart {
        return this.hitChart ?? normalizeChart(this.described.ship.hitChart);
    }

    /** Sets the hit chart; the class's own chart clears it. */
    setChart(chart: HitChart): void {
        this.hitChart = same(normalizeChart(chart), normalizeChart(this.described.ship.hitChart)) ? undefined : normalizeChart(chart);
    }

    resetChart(): void { this.hitChart = undefined; }

    /** One location's part of the hit chart, set (the class's own part clears it). */
    setChartLocation(loc: string, rows: Record<string, string>): void {
        this.setChart({ ...this.chart(), [loc]: rows });
    }

    /** One location back to the class's own part of the hit chart. */
    resetChartLocation(loc: string): void {
        const own = normalizeChart(this.described.ship.hitChart)[loc];
        const next = { ...this.chart() };
        if (own) next[loc] = own; else delete next[loc];
        this.setChart(next);
    }

    /** Hit chart entries that find nothing (entryResolves), as "2: Thruster" - a hint; the server's check is the
     *  judge. Like it, an entry the class's own chart has there that finds nothing on the class either is let be
     *  (already broken in the class). `targets`: the draft's ship; `classTargets`: the class's (describe). */
    chartWarnings(targets: ChartTargets, classTargets: ChartTargets = this.described.chartTargets ?? targets): string[] {
        const out: string[] = [];
        const classChart = normalizeChart(this.described.ship.hitChart);
        for (const [loc, rows] of Object.entries(this.chart())) {
            const inClass = new Set(Object.values(classChart[loc] ?? {}));
            for (const name of new Set(Object.values(rows))) {
                if (entryResolves(Number(loc), name, targets)) continue;
                if (inClass.has(name) && !entryResolves(Number(loc), name, classTargets)) continue;
                out.push(`${loc}: ${name}`);
            }
        }
        return out;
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
