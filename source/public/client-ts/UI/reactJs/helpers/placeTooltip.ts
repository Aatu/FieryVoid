/* Where the system card (system/SystemCard.js) goes, once it has been drawn and measured.
 *
 * NEXT TO THE ICON it describes (user request 2026-12-06: now that the card is smaller and has a size option, it
 * should sit by its system rather than beside the whole ship window, where it hid too much of the map). The card
 * is pointer-events: none, so lying over the window's other icons costs nothing but the view of them.
 *
 * In order, the first place that does not cover the icon itself (after being clamped to the screen) wins:
 *   1. BESIDE the icon, on its RIGHT (user request 2026-12-14; until then the side facing the ship window's middle) -
 *      level with the icon: its top on the icon's top, wherever the icon is in the window (user request
 *      2026-12-14); only when that would run off the bottom of the screen, its bottom on the icon's bottom.
 *   2. Beside the icon on its left, when the right has no room on the screen (the clamp would push the card onto it).
 *   3. BELOW or ABOVE the icon, towards the window's middle first, in line with it: its left on the icon's left in
 *      the window's left half, its right on the icon's right in the right half.
 * Nothing fits (a card opened wide on a small screen): of those places, the one that covers least of the icon.
 *
 * No window (an icon outside one): the same rule with the screen in its place. `windowBox` only says which way
 * is "towards the middle" for step 3; it is never avoided any more.
 *
 * All boxes are viewport rectangles (getBoundingClientRect). Returns { left, top } in px.
 */

import type { Box } from './besideWindow';

/** A width and height in px (the measured card, or the viewport). */
export interface Size {
    width: number;
    height: number;
}

interface Place {
    left: number;
    top: number;
}

interface Choice {
    left: number;
    top: number;
    covered: number;
}

export const EDGE = 8; //never nearer the screen's edge than this
export const GAP = 4;  //between the icon and the card, so the icon's own edge stays in view

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
    * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

export default function placeTooltip(iconBox: Box, windowBox: Box | null | undefined, size: Size, view: Size): { left: number; top: number } {
    const width = size.width;
    const height = size.height;
    const clampLeft = (left: number) => Math.max(EDGE, Math.min(left, view.width - EDGE - width));
    const clampTop = (top: number) => Math.max(EDGE, Math.min(top, view.height - EDGE - height));
    const frame = windowBox || { left: 0, top: 0, right: view.width, bottom: view.height };

    const iconMiddleX = (iconBox.left + iconBox.right) / 2;
    const iconMiddleY = (iconBox.top + iconBox.bottom) / 2;
    const rightward = iconMiddleX <= (frame.left + frame.right) / 2;  //the window's middle is to the icon's right
    const downward = iconMiddleY <= (frame.top + frame.bottom) / 2;   //...and below it

    //beside the icon: its top on the icon's top, unless that runs off the bottom of the screen (a weapon-list icon low
    //down) - then its bottom on the icon's bottom (user request 2026-12-14; until then it flipped at the window's middle)
    const level = iconBox.top + height <= view.height - EDGE ? iconBox.top : iconBox.bottom - height;
    const inLine = rightward ? iconBox.left : iconBox.right - width;
    const right: Place = { left: iconBox.right + GAP, top: level };
    const left: Place = { left: iconBox.left - GAP - width, top: level };
    const below: Place = { left: inLine, top: iconBox.bottom + GAP };
    const above: Place = { left: inLine, top: iconBox.top - GAP - height };

    const places = [right, left];   //right first, wherever the icon is (user request 2026-12-14)
    if (downward) places.push(below, above);
    else places.push(above, below);

    //the first that keeps clear of the icon wins; past that, the least covered (ties keep the order)
    let best: Choice | null = null;
    for (let i = 0; i < places.length; i++) {
        const place = places[i] as Place; // i < places.length
        const cardLeft = clampLeft(place.left);
        const cardTop = clampTop(place.top);
        const covered = overlap({ left: cardLeft, top: cardTop, right: cardLeft + width, bottom: cardTop + height }, iconBox);
        if (!best || covered < best.covered) best = { left: cardLeft, top: cardTop, covered: covered };
        if (covered === 0) break;
    }

    return { left: (best as Choice).left, top: (best as Choice).top }; // four places, so best is always set
}
