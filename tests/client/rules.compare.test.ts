/**
 * Legacy vs TS: SimultaneousMovementRule, damageManager, playerManager and gameInfoManager.
 * gamedata, shipManager and fleetListManager are still legacy; both worlds get identical stubs
 * built from the same seeded data.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { damageManager } from '../../source/public/client-ts/damage';
import { simultaneousMovementRule } from '../../source/public/client-ts/gameRules/SimultaneousMovementRule';
import { playerManager } from '../../source/public/client-ts/player';
import { gameInfoManager } from '../../source/public/client-ts/UI/gameInfo';
import { expectSameForAll, generate } from './support/compare';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys } from './support/plain';
import { createRandom } from './support/random';

let legacy: LegacyWorld;

beforeAll(() => {
    legacy = createLegacyWorld(['client/gameRules/SimultaneousMovementRule.js', 'client/damage.js', 'client/player.js', 'client/UI/gameInfo.js']);
});

afterEach(() => {
    delete (window as Partial<Window>).gamedata;
    delete (window as Partial<Window>).shipManager;
});

/** Give both worlds the same stubs. */
function stub(globals: Record<string, unknown>): void {
    Object.assign(legacy, globals);
    Object.assign(window, globals);
}

it('published objects have the same shape as the legacy ones', () => {
    expect(forInKeys(simultaneousMovementRule)).toEqual(forInKeys(legacy.SimultaneousMovementRule));
    expect(Object.keys(damageManager)).toEqual(Object.keys(legacy.damageManager));
    expect(Object.keys(playerManager)).toEqual(Object.keys(legacy.playerManager));
    expect(Object.keys(gameInfoManager)).toEqual(Object.keys(legacy.gameInfoManager));
});

describe('SimultaneousMovementRule', () => {
    it('categories, active and not-yet-moved ships, movement groups', () => {
        const rnd = createRandom(5001);
        const cases = generate(1500, () => {
            const activeIni = generate(rnd.int(0, 3), () => rnd.int(0, 200));
            return {
                categories: rnd.pick([undefined, 0, 1, 2, 3, 4, 7, 10, 200]),
                activeIni,
                terrain: rnd.chance(0.1), turn: rnd.int(1, 5), deployedTurn: rnd.int(0, 6), order: rnd.pick([0, -1, 1, 2, 5, 12]),
                ship: { iniative: rnd.pick([0, 50, 66, 100, 133, 150, rnd.int(0, 200), ...activeIni]), mine: rnd.chance(0.1), shipSizeClass: rnd.int(-1, 3), userid: rnd.int(-1, 3) }
            };
        });
        const run = (rule: LegacyWorld) => (c: (typeof cases)[number]) => {
            stub({
                gamedata: {
                    rules: { initiativeCategories: c.categories }, turn: c.turn,
                    getActiveShips: () => c.activeIni.map((iniative) => ({ iniative })), // a fresh array: the rule pop()s it
                    isTerrain: () => c.terrain
                },
                shipManager: { getTurnDeployed: () => c.deployedTurn, getIniativeOrder: () => c.order }
            });
            return [rule.getShipCategoryIndex(c.ship), rule.isActiveMovementShip(c.ship), rule.getMovementGroup(c.ship), rule.isNotYetMovedShip(c.ship)];
        };
        expectSameForAll('SimultaneousMovementRule', cases, run(legacy.SimultaneousMovementRule), run(simultaneousMovementRule));
    });
});

describe('damageManager', () => {
    it('getDamage and getTurnDestroyed, including fighters, structure and undestroy', () => {
        const rnd = createRandom(5002);
        const entry = () => ({
            damage: rnd.int(0, 30), armour: rnd.int(0, 10), turn: rnd.int(1, 9),
            destroyed: rnd.chance(0.2), undestroyed: rnd.chance(0.1)
        });
        const cases = generate(1500, () => {
            const entries = generate(rnd.int(0, 6), entry);
            const asObject = rnd.chance(0.3);
            const system = {
                id: 1, maxhealth: rnd.int(1, 60), location: rnd.int(0, 4), fighter: rnd.chance(0.25),
                damage: asObject ? Object.fromEntries(entries.map((e, i) => [`k${i}`, e])) : entries
            };
            const structure = rnd.pick(['none', 'self', 'other']);
            return {
                system: rnd.chance(0.03) ? null : system,
                crits: { DisengagedFighter: rnd.chance(0.2) ? { turn: 3 } : null, DockedFighter: rnd.chance(0.2) ? { turn: 4 } : null, SplitLaunchedFighter: rnd.chance(0.2) ? { turn: 5 } : null },
                structure,
                structureDamage: generate(rnd.int(0, 3), entry)
            };
        });
        const run = (manager: LegacyWorld) => (c: (typeof cases)[number]) => {
            const other = { id: 2, maxhealth: 50, location: 0, damage: c.structureDamage };
            stub({
                shipManager: {
                    criticals: { getCritical: (_s: unknown, name: keyof typeof c.crits) => c.crits[name] },
                    systems: { getStructureSystem: () => (c.structure === 'none' ? null : c.structure === 'self' ? c.system : other) }
                }
            });
            const ship = { id: 9 };
            return [
                (() => { try { return manager.getDamage(ship, c.system); } catch (e) { return `threw ${(e as Error).message}`; } })(),
                manager.getTurnDestroyed(ship, c.system)
            ];
        };
        expectSameForAll('damageManager', cases, run(legacy.damageManager), run(damageManager));
    });
});

describe('playerManager and gameInfoManager', () => {
    it('slot lookups and prepare()', () => {
        const rnd = createRandom(5003);
        const cases = generate(800, () => {
            const slots = generate(rnd.int(0, 6), (i) => ({ slot: i + 1, playerid: rnd.pick([0, null, rnd.int(1, 9), String(rnd.int(1, 9))]), playername: `p${i}` }));
            return {
                slots: rnd.chance(0.3) ? Object.fromEntries(slots.map((s) => [`s${s.slot}`, s])) : slots,
                thisplayer: rnd.pick([1, 2, '3', -1, null]),
                id: rnd.pick([1, 2, '3', 7, null]),
                slot: slots.length ? rnd.pick(slots) : { slot: 0, playerid: 0, playername: '' }
            };
        });
        const run = (manager: LegacyWorld) => (c: (typeof cases)[number]) => {
            stub({ gamedata: { slots: c.slots, thisplayer: c.thisplayer } });
            return [manager.isOccupiedSlot(c.slot), manager.getPlayerInSlot(c.slot), manager.isInGame(), manager.getSlotById(c.id)];
        };
        expectSameForAll('playerManager', cases, run(legacy.playerManager), run(playerManager));

        const run2 = (manager: LegacyWorld) => () => {
            const log: string[] = [];
            stub({ fleetListManager: { prepare: () => log.push('prepare') } });
            manager.prepare();
            return log;
        };
        expectSameForAll('gameInfoManager', [0], run2(legacy.gameInfoManager), run2(gameInfoManager));
    });
});
