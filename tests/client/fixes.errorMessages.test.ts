/**
 * The server error box. Game 8165 (2026-12-19): the server refused a player's turn with a readable message ("Orders refused:
 * Command White Star #4 (#62520) - power: reactor deficit of 7 ..."), but the player saw only "SERVER ERROR / AJAX error: null".
 * submitGamedata passes the server's message as errorAjax's third argument with a null xhr and status, and errorAjax showed
 * only "AJAX error: " + status. Now:
 *  - errorAjax shows the server's message when it has one, and a plain sentence (no "AJAX") when the request itself failed;
 *  - confirm.exception heads a refusal of orders "Server validation of orders failed", without the "Orders refused:" prefix.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { requestErrorText } from '../../source/public/client-ts/ajaxInterface';
import { createConfirm, orderRefusal } from '../../source/public/client-ts/UI/confirm';
import { loadJQuery } from './support/pageGlobals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const savedConfirm = w.confirm;
afterEach(() => { w.confirm = savedConfirm; document.body.innerHTML = ''; });

const REFUSAL = 'Orders refused: Command White Star #4 (#62520) - power: reactor deficit of 7 while 25 power can still be switched off.';

describe('requestErrorText (errorAjax)', () => {
    it('a reply\'s own error message is shown as it is', () => {
        expect(requestErrorText(null, null, REFUSAL)).toBe(REFUSAL);
    });
    it('a failed request is described without "AJAX" or "null"', () => {
        const cases: Array<[Any, string | null, unknown]> = [
            [{ status: 0 }, 'timeout', 'timeout'],
            [{ status: 200 }, 'parsererror', 'SyntaxError'],
            [{ status: 0 }, 'abort', 'abort'],
            [{ status: 500 }, 'error', 'Internal Server Error'],
            [{ status: 0 }, 'error', ''],
            [null, null, undefined],
            [null, null, '']
        ];
        const texts = cases.map(([x, s, e]) => requestErrorText(x, s, e));
        expect(texts).toEqual([
            'The server did not answer in time. Please try again.',
            'The server\'s reply could not be read.',
            'The request to the server was cancelled.',
            'The server answered with an error (HTTP 500).',
            'Could not reach the server.',
            'Could not reach the server.',
            'Could not reach the server.'
        ]);
        for (const t of texts) expect(t).not.toMatch(/AJAX|null/);
    });
});

describe('orderRefusal', () => {
    it('recognises the server\'s refusals and drops their prefix', () => {
        expect(orderRefusal(REFUSAL)).toBe('Command White Star #4 (#62520) - power: reactor deficit of 7 while 25 power can still be switched off.');
        expect(orderRefusal('Orders refused: Vree (#3) - EW over budget.')).toBe('Vree (#3) - EW over budget.');
        expect(orderRefusal('Fleet refused: over the point limit.')).toBe('over the point limit.');
        expect(orderRefusal('Deployment validation failed: Illegal placement.')).toBe('Illegal placement.');
        expect(orderRefusal('Failed to validate EW')).toBe('Failed to validate EW');
    });
    it('anything else is not a refusal', () => {
        for (const e of ['A database error occurred on the server (log id 5).', 'Not logged in.', 'refused: x', undefined, null, 7]) {
            expect(orderRefusal(e)).toBeNull();
        }
    });
});

describe('confirm.exception', () => {
    const show = (data: Any) => {
        w.confirm = createConfirm();
        w.confirm.exception(data);
        const box = document.querySelector('.confirm.error')!;
        return { heading: box.querySelector('h2')!.textContent, text: box.textContent };
    };
    it('a refusal of orders: its own heading and the reason', () => {
        const r = show({ error: REFUSAL, code: 0, logid: 12 });
        expect(r.heading).toBe('Server validation of orders failed');
        expect(r.text).toContain('Command White Star #4 (#62520) - power: reactor deficit of 7');
        expect(r.text).not.toContain('Orders refused');
        expect(r.text).toContain('Log id: 12');
    });
    it('OK closes the box and its backdrop (the page behind it is usable again)', () => {
        show({ error: REFUSAL });
        expect(document.body.children.length).toBe(2); // the backdrop and the box
        (document.querySelector('.confirm.error .confirmok') as HTMLElement).click();
        expect(document.body.children.length).toBe(0);
    });
    it('any other error keeps SERVER ERROR and its text', () => {
        const r = show({ error: 'Not logged in.' });
        expect(r.heading).toBe('SERVER ERROR');
        expect(r.text).toContain('Not logged in.');
    });
});
