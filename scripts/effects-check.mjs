// Plays the effects test page (source/public/effectsTest.php: one of each weapon effect) to its end in a
// headless Firefox and fails on any page error, console error, GL error or shader that does not link - in the
// 2D view, in the 3D view, and on a WebGL 1 board (Firefox with WebGL 2 switched off, as on an old device).
//
//     node scripts/effects-check.mjs [2d] [3d] [webgl1]      (all three when none is named)
//     FV_URL=http://localhost node scripts/effects-check.mjs  (the site; default http://localhost)
//
// Needs Firefox (macOS: /Applications/Firefox.app, or FIREFOX=path) and the local site running. Each mode gets
// a fresh throwaway profile with the sound muted. Exit code 1 when a mode fails.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SITE = process.env.FV_URL ?? 'http://localhost';
const FIREFOX = process.env.FIREFOX ?? '/Applications/Firefox.app/Contents/MacOS/firefox';
const MODES = process.argv.slice(2).length ? process.argv.slice(2) : ['2d', '3d', 'webgl1'];
/** The replay plays at this speed: its own speed buttons' factor, sped up so a run takes seconds. */
const REPLAY_SPEED = 4;
const TIMEOUT_MS = 120000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withFirefox(webgl2, run) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fv-effects-'));
    fs.writeFileSync(path.join(profile, 'user.js'), [
        `user_pref("webgl.enable-webgl2", ${webgl2});`,
        'user_pref("media.volume_scale", "0.0");',
        'user_pref("browser.shell.checkDefaultBrowser", false);',
        'user_pref("datareporting.policy.dataSubmissionEnabled", false);',
        'user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);'
    ].join('\n'));
    const port = 9400 + Math.floor(Math.random() * 500);
    const ff = spawn(FIREFOX, ['--headless', '--no-remote', '--profile', profile, `--remote-debugging-port=${port}`, '--width=1280', '--height=900'],
        { stdio: 'ignore' });
    let ws;
    try {
        for (let i = 0; i < 60 && !ws; i++) {
            await sleep(500);
            try {
                const socket = new WebSocket(`ws://127.0.0.1:${port}/session`);
                await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });
                ws = socket;
            } catch { /* not up yet */ }
        }
        if (!ws) throw new Error('Firefox did not open its remote port');
        return await run(bidi(ws));
    } finally {
        ws?.close();
        ff.kill();
        await sleep(500);
        fs.rmSync(profile, { recursive: true, force: true });
    }
}

/** A small WebDriver BiDi client: send(method, params), plus the console's errors as they come. */
function bidi(ws) {
    let id = 0;
    const pending = new Map();
    const consoleErrors = [];
    ws.onmessage = (m) => {
        const msg = JSON.parse(m.data);
        if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
        else if (msg.method === 'log.entryAdded' && msg.params.level === 'error') consoleErrors.push(String(msg.params.text).slice(0, 400));
    };
    const send = (method, params = {}) => new Promise((ok, fail) => {
        const n = ++id;
        pending.set(n, (msg) => (msg.type === 'error' ? fail(new Error(`${method}: ${msg.error} ${msg.message}`)) : ok(msg.result)));
        ws.send(JSON.stringify({ id: n, method, params }));
    });
    return { send, consoleErrors };
}

async function check(mode) {
    return withFirefox(mode !== 'webgl1', async ({ send, consoleErrors }) => {
        await send('session.new', { capabilities: {} });
        await send('session.subscribe', { events: ['log.entryAdded'] });
        const { contexts } = await send('browsingContext.getTree', {});
        const context = contexts[0].context;
        const js = async (expression) => {
            const r = await send('script.evaluate', { expression, target: { context }, awaitPromise: true, resultOwnership: 'none' });
            if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
            return JSON.parse(r.result.value ?? 'null');
        };
        await send('browsingContext.navigate', { context, url: `${SITE}/effectsTest.php`, wait: 'complete' });

        // the board is up once the window load handler has run webglScene.init
        for (let i = 0; i < 60 && !(await js('JSON.stringify(Boolean(window.webglScene && webglScene.initialized && window.gamedata && gamedata.ships && gamedata.ships.length))')); i++) await sleep(500);
        const setup = await js(`(async () => {
            window.__fvErrors = [];
            window.addEventListener('error', (e) => window.__fvErrors.push(String(e.message)));
            window.addEventListener('unhandledrejection', (e) => window.__fvErrors.push('unhandled rejection: ' + String(e.reason)));
            // an object of the latest three reaching the r162 board (WebGL 1): r162 calls material.onBuild
            window.__fvForeign = [];
            const renderer = webglScene.renderer, render = renderer.render.bind(renderer);
            renderer.render = function (scene, camera) {
                if (window.fvWebgl1) scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (typeof m.onBuild !== 'function' && window.__fvForeign.length < 5) window.__fvForeign.push(m.type + ' ' + JSON.stringify(Object.keys(o.userData || {}))); });
                return render(scene, camera);
            };
            ${mode === '3d' ? 'webglScene.setView3D(true);' : ''}
            const button = (label) => [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.title || b.textContent || '').trim() === label);
            const play = button('Play');
            if (!play) return JSON.stringify({ error: 'no Play button: is the page in its replay?' });
            play.click();
            return JSON.stringify({ engine: renderer.domElement.getAttribute('data-engine'), webgl1: window.fvWebgl1 === true, view3D: Boolean(webglScene.view3D), ships: gamedata.ships.length });
        })()`);
        if (setup.error) return { mode, ok: false, problems: [setup.error] };

        const started = Date.now();
        let state;
        do {
            await sleep(1000);
            state = await js(`(() => {
                const strategy = webglScene.phaseDirector.phaseStrategy && webglScene.phaseDirector.phaseStrategy.animationStrategy;
                if (strategy) strategy.speedMultiplier = ${REPLAY_SPEED};
                return JSON.stringify({ done: Boolean(strategy && strategy.isDone && strategy.isDone()), time: strategy ? strategy.totalAnimationTime : null, end: strategy ? strategy.endTime : null });
            })()`);
        } while (!state.done && Date.now() - started < TIMEOUT_MS);

        const result = await js(`(() => {
            const renderer = webglScene.renderer, gl = renderer.getContext();
            return JSON.stringify({
                pageErrors: window.__fvErrors, foreign: window.__fvForeign, glError: gl.getError(),
                programs: renderer.info.programs.length,
                badPrograms: renderer.info.programs.filter((p) => !gl.getProgramParameter(p.program, gl.LINK_STATUS)).length
            });
        })()`);
        const problems = [];
        if (!state.done) problems.push(`the replay did not reach its end in ${TIMEOUT_MS / 1000} s (at ${state.time} of ${state.end} ms)`);
        if (mode === 'webgl1' && !setup.webgl1) problems.push('the WebGL 1 board did not switch on (window.fvWebgl1)');
        if (mode === '3d' && !setup.view3D) problems.push('the 3D view did not switch on');
        problems.push(...result.pageErrors.map((e) => `page error: ${e}`));
        problems.push(...consoleErrors.filter((e) => !/favicon/.test(e)).map((e) => `console: ${e}`));
        problems.push(...result.foreign.map((e) => `latest three's object on the WebGL 1 board: ${e}`));
        if (result.glError) problems.push(`GL error ${result.glError}`);
        if (result.badPrograms) problems.push(`${result.badPrograms} shader program(s) failed to link`);
        await send('session.end').catch(() => {});
        return { mode, ok: problems.length === 0, problems, info: `${setup.engine}, ${setup.ships} ships, ${result.programs} shader programs, replay ${Math.round(state.end)} ms` };
    });
}

let failed = false;
for (const mode of MODES) {
    const r = await check(mode).catch((e) => ({ mode, ok: false, problems: [String(e.message ?? e)] }));
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${mode}${r.info ? ` (${r.info})` : ''}`);
    const counts = new Map();
    for (const p of r.problems) counts.set(p, (counts.get(p) ?? 0) + 1);
    for (const [p, n] of counts) console.log(`     ${p}${n > 1 ? ` (${n} times)` : ''}`);
    if (!r.ok) failed = true;
}
process.exit(failed ? 1 : 0);
