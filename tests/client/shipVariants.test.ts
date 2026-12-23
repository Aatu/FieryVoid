/**
 * Ship variants on the client (SHIP_VARIANTS_PLAN.md step 4c): a variant ship's static data is filed under
 * `phpclass#versionId` (model/shipVariants.ts), so a game finds its own data, and the lobby keeps two variants
 * of one class - and a variant and its class - apart: the Store rows, getShipByType, getShip and the buy dialog
 * all use that "store type". The pool's ships come with the page (window.variantBlueprints), not from the
 * faction loader. The server side is tests/server/shipVariantStore.php.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { factionPickerEntry } from '../../source/public/client-ts/gamelobby';
import { blueprintKey, variantPool } from '../../source/public/client-ts/model/shipVariants';
import { loadJQuery } from './support/pageGlobals';
import { ABSENT, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const POOL = 'Ship Variants';
const MODEL = ['client/model/ship.js', 'client/model/shipSystem.js', 'client/model/systemFactory.js', 'client/model/system/baseSystems.js'];

/** A Store blueprint: the plain G'Karith, or version 12 of a player's variant of it. */
function blueprint(variant: boolean): Any {
    return {
        id: 1, name: '', phpclass: 'Gkarith', faction: variant ? POOL : 'Narn Regime', shipClass: variant ? "G'Karith Refit" : "G'Karith Patrol Cruiser",
        pointCost: variant ? 520 : 500, forwardDefense: variant ? 14 : 15, variantOf: '', occurence: 'common', limited: 0, unofficial: false,
        isd: 2253, flight: false, systems: {}, enhancementOptions: [], notes: '',
        ...(variant ? { variantVersionId: 12, variantName: "G'Karith Refit", variantOwner: 'player<1>' } : {}),
    };
}

let world: PageWorld | undefined;
afterEach(() => { world?.restore(); world = undefined; });

describe('blueprintKey', () => {
    it('is the phpclass for a plain ship, phpclass#version for a variant', () => {
        expect(blueprintKey({ phpclass: 'Gkarith' })).toBe('Gkarith');
        expect(blueprintKey({ phpclass: 'Gkarith', variantVersionId: null })).toBe('Gkarith');
        expect(blueprintKey({ phpclass: 'Gkarith', variantVersionId: 12 })).toBe('Gkarith#12');
    });
    it('the pool is named by the page, else "Ship Variants"', () => {
        expect(variantPool()).toBe(POOL);
    });
});

describe('a game ship takes its own static data', () => {
    it('a variant ship reads phpclass#version, a plain ship of the same class its class', () => {
        world = tsPageWorld();
        world.set('staticShips', { 'Narn Regime': { Gkarith: blueprint(false), 'Gkarith#12': { ...blueprint(true), faction: 'Narn Regime' } } });
        loadPortedFiles(MODEL, window);
        const W = window as Any;
        const live = { id: 7, name: 'A', faction: 'Narn Regime', phpclass: 'Gkarith', userid: 3, slot: 1, team: 1, systems: {}, movement: [] };
        expect(new W.Ship({ ...live, variantVersionId: 12 }).forwardDefense).toBe(14);
        expect(new W.Ship(live).forwardDefense).toBe(15);
    });
});

describe('the lobby: the Ship Variants pool and store types', () => {
    function lobby(): Any {
        world = tsPageWorld();
        world.set('gamedata', ABSENT);
        world.set('variantBlueprints', { pool: POOL, buyable: { [POOL]: { 'Gkarith#12': blueprint(true) } }, inGame: {} });
        loadPortedFiles([...MODEL, 'client/gamelobby.js'], window);
        const gd = world.g.gamedata;
        gd.allShips = { 'Narn Regime': [new (window as Any).Ship(blueprint(false))] };
        return gd;
    }

    it('getShipByType: the variant by Class#version (its pool loaded on demand), the class by its phpclass', () => {
        const gd = lobby();
        expect(gd.getShipByType('Gkarith#12').forwardDefense).toBe(14);
        expect(gd.getShipByType('Gkarith').forwardDefense).toBe(15);
        expect(gd.getShipByType('Gkarith#13')).toBeFalsy(); //another version: not offered
    });

    it('getShip finds a pool ship by its store type', () => {
        const gd = lobby();
        gd.getShipByType('Gkarith#12'); //loads the pool
        expect(gd.getShip('Gkarith#12', POOL).shipClass).toBe("G'Karith Refit");
    });

    it('a Store row: buys and shows by store type, and names the owner (escaped)', () => {
        const gd = lobby();
        const row = gd.storeShipRow(blueprint(true), 'storeship', false, POOL, false, 1);
        expect(row.attr('data-shipclass')).toBe('Gkarith#12');
        expect(row.find('.lb-ship-owner').text()).toBe('player<1>');
        expect(row.find('.lb-ship-owner').html()).toBe('player&lt;1&gt;');
        expect(gd.storeShipRow(blueprint(false), 'storeship', false, 'Narn Regime', false, 1).attr('data-shipclass')).toBe('Gkarith');
    });

    it('the pool is its own faction in the picker: Other Factions, tier Other (shown under every tier filter that shows Other)', () => {
        const gd = lobby();
        const entry = factionPickerEntry(POOL, gd.getPowerRating(POOL));
        expect(entry.group).toBe('Other Factions');
        expect(entry.tier).toBe('Tier Other'); //an Unknown tier is hidden by the picker even under All
        expect(entry.isCustom).toBe(false);
    });
});

describe('ajaxInterface: the pool comes with the page', () => {
    it('getShipsForFaction(pool) answers from window.variantBlueprints, with no request', () => {
        world = tsPageWorld();
        world.set('variantBlueprints', { pool: POOL, buyable: { [POOL]: { 'Gkarith#12': blueprint(true) } }, inGame: {} });
        const requests: unknown[] = [];
        world.set('$', Object.assign(() => ({}), { ajax: (o: unknown) => { requests.push(o); return { done: () => ({ fail: () => ({}) }) }; } }));
        loadPortedFiles(['client/ajaxInterface.js'], window);
        let got: Any = null;
        world.g.ajaxInterface.getShipsForFaction(POOL, (data: Any) => { got = data; }, () => {});
        expect(Object.keys(got[POOL])).toEqual(['Gkarith#12']);
        expect(requests).toEqual([]);
    });
});
