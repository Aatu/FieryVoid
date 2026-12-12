// What a player may change on a ship's look (the lobby's Appearance: their own customization, stored per ship by the
// server, ShipCustomization.php). Marked in img/3d/ships.json, on a faction ("_factions": { faction: { "player": ... } },
// the showcase) and on a class ("player" in its entry, the ship editor); a class's mark wins over its faction's:
//
//     "player": { "materials": { "Narn striped hull": true } }
//
// - materials: the material colours a player may set.
// The server checks a customization against the same marks (ShipCustomization::allowed).

/** A level's player-editable marks: by material name, true (a player may set it) or false (may not). */
export interface PlayerEditable { materials?: Record<string, boolean> }

/** The well-formed marks of a level, or null if it holds none. */
export function parsePlayerEditable(given: unknown): PlayerEditable | null {
    if (!given || typeof given !== 'object' || Array.isArray(given)) return null;
    const materials = (given as { materials?: unknown }).materials;
    const out: Record<string, boolean> = {};
    if (materials && typeof materials === 'object' && !Array.isArray(materials)) {
        for (const [name, value] of Object.entries(materials as Record<string, unknown>)) {
            if (name && typeof value === 'boolean') out[name] = value;
        }
    }
    return Object.keys(out).length ? { materials: out } : null;
}

/** Is a material's colour player-editable: the class's mark, else the faction's, else not. */
export function materialPlayerEditable(name: string, faction: PlayerEditable | undefined, own: PlayerEditable | undefined): boolean {
    return own?.materials?.[name] ?? faction?.materials?.[name] ?? false;
}

/** A player's customization of one ship (sent with the ship, ShipCustomization.php): its own material colours. */
export interface ShipCustomization { materials?: Record<string, string> }
