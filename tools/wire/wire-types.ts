// Wire contract roots for tools/wire/schema.mjs: the client's own types (source/public/client-ts/types), picked and
// reshaped only where the wire differs from the merged object the types describe. No field is typed here.
//
// - Ships and systems are TWO HALVES on the client (blueprint + the server's compacted per-ship / per-system JSON,
//   merged by the Ship constructor and SystemFactory); a field is required in the types when EITHER half always
//   carries it, so neither half alone can be checked for missing fields: ship and system roots are Partial (the
//   type of every field that IS sent is still checked).
// - `systems` is walked by tests/wire/check.mjs (array or id-keyed object; a craft `fighter: true` is FighterData,
//   its own `systems` weapons), so the roots leave it out.
import type { ServerGameData } from '../../source/public/client-ts/types/gamedata';
import type { ShipData } from '../../source/public/client-ts/types/ship';
import type { WeaponData, FighterData } from '../../source/public/client-ts/types/system';

/** gamedata.php's reply (Manager::getTacGamedataJSON), its ships checked one by one as WireShip. */
export type WireGameData = Omit<ServerGameData, 'ships'>;
/** One ship of `ships[]` (the server half), or one blueprint of static/json/<faction>.json (the other half). */
export type WireShip = Partial<Omit<ShipData, 'systems'>>;
/** One system (WeaponData holds every ShipSystemData field; non-weapon systems simply lack the weapon ones). */
export type WireSystem = Partial<Omit<WeaponData, 'systems'>>;
/** One fighter craft of a flight. */
export type WireCraft = Partial<Omit<FighterData, 'systems'>>;
