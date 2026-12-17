// The replay's "simultaneous" mode, shown to the player as "Cinematic": a cinematic replay. All movement plays at once, then all weapon
// fire at once (ReplayAnimationStrategy's PHASE type); the camera stays where the player puts it (no
// CameraPositionAnimation pans, no following a moving ship), and the damage texts
// (SystemDestroyedEffect) and the ballistics' launch and target markers (showBallisticMarkers) stay hidden.
//
// The setting is the player's: kept in localStorage, and switched by a small box beside the replay
// controls (addCinematicButton). The replay is rebuilt when it changes (ReplayPhaseStrategy).

import { REPLAY_ICONS } from '../UI/replayUI';

const STORAGE_KEY = 'fieryvoid.replay.simultaneous';

function stored(): boolean {
    try {
        return window.localStorage?.getItem(STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

/** Read when a replay is built (and, for the texts, as it plays). */
export const replaySettings = { simultaneous: stored() };

export function setSimultaneous(on: boolean): void {
    replaySettings.simultaneous = on;
    try {
        window.localStorage?.setItem(STORAGE_KEY, on ? '1' : '0');
    } catch {
        // private mode and the like: the setting lasts for this page only
    }
}

/**
 * Adds the cinematic switch to the replay bar (#replayUI .replay-mode; else beside #toFiring): a film icon, lit
 * (.active) while the setting is on; a click switches it, relabels the phase buttons (labelPhaseButtons), then
 * onChange runs with the new value. Nothing without the bar.
 */
export function addCinematicButton(onChange: (on: boolean) => void): HTMLElement | null {
    const row = document.querySelector('#replayUI .replay-mode') ?? document.querySelector('#replayUI #toFiring')?.parentElement;
    if (!row) return null;
    document.querySelector('#replayUI #cinematic')?.remove();
    const button = document.createElement('button');
    button.id = 'cinematic';
    button.className = 'replay-icon';
    button.innerHTML = REPLAY_ICONS.cinematic;
    const show = () => {
        button.classList.toggle('active', replaySettings.simultaneous);
        button.title = replaySettings.simultaneous
            ? 'Cinematic replay on: all movement and weapon fire at once, turns played one after another. Click for the step-by-step replay.'
            : 'Cinematic replay: all movement and weapon fire at once, no camera moves, no damage texts.';
        button.setAttribute('aria-pressed', String(replaySettings.simultaneous));
        labelPhaseButtons();
    };
    show();
    button.addEventListener('click', () => {
        setSimultaneous(!replaySettings.simultaneous);
        show();
        onChange(replaySettings.simultaneous);
    });
    row.append(button);
    return button;
}

/**
 * The phase buttons by the replay's kind: Movement and Firing step by step; Start and End (of the turn) in the
 * cinematic replay, where movement and fire play together (ReplayPhaseStrategy's toFiringPhase goes to the end).
 */
export function labelPhaseButtons(): void {
    const cinematic = replaySettings.simultaneous;
    const movement = document.querySelector('#replayUI #toMovement');
    const firing = document.querySelector('#replayUI #toFiring');
    if (movement) {
        movement.textContent = cinematic ? 'Start' : 'Movement';
        movement.setAttribute('title', cinematic ? 'To the start of the turn' : 'To the movement');
        movement.setAttribute('data-short', cinematic ? 'Start' : 'Mov'); //the phone bar's label (replay.css)
    }
    if (firing) {
        firing.textContent = cinematic ? 'End' : 'Firing';
        firing.setAttribute('title', cinematic ? 'To the end of the turn' : 'To the firing');
        firing.setAttribute('data-short', cinematic ? 'End' : 'Fire');
    }
}

interface MarkerSprite { show(): void; hide(): void }

/** Whether a cinematic replay is showing now (gamedata.replay, the setting on). */
export function cinematicReplay(): boolean {
    const gamedata = (window as unknown as { gamedata?: { replay?: boolean } }).gamedata;
    return Boolean(gamedata?.replay) && replaySettings.simultaneous;
}

/**
 * What the cinematic replay leaves out, by the setting and whether the replay shows (cinematicReplay): the jump
 * points' facing arrows (ShipIcon.facingArrowSprite) and the area weapons' areas (BallisticIconContainer). Call
 * with showBallisticMarkers, and when the replay ends.
 */
export function showCinematicHidden(ships: { getArray?(): readonly unknown[] } | null | undefined,
    ballistics: { refreshSceneObjects?(): void } | null | undefined): void {
    const shown = !cinematicReplay();
    for (const icon of (ships?.getArray?.() ?? []) as { facingArrowSprite?: { mesh: { visible: boolean } } | null }[]) {
        if (icon.facingArrowSprite) icon.facingArrowSprite.mesh.visible = shown;
    }
    ballistics?.refreshSceneObjects?.();
}

/**
 * The ballistics' launch and target markers (BallisticIconContainer's launch and target sprites): hidden
 * in the simultaneous replay, shown otherwise. Call after the replay shows or rebuilds them.
 */
export function showBallisticMarkers(container: { ballisticIcons?: readonly { launchSprite?: MarkerSprite | null; targetSprite?: MarkerSprite | null }[] } | null | undefined): void {
    const shown = !replaySettings.simultaneous;
    const icons = container?.ballisticIcons;
    if (!Array.isArray(icons)) return; // the comparison tests' recording stand-in answers with a function
    for (const icon of icons as NonNullable<typeof icons>) {
        for (const sprite of [icon.launchSprite, icon.targetSprite]) {
            if (sprite) sprite[shown ? 'show' : 'hide']();
        }
    }
}
