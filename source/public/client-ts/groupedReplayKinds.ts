/* ⭐ GROUPED REPLAY EFFECTS (plans/GROUPED_REPLAY_EFFECTS_PLAN.md, user 2026-12-13).

   Some orders hit many units at once and are tiresome to watch one unit at a time, each with its own camera pan:
   a storm sweeping the board, dust round every unit that moved, every Pak'ma'ra web thrown up in defence. Each KIND
   listed here is played ONCE by the replay (ReplayAnimationStrategy.animateGroupedEffects) - every unit together, no
   camera move, at the start of the turn or of the firing section (`when`) - and is ONE combat-log entry ("EM STORM:"
   then a row per unit), in the live replay stream and in the printed turn log alike (combatLog.logGroupedEntry). The
   normal passes skip whatever a kind has claimed, so nothing plays twice.

   ⭐ TO ADD A KIND: add an entry. Kinds play, and print, in this list's order.
     key     - a stable id.
     label   - the log entry's header, without the colon.
     style   - how the replay draws each of the kind's orders:
                 'impact'  - the order's ordinary hit animation on its target (shots, damage, crit names);
                 'flash'   - one EMP flash, in `color`, on each target (for 0-shot report orders);
                 'hexShot' - the hex-targeted shot animation, shooter to hex.
     color   - 'flash' only: [r, g, b], 0-255.
     when    - 'turnStart': before any unit moves (the EM Storm strikes "at the start of each turn"), each unit flashed
               where it stood. 'flash' kinds only: an impact or hex shot reads positions from the movement animations,
               which do not exist yet there (groupedReplayKinds.test.ts checks it).
               'firing' (the default): at the start of the firing section, after movement and any Gravity Well pull.
     terrain - nobody's fire (a storm, the dust): the log header takes the terrain's map colour from logPanel.css
               (`.grouped-<key>`). Otherwise it is a ship's fire, and its header takes the team colour of the units
               that fired it, as a FIRE: header does (combatLog.groupedHeaderStyle).
     matches - is this order one of the kind's? Asked of resolved orders only. `shooter` and `weapon` may be null. */

import type { FireOrder } from './types/entries';
import type { Ship } from './model/ship';
import type { Weapon } from './model/shipSystem';

export type GroupedReplayStyle = 'impact' | 'flash' | 'hexShot';
export type GroupedReplayWhen = 'turnStart' | 'firing';

export interface GroupedReplayKind {
    key: string;
    label: string;
    style: GroupedReplayStyle;
    color?: [number, number, number];
    when?: GroupedReplayWhen;
    terrain?: boolean;
    matches(fire: FireOrder, shooter: Ship | null, weapon: Weapon | null): boolean;
}

export const GROUPED_REPLAY_KINDS: GroupedReplayKind[] = [
    {
        //EM_STORM_PLAN.md: one 0-shot report per unit the storm struck (EMStorm::logResult), on the unit's own Ramming Attack,
        //filed under the turn it is in force - so it opens that turn's replay
        key: 'EMStorm',
        label: 'EM STORM',
        style: 'flash',
        color: [80, 160, 255],
        when: 'turnStart',
        terrain: true,
        matches: (fire) => fire.damageclass === 'EMStorm'
    },
    {
        //Dust damage, from the hidden Dust Zone unit or an old per-hex Dust Field / Dust Cloud (RammingAttack, 'prefiring')
        key: 'Dust',
        label: 'DUST',
        style: 'impact',
        terrain: true,
        matches: (fire) => fire.damageclass === 'DustCollision'
    },
    {
        //PakmaraPlasmaWeb mode 1 'Defensive Plasma Web', hex-targeted
        key: 'PlasmaWebDefensive',
        label: 'PLASMA WEB (DEFENSIVE)',
        style: 'hexShot',
        matches: (fire, _shooter, weapon) => !!weapon && weapon.name === 'PakmaraPlasmaWeb' && Number(fire.firingMode) === 1
    }
];

/** The grouped kind an order belongs to, or null for an order the normal passes draw. */
export function groupedKindOf(fire: FireOrder | null | undefined, shooter: Ship | null, weapon: Weapon | null): GroupedReplayKind | null {
    if (!fire) return null;
    for (const kind of GROUPED_REPLAY_KINDS) {
        if (kind.matches(fire, shooter, weapon)) return kind;
    }
    return null;
}
