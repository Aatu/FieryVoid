import { describe, expect, it } from 'vitest';
import { CLIENT_TS_PHASE, registerClientTs } from '../../source/public/client-ts/clientInfo';

// Phase 0 smoke test: proves Vitest, jsdom and TypeScript are wired together.
describe('registerClientTs', () => {
    it('publishes the page and phase on window', () => {
        const info = registerClientTs('game');

        expect(window.fvClientTs).toBe(info);
        expect(info).toEqual({ page: 'game', phase: CLIENT_TS_PHASE });
        expect(Object.isFrozen(info)).toBe(true);
    });

    it('can target another window object', () => {
        const target = {} as Window;
        registerClientTs('lobby', target);

        expect(target.fvClientTs).toEqual({ page: 'lobby', phase: CLIENT_TS_PHASE });
    });
});
