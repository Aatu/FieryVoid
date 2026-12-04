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
    },
    {
        file: 'client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js',
        why: 'groupByShipAndWeapon keyed on fire.calledid, which an incoming-fire record does not have (it is fire.fireOrder.calledid), so called and uncalled shots of one weapon were never split',
        find: `fire.firingMode + '-' + fire.calledid //split called shots as well!`,
        replace: `fire.firingMode + '-' + fire.fireOrder.calledid //split called shots as well!`
    }
];
