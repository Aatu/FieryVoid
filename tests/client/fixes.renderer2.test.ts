/**
 * ts-client-fixes, renderer (second batch): HexTargetedWeaponFireAnimation built `new hexagon.Offset(x, y)` before its
 * "null x/y" guard, and Offset treats null as an object (null.q), so a hex-targeted fire order with a real null x/y threw
 * and stopped the replay. Now a null x/y reaches the guard (the shot lands on the shooter's own position), as a missing
 * x/y always did. As the other fixes.* tests: the TS answers as the UNPATCHED legacy where it was right, as intended where
 * it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['THREE', 'Animation', 'hexagon', 'HexTargetedWeaponFireAnimation', 'CameraPositionAnimation', 'TorpedoEffect', 'BlinkEffect', 'Explosion',
    'FireAnimationHelper', 'shipManager', 'weaponManager', 'coordinateConverter', 'ThoughtWave'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

const FILES = ['client/model/hexagon/Offset.js', 'client/renderer/animationStrategy/animation/Animation.js', 'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js'];

/** Recording fakes for everything the animation builds; positions are plain {x, y}. */
function globals(log: unknown[]) {
    // Logs where each piece aims: the camera's position, an effect's target or position.
    const record = (name: string, duration = 0) => class { constructor(a: Any, b: Any) { log.push([name, name === 'camera' ? a : (b.target ?? b.position)]); } getDuration() { return duration; } render() { /* */ } cleanUp() { /* */ } };
    return {
        THREE: { Color: class { constructor(...c: number[]) { Object.assign(this, { c }); } } },
        CameraPositionAnimation: record('camera'),
        TorpedoEffect: record('torpedo', 500),
        BlinkEffect: record('blink', 700),
        Explosion: record('explosion'),
        ThoughtWave: class { },
        FireAnimationHelper: { getShipPositionForFiring: () => ({ x: 10, y: 20 }) },
        shipManager: { shouldBeHidden: () => false },
        weaponManager: { getAllHexTargetedBallistics: () => [] },
        coordinateConverter: { fromHexToGame: (o: { q: number; r: number }) => ({ x: o.q * 100, y: o.r * 100 }) }
    };
}

function build(W: Any, x: unknown, y: unknown) {
    const log: unknown[] = [];
    Object.assign(W, globals(log));
    const logAnimation = { addLogEntryFire: () => undefined };
    const container = { getByShip: () => ({}) };
    const weapon = { firingMode: 1, firingModes: { 1: 'a' }, animationColor: [255, 0, 0], animationExplosionScale: 1, changeFiringMode() { /* */ } };
    const fire = { shooter: { id: 1 }, weapon, fireOrder: { id: 7, x, y, firingMode: 1, shotshit: 1 } };
    const result = outcome(() => new W.HexTargetedWeaponFireAnimation(100, {}, container, 3, {}, logAnimation, [fire]).getDuration());
    return { result, log };
}

describe('HexTargetedWeaponFireAnimation with a null target hex', () => {
    it('fires at the shooter\'s own position (raw legacy threw a TypeError); other hexes as raw legacy', () => {
        const raw = createLegacyWorld(FILES, globals([]), true);
        const patched = createLegacyWorld(FILES, globals([]));
        loadPortedFiles(FILES, window);
        const ts = w;
        const own = { x: 10, y: 20 };
        for (const [x, y] of [[null, null], [null, 3]]) {
            const got = build(ts, x, y);
            expect(got.result).toEqual(outcome(() => 1500)); // torpedo 500 + hit explosion 1000
            expect(got.log).toEqual([['camera', own], ['torpedo', own], ['explosion', own]]);
            expect(build(patched, x, y)).toEqual(got);
            const legacy = build(raw, x, y);
            expect(legacy.result).not.toEqual(got.result); // threw
            expect(legacy.log).toEqual([]);
        }
        // A missing x/y always reached the guard, in every client.
        const missing = build(ts, undefined, undefined);
        expect(missing.result).toEqual(outcome(() => 1500));
        expect(missing.log).toEqual([['camera', own], ['torpedo', own], ['explosion', own]]);
        expect(build(raw, undefined, undefined)).toEqual(missing);
        expect(build(patched, undefined, undefined)).toEqual(missing);
    });

    it('a real hex, or a null y beside a number x, is aimed at as before (no fallback)', () => {
        const raw = createLegacyWorld(FILES, globals([]), true);
        const patched = createLegacyWorld(FILES, globals([]));
        for (const [x, y] of [[2, 3], [2, null]]) {
            const legacy = build(raw, x, y);
            expect(legacy.log[0]).toEqual(['camera', { x: 200, y: (y ?? 0) * 100 }]);
            expect(build(patched, x, y)).toEqual(legacy);
        }
    });
});
