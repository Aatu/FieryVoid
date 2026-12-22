/**
 * How far down the Order of Battle (#iniGui) may reach, and its "5 more" hints: over its last lines while
 * rows lie below, in the header bar while rows lie above (user 2026-12-22/23). The bottom left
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

/** How many rows lie below the part of the list in view; 0 at the end of the list. `rows` are their middles, `covered` the
    height at the bottom that the hint and the buttons cover. */
export function rowsBelow(rows: readonly number[], scrollTop: number, clientHeight: number, scrollHeight: number, covered: number): number {
    if (scrollHeight - scrollTop - clientHeight <= 4) return 0;
    return Math.max(1, rows.filter((middle) => middle > scrollTop + clientHeight - covered).length);
}

/** How many rows lie above the part of the list in view; 0 at its top. */
export function rowsAbove(rows: readonly number[], scrollTop: number): number {
    if (scrollTop <= 4) return 0;
    return Math.max(1, rows.filter((middle) => middle < scrollTop).length);
}

const HINT_HEIGHT = 24; // the solid part of #iniMore

function initMoreHint(list: HTMLElement): void {
    const hint = document.createElement('div');
    hint.id = 'iniMore';
    hint.addEventListener('click', () => list.scrollBy({ top: list.clientHeight * 0.8, behavior: 'smooth' }));

    const bar = document.getElementById('backDiv');
    const above = document.createElement('div');
    above.id = 'iniMoreAbove';
    above.addEventListener('click', (event) => {
        event.stopPropagation(); // the bar's own click closes the list
        list.scrollBy({ top: -list.clientHeight * 0.8, behavior: 'smooth' });
    });

    const update = () => {
        if (hint.parentNode !== list) list.appendChild(hint); // drawIniGUI empties the list and the bar
        if (bar && above.parentNode !== bar) bar.appendChild(above);
        const buttons = document.getElementById('iniGuiActions')?.offsetHeight ?? 0;
        const top = list.getBoundingClientRect().top - list.scrollTop;
        const rows = [...list.querySelectorAll('.iniTr')].map((row) => {
            const box = row.getBoundingClientRect();
            return box.top + box.height / 2 - top;
        });
        const below = rowsBelow(rows, list.scrollTop, list.clientHeight, list.scrollHeight, buttons + HINT_HEIGHT);
        const over = rowsAbove(rows, list.scrollTop);
        above.hidden = over === 0;
        above.textContent = over + ' more';
        hint.hidden = below === 0;
        hint.textContent = below + ' more';
        hint.style.bottom = buttons + 'px';
    };
    list.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(list); // opened, closed, squeezed by the log panel
    new MutationObserver(() => {
        if (hint.parentNode !== list) update(); // redrawn
    }).observe(list, { childList: true });
    update();
}

const LIST_WIDTH = 238; // #iniGui, tactical.css

export function initIniGuiSpace(): void {
    const log = document.getElementById('logcontainer');
    const weapons = document.getElementById('weaponList'); // React fills it; its one child is the bar
    const list = document.getElementById('iniGui');
    if (list) initMoreHint(list);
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
