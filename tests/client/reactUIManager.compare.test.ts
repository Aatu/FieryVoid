/**
 * React UI (Phase 4): the React root UIManager (UI.js vs UI.tsx) - the mount-point manager itself.
 *
 * Every child component is stubbed at BOTH paths (legacy .js and TS .tsx) with a marker that renders its name and its
 * props (JSON, functions as names), and canDoAnything is stubbed at both paths with a recorder, so only UIManager is
 * under test. react-dom/client's createRoot is wrapped (the real one still renders) to log the root lifecycle: which
 * element got a root, each render (component name) and each unmount.
 *
 * Seeded random sequences of method calls run in each world on its own fresh DOM: every mount id is missing, inside the
 * parent element, outside it, or both (the outside copy first in document order, so a lookup that ignores the parent
 * finds the wrong one); the parent context is undefined, the element, a jQuery of it, a selector string or document.
 * After each call: the body's HTML, the call's outcome (return value / thrown error), the root map's size and the logs
 * are compared. Each world loads its module fresh (vi.resetModules), which must set window.UIManager to the class.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createRandom } from './support/random';
import { loadJQuery } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;

const hoisted = vi.hoisted(() => {
    const state = { log: [] as string[] };
    const describeValue = (value: unknown): string =>
        JSON.stringify(value, (_key, v) => (typeof v === 'function' ? `fn:${v.name}` : v === undefined ? 'undef' : v)) ?? 'undef';
    const stub = async (name: string) => {
        const React = await import('react');
        const component = {
            [name](props: Record<string, unknown>) {
                return React.createElement('div', { 'data-stub': name }, describeValue(props));
            }
        }[name];
        return { default: component };
    };
    const buttons = () => ({
        canDoAnything(ship: Any, system: Any) {
            state.log.push(`canDoAnything(${describeValue(ship)}, ${describeValue(system)}) args=${arguments.length}`);
            return ship && system ? ship.answers?.[system.id] : `noargs:${typeof ship}:${typeof system}`;
        }
    });
    return { state, describeValue, stub, buttons };
});

vi.mock('react-dom/client', async (importOriginal) => {
    const actual: Any = await importOriginal();
    const where = (el: Element) => `${el.id}@${el.getAttribute('data-where')}`;
    return {
        ...actual,
        createRoot(element: Element, ...rest: unknown[]) {
            hoisted.state.log.push(`createRoot ${where(element)} extra=${rest.length}`);
            const root = actual.createRoot(element, ...rest);
            return {
                render(node: Any) {
                    hoisted.state.log.push(`render ${where(element)} ${node?.type?.name}`);
                    root.render(node);
                },
                unmount() {
                    hoisted.state.log.push(`unmount ${where(element)}`);
                    root.unmount();
                }
            };
        }
    };
});

const L = '../../source/public/client/UI/reactJs/';
const T = '../../source/public/client-ts/UI/reactJs/';
vi.mock('../../source/public/client/UI/reactJs/playerSettings/PlayerSettings.js', () => hoisted.stub('PlayerSettings'));
vi.mock('../../source/public/client-ts/UI/reactJs/playerSettings/PlayerSettings.tsx', () => hoisted.stub('PlayerSettings'));
vi.mock('../../source/public/client/UI/reactJs/shipThrust/ShipThrust.js', () => hoisted.stub('ShipThrust'));
vi.mock('../../source/public/client-ts/UI/reactJs/shipThrust/ShipThrust.tsx', () => hoisted.stub('ShipThrust'));
vi.mock('../../source/public/client/UI/reactJs/fullScreen/FullScreen.js', () => hoisted.stub('FullScreen'));
vi.mock('../../source/public/client-ts/UI/reactJs/fullScreen/FullScreen.tsx', () => hoisted.stub('FullScreen'));
vi.mock('../../source/public/client/UI/reactJs/surrender/Surrender.js', () => hoisted.stub('Surrender'));
vi.mock('../../source/public/client-ts/UI/reactJs/surrender/Surrender.tsx', () => hoisted.stub('Surrender'));
vi.mock('../../source/public/client/UI/reactJs/backToLobby/BackToLobby.js', () => hoisted.stub('BackToLobby'));
vi.mock('../../source/public/client-ts/UI/reactJs/backToLobby/BackToLobby.tsx', () => hoisted.stub('BackToLobby'));
vi.mock('../../source/public/client/UI/reactJs/ewButtons/EwButtons.js', () => hoisted.stub('EwButtons'));
vi.mock('../../source/public/client-ts/UI/reactJs/ewButtons/EwButtons.tsx', () => hoisted.stub('EwButtons'));
vi.mock('../../source/public/client/UI/reactJs/system/WeaponList.js', () => hoisted.stub('WeaponList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/WeaponList.tsx', () => hoisted.stub('WeaponList'));
vi.mock('../../source/public/client/UI/reactJs/system/SystemInfo.js', () => hoisted.stub('SystemInfo'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemInfo.tsx', () => hoisted.stub('SystemInfo'));
vi.mock('../../source/public/client/UI/reactJs/system/SystemInfoMenu.js', () => hoisted.stub('SystemInfoMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemInfoMenu.tsx', () => hoisted.stub('SystemInfoMenu'));
vi.mock('../../source/public/client/UI/reactJs/shipWindow/ShipWindowsContainer.js', () => hoisted.stub('ShipWindowsContainer'));
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/ShipWindowsContainer.tsx', () => hoisted.stub('ShipWindowsContainer'));
vi.mock('../../source/public/client/UI/reactJs/shipWindow/FighterDamageMenu.js', () => hoisted.stub('FighterDamageMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/FighterDamageMenu.tsx', () => hoisted.stub('FighterDamageMenu'));
vi.mock('../../source/public/client/UI/reactJs/shipWindow/MineDamageMenu.js', () => hoisted.stub('MineDamageMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/MineDamageMenu.tsx', () => hoisted.stub('MineDamageMenu'));
vi.mock('../../source/public/client/UI/reactJs/system/SystemInfoButtons.js', () => hoisted.buttons());
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemInfoButtons.tsx', () => hoisted.buttons());

const MODULES = { legacy: `${L}UI.js`, ts: `${T}UI.tsx` } as const;

const MOUNTS = ['showEwButtons', 'fullScreen', 'surrender', 'backToLobby', 'playerSettings', 'shipThrust', 'weaponList', 'systemInfoReact', 'shipWindowsReact'] as const;
type Where = 'missing' | 'inside' | 'outside' | 'both';
type ParentKind = 'undefined' | 'element' | 'jquery' | 'selector' | 'document';

/** The method, the mount id it should use (for the guards), and whether it takes args / unmounts. */
const METHODS: { name: string; mount: string; kind: 'show' | 'hide' | 'query' }[] = [
    { name: 'EwButtons', mount: 'showEwButtons', kind: 'show' },
    { name: 'FullScreen', mount: 'fullScreen', kind: 'show' },
    { name: 'Surrender', mount: 'surrender', kind: 'show' },
    { name: 'BackToLobby', mount: 'backToLobby', kind: 'show' },
    { name: 'PlayerSettings', mount: 'playerSettings', kind: 'show' },
    { name: 'showShipThrustUI', mount: 'shipThrust', kind: 'show' },
    { name: 'hideShipThrustUI', mount: 'shipThrust', kind: 'hide' },
    { name: 'showWeaponList', mount: 'weaponList', kind: 'show' },
    { name: 'hideWeaponList', mount: 'weaponList', kind: 'hide' },
    { name: 'showSystemInfo', mount: 'systemInfoReact', kind: 'show' },
    { name: 'hideSystemInfo', mount: 'systemInfoReact', kind: 'hide' },
    { name: 'showSystemInfoMenu', mount: 'systemInfoReact', kind: 'show' },
    { name: 'hideSystemInfoMenu', mount: 'systemInfoReact', kind: 'hide' },
    { name: 'canShowSystemInfoMenu', mount: '', kind: 'query' },
    { name: 'showFighterDamageMenu', mount: 'systemInfoReact', kind: 'show' },
    { name: 'showMineDamageMenu', mount: 'systemInfoReact', kind: 'show' },
    { name: 'renderShipWindows', mount: 'shipWindowsReact', kind: 'show' }
];

interface Call { method: string; args: unknown[] }
interface Scenario { layout: Record<string, Where>; parent: ParentKind; calls: Call[] }

function makeArgs(random: Random, step: number): Record<string, unknown> {
    const args: Record<string, unknown> = { step, value: random.int(0, 99) };
    if (random.chance(0.5)) args.ship = { id: random.int(1, 9), name: random.pick(['Avenger', 'Sharlin', 'Primus']) };
    if (random.chance(0.4)) args.onClose = function onClose() { return undefined; };
    if (random.chance(0.3)) args.flag = random.chance(0.5);
    if (random.chance(0.2)) args.nothing = undefined;
    if (random.chance(0.15)) args.list = [random.int(0, 5), 'x', null];
    return args;
}

function makeScenario(seed: number): Scenario {
    const random = createRandom(seed);
    const layout = {} as Record<string, Where>;
    for (const id of MOUNTS) layout[id] = random.pick<Where>(['missing', 'inside', 'inside', 'outside', 'both', 'both']);
    const parent = random.pick<ParentKind>(['undefined', 'element', 'element', 'jquery', 'selector', 'document']);
    const calls: Call[] = [];
    const count = random.int(25, 45);
    // A hot mount makes the same root get shown / re-rendered / hidden / shown again often.
    const hot = random.pick(['systemInfoReact', 'shipThrust', 'weaponList']);
    const hotMethods = METHODS.filter((m) => m.mount === hot);
    for (let i = 0; i < count; i++) {
        const method = random.chance(0.35) ? random.pick(hotMethods) : random.pick(METHODS);
        let args: unknown[];
        if (method.kind === 'show') args = random.chance(0.05) ? [] : [makeArgs(random, i)];
        else if (method.kind === 'query') {
            const ship = { id: random.int(1, 4), answers: { 1: true, 2: false, 3: 0, 4: 'menu' } };
            const system = { id: random.int(1, 5) };
            const shape = random.int(0, 9);
            args = shape === 0 ? [] : shape === 1 ? [ship] : shape === 2 ? [ship, system, 'extra'] : [ship, system];
        } else args = random.chance(0.2) ? [makeArgs(random, i)] : [];
        calls.push({ method: method.name, args });
    }
    return { layout, parent, calls };
}

function buildDom(layout: Record<string, Where>): void {
    document.body.innerHTML = '<div id="outsideFirst"></div><div id="uiParent"></div>';
    const outside = document.getElementById('outsideFirst')!;
    const inside = document.getElementById('uiParent')!;
    for (const id of MOUNTS) {
        const where = layout[id];
        if (where === 'outside' || where === 'both') outside.insertAdjacentHTML('beforeend', `<div id="${id}" data-where="outside"></div>`);
        if (where === 'inside' || where === 'both') inside.insertAdjacentHTML('beforeend', `<div id="${id}" data-where="inside"></div>`);
    }
}

function parentContext(kind: ParentKind): unknown {
    const el = document.getElementById('uiParent');
    switch (kind) {
        case 'undefined': return undefined;
        case 'element': return el;
        case 'jquery': return (globalThis as Any).jQuery(el);
        case 'selector': return '#uiParent';
        case 'document': return document;
    }
}

interface StepRecord { method: string; outcome: unknown; html: string; roots: number; log: string[] }
interface WorldRun { classInfo: unknown; steps: StepRecord[]; final: string }

async function runWorld(which: keyof typeof MODULES, scenario: Scenario): Promise<WorldRun> {
    vi.resetModules();
    delete (window as Any).UIManager;
    hoisted.state.log = [];
    const React: Any = await import('react');
    await import(/* @vite-ignore */ MODULES[which]);
    const UIManager = (window as Any).UIManager;
    const classInfo = {
        type: typeof UIManager,
        name: UIManager?.name,
        methods: UIManager ? Object.getOwnPropertyNames(UIManager.prototype).sort() : null
    };
    buildDom(scenario.layout);
    const manager = new UIManager(parentContext(scenario.parent));
    const steps: StepRecord[] = [];
    for (const call of scenario.calls) {
        hoisted.state.log = [];
        let outcome: unknown;
        React.act(() => {
            try {
                outcome = { returned: hoisted.describeValue(manager[call.method](...call.args)) };
            } catch (error) {
                outcome = { threw: String((error as Error)?.message ?? error) };
            }
        });
        steps.push({ method: call.method, outcome, html: document.body.innerHTML, roots: manager.roots.size, log: hoisted.state.log });
    }
    // Tear down whatever is still mounted so the next world starts clean.
    hoisted.state.log = [];
    React.act(() => {
        for (const root of manager.roots.values()) root.unmount();
    });
    const final = hoisted.state.log.join('|');
    document.body.innerHTML = '';
    delete (window as Any).UIManager;
    return { classInfo, steps, final };
}

const savedConsoleError = console.error;
beforeAll(() => {
    loadJQuery();
    (globalThis as Any).IS_REACT_ACT_ENVIRONMENT = true;
    console.error = () => undefined; // React's warnings (e.g. a second createRoot on one container under a mutation)
});
afterAll(() => {
    console.error = savedConsoleError;
});

const SEEDS = Array.from({ length: 40 }, (_, i) => 9100 + i * 37);

describe('UIManager (UI.js vs UI.tsx)', () => {
    it('same DOM, outcomes, root lifecycle and canDoAnything calls for seeded call sequences', async () => {
        const guard = {
            methods: new Set<string>(), createRoot: 0, renders: 0, unmounts: 0, missingShow: 0, missingHide: 0,
            hideNeverMounted: 0, remountAfterUnmount: 0, rerenderSameRoot: 0, parentMatters: 0, queries: 0, queryTrue: 0, queryFalsy: 0,
            threw: 0, parents: new Set<string>(), steps: 0, stubsRendered: 0
        };
        for (const seed of SEEDS) {
            const scenario = makeScenario(seed);
            const legacy = await runWorld('legacy', scenario);
            const ts = await runWorld('ts', scenario);
            expect(ts.classInfo, `seed ${seed} class`).toEqual(legacy.classInfo);
            expect(legacy.classInfo).toMatchObject({ type: 'function', name: 'UIManager' });
            for (let i = 0; i < legacy.steps.length; i++) {
                expect(ts.steps[i], `seed ${seed} step ${i} ${legacy.steps[i]!.method}`).toEqual(legacy.steps[i]);
            }
            expect(ts.final, `seed ${seed} teardown`).toEqual(legacy.final);

            // Guards, from the legacy run.
            guard.parents.add(scenario.parent);
            const ignoresParent = scenario.parent !== 'undefined' && scenario.parent !== 'document';
            const visible = (id: string) => {
                const where = scenario.layout[id];
                return ignoresParent ? where === 'inside' || where === 'both' : where !== 'missing';
            };
            const unmountedOnce = new Set<string>();
            legacy.steps.forEach((step) => {
                const method = METHODS.find((m) => m.name === step.method)!;
                guard.methods.add(step.method);
                guard.steps++;
                if ('threw' in (step.outcome as object)) guard.threw++;
                for (const line of step.log) {
                    if (line.startsWith('createRoot')) {
                        guard.createRoot++;
                        if (unmountedOnce.has(line.split(' ')[1]!)) guard.remountAfterUnmount++;
                    }
                    if (line.startsWith('render')) {
                        guard.renders++;
                        if (!step.log.some((l) => l.startsWith('createRoot'))) guard.rerenderSameRoot++;
                    }
                    if (line.startsWith('unmount')) {
                        guard.unmounts++;
                        unmountedOnce.add(line.split(' ')[1]!);
                    }
                }
                if (method.kind === 'show' && !visible(method.mount)) guard.missingShow++;
                if (method.kind === 'hide' && !visible(method.mount)) guard.missingHide++;
                if (method.kind === 'hide' && visible(method.mount) && !step.log.length) guard.hideNeverMounted++;
                if (method.kind === 'show' && visible(method.mount) && scenario.layout[method.mount] === 'both') guard.parentMatters++;
                if (method.kind === 'query') {
                    guard.queries++;
                    if ((step.outcome as Any).returned === 'true') guard.queryTrue++;
                    else guard.queryFalsy++;
                }
                guard.stubsRendered += (step.html.match(/data-stub=/g) ?? []).length;
            });
        }
        const report = { ...guard, methods: guard.methods.size, parents: [...guard.parents].sort().join(',') };
        console.log('uimgr guards', JSON.stringify(report));
        expect(guard.methods.size).toBe(METHODS.length);
        expect(guard.parents.size).toBe(5);
        expect(guard.createRoot).toBeGreaterThan(80);
        expect(guard.unmounts).toBeGreaterThan(30);
        expect(guard.remountAfterUnmount).toBeGreaterThan(10);
        expect(guard.rerenderSameRoot).toBeGreaterThan(80);
        expect(guard.missingShow).toBeGreaterThan(30);
        expect(guard.missingHide).toBeGreaterThan(10);
        expect(guard.hideNeverMounted).toBeGreaterThan(5);
        expect(guard.parentMatters).toBeGreaterThan(20);
        expect(guard.queryTrue).toBeGreaterThan(5);
        expect(guard.queryFalsy).toBeGreaterThan(10);
        expect(guard.threw).toBe(0);
    });
});
