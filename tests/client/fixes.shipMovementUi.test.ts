/**
 * ts-client-fixes, the movement icons (UI/shipMovement.js, ShipMovementCallbacks.js): the r-click checks read the handler's
 * own e.which (legacy read the global `event`, so a callback run outside a native event - jQuery's .trigger(), a page script -
 * threw), and an icon's art drawn by an earlier draw no longer paints over a later one when its image loads late. As the other
 * fixes.* tests: the TS answers as the UNPATCHED legacy where it worked, as intended where it was wrong, and as the patched
 * legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { SHIP_MOVEMENT_MARKUP } from './support/shipMovementMarkup';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const FILES = ['client/ShipMovementCallbacks.js', 'client/UI/shipMovement.js'];
const KEYS = ['UI', 'ShipMovementCallbacks', 'shipManager', 'gamedata', 'graphics', 'Image', 'mathlib', 'matchMedia', 'weaponManager'];
const saved = new Map(KEYS.map((k) => [k, Object.getOwnPropertyDescriptor(w, k)]));
afterEach(() => {
    for (const k of KEYS) { const d = saved.get(k); if (d) Object.defineProperty(w, k, d); else delete w[k]; }
    document.body.innerHTML = '';
});

interface Env { log: unknown[]; images: HTMLImageElement[] }

/** The collaborators: a movement manager logging its orders (r-click loops end after two rounds), and graphics logging draws. */
function makeGlobals(env: Env) {
    let loops = 0;
    const order = (name: string) => (ship: Any, arg?: unknown) => { env.log.push([name, ship && ship.id, arg]); };
    const movement = {
        deleteMove: order('deleteMove'), doJink: order('doJink'), changeSpeed: order('changeSpeed'), doMove: order('doMove'), doMoveFully: order('doMoveFully'),
        canCancelMove: () => loops++ % 3 !== 2, canJink: () => loops++ % 3 !== 2
    };
    const FakeImage = function Image() { const img = document.createElement('img'); env.images.push(img); return img; };
    return {
        $: jq, jQuery: jq, Image: FakeImage,
        shipManager: { movement },
        gamedata: { gamephase: -1 },
        graphics: {
            clearSmallCanvas: (c: Any) => { env.log.push(['clear', c && c.id]); },
            drawAndRotate: (c: Any, _w: number, _h: number, _iw: number, _ih: number, _a: number, img: HTMLImageElement) => { env.log.push(['draw', c && c.id, img.getAttribute('src')]); }
        }
    };
}

function worlds() {
    const envs = { raw: { log: [], images: [] } as Env, patched: { log: [], images: [] } as Env, ts: { log: [], images: [] } as Env };
    const raw = createLegacyWorld(FILES, makeGlobals(envs.raw), true);
    const patched = createLegacyWorld(FILES, makeGlobals(envs.patched));
    for (const [k, v] of Object.entries(makeGlobals(envs.ts))) Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true });
    loadPortedFiles(FILES, window);
    return { raw, patched, ts: w as Any, envs };
}

// ------------------------------------------------------------------------------------------ r-click

describe('ShipMovementCallbacks: the r-click checks read the handler\'s own event', () => {
    const METHODS = ['cancelCallback', 'morejinkCallback', 'lessjinkCallback', 'accelCallback', 'deaccCallback', 'moveCallback'];
    const run = (W: Any, env: Env, name: string, which: number) => {
        env.log.length = 0;
        if (W.UI && W.UI.shipMovement) W.UI.shipMovement.lastUITime = null; //moveCallback's 100 ms debounce
        const ship: Any = { id: 7, movement: [{}, {}], deploymove: { speed: 4 } };
        const updates: unknown[] = [];
        const inst = new W.ShipMovementCallbacks(ship, (p: Any) => updates.push(p.ship.id));
        const e = { which, stopPropagation: () => undefined };
        const result = outcome(() => inst[name](e));
        return { result, log: toPlain(env.log), updates, speed: ship.deploymove.speed };
    };

    it('a left and a right click as raw legacy given the same global event; with no global event no longer throws', () => {
        const { raw, patched, ts, envs } = worlds();
        for (const name of METHODS) {
            for (const which of [1, 3]) {
                const got = run(ts, envs.ts, name, which);
                expect(run(patched, envs.patched, name, which), `${name} ${which}`).toEqual(got);
                expect(got.result, `${name} ${which}`).not.toHaveProperty('threw');
                raw.event = undefined;
                expect(run(raw, envs.raw, name, which).result, `${name} ${which} raw, no event`).toHaveProperty('threw');
                raw.event = { which };
                expect(run(raw, envs.raw, name, which), `${name} ${which} raw`).toEqual(got);
            }
        }
        expect(run(ts, envs.ts, 'accelCallback', 3).speed).toBe(10); //deployment r-click: max speed
        expect(run(ts, envs.ts, 'moveCallback', 3).log).toEqual([['doMoveFully', 7, undefined]]);
        expect(run(ts, envs.ts, 'moveCallback', 1).log).toEqual([['doMove', 7, undefined]]);
    });
});

// ------------------------------------------------------------------------------------------ late images

describe('UI.shipMovement.drawUIimage: a late image from an earlier draw no longer paints over a later one', () => {
    const run = (W: Any, env: Env, order: number[]) => {
        env.log.length = 0;
        env.images.length = 0;
        const a = { id: 'a' }, b = { id: 'b' };
        const S = W.UI.shipMovement;
        S.drawUIimage(a, 'first.png', 10, 0, 20);
        S.drawUIimage(b, 'other.png', 10, 0, 20);
        S.drawUIimage(a, 'second.png', 10, 0, 20);
        S.drawUIimage(null, 'none.png', 10, 0, 20); //getCanvas's null for an unknown id: drawn as before (the stubs take it)
        const imgs = env.images.slice();
        for (const i of order) imgs[i]!.dispatchEvent(new Event('load'));
        return toPlain(env.log);
    };

    it('in load order the last draw wins; out of order the earlier art is skipped (raw legacy painted it last)', () => {
        const { raw, patched, ts, envs } = worlds();
        for (const order of [[0, 1, 2, 3], [2, 1, 0, 3], [3, 2, 0, 1]]) {
            const got = run(ts, envs.ts, order);
            expect(run(patched, envs.patched, order), String(order)).toEqual(got);
            const lastOnA = (log: Any[]) => log.filter((r) => r[0] === 'draw' && r[1] === 'a').pop()[2];
            expect(lastOnA(got as Any[]), String(order)).toBe('second.png');
            expect(got as Any[], String(order)).not.toContainEqual(['draw', 'a', 'first.png']);
            expect(got as Any[]).toContainEqual(['draw', 'b', 'other.png']);
            expect(got as Any[]).toContainEqual(['draw', null, 'none.png']);
            const legacy = run(raw, envs.raw, order) as Any[];
            expect(legacy).toContainEqual(['draw', 'a', 'first.png']);
            expect(lastOnA(legacy)).toBe(order.indexOf(0) > order.indexOf(2) ? 'first.png' : 'second.png');
        }
    });
});

// ------------------------------------------------------------------------------------------ gravitic right turn

describe('UI.shipMovement.drawShipMovementUI: the gravitic right-turn icon asks about the right side', () => {
    /** Every movement query says no, except canGraviticTurn for the sides in `allowed` (a side-specific answer). */
    const globals = (allowed: boolean[], asked: unknown[]) => {
        const movement = new Proxy({}, { get: (_t, k) => (k === 'canGraviticTurn'
            ? (_ship: unknown, right: boolean) => { asked.push(right); return allowed.includes(right); }
            : () => false) });
        return {
            $: jq, jQuery: jq, document, Image: function Image() { return document.createElement('img'); },
            shipManager: new Proxy({ movement }, { get: (t: Any, k) => (k in t ? t[k] : () => 0) }),
            weaponManager: new Proxy({}, { get: () => () => false }),
            gamedata: { gamephase: 2 },
            mathlib: { getPointInDirection: () => ({ x: 0, y: 0 }), addToDirection: () => 0 },
            graphics: { getCanvas: () => null, clearSmallCanvas: () => undefined, drawAndRotate: () => undefined },
            matchMedia: () => ({ matches: false })
        };
    };
    /** raw: true = unpatched legacy, false = patched legacy, null = the TS port. */
    const draw = (raw: boolean | null, allowed: boolean[]) => {
        document.body.innerHTML = `<div id="host">${SHIP_MOVEMENT_MARKUP}</div>`;
        const asked: unknown[] = [];
        let W: Any;
        if (raw === null) {
            for (const [k, v] of Object.entries(globals(allowed, asked))) {
                if (k !== 'document') Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true });
            }
            loadPortedFiles(FILES, window);
            W = w;
        } else W = createLegacyWorld(FILES, globals(allowed, asked), raw);
        const ship = { id: 7, flight: true, movement: [{}] };
        const result = outcome(() => W.UI.shipMovement.drawShipMovementUI(ship, new W.ShipMovementCallbacks(ship, () => undefined)));
        const shown = (id: string) => document.getElementById(id)!.style.display !== 'none';
        return { result, asked, left: shown('graviticTurnLeft'), right: shown('graviticTurnRight') };
    };

    it('each icon follows its own side; raw legacy gated the right icon on the left side', () => {
        for (const allowed of [[], [false], [true], [false, true]]) {
            const got = draw(null, allowed);
            expect(draw(false, allowed), String(allowed)).toEqual(got);
            expect(got.result).not.toHaveProperty('threw');
            expect(got.asked).toEqual([false, true]);
            expect(got.left, String(allowed)).toBe(allowed.includes(false));
            expect(got.right, String(allowed)).toBe(allowed.includes(true));
            const legacy = draw(true, allowed);
            expect(legacy.asked).toEqual([false, false]);
            expect(legacy.right, String(allowed)).toBe(allowed.includes(false));
        }
    });
});
