/** Legacy patches for the ts-client-fixes "types-holes leftovers" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const typesHolesFixes: LegacyFix[] = [
    {
        file: 'client/model/weapon/supportWeapons.js',
        why: 'ShieldReinforcement.onBoostDecrease re-boosts with the weapon\'s own ship: with null, setBoost threw on ship.id whenever the decrease had removed the last boost entry',
        find: `		shipManager.power.setBoost(null, this);`,
        replace: `		shipManager.power.setBoost(this.ship, this);`
    },
    {
        file: 'client/model/weapon/customs.js',
        why: 'CustomPhaseSweeper\'s constructor function was named CustomLtPhaseDisruptor (copy-paste slip): its .name, which the replay groups fire by, was another class\'s',
        find: `var CustomPhaseSweeper = function CustomLtPhaseDisruptor(json, ship) {`,
        replace: `var CustomPhaseSweeper = function CustomPhaseSweeper(json, ship) {`
    }
];
