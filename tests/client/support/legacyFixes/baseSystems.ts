/** Legacy patches for the ts-client-fixes "baseSystems" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

const nextFirst = (owner: string): LegacyFix => ({
    file: 'client/model/system/baseSystems.js',
    why: `${owner}.nextCurrClass: a class not in the list steps to the first (was classes[-1], undefined)`,
    after: `${owner}.prototype.nextCurrClass`,
    find: `	if (currId >= classes.length) currId = 0;`,
    replace: `	if (currId < 0 || currId >= classes.length) currId = 0;`
});

const roundEnds = (check: string): LegacyFix => ({
    file: 'client/model/system/baseSystems.js',
    why: `${check}Anything: a class met again ends the round (never ended when the start was not in the list)`,
    find: `	var lookingAt = startingFrom;
	do {
		if (this.${check}()) {
			toReturn = true;
		} else {
			lookingAt = this.nextCurrClass();
		}`,
    replace: `	var lookingAt = startingFrom;
	var seen = [startingFrom];
	do {
		if (this.${check}()) {
			toReturn = true;
		} else {
			lookingAt = this.nextCurrClass();
			if (seen.indexOf(lookingAt) !== -1) break;
			seen.push(lookingAt);
		}`
});

const shieldsZeroedLater = (method: string): LegacyFix[] => [
    {
        file: 'client/model/system/baseSystems.js',
        why: `ThirdspaceShieldGenerator.${method}: shields are not zeroed while the pool is counted`,
        after: `ThirdspaceShieldGenerator.prototype.${method} = function`,
        find: `			system.currentHealth = 0;
			shieldsAvailable.push(system);`,
        replace: `			shieldsAvailable.push(system);`
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: `ThirdspaceShieldGenerator.${method}: with no energy or at most one live shield nothing is zeroed (the energy was lost)`,
        after: `ThirdspaceShieldGenerator.prototype.${method} = function`,
        find: `	totalShieldPool += this.storedCapacity;//Add anything currently in Generator.
	this.storedCapacity = 0;`,
        replace: `	totalShieldPool += this.storedCapacity;//Add anything currently in Generator.
	if (!(totalShieldPool > 0 && shieldsAvailable.length > 1)) return;
	for (var k = 0; k < shieldsAvailable.length; k++) shieldsAvailable[k].currentHealth = 0;
	this.storedCapacity = 0;`
    }
];

/** HyachSpecialists: a Specialist used in an earlier phase can't be undone (user ruling); a same-phase undo gives back
 *  exactly what doUse gave (the engine it boosted, by that boost; the turn delay cost one step back). */
const ENGINE_BOOSTS = [['1', '0.25', ' //Revert to saved value in memory'], ['2', '0.1', '']] as const;
const specialistUndo: LegacyFix[] = [
    {
        file: 'client/model/system/baseSystems.js',
        why: `HyachSpecialists.canDecrease: only a use this page's doUse made this phase (currAllocatedSpec, never sent by the server)`,
        after: 'HyachSpecialists.prototype.canDecrease',
        find: `\tif (this.specAllocatedCount[this.specCurrClass] > 0) return true;`,
        replace: `\tif (this.currAllocatedSpec[this.specCurrClass] !== 'allocated') return false;\n\tif (this.specAllocatedCount[this.specCurrClass] > 0) return true;`
    },
    ...ENGINE_BOOSTS.flatMap(([n, f, tail]): LegacyFix[] => [
        {
            file: 'client/model/system/baseSystems.js',
            why: `HyachSpecialists.doUse: no baseOutput${n} (only doUse saved it)`,
            after: 'HyachSpecialists.prototype.doUse',
            find: `strongestSystem.baseOutput${n} = strongestSystem.output; //Save for any potential reversal`,
            replace: ``
        },
        {
            file: 'client/model/system/baseSystems.js',
            why: `HyachSpecialists.doUse: remember the engine boosted and the boost`,
            after: 'HyachSpecialists.prototype.doUse',
            find: `\t\t\t\tvar specialistBoost = Math.floor(strongestSystem.baseOutput${n} * ${f});\n\t\t\t\tstrongestSystem.output += specialistBoost;`,
            replace: `\t\t\t\tvar specialistBoost = Math.floor(strongestSystem.output * ${f});\n\t\t\t\tstrongestSystem.output += specialistBoost;\n\t\t\t\tif (!this.specBoost) this.specBoost = {};\n\t\t\t\tthis.specBoost[this.specCurrClass] = { systemId: strongestSystem.id, boost: specialistBoost };`
        },
        {
            file: 'client/model/system/baseSystems.js',
            why: `HyachSpecialists.doDecrease: give back exactly what doUse gave (was the strongest engine now, from baseOutput${n})`,
            after: 'HyachSpecialists.prototype.doDecrease',
            find: `\t\t\tvar strongestSystem = null;
\t\t\tvar strongestValue = -1;

\t\t\tfor (var i in ship.systems) {
\t\t\t\tvar system = ship.systems[i];
\t\t\t\tif (system instanceof Engine && system.output > strongestValue) {
\t\t\t\t\tstrongestValue = system.output;
\t\t\t\t\tstrongestSystem = system;
\t\t\t\t}
\t\t\t}

\t\t\tif (strongestSystem && strongestValue > 0) {
\t\t\t\tvar specialistBoost = Math.floor(strongestSystem.baseOutput${n} * ${f});
\t\t\t\tstrongestSystem.output -= specialistBoost;${tail}
\t\t\t}`,
            replace: `\t\t\tthis.undoEngineBoost(this.specCurrClass);`
        }
    ]),
    {
        file: 'client/model/system/baseSystems.js',
        why: 'HyachSpecialists.undoEngineBoost: the engine doUse boosted, by that boost',
        find: `HyachSpecialists.prototype.doDecrease = function () {`,
        replace: `HyachSpecialists.prototype.undoEngineBoost = function (type) {
\tvar saved = this.specBoost ? this.specBoost[type] : undefined;
\tif (!saved) return;
\tdelete this.specBoost[type];
\tfor (var i in this.ship.systems) {
\t\tvar system = this.ship.systems[i];
\t\tif (system.id === saved.systemId) system.output -= saved.boost;
\t}
};

HyachSpecialists.prototype.doDecrease = function () {`
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: 'HyachSpecialists.doUse (Maneuvering): remember the turn delay cost',
        after: 'HyachSpecialists.prototype.doUse',
        find: `\t\t\tship.turncost = Math.round(ship.turncost * 100) / 100;`,
        replace: `\t\t\tthis.specDelayCost = ship.turndelaycost;\n\t\t\tship.turncost = Math.round(ship.turncost * 100) / 100;`
    },
    {
        file: 'client/model/system/baseSystems.js',
        why: 'HyachSpecialists.doDecrease (Maneuvering): the turn delay cost doUse found (the table sent 0.5 to 1, and 0.25 / 0.33 up)',
        after: 'HyachSpecialists.prototype.doDecrease',
        find: `\t\t\tif (ship.turndelaycost == 0.25) ship.turndelaycost = 0.5;
\t\t\tif (ship.turndelaycost == 0.33) ship.turndelaycost = 0.66;
\t\t\tif (ship.turndelaycost == 0.5) ship.turndelaycost = 1;
\t\t\tif (ship.turndelaycost == 0.75) ship.turndelaycost = 1.5;`,
        replace: `\t\t\tif (this.specDelayCost !== undefined) ship.turndelaycost = this.specDelayCost;
\t\t\tdelete this.specDelayCost;`
    }
];

export const baseSystemsFixes: LegacyFix[] = [
    nextFirst('HyachComputer'),
    nextFirst('HyachSpecialists'),
    nextFirst('ThirdspaceShieldGenerator'),
    roundEnds('canIncrease'),
    roundEnds('canSelect'),
    ...shieldsZeroedLater('doEqualise'),
    ...shieldsZeroedLater('doPreset'),
    ...specialistUndo
];
