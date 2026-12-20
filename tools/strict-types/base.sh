#!/bin/sh
# Extracts source/server as it was before the conversion started into tools/strict-types/base (gitignored), on the host.
# instrument.php strips from the instrumented copy every native type that is not in this base, so the recorder sees
# the raw values (no coercion by the types written so far, and no TypeError from a type the evidence contradicts),
# and apply.php --check can tell the conversion's types from the ones that were always there.
set -e
cd "$(dirname "$0")"
REF=${1:-4b83f9b10}   # aava-php-base-casts: 8d3960b09 (the commit before b117b2fca, the first one that wrote native types) plus only the integer DB column casts (Phase B), the Ammo $damage -> $warheadDamage rename (c2eec12eb), dead code deletion 1 (cda3e6302), the interceptor outputMod sign fix (01b6aa30d), the PsionicConcentrator split-mode damage fix (b76e1f7aa), the Nexus charge cannons' EM-resistant armour fix (5fbaad2c7), the weapons-vs-flight fixes (c72f20762), the Nexus microsats' ramming ids (8f9be2a3e), the Ipsha shuttle map line (a93e6cbb2), the marines capture check (c2b90c15d), the Gravity Net single move (3107338f9), the marines rescue on a captured ship (b32ee0289), the Wreak Havoc damage cap (57b579b75), the flight dock team check (f8ed73cb1), the active-ship check (33f18a14d), the CPU OSAT turn shape (fe59eef4a), the cloaked Trek shield doProtect (e336056ed), the ammo magazine overflow round count as int (0b0bf8309), the PlasmaBattery output tie (780192505) and the sorted ShipLoader class lists (4b83f9b10)
rm -rf base && mkdir base
git -C ../.. archive "$REF" source/server | tar x -C base
git -C ../.. archive "$REF" source/autoload.php | tar x -C base   # the suites load the classmap from FV_SNAPSHOT_ROOT
echo "$REF" > base/REF
