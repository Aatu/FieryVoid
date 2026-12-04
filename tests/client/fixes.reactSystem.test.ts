/**
 * ts-client-fixes, React system menus (TYPESCRIPT_CLIENT_REFACTOR.md, React batches 2-10).
 *
 * ApplyDamageMenu's Repair (+) ticker is a styled div, so its `disabled` only greyed it: on a destroyed system a click
 * still stepped the remaining health from 0 to 1 and un-destroyed it, bypassing the health the Destroy box remembers.
 * The TS click now does nothing on a destroyed system (untick Destroy to bring it back). Legacy React files are not
 * patched (support/legacyFixes covers only the vm-loaded legacy sources), so raw legacy is checked for the old result
 * and reactApplyDamageMenu.compare.test.ts no longer clicks + on a destroyed system.
 */
import { describe, expect, it } from 'vitest';
import LegacyApplyDamageMenu from 'legacyReact/system/ApplyDamageMenu';
import TsApplyDamageMenu from '../../source/public/client-ts/UI/reactJs/system/ApplyDamageMenu';
import { click, runComponent, type ComponentScenario, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** One bought ship with one 6-box system, its damage entry `entry`, and a battleDamage that logs the writes. */
function scenario(entry: { d?: number; k?: number }): ComponentScenario {
    return {
        label: 'repair',
        setup: (tools: WorldTools) => {
            const system = { id: 3, name: 'laser', displayName: 'Laser', maxhealth: 6 };
            const ship = { id: 1, name: 'Ship', systems: [system] };
            let current: Any = { ...entry };
            const battleDamage = {
                KIND_SYSTEM: 'system',
                getEntry: () => current,
                isIndestructible: () => false,
                rememberHealth: () => undefined,
                healthMemory: () => 0,
                // the criticals section below the damage row: nothing to show
                PARAM_CRITICALS: {}, MAX_CRIT_PARAM: 9, catalogueFor: () => null, loadCatalogue: () => undefined,
                critLabel: () => '', critLimit: () => 1, offerableCriticals: () => [], rememberCriticals: () => [],
                setCriticals: () => undefined,
                setSystem: tools.spy('battleDamage.setSystem', (_ship: Any, _id: Any, value: Any) => { current = { ...value }; })
            };
            return { props: { ship, system }, globals: { battleDamage } };
        },
        steps: [{
            label: 'repair',
            run: (c) => {
                const repair = c.querySelector('[title="Repair"]');
                if (repair) click(repair);
            }
        }],
        outgoing: (e) => e[1] === 'battleDamage.setSystem'
    };
}

describe('ApplyDamageMenu: Repair on a destroyed system', () => {
    it('TS does nothing; raw legacy brought the system back at 1', () => {
        const ts = runComponent(TsApplyDamageMenu, scenario({ d: 6, k: 1 }));
        const legacy = runComponent(LegacyApplyDamageMenu, scenario({ d: 6, k: 1 }));
        expect(ts.calls).toEqual([]);
        expect(legacy.calls).toHaveLength(1);
        expect(JSON.stringify(legacy.calls[0])).toContain('"d":5');
        expect(JSON.stringify(legacy.calls[0])).toContain('"k":0');
    });

    it('on a damaged system both still repair one box', () => {
        const ts = runComponent(TsApplyDamageMenu, scenario({ d: 2 }));
        const legacy = runComponent(LegacyApplyDamageMenu, scenario({ d: 2 }));
        expect(ts.calls).toEqual(legacy.calls);
        expect(ts.calls).toHaveLength(1);
        expect(JSON.stringify(ts.calls[0])).toContain('"d":1');
    });
});
