// Ship variants (SHIP_VARIANTS_PLAN.md step 4): a player's own versions of ship classes, built by the server from
// stored changes over the PHP class. A variant ship has the class's phpclass AND a variantVersionId, and its static
// data is not the class's: the server files it under `phpclass#versionId` (ShipVariantStore::blueprintKey) -
// in window.staticShips on the game page (the game's variant ships, game.php), and in the lobby's buy list, the
// "Ship Variants" pool (window.variantBlueprints, gamelobby.php). Two variants of one class can be in a game.
// Pure functions with no other window access, so a real import is safe.

/** What shipVariants.php / the pages give: the pool's name, the player's buy list, the game's variant ships' data. */
export interface VariantBlueprints {
    pool: string;
    buyable: Record<string, Record<string, unknown>>;
    inGame: Record<string, Record<string, unknown>>;
}

/** The key a ship's static data is filed under: its phpclass, or `phpclass#versionId` for a ship variant.
 *  Also the lobby's "store type" of a ship (getShipByType, the Store rows), so two variants of a class stay apart. */
export function blueprintKey(ship: { phpclass: string; variantVersionId?: number | string | null }): string {
    return ship.variantVersionId ? ship.phpclass + '#' + ship.variantVersionId : ship.phpclass;
}

/** The lobby faction that lists the ship variants a player may buy ('Ship Variants'). */
export function variantPool(): string {
    return window.variantBlueprints?.pool ?? 'Ship Variants';
}
