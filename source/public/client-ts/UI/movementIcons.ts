/* The movement UI's buttons as SVG (they replace the old one-colour green PNGs: img/move.png, img/turnleft.png, ...).
   Each is drawn in the colours of UI.shipMovement's knobs (iconColour, iconOutline, plusMinusColour, ...), so a colour is changed there
   and nowhere else. Every shape gets a dark outline (an SVG filter dilating its alpha): the light fill stands out on space, the
   selection marker and dark hulls, the outline on light hulls.

   movementIconUrl is asked with the old PNG's path - the callers in shipMovement.ts still name those - and answers a data: URL of
   the SVG, or null for art that has no SVG (the Charge, War Leader, Minesweeping... icons), which is then drawn from its PNG as before.
   The view boxes keep the PNGs' sizes (80, 50, 40, 30, 25) so the art fills its canvas as it did. */

export interface MovementIconColours {
    /** the arrows' fill */
    iconColour: string;
    /** the outline round every icon */
    iconOutline: string;
    /** a pivot or roll under way (Stop Pivoting / Stop Rolling) */
    iconActiveColour: string;
    /** the plus and minus: the filled circle, and the sign in it */
    plusMinusColour: string;
    plusMinusSignColour: string;
    graviticColour: string;
    detachColour: string;
    cancelColour: string;
    /** the emergency roll's exclamation mark */
    emergencyMarkColour: string;
}

type Layer = { colour: string; body: string };

const W = 13; //the curved arrows' shaft width (80 box)

function f(n: number): string {
    return String(Math.round(n * 10) / 10);
}

/** An arrowhead whose base centre is (x, y), pointing along (dx, dy). */
function head(x: number, y: number, dx: number, dy: number, len: number, half: number): string {
    let l = Math.hypot(dx, dy);
    let ux = dx / l, uy = dy / l;
    let px = -uy, py = ux;
    return `<path d="M${f(x + px * half)} ${f(y + py * half)} L${f(x + ux * len)} ${f(y + uy * len)} L${f(x - px * half)} ${f(y - py * half)} Z"/>`;
}

function line(d: string, w: number = W): string {
    return `<path d="${d}" fill="none" stroke-width="${w}"/>`;
}

/** The jink art: a filled zigzag (80 box). */
const jinkZigzag = `<path d="M3 30 L25 7 L37 35 L51 19 L78 46 L71 50 L50 34 L30 63 L21 35 L3 57 Z" stroke="none"/>`;

const FLIP_Y = (size: number) => `matrix(1 0 0 -1 0 ${size})`;

function svg(size: number, outline: string, layers: Layer[], transform?: string): string {
    let o = size / 28; //outline width: ~3 in the 80 box
    let body = layers.map(function (layer) {
        return `<g filter="url(#o)" fill="${layer.colour}" stroke="${layer.colour}" stroke-linejoin="round">${layer.body}</g>`;
    }).join("");
    if (transform) body = `<g transform="${transform}">${body}</g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`
        + `<defs><filter id="o" x="-20%" y="-20%" width="140%" height="140%">`
        + `<feMorphology in="SourceAlpha" operator="dilate" radius="${f(o)}" result="d"/>`
        + `<feFlood flood-color="${outline}"/><feComposite in2="d" operator="in" result="e"/>`
        + `<feMerge><feMergeNode in="e"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
        + body + `</svg>`;
}

/* The shapes, in the PNGs' orientation; each right-hand variant is its left one mirrored top to bottom, as the PNGs were. */
const turn = line("M62 70 C62 48 52 34 34 30") + head(34, 30, -18, -4, 24, 16);
const turnIntoPivot = line("M14 70 C14 50 24 38 38 31") + head(38, 31, 14, -7, 20, 14)
    + line("M47 27 L54 24", 11) + head(54, 24, 7, -3, 20, 14);
const pivot = line("M37 26.4 A18 18 0 1 1 37 57.6") + head(37, 26.4, -0.866, 0.5, 20, 15);
const roll = line("M27 20 C23 50 29 64 40 64 C52 64 57 48 53 30") + head(53, 30, 0.2, -1, 22, 15);
const graviticStraight = `<path d="M8 40 L44 40 L44 28 L76 46 L44 64 L44 52 L8 52 Z"/>`;
const graviticCurve = line("M14 76 C20 58 34 46 40 26", 11) + head(40, 26, 0.25, -1, 22, 14);
const exclamation = `<path d="M34 24 L45 24 L45 60 L34 60 Z"/><path d="M34 65 L45 65 L45 75 L34 75 Z"/>`;

function art(path: string, c: MovementIconColours, fill?: string | null): string | null {
    let main = fill || c.iconColour;
    switch (path) {
        case "img/move.png":
            //a thick shaft: the remaining speed is written on it
            return svg(80, c.iconOutline, [{ colour: main, body: `<path d="M4 25 L44 25 L44 6 L77 40 L44 74 L44 55 L4 55 Z"/>` }]);
        case "img/plus.png":
        case "img/minus.png": {
            let sign = path === "img/plus.png"
                ? `<path d="M6.5 12.5 L18.5 12.5 M12.5 6.5 L12.5 18.5" fill="none" stroke="${c.plusMinusSignColour}" stroke-width="3.4"/>`
                : `<path d="M6.5 12.5 L18.5 12.5" fill="none" stroke="${c.plusMinusSignColour}" stroke-width="3.4"/>`;
            let circle = fill || c.plusMinusColour;
            //the sign sits inside the circle's layer, so it is not outlined itself
            return svg(25, c.iconOutline, [{ colour: circle, body: `<circle cx="12.5" cy="12.5" r="10.5" stroke="none"/>` + sign }]);
        }
        case "img/turnleft.png": return svg(80, c.iconOutline, [{ colour: main, body: turn }]);
        case "img/turnright.png": return svg(80, c.iconOutline, [{ colour: main, body: turn }], FLIP_Y(80));
        case "img/turnIntoPivotLeft.png": return svg(80, c.iconOutline, [{ colour: main, body: turnIntoPivot }]);
        case "img/turnIntoPivotRight.png": return svg(80, c.iconOutline, [{ colour: main, body: turnIntoPivot }], FLIP_Y(80));
        case "img/graviticTurnLeft1.png":
        case "img/graviticTurnRight1.png": {
            let g = fill || c.graviticColour;
            return svg(80, c.iconOutline, [{ colour: g, body: graviticStraight }, { colour: g, body: graviticCurve }],
                path === "img/graviticTurnRight1.png" ? FLIP_Y(80) : undefined);
        }
        case "img/pivotleft.png":
        case "img/rotateleft.png": return svg(80, c.iconOutline, [{ colour: main, body: pivot }]);
        case "img/pivotright.png":
        case "img/rotateright.png": return svg(80, c.iconOutline, [{ colour: main, body: pivot }], FLIP_Y(80));
        case "img/pivotleft_active.png": return svg(80, c.iconOutline, [{ colour: fill || c.iconActiveColour, body: pivot }]);
        case "img/pivotright_active.png": return svg(80, c.iconOutline, [{ colour: fill || c.iconActiveColour, body: pivot }], FLIP_Y(80));
        case "img/rotate.png": return svg(80, c.iconOutline, [{ colour: main, body: roll }]);
        case "img/rotate_active.png": return svg(80, c.iconOutline, [{ colour: fill || c.iconActiveColour, body: roll }]);
        case "img/emergencyRoll.png":
        case "img/emergencyRollFlipped.png":
            return svg(80, c.iconOutline, [{ colour: main, body: roll }, { colour: c.emergencyMarkColour, body: exclamation }],
                path === "img/emergencyRollFlipped.png" ? FLIP_Y(80) : undefined);
        case "img/detach.png":
            return svg(80, c.iconOutline, [{
                colour: fill || c.detachColour,
                body: `<path d="M4 40 L36 9 L36 71 Z"/><path d="M40 25 h6 v30 h-6 Z M50 25 h5 v30 h-5 Z M59 25 h5 v30 h-5 Z M68 25 h5 v30 h-5 Z"/>`
            }]);
        case "img/jink.png": //Evade: the zigzag alone
            return svg(80, c.iconOutline, [{ colour: main, body: jinkZigzag }]);
        case "img/jinkValue.png":
            //the jink button: a lightning bolt whose middle is a wide block (x 14-68, y 20-56: centred where the value sits) holding
            //the jink value, written over it in black (tactical.css) - over the bare zigzag the number was hard to read
            return svg(80, c.iconOutline, [{ colour: main, body: `<path d="M50 4 L18 20 L14 56 L34 56 L30 77 L64 56 L68 20 L46 20 Z" stroke="none"/>` }]);
        case "img/HalfPhase.png": //was a green burst; now a half-filled circle: half a phase
            return svg(50, c.iconOutline, [{ colour: main, body: `<circle cx="25" cy="25" r="16" fill="none" stroke-width="5"/><path d="M25 9 A16 16 0 0 0 25 41 Z" stroke="none"/>` }]);
        case "img/contraction.png":
            return svg(40, c.iconOutline, [{
                colour: main,
                body: `<circle cx="19.5" cy="19.5" r="17" fill="none" stroke-width="2.6"/><circle cx="19.5" cy="19.5" r="12.3" fill="none" stroke-width="2.2"/><circle cx="19.5" cy="19.5" r="8" stroke="none"/>`
            }]);
        case "img/cancel.png":
            return svg(30, c.iconOutline, [{
                colour: fill || c.cancelColour,
                body: `<circle cx="15" cy="15" r="11" fill="none" stroke-width="3.6"/><path d="M7.2 7.2 L22.8 22.8" fill="none" stroke-width="3.6"/>`
            }]);
        default:
            return null;
    }
}

/** A data: URL of the SVG standing in for the PNG at path, in colours c; fill, when given, replaces its main colour (the
    extended-turn and charge-snap tints). null when the art has no SVG. */
export function movementIconUrl(path: string, c: MovementIconColours, fill?: string | null): string | null {
    let s = art(path, c, fill);
    return s === null ? null : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
}
