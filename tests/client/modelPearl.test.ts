/**
 * The pearl skin's settings (renderer/modelPearl.ts): a level's own fields (img/3d/ships.json "pearl": a class's, a
 * faction's), what a bad field becomes, and how the levels stack - the class's over the faction's over the defaults,
 * each blotch layer's fields on their own.
 */
import { describe, expect, it } from 'vitest';
import { BLOTCH_DEFAULTS, PEARL_DEFAULTS, parsePearlOverrides, parsePearls, resolvePearl, resolvePearlFields } from '../../source/public/client-ts/renderer/modelPearl';
import { parseCustomization } from '../../source/public/client-ts/renderer/playerEditable';
import { withCustomization } from '../../source/public/client-ts/renderer/shipModels3D';
import type { ModelSettings } from '../../source/public/client-ts/renderer/shipModelCatalog';

describe('pearl settings', () => {
    it('keeps the well-formed fields only, colours lower case', () => {
        expect(parsePearlOverrides({
            on: true, tint: 0.4, swirls: 0, noseColour: '#0A1450', layers: 2, glow: 1, nose: 'yes',
            blotches: { 1: { size: 10, colour: '#ABCDEF', cover: 2 }, 4: { size: 3 }, 0: { glow: 1 } }
        })).toEqual({ on: true, tint: 0.4, noseColour: '#0a1450', layers: 2, blotches: { 1: { size: 10, colour: '#abcdef' } } });
        expect(parsePearlOverrides({ layers: 1.5 })).toEqual({});
        expect(parsePearls({ Hull: { on: true }, Fin: { glow: 1 }, '': { on: true } })).toEqual({ Hull: { on: true } });
    });

    it('stacks the class over the faction over the defaults, layer fields each on their own', () => {
        const faction = { on: true, tint: 0.2, layers: 2, blotches: { 1: { size: 20, cover: 0.3 } } };
        const own = { tint: 0.7, blotches: { 1: { size: 5 } } };
        const fields = resolvePearlFields(faction, own);
        expect(fields.tint).toBe(0.7);
        expect(fields.swirls).toBe(PEARL_DEFAULTS.swirls);
        expect(fields.blotches).toEqual([BLOTCH_DEFAULTS, { ...BLOTCH_DEFAULTS, size: 5, cover: 0.3 }]);
        expect(resolvePearlFields(undefined, undefined)).toEqual({ ...PEARL_DEFAULTS, blotches: [BLOTCH_DEFAULTS] });
    });

    it('is drawn only when a level turns it on; the class may turn the faction\'s off', () => {
        expect(resolvePearl(undefined, { tint: 0.3 })).toBeNull();
        expect(resolvePearl({ on: true }, { on: false })).toBeNull();
        expect(resolvePearl({ on: true, nose: false, filmMin: 100 }, { layers: 0 })).toEqual({
            iridescence: PEARL_DEFAULTS.iridescence, thickness: [100, PEARL_DEFAULTS.filmMax], tint: PEARL_DEFAULTS.tint,
            swirls: PEARL_DEFAULTS.swirls, roughness: PEARL_DEFAULTS.roughness, reflections: PEARL_DEFAULTS.reflections,
            nose: null, blotches: []
        });
    });

    it('takes a player\'s nose and blotch colours (Appearance) over the class\'s, by layer; a nose the class has not stays off', () => {
        expect(parseCustomization({ decal: { Hull: { pearlNose: '#AA0000', pearlBlotches: ['#00FF00'] } } }))
            .toEqual({ decal: { Hull: { pearlNose: '#aa0000', pearlBlotches: { 0: '#00ff00' } } } });
        const pearl = resolvePearl({ on: true, layers: 2 }, undefined)!;
        const settings = { materials: {}, decal: {}, pearl: { Hull: pearl, Fin: { ...pearl, nose: null } } } as unknown as ModelSettings;
        const out = withCustomization(settings, { decal: { Hull: { pearlNose: '#aa0000', pearlBlotches: { 1: '#00ff00' } }, Fin: { pearlNose: '#aa0000' } } })!;
        expect(out.pearl.Hull!.nose!.colour).toBe('#aa0000');
        expect(out.pearl.Hull!.blotches.map((b) => b.colour)).toEqual([BLOTCH_DEFAULTS.colour, '#00ff00']);
        expect(out.pearl.Fin!.nose).toBeNull();
        expect(settings.pearl.Hull!.nose!.colour).toBe(PEARL_DEFAULTS.noseColour); // the class's own untouched
    });
});
