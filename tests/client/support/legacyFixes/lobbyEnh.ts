/** Legacy patches for the ts-client-fixes "lobbyEnhancements, buyHelp, mapPreview" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

const FILE = 'client/lobbyEnhancements.js';
const T = (n: number) => '\t'.repeat(n);

/** The fighter ammo cases' per-magazine `totalRounds += enhCount`, moved after the craft loop (once per enhancement). */
const FIGHTER_ROUNDS_FIND = T(10) + 'totalRounds += enhCount;\n' + T(9) + '}\n' + T(8) + '});\n' + T(7) + '});\n' + T(6) + '}\n';
const FIGHTER_ROUNDS_REPLACE = T(9) + '}\n' + T(8) + '});\n' + T(7) + '});\n' + T(7) + 'totalRounds += enhCount;\n' + T(6) + '}\n';

/** MINE_AML/BML/CML: the server's Vedas names (AmmoVedasA/B/C) instead of one shared "Basic Mine" line. */
const vedas = (id: string, label: string): LegacyFix => ({
    file: FILE,
    why: `setEnhancementsShip ${id}: written as "- ${label}:" (the server's name), not "- Basic Mine:"`,
    after: `case '${id}'`,
    find: `if (special.includes("- Basic Mine: ")) {
									special = special.replace(/(- Basic Mine: )\\d+/, \`$1\${enhCount}\`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- Basic Mine: " + enhCount;`,
    replace: `if (special.includes("- ${label}: ")) {
									special = special.replace(/(- ${label}: )\\d+/, \`$1\${enhCount}\`);
									ammoMagazine.data["Special"] = special;
								} else {
									ammoMagazine.data["Special"] += "<br>- ${label}: " + enhCount;`
});

export const lobbyEnhFixes: LegacyFix[] = [
    {
        file: FILE,
        why: 'resetEnhancementMarkersShip: GUNSIGHT and the MINE_ACC/ARM/DMG/RANG/SIGN markers are reset (were never, so an edit lost them)',
        find: `					ship.exMrnEnhShip = false;
					break;
`,
        replace: `					ship.exMrnEnhShip = false;
					break;

				case 'GUNSIGHT':
					ship.gunsightEnh = false;
					break;

				case 'MINE_ACC':
					ship.mineAccEnh = false;
					break;

				case 'MINE_ARM':
					ship.mineArmEnh = false;
					break;

				case 'MINE_DMG':
					ship.mineDmgEnh = false;
					break;

				case 'MINE_RANG':
					ship.mineRangEnh = false;
					break;

				case 'MINE_SIGN':
					ship.mineSignEnh = false;
					break;
`
    },
    {
        file: FILE,
        why: 'resetEnhancementMarkersShip: the AMMO_Z marker is reset',
        find: `						ship.ammoXEnh = false;
						break;
`,
        replace: `						ship.ammoXEnh = false;
						break;

					case 'AMMO_Z':
						ship.ammoZEnh = false;
						break;
`
    },
    {
        file: FILE,
        why: 'resetEnhancementMarkersShip: the MINE_AML/BML/CML markers are reset',
        find: `						ship.ammoMLWEnh = false;
						break;
`,
        replace: `						ship.ammoMLWEnh = false;
						break;

					case 'MINE_AML':
						ship.ammoAMLEnh = false;
						break;

					case 'MINE_BML':
						ship.ammoBMLEnh = false;
						break;

					case 'MINE_CML':
						ship.ammoCMLEnh = false;
						break;
`
    },
    {
        file: FILE,
        why: 'resetEnhancementMarkersFighter: the AMMO_DUM marker is reset',
        find: `					flight.fdEnh = false;
					break;
`,
        replace: `					flight.fdEnh = false;
					break;

				case 'AMMO_DUM':
					flight.fdumEnh = false;
					break;
`
    },
    {
        file: FILE,
        why: 'setEnhancementsFighter: totalRounds counts each bought missile once (was summed over every magazine of every craft, then added to each)',
        find: FIGHTER_ROUNDS_FIND,
        replace: FIGHTER_ROUNDS_REPLACE,
        count: 6
    },
    {
        file: FILE,
        why: 'setEnhancementsShip MARK_FERV: +1 toHitBonus per level, as the server (Enhancements.php MARK_FERV)',
        find: `//ship.toHitBonus += enhCount;`,
        replace: `ship.toHitBonus += enhCount;`
    },
    vedas('MINE_AML', 'Vedas-A'),
    vedas('MINE_BML', 'Vedas-B'),
    vedas('MINE_CML', 'Vedas-C')
];
