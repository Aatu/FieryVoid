// The replay's "simultaneous" mode: a cinematic replay. All movement plays at once, then all weapon
// fire at once (ReplayAnimationStrategy's PHASE type); the camera stays where the player puts it (no
// CameraPositionAnimation pans, no following a moving ship), and the damage texts
// (SystemDestroyedEffect) and the ballistics' launch and target markers (showBallisticMarkers) stay hidden.
//
// The setting is the player's: kept in localStorage, and switched by a small box beside the replay
// controls (addSimultaneousToggle). The replay is rebuilt when it changes (ReplayPhaseStrategy).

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
 * Adds the "Simultaneous" box beside the replay controls (#replayUI .replay-active), ticked as the
 * setting is; onChange runs with the new value after the setting is stored. Nothing without the panel.
 */
export function addSimultaneousToggle(onChange: (on: boolean) => void): HTMLElement | null {
    const panel = document.querySelector('#replayUI .replay-active');
    if (!panel) return null;
    panel.querySelector('.replay-simultaneous')?.remove();
    const box = document.createElement('label');
    box.className = 'replay-simultaneous';
    box.title = 'Simultaneous: all movement at once, then all weapon fire at once. No camera moves, no damage texts.';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = 'replaySimultaneous';
    input.checked = replaySettings.simultaneous;
    input.addEventListener('change', () => {
        setSimultaneous(input.checked);
        onChange(input.checked);
    });
    const text = document.createElement('span');
    text.textContent = 'Simultaneous';
    box.append(input, text);
    panel.append(box);
    return box;
}

interface MarkerSprite { show(): void; hide(): void }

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
