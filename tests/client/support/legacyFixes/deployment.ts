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
    },
    {
        file: 'client/renderer/phaseStrategy/ReinforcementEntry.js',
        why: 'Manage Reinforcements: a press while the (non-modal) menu is open is ignored instead of stacking a second copy',
        find: `    function manageReinforcements() {
        var candidates = openerCandidates();`,
        replace: `    function manageReinforcements() {
        if (_menuEl && document.body.contains(_menuEl)) { refreshMenu(); return; }
        var candidates = openerCandidates();`
    },
    {
        file: 'client/renderer/phaseStrategy/ReinforcementEntry.js',
        why: 'Manage Reinforcements: remember the open menu (see the patch above)',
        find: `        _menuRefresh = function () {
            if (!document.body.contains(e[0])) { _menuRefresh = null; return; }`,
        replace: `        _menuEl = e[0];
        _menuRefresh = function () {
            if (!document.body.contains(e[0])) { _menuRefresh = null; return; }`
    },
    {
        file: 'client/renderer/phaseStrategy/ReinforcementEntry.js',
        why: 'Manage Reinforcements: the open menu element (see the patches above)',
        find: `    var _menuRefresh = null;`,
        replace: `    var _menuRefresh = null;
    var _menuEl = null;`
    }
];
