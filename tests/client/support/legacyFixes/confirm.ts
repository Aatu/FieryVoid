/** Legacy patches for the ts-client-fixes "confirm" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const confirmFixes: LegacyFix[] = [
    {
        file: 'client/UI/confirm.js',
        why: 'confirm.error: the dialog closes before its callback runs (a callback that threw left it up for good)',
        // applied after the main list's `$(".confirm").remove()` -> `e.remove()` patch
        find: `        $(".confirmok", e).on("click", callback);
        $(".confirmok", e).on("click", function () {
            e.remove();
        });
        $(".confirmcancel", e).remove();`,
        replace: `        $(".confirmok", e).on("click", function () {
            e.remove();
        });
        $(".confirmok", e).on("click", callback);
        $(".confirmcancel", e).remove();`
    },
    {
        file: 'client/UI/confirm.js',
        why: 'hangarLaunchNoSplit refitBayConflicts: a Split row over its limit trims its sub-inputs too (updateBudgets and refitBayConflicts recursed without bound)',
        find: `                if (rowTotal(rd) > limit) {
                    rd.$input.val(limit);`,
        replace: `                if (rowTotal(rd) > limit) {
                    if (rd.splitActive && rd.splitInputs) {
                        var over = rowTotal(rd) - limit;
                        for (var j = rd.splitInputs.length - 1; j >= 0 && over > 0; j--) {
                            var sv = parseInt(rd.splitInputs[j].val() || 0, 10);
                            if (sv > 0) { var cut = Math.min(sv, over); rd.splitInputs[j].val(sv - cut); over -= cut; }
                        }
                    }
                    rd.$input.val(limit);`
    }
];
