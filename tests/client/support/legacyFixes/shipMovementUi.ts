/** Legacy patches for the ts-client-fixes "ship movement UI" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

export const shipMovementUiFixes: LegacyFix[] = [
    {
        file: 'client/ShipMovementCallbacks.js',
        why: 'the r-click checks read the handler\'s own e.which, not the global event (undefined outside a native event: threw)',
        find: `event.which == 3`,
        replace: `e.which == 3`,
        count: 6
    },
    {
        file: 'client/UI/shipMovement.js',
        why: 'drawUIimage: a load that fires after a later draw of the same canvas began paints nothing (a late image painted over the later one)',
        find: `            var img = new Image();
            img.src = path;

            $(img).on("load", function () {
                graphics.clearSmallCanvas(canvas);`,
        replace: `            var img = new Image();
            img.src = path;
            drawUIimage.latest = drawUIimage.latest || new WeakMap();
            var latest = drawUIimage.latest;
            if (canvas) latest.set(canvas, img);

            $(img).on("load", function () {
                if (canvas && latest.get(canvas) !== img) return;
                graphics.clearSmallCanvas(canvas);`
    },
    {
        file: 'client/UI/shipMovement.js',
        why: 'the gravitic right-turn icon asks canGraviticTurn for the right side (it asked the left side\'s question; user ruling)',
        find: `            if (shipManager.movement.canGraviticTurn(ship, false)) {`,
        replace: `            if (shipManager.movement.canGraviticTurn(ship, true)) {`,
        after: `//GRAVTIC TURN RIGHT`
    }
];
