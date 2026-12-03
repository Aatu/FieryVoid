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

export const baseSystemsFixes: LegacyFix[] = [
    nextFirst('HyachComputer'),
    nextFirst('HyachSpecialists'),
    nextFirst('ThirdspaceShieldGenerator'),
    roundEnds('canIncrease'),
    roundEnds('canSelect'),
    ...shieldsZeroedLater('doEqualise'),
    ...shieldsZeroedLater('doPreset')
];
