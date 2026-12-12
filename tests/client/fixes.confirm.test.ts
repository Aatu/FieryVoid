/**
 * ts-client-fixes: confirm.js dialogs closed themselves with `$(".confirm").remove()`, which removes EVERY open dialog:
 * another dialog underneath, and the error or next dialog that the closing dialog's own callback had just opened
 * (most handlers run the callback first). Each now removes only its own element. Checked against explicit expectations
 * and recordings (data/recorded/fixes.confirm.*.json, recorded while still compared with the UNPATCHED legacy where it
 * worked and the patched legacy, support/legacyFixes, everywhere).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createConfirm } from '../../source/public/client-ts/UI/confirm';
import { loadJQuery } from './support/legacyWorld';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;
const w = window as Any;
const savedConfirm = w.confirm;
afterEach(() => { w.confirm = savedConfirm; document.body.innerHTML = ''; });

function confirmOf(): Any {
    $.fx.off = true;
    w.confirm = createConfirm();
    return w.confirm;
}

/** Open a dialog over a bystander dialog, click `button` in it, and report which dialogs are left. */
function closeOne(open: (C: Any, calls: string[]) => void, button: string) {
    document.body.innerHTML = '<div class="confirm bystander">underneath</div>';
    const C = confirmOf();
    const calls: string[] = [];
    open(C, calls);
    const own = $('.confirm').not('.bystander');
    expect(own.length, 'the dialog opened').toBe(1);
    $(button, own).first().trigger('click');
    return { left: $('.confirm').toArray().map((el: Any) => el.className), calls };
}

const noop = () => undefined;
const DIALOGS: Array<[string, (C: Any, calls: string[]) => void, string]> = [
    ['error OK', (C, calls) => C.error('Bad', () => calls.push('ok')), '.confirmok'],
    ['confirm OK', (C, calls) => C.confirm('Sure?', () => calls.push('ok'), () => calls.push('cancel')), '.confirmok'],
    ['confirm Cancel', (C, calls) => C.confirm('Sure?', () => calls.push('ok'), () => calls.push('cancel')), '.confirmcancel'],
    ['confirmWithOptions yes', (C, calls) => C.confirmWithOptions('Which?', 'Yes', 'No', (v: boolean) => calls.push(`option ${v}`)), '.confirmokoption'],
    ['confirmWithOptions no', (C, calls) => C.confirmWithOptions('Which?', 'Yes', 'No', (v: boolean) => calls.push(`option ${v}`)), '.confirmcanceloption'],
    ['confirmOrSurrender OK', (C, calls) => C.confirmOrSurrender('Commit?', () => calls.push('commit'), () => calls.push('surrender')), '.confirmok'],
    ['confirmOrSurrender Cancel', (C, calls) => C.confirmOrSurrender('Commit?', () => calls.push('commit'), () => calls.push('surrender')), '.confirmcancel'],
    ['confirmOrSurrender Surrender', (C, calls) => C.confirmOrSurrender('Commit?', () => calls.push('commit'), () => calls.push('surrender')), '.surrender'],
    ['askForMultipleValues Cancel', (C, calls) => C.askForMultipleValues('How many?', [{ name: 'a', label: 'A', value: 1 }], () => calls.push('values')), '.confirmcancel'],
    ['showSaveFleet Cancel', (C, calls) => C.showSaveFleet(() => calls.push('save'), {}), '.confirmcancel'],
    ['showLoadFleet OK', (C, calls) => C.showLoadFleet('Fleet', {}, () => calls.push('load')), '.confirmok'],
    ['showLoadFleet Cancel', (C, calls) => C.showLoadFleet('Fleet', {}, () => calls.push('load')), '.confirmcancel']
];

describe('confirm.js dialogs close only themselves', () => {
    for (const [label, open, button] of DIALOGS) {
        it(label, async () => {
            const ts = closeOne(open, button);
            await expectRecorded(ts, `fixes.confirm.${label.replace(/ /g, '_')}`);
            expect(ts.left).toEqual(['confirm bystander']);
        });
    }

    it('the dialog a callback opens survives its parent closing (raw legacy removed it at once)', async () => {
        const run = () => {
            document.body.innerHTML = '';
            const C = confirmOf();
            C.confirm('Commit?', noop);
            // confirm's OK removes the dialog BEFORE the callback; error's OK runs the callback first: the next error is opened, then removed
            C.error('First', () => C.error('Second', noop));
            $('.confirm.error').filter((_: number, el: Any) => $(el).text().includes('First')).find('.confirmok').trigger('click');
            return $('.confirm').toArray().map((el: Any) => $(el).children('span').first().text());
        };
        const ts = run();
        expect(ts).toEqual(['Commit?', 'Second']);
        await expectRecorded(ts, 'fixes.confirm.callbackDialog');
    });
});

describe('confirm.error closes before its callback runs', () => {
    const run = () => {
        document.body.innerHTML = '';
        const C = confirmOf();
        const calls: string[] = [];
        C.error('Bad', () => { calls.push(`callback, dialogs up: ${$('.confirm').length}`); throw new Error('callback failed'); });
        let thrown = '';
        try { $('.confirm .confirmok').trigger('click'); } catch (err) { thrown = (err as Error).message; }
        return { left: $('.confirm').length, calls, thrown };
    };
    it('a throwing callback no longer leaves the error up (raw legacy kept it, its OK re-running the callback)', async () => {
        const ts = run();
        expect(ts).toEqual({ left: 0, calls: ['callback, dialogs up: 0'], thrown: 'callback failed' });
        await expectRecorded(ts, 'fixes.confirm.throwingCallback');
    });
    it('a callback that does not throw: the same as before, the dialog gone and the callback run once', async () => {
        const ok = () => {
            document.body.innerHTML = '';
            const C = confirmOf();
            const calls: number[] = [];
            C.error('Fine', () => calls.push(1));
            $('.confirm .confirmok').trigger('click');
            return { left: $('.confirm').length, calls };
        };
        const ts = ok();
        await expectRecorded(ts, 'fixes.confirm.plainCallback');
        expect(ts).toEqual({ left: 0, calls: [1] });
    });
});

describe('hangarLaunchNoSplit: a Split row over its limit is trimmed, no runaway recursion', () => {
    /** One carrier, one bay of 6 default shuttles (Split offered). `subValue` is put in the one split flight's box WITHOUT an
     * input/change event (so its own clamp does not run); then the Docking Bay section reports a change (refitBayConflicts). */
    const run = (subValue: number, held: boolean) => {
        document.body.innerHTML = '';
        const gamedata = { isDefaultShuttleEntry: () => true };
        let C: Any;
        let refits = 0;
        const saved = w.gamedata;
        w.gamedata = gamedata; C = createConfirm(); w.confirm = C;
        let onChange: Any = null;
        C.appendLcvLaunchSection = () => ({ commit: noop, hasOverflow: () => false });
        C.appendBayShipLaunchSection = (_c: Any, _s: Any, opts: Any) => {
            onChange = opts.onChange;
            return {
                selectedBayIds: () => { if (++refits > 300) throw new Error('runaway refit loop'); return held ? { 5: true } : {}; },
                refit: noop, commit: noop, hasOverflow: () => null
            };
        };
        try {
            const hangar = { id: 5, name: 'hangar', maxhealth: 12, output: 6, location: 0, hangarUsage: [{ phpclass: 'Shuttle', name: 'Shuttle', flightSize: 6 }] };
            C.hangarLaunchNoSplit({ id: 1, name: 'Carrier', systems: [hangar] }, [hangar]);
            $('.confirm .launchSplitChk').trigger('click');
            const sub = $('.confirm .launchSplitInput');
            sub.val(String(subValue));
            refits = 0;
            let thrown = '';
            try { onChange(); } catch (err) { thrown = (err as Error).message; }
            return { thrown, sub: sub.val(), main: $('.confirm .launchSize').first().val(), split: $('.confirm .launchSplitChk').prop('checked') };
        } finally { w.gamedata = saved; }
    };
    it('sub-inputs above the limit: raw legacy recursed until stopped; now trimmed to the limit', async () => {
        const ts = run(9, false);
        expect(ts).toEqual({ thrown: '', sub: '6', main: '6', split: true });
        await expectRecorded(ts, 'fixes.confirm.splitOverLimit');
    });
    it('within the limit, or the bay held (Split folded away): unchanged', async () => {
        const rec: unknown[] = [];
        for (const [v, held] of [[4, false], [6, false], [9, true], [3, true]] as const) {
            const ts = run(v, held);
            rec.push([v, held, ts]);
            expect(ts.thrown).toBe('');
        }
        await expectRecorded(rec, 'fixes.confirm.splitWithinLimit');
    });
});
