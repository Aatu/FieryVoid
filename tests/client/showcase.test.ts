/**
 * Ship editor's showcase (client-ts/editor/showcase.ts): every ship of the faction is shown - with its 3D model, or
 * its flat 2D image where it has none - so the list shows which still need a model (user 2026-12-19).
 */
import { describe, expect, it } from 'vitest';
import { showcaseShips } from '../../source/public/client-ts/editor/showcase';
import { shipIsCustom } from '../../source/public/client-ts/editor/shipEditor';

const ship = (phpclass: string, shipClass: string, canvasSize?: number, flight?: boolean) => ({ phpclass, shipClass, canvasSize, flight });

describe('showcaseShips', () => {
    const all = [
        ship('Small', 'Small', 100),
        ship('Fighter B', 'Beta', 60, true),
        ship('Big', 'Big', 300),
        ship('Mid A', 'Alpha mid', 200),
        ship('Mid B', 'Bravo mid', 200),
        ship('Plain', 'Plain'), // no canvasSize: counted as 200
        ship('Fighter A', 'Alpha', 60, true)
    ];
    const modelled = new Set(['Big', 'Fighter A']);

    it('keeps ships without a model: all of them are shown', () => {
        const { ships, fighters } = showcaseShips(all, (c) => modelled.has(c));
        expect(ships.length + fighters.length).toBe(all.length);
    });

    it('ships biggest image first (then by name, no size counted as 200); fighters by name', () => {
        const { ships, fighters } = showcaseShips(all, (c) => modelled.has(c));
        expect(ships.map((s) => s.phpclass)).toEqual(['Big', 'Mid A', 'Mid B', 'Plain', 'Small']);
        expect(fighters.map((s) => s.phpclass)).toEqual(['Fighter A', 'Fighter B']);
    });

    it('counts the ships and fighters without a model', () => {
        expect(showcaseShips(all, (c) => modelled.has(c)).missing).toBe(5);
        expect(showcaseShips(all, () => true).missing).toBe(0);
        expect(showcaseShips([], () => false)).toEqual({ ships: [], fighters: [], missing: 0 });
    });

    it('does not reorder the list it is given', () => {
        const before = all.map((s) => s.phpclass);
        showcaseShips(all, () => false);
        expect(all.map((s) => s.phpclass)).toEqual(before);
    });
});

describe('shipIsCustom (the showcase tooltip\'s "(custom)", as the editor\'s ship list marks a ship)', () => {
    it('an unofficial ship of an official faction is custom', () => {
        expect(shipIsCustom({ unofficial: true }, 'Narn Regime')).toBe(true);
    });
    it('an official ship, or another unofficial flag (\'S\'), is not', () => {
        expect(shipIsCustom({ unofficial: false }, 'Narn Regime')).toBe(false);
        expect(shipIsCustom({}, 'Narn Regime')).toBe(false);
        expect(shipIsCustom({ unofficial: 'S' }, 'Narn Regime')).toBe(false);
    });
    it('a custom faction\'s own ships are not marked', () => {
        expect(shipIsCustom({ unofficial: true }, 'Custom Ships')).toBe(false);
    });
});
