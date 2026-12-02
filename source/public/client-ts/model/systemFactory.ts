// Port of client/model/systemFactory.js (published as window.SystemFactory, game and lobby).
//
// createSystemFactory() is the legacy IIFE: it returns the same object of named functions, with the private
// getFirstSystem helper. The client globals the code names (SystemFactory, Fighter, and the system class
// named by each system's JSON) are read from window at call time, where the legacy code named them. The
// legacy file's commented-out "OLD VERSION - CHANGED DEC 2025" copy is not carried over.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship } from './ship';
import type { Fighter, ShipSystem } from './shipSystem';
import type { PhpMap } from '../types/ship';
import type { FighterData, ShipSystemData } from '../types/system';
import type { ShipBlueprint } from './ship';
import { getSystemAt, valueAt } from './accessors';
type Any = any;

/* A system's blueprint or JSON: raw server data, or a live system (a ship's or craft's existing systems, used as the
   static source when the systems are rebuilt). */
export type SystemBlueprint = ShipSystemData | ShipSystem;
/* A systems list as the server sends it: an array, or an id-keyed PHP map when it has gaps. */
export type SystemBlueprintList = SystemBlueprint[] | PhpMap<SystemBlueprint>;

export function createSystemFactory() {
    return {
        createSystemsFromJson: function createSystemsFromJson(systemsJson: SystemBlueprintList, ship: Ship, fighter?: Fighter | null, staticSystemsSource?: SystemBlueprintList | null): PhpMap<ShipSystem> {

            if (fighter) {
                return window.SystemFactory.createSystemsFromJsonFighter(systemsJson, ship, fighter, staticSystemsSource);
            }
            let systems = Array() as unknown as PhpMap<ShipSystem>; // TYPE-ODDITY: an Array() used as an id-keyed map
            for (let i in systemsJson) {

                let jsonSystem = valueAt(systemsJson, i);
                let staticSystem: SystemBlueprint | null = jsonSystem; // null: a flight's getFirstSystem on no systems

                if (staticSystemsSource) {
                    if (ship.flight) {
                        let keys = Object.keys(staticSystemsSource);
                        if (keys.length > 0) staticSystem = valueAt(staticSystemsSource, keys[0]!);
                    } else if (valueAt(staticSystemsSource, jsonSystem.id)) {
                        staticSystem = valueAt(staticSystemsSource, jsonSystem.id);
                    }
                } else if (ship.systems) {
                    staticSystem = ship.flight ? getFirstSystem(ship) : getSystemAt(ship, jsonSystem.id);
                }

                /* ⚠️ NEVER MERGE A SYSTEM ONTO A BLUEPRINT ENTRY OF ANOTHER CLASS
                   (KIRISHIAC_ORBITAL_REFITS_PLAN.md D6). A Kirishiac orbital refit swaps the
                   orbital's weapon for a shield generator or an ELINT module UNDER THE SAME ID, and
                   the merge below would hand the new system the old weapon's `weapon: true`, fire
                   control, range and data. Such a system sends its blueprint fields itself
                   (addedByEnhancement on the server), so its payload stands alone - exactly as an
                   appended system with no blueprint entry already does. Only fighters ever change
                   `name` at runtime, and flights never reach this branch. */
                if (!ship.flight && staticSystem && staticSystem !== jsonSystem && staticSystem.name !== jsonSystem.name) {
                    staticSystem = jsonSystem;
                }

                let system = window.SystemFactory.createSystemFromJson(jsonSystem, staticSystem, ship);

                //if(system.initializeOnLoad) system.initializationUpdate(); //Not used by any systems yet, but available if you wanted to runs system.initialisationUpdate() immediately on page load.
                systems[system.id] = system;
            }

            return systems;
        },

        createSystemsFromJsonFighter: function createSystemsFromJsonFighter(systemsJson: SystemBlueprintList, ship: Ship, fighter: Fighter, staticSystemsSource?: SystemBlueprintList | null): PhpMap<ShipSystem> {
            let systems = Array() as unknown as PhpMap<ShipSystem>; // TYPE-ODDITY: an Array() used as an id-keyed map

            Object.keys(systemsJson).forEach((key, index) => {
                const jsonSystem = valueAt(systemsJson, key);
                let staticSystem: SystemBlueprint = jsonSystem;

                if (staticSystemsSource) {
                    // 1. Try Key match
                    if (valueAt(staticSystemsSource, key)) {
                        staticSystem = valueAt(staticSystemsSource, key);
                    }
                    // 2. Try ID match
                    else if (valueAt(staticSystemsSource, jsonSystem.id)) {
                        staticSystem = valueAt(staticSystemsSource, jsonSystem.id);
                    }
                    // 3. Fallback to Index match (Legacy/Array behavior)
                    else {
                        let staticKeys = Object.keys(staticSystemsSource);
                        if (staticKeys[index]) {
                            staticSystem = valueAt(staticSystemsSource, staticKeys[index]);
                        }
                    }
                } else if (fighter.systems) {
                    // Fallback to reading from fighter instance
                    let fighterKeys = Object.keys(fighter.systems);
                    if (fighterKeys[index]) {
                        staticSystem = valueAt(fighter.systems, fighterKeys[index]);
                    }
                }

                let system = window.SystemFactory.createSystemFromJson(jsonSystem, staticSystem, fighter);
                if(system.initializeOnLoad) system.initializationUpdate(); //Runs system.initialisationUpdate() immediately on page loading. Useful for updating tooltip etc.

                systems[system.id] = system;
            })

            return systems;
        },

        createSystemFromJson: function createSystemFromJson(systemJson: SystemBlueprint, staticSystem: SystemBlueprint | null | undefined, ship: Ship | ShipBlueprint | Fighter): ShipSystem { // ship: a ship (a lobby blueprint from systemEnhancements), or a fighter craft (for its weapons). JSONs: raw server/blueprint system JSON, or a live system
            if (staticSystem && staticSystem.fighter) return new window.Fighter(systemJson as FighterData, staticSystem as FighterData, ship as Ship); // a craft's JSON and blueprint, under its flight
            let name = systemJson.name.charAt(0).toUpperCase() + systemJson.name.slice(1);

            // Optimization #2 Regression Fix: Ensure stateful properties (managed by server)
            // are NOT blindly merged from the live instance if they were pruned in the JSON.
            // This prevents "shadowing" of old data that leads to duplication.
            let base = Object.assign({} as Record<string, unknown>, staticSystem); // copied by name, keys deleted by name

            if (staticSystem && (staticSystem as { ship?: Ship | Fighter }).ship) { // TYPE-ODDITY: `ship` is on no system type (constructors may set it). This is a live instance, not just a blueprint
                let stateful = [
                    'damage', 'criticals', 'power', 'sustainedTarget',
                    'turnsloadedArray', 'overloadturns', 'overloadshots',
                    'extraoverloadshots', 'extraoverloadshotsArray', 'fireControlArray'
                ];

                stateful.forEach(function(key) {
                    delete base[key];
                });
            }

            //When the server flags a system as modified mid-game (isModified; e.g. Gravitic
            //Augmenter Mode 1 alters fireControl), its JSON carries a per-instance fireControl.
            //Drop the merged-in fireControl from base so the JSON value is the SOLE source -
            //otherwise this weapon would share the static blueprint's (or a prior live
            //instance's) fireControl array reference, bleeding the modified value onto every
            //same-phpclass weapon.
            if (systemJson.isModified) {
                delete base.fireControl;
            }

            let args = Object.assign(base, systemJson);

            //The `data` object (tooltip key/values) comes from the shared static blueprint when
            //the server doesn't send a per-instance copy, so it's shared BY REFERENCE across all
            //same-phpclass weapons. Any per-instance mutation of data (e.g. rebuilding the "Fire
            //control" string for an augmenter-modified weapon, or a Targeting Computer's accuracy
            //bump) would then bleed onto every sibling weapon's tooltip. Give each weapon its own
            //shallow copy so tooltip mutations stay local.
            if (args.data && typeof args.data === 'object') {
                args.data = Object.assign({}, args.data);
            }

            let system = new (window as Any)[name](args, ship);

            return system;
        }
    }

    function getFirstSystem(ship: Ship) {

        let system = null;
        Object.keys(ship.systems).find(function (key) {
            system = getSystemAt(ship, key);
            return true;
        })
        return system;
    }
}

export type SystemFactory = ReturnType<typeof createSystemFactory>;
