/** Legacy patches for the ts-client-fixes "deployment" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const deploymentFixes: LegacyFix[] = [
    {
        file: 'client/renderer/phaseStrategy/AutoDeploy.js',
        why: 'AutoDeploy Shuffle: a press while a plan is out no longer counts the seed up (it skipped a layout)',
        find: `            var groups = groupsInput ? (parseInt(groupsInput.value, 10) || 1) : 1;
            _shuffleSeed++;`,
        replace: `            if (_busy) return;
            var groups = groupsInput ? (parseInt(groupsInput.value, 10) || 1) : 1;
            _shuffleSeed++;`
    }
];
