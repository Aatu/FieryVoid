/**
 * Legacy vs TS: client/UI/infowindow.js (window.infowindow, the phase / fire banner).
 *
 * The file calls itself through the global name and reads gamedata, shipManager.systems.getSystem, jQuery and
 * setTimeout. Each world gets the SAME small logging fakes over its own copy of a seeded fixture: a `$` whose
 * elements log fadeTo / hide / html, and a setTimeout that logs the delay and queues the callback (the test
 * then runs the queue, so hideInfo's fade and the callbacks run too). Every method is driven over phases
 * (numeric and string), game status, replay, timeouts, hit / miss rolls, with and without callbacks, plus
 * missing ships and systems; results, thrown errors and the call logs must match.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createInfowindow } from '../../source/public/client-ts/UI/infowindow';
import { createLegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const PHASES: Any[] = [-1, 1, 2, 3, 4, 5, '3', '1', 0, 6, -2];
const STATUSES = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'FINISHED', 'SURRENDERED', 'LOBBY'];

function makeEnv(seed: number) {
    const R = createRandom(seed);
    const log: unknown[] = [];
    const queue: Array<() => void> = [];
    const ships: Any[] = [1, 2, 3].map((id) => ({ id, name: 'Ship' + id, systems: [{ id: 10 + id, displayName: 'Gun' + id }] }));
    const game: Any = {
        turn: R.int(1, 9), gamephase: R.pick(PHASES), status: R.pick(STATUSES), replay: R.chance(0.15),
        getPhasename() { log.push(['getPhasename', this.gamephase]); return 'PHASE' + this.gamephase; },
        getShip(id: Any) { log.push(['getShip', id]); return ships.find((s) => s.id == id); },
    };
    const element = (sel: string): Any => {
        const el: Any = {
            sel,
            fadeTo(ms: Any, op: Any) { log.push([sel, 'fadeTo', ms, op]); return el; },
            hide() { log.push([sel, 'hide']); return el; },
            html(h: Any) { log.push([sel, 'html', h]); return el; },
        };
        return el;
    };
    const $ = (sel: Any, ctx?: Any) => { log.push(['$', sel, ctx ? ctx.sel : null]); return element(sel + (ctx ? '@' + ctx.sel : '')); };
    const shipManager = { systems: { getSystem(ship: Any, id: Any) { log.push(['getSystem', ship && ship.id, id]); return ship ? ship.systems.find((s: Any) => s.id == id) : undefined; } } };
    const setTimeout = (cb: Any, ms: Any) => { log.push(['setTimeout', ms]); queue.push(cb); return queue.length; };
    return { R, log, queue, game, $, shipManager, setTimeout };
}

type Env = ReturnType<typeof makeEnv>;

function legacyWorld(env: Env) {
    return createLegacyWorld(['client/UI/infowindow.js'], { gamedata: env.game, $: env.$, shipManager: env.shipManager, setTimeout: env.setTimeout });
}

const saved: Record<string, unknown> = {};
function tsWorld(env: Env) {
    const w = window as Any;
    for (const k of ['infowindow', 'gamedata', '$', 'shipManager']) saved[k] = w[k];
    saved.setTimeout = globalThis.setTimeout;
    w.gamedata = env.game; w.$ = env.$; w.shipManager = env.shipManager;
    (globalThis as Any).setTimeout = env.setTimeout;
    w.infowindow = createInfowindow();
    return w;
}
afterEach(() => {
    const w = window as Any;
    for (const [k, v] of Object.entries(saved)) {
        if (k === 'setTimeout') (globalThis as Any).setTimeout = v; else w[k] = v;
    }
});

function drive(world: Any, env: Env) {
    const R = env.R;
    const steps: unknown[] = [];
    const run = (label: string, f: () => unknown) => {
        steps.push([label, toPlain(outcome(f)), env.log.splice(0)]);
        let n = 0;
        while (env.queue.length && n++ < 20) { const cb = env.queue.shift()!; steps.push(['tick', toPlain(outcome(() => cb())), env.log.splice(0)]); }
    };
    for (let i = 0; i < 40; i++) {
        const roll = R.next();
        if (roll < 0.2) { env.game.gamephase = R.pick(PHASES); env.game.status = R.pick(STATUSES); env.game.replay = R.chance(0.15); env.game.turn = R.int(0, 12); }
        const timeout = R.pick<Any>([0, 1, 500, 1999, 2000, 3000, undefined]);
        const cb = R.chance(0.5) ? () => { env.log.push(['callback']); } : (R.chance(0.5) ? null : undefined);
        const cb2 = R.chance(0.5) ? () => { env.log.push(['firstcallback']); } : null;
        if (roll < 0.45) run('informPhase', () => world.infowindow.informPhase(timeout, cb));
        else if (roll < 0.8) {
            const fire: Any = { shooterid: R.pick<Any>([1, 2, 3, '2', 9]), targetid: R.pick<Any>([1, 2, 3, 9]), weaponid: R.pick<Any>([11, 12, 13, '12', 99]), rolled: R.int(1, 20), needed: R.int(1, 20) };
            run('informFire', () => world.infowindow.informFire(timeout, fire, cb2, cb));
        } else if (roll < 0.9) run('hideInfo', () => world.infowindow.hideInfo(timeout));
        else {
            if (R.chance(0.3)) world.infowindow.infoElement = null;
            run('initInfo', () => world.infowindow.initInfo());
        }
        steps.push(['field', world.infowindow.infoElement ? world.infowindow.infoElement.sel : world.infowindow.infoElement]);
    }
    return steps;
}

describe('client/UI/infowindow.js', () => {
    it('has the same shape', () => {
        const legacy = legacyWorld(makeEnv(1)) as Any;
        const ts = tsWorld(makeEnv(1));
        expect(forInKeys(ts.infowindow)).toEqual(forInKeys(legacy.infowindow));
        expect(Object.values(ts.infowindow).map((v: Any) => typeof v === 'function' ? v.name : v))
            .toEqual(Object.values(legacy.infowindow).map((v: Any) => typeof v === 'function' ? v.name : v));
    });

    const stats = { steps: 0, throws: 0, hits: 0, misses: 0, gameOver: 0, replay: 0, callbacks: 0 };
    it.each(Array.from({ length: 30 }, (_, i) => i + 1))('seed %i: same results, logs and banner calls', (seed) => {
        const envL = makeEnv(seed), envT = makeEnv(seed);
        const legacy = drive(legacyWorld(envL), envL);
        const ts = drive(tsWorld(envT), envT);
        expect(ts).toEqual(legacy);
        const text = JSON.stringify(legacy);
        stats.steps += legacy.length;
        stats.throws += (text.match(/"threw"/g) || []).length;
        stats.hits += (text.match(/ hitting /g) || []).length;
        stats.misses += (text.match(/ missing /g) || []).length;
        stats.gameOver += (text.match(/GAME OVER/g) || []).length;
        stats.callbacks += (text.match(/"callback"/g) || []).length;
    });

    it('guards: the scenarios reach every branch', () => {
        expect(stats.steps).toBeGreaterThan(1000);
        expect(stats.hits).toBeGreaterThan(10);
        expect(stats.misses).toBeGreaterThan(10);
        expect(stats.gameOver).toBeGreaterThan(5);
        expect(stats.callbacks).toBeGreaterThan(20);
        expect(stats.throws).toBeGreaterThan(0); // missing ships/systems
    });
});
