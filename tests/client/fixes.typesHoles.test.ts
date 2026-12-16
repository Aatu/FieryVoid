/**
 * ts-client-fixes: types-holes leftovers.
 * - ShieldReinforcement.onBoostDecrease undoes a decrease after the weapon is targeted by boosting again. It passed null
 *   as the ship, and setBoost reads ship.id when it has to add a boost entry back (the decrease removed the last one),
 *   so it threw after the error and the decrease stood. It now passes the weapon's own ship.
 * - CustomPhaseSweeper's constructor function was named CustomLtPhaseDisruptor (a copy-paste slip), so its .name - which
 *   the replay groups fire by - was another class's.
 * - AllWeaponFireAgainstShipAnimation.groupByShipAndWeapon: called and uncalled shots of one weapon stay in ONE group
 *   (the replay groups by the target ship, not the called system - user, 2026-12-16). Legacy meant to split them but read
 *   an empty fire.calledid, so it never did; the TS fix that made it split (2026-12-04) is undone.
 * As the other fixes.* tests: the TS answers as intended where legacy was wrong, and as recorded elsewhere
 * (data/recorded/fixes.typesHoles.*.json, recorded while it still answered as the patched legacy).
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { loadJQuery, loadSeedRandom } from './support/pageGlobals';
import { CLASS_FILE_ORDER, tsClassWorld, type ClassWorld } from './support/classFiles';
import { outcome } from './support/plain';
import { expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const open: ClassWorld[] = [];
afterEach(() => {
    while (open.length) open.pop()!.restore();
});

function worlds(file: string) {
    const before = CLASS_FILE_ORDER.slice(0, CLASS_FILE_ORDER.indexOf(file));
    const tsW = tsClassWorld(1, [file], before);
    open.push(tsW);
    return { ts: tsW.W };
}

describe('ShieldReinforcement.onBoostDecrease', () => {
    it('after targeting, a decrease that removed the last boost entry is undone (raw legacy threw); otherwise as recorded', async () => {
        const w = worlds('client/model/weapon/supportWeapons.js');
        /** power entries left after the decrease (`left`), with or without a fire order. */
        const run = (W: Any, left: number, targeted: boolean) => {
            const log: unknown[] = [];
            W.confirm = { error: (m: string) => log.push(['error', m]) };
            W.gamedata = { turn: 3 };
            // setBoost's own steps on this path (power.js): bump this turn's boost entry, or add one for ship.id
            W.shipManager = {
                power: {
                    setBoost: (ship: Any, system: Any) => {
                        for (const p of system.power) if (p.turn == 3 && p.type == 2) { p.amount++; return; }
                        system.power.push({ id: null, shipid: ship.id, systemid: system.id, type: 2, turn: 3, amount: 1 });
                    }
                }
            };
            const ship: Any = { id: 7, systems: [] };
            const sr = new W.ShieldReinforcement({ id: 5, name: 'ShieldReinforcement', data: {}, fireOrders: [] }, ship);
            sr.fireOrders = targeted ? [{ id: 1, turn: 3 }] : [];
            sr.power = left ? [{ id: 9, shipid: 7, systemid: 5, type: 2, turn: 3, amount: left }] : [];
            const result = outcome(() => sr.onBoostDecrease());
            return { result, log, power: JSON.parse(JSON.stringify(sr.power)) };
        };
        const cases = [[0, true], [1, true], [2, true], [0, false], [1, false]] as const;
        await expectRecordedForAll('fixes.typesHoles.shieldReinforcement', cases, ([left, targeted]) => run(w.ts, left, targeted));
        const got = run(w.ts, 0, true);
        expect(got.power).toEqual([{ id: null, shipid: 7, systemid: 5, type: 2, turn: 3, amount: 1 }]);
        expect(got.log).toEqual([['error', 'Cannot change Shield Reinforcement after weapon is targeted.']]);
        expect(run(w.ts, 1, true).power[0].amount).toBe(2); // the existing entry is bumped back
    });
});

describe('CustomPhaseSweeper', () => {
    it('its constructor is named CustomPhaseSweeper (raw legacy: CustomLtPhaseDisruptor); the Lt Phase Disruptor keeps its name', () => {
        const w = worlds('client/model/weapon/customs.js');
        const names = (W: Any) => ['CustomPhaseSweeper', 'CustomLtPhaseDisruptor'].map((c) => {
            const weapon = new W[c]({ id: 1, name: c, data: {}, fireOrders: [] }, { id: 2, systems: [] });
            return [weapon.constructor.name, weapon.constructor === W[c], weapon instanceof W.Weapon];
        });
        const got = names(w.ts);
        expect(got).toEqual([['CustomPhaseSweeper', true, true], ['CustomLtPhaseDisruptor', true, true]]);
    });
});

describe('AllWeaponFireAgainstShipAnimation.groupByShipAndWeapon', () => {
    const NEEDED = /mathlib|hexagon\/|HexagonMath|AbstractCanvas|coordinateConverter|sprite\/(LineSprite|TextSprite)|animationStrategy\/animation\//;
    const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
    class StdParticleBeam {}
    beforeAll(() => { loadJQuery(); loadSeedRandom(); });

    const globals = () => ({
        gamedata: { playAudio: false, turn: 3 },
        webglScene: { camera: { position: { x: 0, y: 0 } }, moveCameraTo: () => undefined },
        combatLog: { critAnimations: {}, logKindKey: () => '' },
        shipManager: { isHiddenUnit: () => false, systems: { getDisplayName: () => 'x' }, criticals: { sufferedCritThisTurn: () => false, hasCriticalOnTurn: () => false } },
        Structure: class Structure {},
        Config: { HEX_SIZE: 50 },
        applyReplayPlaybackRate: () => undefined,
        Audio: class FakeAudio { volume = 1; cloneNode() { return new FakeAudio(); } play() { return Promise.resolve(); } pause() {} }
    });
    /** The groups (entry ids) for one beam's shots: 1 and 2 uncalled, 3 called at system 7, 4 called at system 8. */
    const groups = (C: Any) => {
        const beam = Object.assign(new StdParticleBeam(), { animation: 'bolt', animationArray: [], animationColorArray: [], animationColor: [1, 2, 3], animationExplosionScale: 0.5, fireOrders: [], priority: 5 });
        const shooter = { id: 1 };
        const fo = (id: number, calledid: number) => ({ id, resolutionOrder: id, damageclass: 'Standard', targetid: 10, shooterid: 1, turn: 3, calledid });
        const entry = (id: number, calledid: number) => ({ id, shooter, weapon: beam, firingMode: 1, fireOrder: fo(id, calledid), shots: 1, hits: 0, damagesCaused: [] });
        const entries = [entry(1, -1), entry(2, -1), entry(3, 7), entry(4, 8)];
        C.weaponManager = { getAllFireOrdersForDisplayingAgainst: () => entries };
        const icon = { getPosition: () => ({ x: 0, y: 0 }), getLastMovement: () => ({ position: new C.hexagon.Offset(0, 0) }) };
        const scene = { add: () => undefined, remove: () => undefined };
        const anim = new C.AllWeaponFireAgainstShipAnimation({ id: 10 }, { getByShip: () => icon }, new C.ParticleEmitterContainer(scene, 100), C.gamedata, 0, scene,
            { 10: { getPositionAndFacingAtTime: () => ({ position: { x: 0, y: 0 } }) } }, { addLogEntryFire: () => undefined }, false, { skipCamera: true });
        return anim.incomingFire.map((g: Array<{ id: number }>) => g.map((e) => e.id));
    };

    it('called shots stay in the weapon\'s group, whatever system they call', () => {
        document.body.innerHTML = ['effectVertexShader', 'effectFragmentShader', 'starVertexShader', 'starFragmentShader'].map((id) => `<script type="x-shader" id="${id}"></script>`).join('');
        const w = window as Any;
        const keys = ['THREE', ...Object.keys(globals())];
        const before = Object.fromEntries(keys.map((k) => [k, w[k]]));
        try {
            w.THREE = createFakeRenderer().THREE;
            Object.assign(window, globals());
            loadPortedFiles(FILES, window);
            const tsGroups = groups(window);
            expect(tsGroups).toEqual([[1, 2, 3, 4]]);
        } finally {
            for (const k of keys) { if (before[k] === undefined) delete w[k]; else w[k] = before[k]; }
            document.body.innerHTML = '';
        }
    });
});
