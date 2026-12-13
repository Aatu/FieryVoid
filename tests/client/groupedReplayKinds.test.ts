/**
 * TS-only (the user, 2026-12-13): grouped replay effects (plans/GROUPED_REPLAY_EFFECTS_PLAN.md). The registry that
 * names each kind of order the replay plays once for every unit together (no camera pan) and the combat log prints
 * as ONE entry: EM Storm, Dust, Defensive Plasma Web, in that order. No legacy twin, so nothing to compare with.
 */
import { describe, expect, it } from 'vitest';
import { GROUPED_REPLAY_KINDS, groupedKindOf } from '../../source/public/client-ts/groupedReplayKinds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const fire = (props: Record<string, unknown>): Any => ({ id: 1, type: 'normal', damageclass: '', firingMode: 1, targetid: 5, ...props });
const web: Any = { name: 'PakmaraPlasmaWeb' };
const ram: Any = { name: 'RammingAttack' };

describe('GROUPED_REPLAY_KINDS', () => {
    it('lists EM Storm, Dust and Defensive Plasma Web in play order with their log labels', () => {
        expect(GROUPED_REPLAY_KINDS.map((k) => [k.key, k.label, k.style])).toEqual([
            ['EMStorm', 'EM STORM', 'flash'],
            ['Dust', 'DUST', 'impact'],
            ['PlasmaWebDefensive', 'PLASMA WEB (DEFENSIVE)', 'hexShot']
        ]);
    });

    it('plays the EM Storm at the start of the turn, before movement; Dust and the Defensive web in the firing section', () => {
        expect(GROUPED_REPLAY_KINDS.map((k) => [k.key, k.when ?? 'firing'])).toEqual([
            ['EMStorm', 'turnStart'],
            ['Dust', 'firing'],
            ['PlasmaWebDefensive', 'firing']
        ]);
    });

    it('marks the EM Storm and Dust as terrain (nobody\'s fire); the Defensive web is a ship\'s fire', () => {
        expect(GROUPED_REPLAY_KINDS.map((k) => [k.key, !!k.terrain])).toEqual([
            ['EMStorm', true],
            ['Dust', true],
            ['PlasmaWebDefensive', false]
        ]);
    });

    it('only flashes at the start of the turn: an impact or hex shot would read positions no movement has set yet', () => {
        for (const kind of GROUPED_REPLAY_KINDS.filter((k) => k.when === 'turnStart')) expect(kind.style, kind.key).toBe('flash');
    });
});

describe('groupedKindOf', () => {
    it('matches an EM Storm report by its damage class', () => {
        expect(groupedKindOf(fire({ damageclass: 'EMStorm' }), null, ram)?.key).toBe('EMStorm');
    });

    it('matches dust damage by its damage class, whoever fired it', () => {
        expect(groupedKindOf(fire({ type: 'prefiring', damageclass: 'DustCollision' }), null, ram)?.key).toBe('Dust');
    });

    it('matches a Plasma Web fired in Defensive mode (1), with the mode as a number or a string', () => {
        expect(groupedKindOf(fire({ targetid: -1, firingMode: 1 }), null, web)?.key).toBe('PlasmaWebDefensive');
        expect(groupedKindOf(fire({ targetid: -1, firingMode: '1' }), null, web)?.key).toBe('PlasmaWebDefensive');
    });

    it('leaves a Plasma Web in Anti-Fighter mode (2) to the normal passes', () => {
        expect(groupedKindOf(fire({ targetid: -1, firingMode: 2 }), null, web)).toBeNull();
    });

    it('leaves ordinary fire alone, and copes with a missing order or weapon', () => {
        expect(groupedKindOf(fire({ damageclass: 'Standard' }), null, { name: 'Laser' } as Any)).toBeNull();
        expect(groupedKindOf(fire({ damageclass: 'Standard' }), null, null)).toBeNull();
        expect(groupedKindOf(null as Any, null, null)).toBeNull();
    });
});
