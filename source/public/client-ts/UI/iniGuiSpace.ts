/**
 * How far down the Order of Battle (#iniGui) may reach, and its "5 more" hints: in the footer bar while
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

/** How many whole rows the list shows in `room` px: all of them, or what is left beside a footer of `footer` px. At least 1. */
export function rowsInView(total: number, rowHeight: number, room: number, footer: number): number {
    if (total * rowHeight <= room) return total;
    return Math.max(1, Math.min(total, Math.floor((room - footer) / rowHeight)));
}

const ROW_GAP = 6; // #iniTable's border-spacing
const FOOTER = 20; // #iniMore

/** Returns the function that fits the list to its room again. */
function initMoreHint(list: HTMLElement): () => void {
    const hint = document.createElement('div');
    hint.id = 'iniMore';
    const scrollBy = (screens: number) => {
        const scroller = document.getElementById('iniScroll');
        scroller?.scrollBy({ top: scroller.clientHeight * screens, behavior: 'smooth' });
    };
    hint.addEventListener('click', () => scrollBy(0.8));

    const bar = document.getElementById('backDiv');
    const above = document.createElement('div');
    above.id = 'iniMoreAbove';
    above.addEventListener('click', (event) => {
        event.stopPropagation(); // the bar's own click closes the list
        scrollBy(-0.8);
    });

    const update = () => {
        const scroller = document.getElementById('iniScroll');
        if (!scroller) return; // not drawn yet
        if (hint.parentNode !== list) scroller.after(hint); // drawIniGUI empties the list and the bar
        if (bar && above.parentNode !== bar) bar.appendChild(above);
        const trs = [...scroller.querySelectorAll<HTMLElement>('.iniTr')];
        const first = trs[0];
        if (first && first.offsetHeight > 0) { // not while closed
            // whole rows only, each with the gap under it: the last one's is the gap to the footer. On the list, so that it outlives a redraw
            const rowHeight = first.offsetHeight + ROW_GAP;
            const buttons = document.getElementById('iniGuiActions')?.offsetHeight ?? 0;
            const room = parseFloat(getComputedStyle(list).maxHeight) + ROW_GAP - buttons;
            list.style.setProperty('--ini-rows-height', rowsInView(trs.length, rowHeight, room, FOOTER + ROW_GAP) * rowHeight + 'px');
        }
        const top = scroller.getBoundingClientRect().top - scroller.scrollTop;
        const rows = trs.map((row) => {
            const box = row.getBoundingClientRect();
            return box.top + box.height / 2 - top;
        });
        const below = rowsBelow(rows, scroller.scrollTop, scroller.clientHeight, scroller.scrollHeight, 0);
        const over = rowsAbove(rows, scroller.scrollTop);
        above.hidden = over === 0;
        above.textContent = over + ' more';
        hint.hidden = below === 0;
        hint.textContent = below + ' more';
    };
    list.addEventListener('scroll', update, { passive: true, capture: true }); // #iniScroll's, new at every redraw
    new ResizeObserver(update).observe(list); // opened, closed, squeezed by the log panel
    new MutationObserver(() => {
        if (hint.parentNode !== list) update(); // redrawn
    }).observe(list, { childList: true });
    update();
    return update;
}

const LIST_WIDTH = 280; // #iniGui, tactical.css

export function initIniGuiSpace(): void {
    const log = document.getElementById('logcontainer');
    const weapons = document.getElementById('weaponList'); // React fills it; its one child is the bar
    const list = document.getElementById('iniGui');
    const fit = list ? initMoreHint(list) : () => undefined;
    if (!log || !weapons) return;

    const measure = () => {
        const boxes = [log, weapons.firstElementChild].filter((el) => el !== null).map((el) => el.getBoundingClientRect());
        document.documentElement.style.setProperty('--fv-ini-bottom', takenAtBottom(boxes, window.innerHeight, LIST_WIDTH) + 'px');
        fit();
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
