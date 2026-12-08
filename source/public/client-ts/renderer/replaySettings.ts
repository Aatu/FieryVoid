// The replay's "simultaneous" mode, shown to the player as "Cinematic": a cinematic replay. All movement plays at once, then all weapon
// fire at once (ReplayAnimationStrategy's PHASE type); the camera stays where the player puts it (no
// CameraPositionAnimation pans, no following a moving ship), and the damage texts
// (SystemDestroyedEffect) and the ballistics' launch and target markers (showBallisticMarkers) stay hidden.
//
// The setting is the player's: kept in localStorage, and switched by a small box beside the replay
// controls (addCinematicButton). The replay is rebuilt when it changes (ReplayPhaseStrategy).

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
 * Adds the "Cinematic" button to the replay panel, beside Movement and Firing (#replayUI #toFiring),
 * lit (.active) while the setting is on; a click switches it, then onChange runs with the new value.
 * Nothing without the panel.
 */
export function addCinematicButton(onChange: (on: boolean) => void): HTMLElement | null {
    const row = document.querySelector('#replayUI #toFiring')?.parentElement;
    if (!row) return null;
    row.querySelector('#cinematic')?.remove();
    const button = document.createElement('button');
    button.id = 'cinematic';
    button.textContent = 'Cinematic';
    button.title = 'Cinematic replay: all movement and weapon fire at once. No camera moves, no damage texts.';
    button.classList.toggle('active', replaySettings.simultaneous);
    button.addEventListener('click', () => {
        setSimultaneous(!replaySettings.simultaneous);
        button.classList.toggle('active', replaySettings.simultaneous);
        onChange(replaySettings.simultaneous);
    });
    row.append(button);
    return button;
}

/**
 * Adds the "All turns" button beside Cinematic (addCinematicButton): the replay chained through the whole game,
 * turn 1 to the last, each turn played on from the one before without stopping. Lit (.active) while on; a click
 * switches it, then onChange runs with the new value. Not kept: off on each new replay.
 */
export function addAllTurnsButton(onChange: (on: boolean) => void): { set(on: boolean): void } | null {
    const row = document.querySelector('#replayUI #toFiring')?.parentElement;
    if (!row) return null;
    row.querySelector('#allTurns')?.remove();
    const button = document.createElement('button');
    button.id = 'allTurns';
    button.textContent = 'All turns';
    button.title = 'Play the whole game: every turn from the first, one after another.';
    let on = false;
    const set = (value: boolean) => { on = value; button.classList.toggle('active', on); };
    button.addEventListener('click', () => {
        set(!on);
        onChange(on);
    });
    row.append(button);
    return { set };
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
