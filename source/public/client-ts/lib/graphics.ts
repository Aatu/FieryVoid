// Port of client/lib/graphics.js (published as window.graphics): 2D canvas drawing helpers.
//
// Kept as one object literal with the legacy method names and order; drawDottedCircle and
// drawFilledCircle call through `this`. The `canvas` argument is a CanvasRenderingContext2D
// despite its name. showCanvas, hideCanvas and drawCone refer to things that don't exist
// (`canvasid`, `clearCanvas`, `mathlib.getDistance`) and always throw; nothing calls them, and
// they are ported as they are so the TS version fails the same way.
import { legacyBareGlobal } from '../legacyCompat';
import { mathlib } from '../mathlib';
import type { Point } from '../types/geometry';

type Ctx = CanvasRenderingContext2D;

export const graphics = {

    clearCanvas: function clearCanvas(canvasid: string): void {
        const canvas = document.getElementById(canvasid) as HTMLCanvasElement;
        canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    },

    clearContext: function clearContext(context: Ctx, canvas: { width: number; height: number }): void {
        context.clearRect(0, 0, canvas.width, canvas.height);
    },

    clearSmallCanvas: function clearSmallCanvas(context: Ctx): void {
        context.clearRect(0, 0, 100, 100);
    },

    showCanvas: function showCanvas(): void {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (legacyBareGlobal('$') as any)(legacyBareGlobal('canvasid')).show(); //.animate({opacity: 0.8}, "fast")
    },

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    hideCanvas: function hideCanvas(canvasid?: string): void {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (legacyBareGlobal('$') as any)("canvasid").hide(); //.css("opacity", "0");
        (legacyBareGlobal('clearCanvas') as () => void)();
    },

    getCanvas: function getCanvas(canvasid: string): Ctx | null {
        const canvas = document.getElementById(canvasid) as HTMLCanvasElement | null;
        if (!canvas) {
            console.log("Canvas is null");
            console.trace();
            return null;
        }

        const context = canvas.getContext("2d");
        return context;
    },

    drawCone: function drawCone(canvas: Ctx, start: Point, p1: Point, p2: Point, arcs: { start: number; end: number }, w: number): void {

        canvas.lineWidth = w;
        canvas.beginPath();
        canvas.moveTo(start.x, start.y);
        canvas.lineTo(p1.x, p1.y);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        canvas.arc(start.x, start.y, (mathlib as any).getDistance(start, p1), mathlib.degreeToRadian(arcs.start), mathlib.degreeToRadian(arcs.end), false);
        //canvas.lineTo(start.x,start.y);
        canvas.closePath();
        canvas.stroke();
        canvas.fill();
    },

    drawBox: function drawBox(canvas: Ctx, p: Point, w: number, h: number, lw: number): void {
        canvas.lineWidth = lw;
        canvas.beginPath();
        canvas.moveTo(p.x - w / 2, p.y + h / 2);
        canvas.lineTo(p.x + w / 2, p.y + h / 2);
        canvas.lineTo(p.x + w / 2, p.y - h / 2);
        canvas.lineTo(p.x - w / 2, p.y - h / 2);
        canvas.closePath();
        canvas.stroke();
        canvas.fill();
    },

    drawCircle: function drawCircle(canvas: Ctx, x: number, y: number, r: number, w: number): void {
        if (r < 1) r = 1;
        canvas.lineWidth = w;
        canvas.beginPath();
        canvas.arc(x, y, r, 0, Math.PI * 2, true);
        canvas.closePath();
        canvas.stroke();
    },

    drawHollowCircleAndFill: function drawHollowCircleAndFill(canvas: Ctx, x: number, y: number, r: number, r2: number, w?: number): void {
        canvas.beginPath();
        canvas.arc(x, y, r2, 0, Math.PI * 2, false); // outer (filled)
        canvas.moveTo(x + r, y);
        canvas.arc(x, y, r, 0, Math.PI * 2, true); // inner (unfills it)
        canvas.stroke();
        canvas.fill();
    },

    drawDottedCircle: function drawDottedCircle(canvas: Ctx, x: number, y: number, r: number, r2: number, segments: number, gapratio: number): void {
        const deg = 360 / segments;
        const gap = deg * gapratio;

        for (let d = 0; d < 360; d += deg) {
            this.drawCircleSegment(canvas, x, y, r, r2, mathlib.degreeToRadian(d), mathlib.degreeToRadian(d + deg - gap));
        }
    },

    drawFilledCircle: function drawFilledCircle(canvas: Ctx, x: number, y: number, r1: number, r2: number): void {
        this.drawCircleSegment(canvas, x, y, r1, r2, mathlib.degreeToRadian(0), mathlib.degreeToRadian(360));
    },

    drawCircleSegment: function drawCircleSegment(canvas: Ctx, x: number, y: number, r: number, r2: number, s: number, e: number): void {
        canvas.beginPath();
        canvas.arc(x, y, r2, s, e, false); // outer (filled)

        const p1 = mathlib.getPointInDirection(r, -mathlib.radianToDegree(e), x, y);
        canvas.lineTo(p1.x, p1.y);
        canvas.arc(x, y, r, e, s, true); // inner (unfills it)
        const p2 = mathlib.getPointInDirection(r2, -mathlib.radianToDegree(s), x, y);
        canvas.lineTo(p2.x, p2.y);

        canvas.closePath();
        canvas.stroke();
        canvas.fill();
    },

    drawCircleAndFill: function drawCircleAndFill(canvas: Ctx, x: number, y: number, r: number, w: number): void {
        canvas.lineWidth = w;
        canvas.beginPath();
        canvas.arc(x, y, r, 0, Math.PI * 2, true);
        canvas.closePath();
        canvas.stroke();
        canvas.fill();
    },

    drawCircleNoStroke: function drawCircleNoStroke(canvas: Ctx, x: number, y: number, r: number, w: number): void {
        canvas.lineWidth = w;
        canvas.beginPath();
        canvas.arc(x, y, r, 0, Math.PI * 2, true);
        canvas.closePath();
        canvas.fill();
    },

    drawLine: function drawLine(canvas: Ctx, x1: number, y1: number, x2: number, y2: number, w: number): void {
        canvas.lineWidth = w;
        canvas.beginPath();
        canvas.moveTo(x1, y1);
        canvas.lineTo(x2, y2);
        canvas.stroke();
    },

    drawArrow: function drawArrow(canvas: Ctx, x: number, y: number, a: number, s: number, w: number): void {

        const p1 = mathlib.getPointInDirection(s * 0.5, -a, x, y);
        const p2 = mathlib.getPointInDirection(s * 0.5, -mathlib.addToDirection(a, -140), p1.x, p1.y);
        const p3 = mathlib.getPointInDirection(s * 0.15, -mathlib.addToDirection(a, 90), p2.x, p2.y);
        const p4 = mathlib.getPointInDirection(s * 0.5, -mathlib.addToDirection(a, 180), p3.x, p3.y);

        const p7 = mathlib.getPointInDirection(s * 0.5, -mathlib.addToDirection(a, 140), p1.x, p1.y);
        const p6 = mathlib.getPointInDirection(s * 0.15, -mathlib.addToDirection(a, -90), p7.x, p7.y);
        const p5 = mathlib.getPointInDirection(s * 0.5, -mathlib.addToDirection(a, 180), p6.x, p6.y);

        canvas.lineWidth = w;
        canvas.beginPath();
        canvas.moveTo(p1.x, p1.y);
        canvas.lineTo(p2.x, p2.y);
        canvas.lineTo(p3.x, p3.y);
        canvas.lineTo(p4.x, p4.y);
        canvas.lineTo(p5.x, p5.y);
        canvas.lineTo(p6.x, p6.y);
        canvas.lineTo(p7.x, p7.y);
        canvas.closePath();
        canvas.fill();
        canvas.stroke();
    },

    drawX: function drawX(canvas: Ctx, x: number, y: number, l: number, w: number): void {
        // parseInt WITHOUT a radix, exactly as the legacy code (it matters for strings like "0x10").
        x = parseInt(x as unknown as string);
        y = parseInt(y as unknown as string);
        l = parseInt(l as unknown as string);

        canvas.lineWidth = w;
        canvas.beginPath();
        canvas.moveTo(x - l, y - l);
        canvas.lineTo(x + l, y + l);
        canvas.stroke();

        canvas.beginPath();
        canvas.moveTo(x - l, y + l);
        canvas.lineTo(x + l, y - l);
        canvas.stroke();
    },
    drawCenteredHexagon: function drawCenteredHexagon(canvas: Ctx, x: number, y: number, l: number, leftside?: boolean, topleft?: boolean, topright?: boolean): void {
        const a = l * Math.sin(30 / 180 * Math.PI);
        const b = l * Math.cos(30 / 180 * Math.PI);

        x = x - b;
        y = y - a * 2;
        graphics.drawHexagon(canvas, x, y, l, leftside, topleft, topright);
    },

    // Does nothing; kept because legacy code calls it.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    drawCenteredHexagonNumber: function drawCenteredHexagonNumber(canvas: Ctx, x: number, y: number, l: number, number?: unknown): void {
    },

    drawHexagon: function drawHexagon(canvas: Ctx, x: number, y: number, l: number, leftside?: boolean, topleft?: boolean, topright?: boolean): void {
        const a = l * Math.sin(30 / 180 * Math.PI);
        const b = l * Math.cos(30 / 180 * Math.PI);

        const p1 = { x: x, y: y + a + l };
        const p2 = { x: x, y: y + a };
        const p3 = { x: x + b, y: y };
        const p4 = { x: x + 2 * b, y: y + a };
        const p5 = { x: x + 2 * b, y: y + a + l };
        const p6 = { x: x + b, y: y + 2 * l };

        canvas.beginPath();

        if (leftside) {
            canvas.moveTo(p1.x, p1.y);
            canvas.lineTo(p2.x, p2.y);
        } else {
            canvas.moveTo(p2.x, p2.y);
        }

        if (topleft) {
            canvas.lineTo(p3.x, p3.y);
        } else {
            canvas.moveTo(p3.x, p3.y);
        }

        if (topright) {
            canvas.lineTo(p4.x, p4.y);
        } else {
            canvas.moveTo(p4.x, p4.y);
        }

        canvas.lineTo(p5.x, p5.y);
        canvas.lineTo(p6.x, p6.y);
        canvas.lineTo(p1.x, p1.y);
        canvas.closePath();

        canvas.stroke();
        canvas.fill();
    },

    drawAndRotate: function drawAndRotate(canvas: Ctx, w: number, h: number, iw: number, ih: number, angle: number, img: CanvasImageSource, rolled?: boolean): void {

        const x = Math.round(w / 2);
        const y = Math.round(h / 2);
        const width = iw / 2;
        const height = ih / 2;

        if (rolled) angle = 360 - angle;

        angle = angle * Math.PI / 180;
        canvas.save();
        canvas.translate(x, y);
        if (rolled) canvas.scale(1, -1);
        canvas.rotate(angle);
        canvas.drawImage(img, -width / 2, -height / 2, width, height);
        canvas.rotate(-angle);
        canvas.translate(-x, -y);
        canvas.restore();
    }
};
