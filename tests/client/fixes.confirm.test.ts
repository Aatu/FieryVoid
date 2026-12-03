/**
 * ts-client-fixes: confirm.js dialogs closed themselves with `$(".confirm").remove()`, which removes EVERY open dialog:
 * another dialog underneath, and the error or next dialog that the closing dialog's own callback had just opened
 * (most handlers run the callback first). Each now removes only its own element. Checked against the UNPATCHED legacy
 * (it removes everything) and the patched legacy (support/legacyFixes.ts, which the comparison tests run).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createConfirm } from '../../source/public/client-ts/UI/confirm';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;
const w = window as Any;
const savedConfirm = w.confirm;
afterEach(() => { w.confirm = savedConfirm; document.body.innerHTML = ''; });

type Kind = 'raw' | 'patched' | 'ts';
function confirmOf(kind: Kind): Any {
    $.fx.off = true;
    if (kind === 'ts') { w.confirm = createConfirm(); return w.confirm; }
    const W = createLegacyWorld(['client/hangarShared.js', 'client/UI/confirm.js'],
        { $, jQuery: $, document, innerWidth: window.innerWidth, innerHeight: window.innerHeight, gamedata: {}, shipManager: {} }, kind === 'raw');
    return W.confirm;
}

/** Open a dialog over a bystander dialog, click `button` in it, and report which dialogs are left. */
function closeOne(kind: Kind, open: (C: Any, calls: string[]) => void, button: string) {
    document.body.innerHTML = '<div class="confirm bystander">underneath</div>';
    const C = confirmOf(kind);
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
        it(label, () => {
            const raw = closeOne('raw', open, button);
            const ts = closeOne('ts', open, button);
            expect(raw.left, 'raw legacy removed the bystander too').toEqual([]);
            expect(ts.left).toEqual(['confirm bystander']);
            expect(ts.calls).toEqual(raw.calls); // the same callbacks ran
            expect(closeOne('patched', open, button)).toEqual(ts);
        });
    }

    it('the dialog a callback opens survives its parent closing (raw legacy removed it at once)', () => {
        const run = (kind: Kind) => {
            document.body.innerHTML = '';
            const C = confirmOf(kind);
            C.confirm('Commit?', noop);
            // confirm's OK removes the dialog BEFORE the callback; error's OK runs the callback first: the next error is opened, then removed
            C.error('First', () => C.error('Second', noop));
            $('.confirm.error').filter((_: number, el: Any) => $(el).text().includes('First')).find('.confirmok').trigger('click');
            return $('.confirm').toArray().map((el: Any) => $(el).children('span').first().text());
        };
        expect(run('raw')).toEqual([]);
        const ts = run('ts');
        expect(ts).toEqual(['Commit?', 'Second']);
        expect(run('patched')).toEqual(ts);
    });
});
