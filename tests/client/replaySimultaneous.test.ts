/**
 * The simultaneous replay (renderer/replaySettings.ts), shown as "Cinematic": a button beside the replay controls; when ticked
 * the replay is built as PHASE (all movement at once, then all fire - strategies.compare.test.ts checks
 * the timeline), the camera is left alone (CameraPositionAnimation: no pan, no time) and the damage
 * texts (SystemDestroyedEffect) and the ballistics' launch and target markers stay hidden.
 */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { addCinematicButton, replaySettings, setSimultaneous, showBallisticMarkers } from '../../source/public/client-ts/renderer/replaySettings';
import { createCameraPositionAnimation } from '../../source/public/client-ts/renderer/animationStrategy/animation/CameraPositionAnimation';
import { createSystemDestroyedEffect } from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/SystemDestroyedEffect';
import { Animation, type AnimationConstructor } from '../../source/public/client-ts/renderer/animationStrategy/animation/Animation';

afterEach(() => {
    setSimultaneous(false);
    document.body.innerHTML = '';
});

describe('the simultaneous setting', () => {
    it('is kept for the next page', () => {
        setSimultaneous(true);
        expect(replaySettings.simultaneous).toBe(true);
        expect(window.localStorage.getItem('fieryvoid.replay.simultaneous')).toBe('1');
        setSimultaneous(false);
        expect(window.localStorage.getItem('fieryvoid.replay.simultaneous')).toBe('0');
    });

    it('has a Cinematic button beside Movement and Firing, lit as the setting is, switching it and telling the replay', () => {
        expect(addCinematicButton(() => { })).toBeNull(); // no replay panel
        document.body.innerHTML = '<div id="replayUI"><div class="row"><button id="toFiring"></button></div></div>';
        setSimultaneous(true);
        const seen: boolean[] = [];
        addCinematicButton((on: boolean) => seen.push(on));
        addCinematicButton((on: boolean) => seen.push(on)); // made again: still one button
        const buttons = document.querySelectorAll<HTMLButtonElement>('#replayUI .row #cinematic');
        expect(buttons).toHaveLength(1);
        const button = buttons[0]!;
        // a film-strip icon, no text: named by its title, its state also in aria-pressed
        expect([button.querySelector('svg.replay-svg') !== null, button.textContent]).toEqual([true, '']);
        expect([button.title.startsWith('Cinematic replay on:'), button.getAttribute('aria-pressed')]).toEqual([true, 'true']);
        expect(button.classList.contains('active')).toBe(true);
        button.click();
        expect([replaySettings.simultaneous, button.classList.contains('active'), seen]).toEqual([false, false, [false]]);
        expect([button.title.startsWith('Cinematic replay:'), button.getAttribute('aria-pressed')]).toEqual([true, 'false']);
        button.click();
        expect([replaySettings.simultaneous, button.classList.contains('active'), seen]).toEqual([true, true, [false, true]]);
    });
});

describe('in the simultaneous replay', () => {
    it('the camera is not moved: a pan takes no time and does nothing', () => {
        (window as unknown as { THREE: unknown }).THREE = THREE;
        const Camera = createCameraPositionAnimation(Animation as unknown as AnimationConstructor) as unknown as new (p: unknown, t: number, e?: number) => { getDuration(): number; render(...a: unknown[]): void };
        expect(new Camera({ x: 1, y: 2 }, 100).getDuration()).toBe(1300);
        setSimultaneous(true);
        const pan = new Camera({ x: 1, y: 2 }, 100);
        expect(pan.getDuration()).toBe(0);
        expect(new Camera({ x: 1, y: 2 }, 100, 0).getDuration()).toBe(0);
        // the pan looks at the camera (to notice the player moving it) but never moves it
        const moves: unknown[] = [];
        const w = window as unknown as { webglScene?: unknown };
        const saved = w.webglScene;
        w.webglScene = { camera: { position: { x: 5, y: 6 } }, moveCameraTo: (p: unknown) => moves.push(p) };
        try {
            for (const t of [100, 100.5, 101, 500, 2000]) pan.render(0, t, 0, 0, 1, false);
            expect(moves).toEqual([]);
        } finally {
            w.webglScene = saved;
        }
    });

    it('the damage texts stay hidden', () => {
        const opacities: number[] = [];
        (window as unknown as { TextSprite: unknown }).TextSprite = class {
            mesh = new THREE.Object3D();
            setPosition() { }
            setOpacity(o: number) { opacities.push(o); }
            setScale() { }
            destroy() { }
        };
        const Effect = createSystemDestroyedEffect(Animation as unknown as AnimationConstructor);
        const effect = new Effect(new THREE.Object3D());
        effect.add({ x: 0, y: 0 }, { name: 'Forward Structure', section: { shipId: 3, location: 1 } }, 100);
        effect.render(0, 200, 0, 0, 1);
        expect(opacities.at(-1)).toBe(1);
        setSimultaneous(true);
        effect.render(0, 200, 0, 0, 1);
        expect(opacities.at(-1)).toBe(0);
        expect(effect.getSectionLosses()).toEqual([{ shipId: 3, location: 1, time: 100 }]); // the hull still loses the section
    });
});

describe('the ballistics\' launch and target markers', () => {
    function marker() {
        const sprite = { shown: true, show() { sprite.shown = true; }, hide() { sprite.shown = false; } };
        return sprite;
    }

    it('are hidden in the simultaneous replay and shown again in the other', () => {
        const icons = [{ launchSprite: marker(), targetSprite: marker() }, { launchSprite: null, targetSprite: marker() }, {}];
        const shown = () => icons.flatMap((i) => [i.launchSprite?.shown, i.targetSprite?.shown]);
        setSimultaneous(true);
        showBallisticMarkers({ ballisticIcons: icons });
        expect(shown()).toEqual([false, false, undefined, false, undefined, undefined]);
        setSimultaneous(false);
        showBallisticMarkers({ ballisticIcons: icons });
        expect(shown()).toEqual([true, true, undefined, true, undefined, undefined]);
        showBallisticMarkers(null); // nothing to do: no harm
        showBallisticMarkers({ ballisticIcons: (() => []) as never });
    });
});
