/** Legacy patches for the ts-client-fixes "power" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const powerFixes: LegacyFix[] = [
    {
        file: 'client/power.js',
        why: 'power.getAllReactors: the sort comparator answered 1 both ways for reactors in the same location',
        find: `			if (a.location < b.location) {
				return -1;
			} else {
				return 1;
			}`,
        replace: `			if (a.location < b.location) {
				return -1;
			} else if (a.location > b.location) {
				return 1;
			}
			return 0;`
    }
];
