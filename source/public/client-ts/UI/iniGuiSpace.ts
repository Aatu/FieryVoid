/**
 * How far down the Order of Battle (#iniGui) may reach (user 2026-12-22: all of the left side's height). The bottom left
 * corner belongs to the log panel, whose height the player drags and expands, and on narrow windows to the weapon bar,
 * which wraps to as many rows as the ship needs. Their height goes into --fv-ini-bottom, which tactical.css reads.
 */
interface Box { left: number; top: number; width: number; height: number }

/** The height taken at the bottom of the window by the boxes that lie under the list (`listWidth` px from the left). */
export function takenAtBottom(boxes: readonly Box[], windowHeight: number, listWidth: number): number {
    let taken = 0;
    for (const box of boxes) {
        if (box.width > 0 && box.height > 0 && box.left < listWidth) taken = Math.max(taken, windowHeight - box.top);
    }
    return Math.ceil(taken);
}

const LIST_WIDTH = 238; // #iniGui, tactical.css

export function initIniGuiSpace(): void {
    const log = document.getElementById('logcontainer');
    const weapons = document.getElementById('weaponList'); // React fills it; its one child is the bar
    if (!log || !weapons) return;

    const measure = () => {
        const boxes = [log, weapons.firstElementChild].filter((el) => el !== null).map((el) => el.getBoundingClientRect());
        document.documentElement.style.setProperty('--fv-ini-bottom', takenAtBottom(boxes, window.innerHeight, LIST_WIDTH) + 'px');
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(log);
    // another ship selected, or none: another bar
    new MutationObserver(() => {
        sizes.disconnect();
        sizes.observe(log);
        if (weapons.firstElementChild) sizes.observe(weapons.firstElementChild);
        measure();
    }).observe(weapons, { childList: true });
    window.addEventListener('resize', measure);
    measure();
}
