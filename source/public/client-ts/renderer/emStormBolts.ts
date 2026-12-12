// The electromagnetic storm's lightning (gamedata.rules.emStorm): bolts crackling across the board, over the storm's
// still haze (BallisticIconContainer generateEMStorm), in 2D and 3D. Now and then, somewhere in view, a bolt strikes:
// a jagged random walk that forks, drawn as a wide soft glow and a thin near-white core, with a faint flash on the
// board round it. It flickers - a bolt re-strikes once or twice, its shape shifting a little - then fades.
//
// Drawn in the board's own plane just over the haze (BOLT_Z, under the hex grid), so it lies on the board in 3D as
// the haze does. Like the haze it goes with the map background (isMapBackgroundOff). While a bolt shows the board
// redraws every BOLT_FRAME_MS; between bolts it is asked for a frame only when the next one is due (wantsFrame).
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

/** Under the hex grid (-500), over the storm's haze (-575). */
const BOLT_Z = -560;
/** The board redraws this often while a bolt shows (ms). */
export const BOLT_FRAME_MS = 33;
/** Time between strikes (ms): random in this range; now and then two or three come close together. */
const GAP_MS: [number, number] = [250, 1400];
/** A bolt's life (ms) and its re-strikes. */
const LIFE_MS: [number, number] = [260, 520];
const RESTRIKES: [number, number] = [1, 3];
/** A bolt's length against the view's size, and its segment length (game units, against the zoom). */
const LENGTH: [number, number] = [0.15, 0.45];
const SEGMENT = 14;
/** Widths in screen pixels (the bolt keeps its look at any zoom). */
const CORE_PX = 1.6;
const GLOW_PX = 9;
const CORE_COLOUR = 0xeef6ff;
const GLOW_COLOUR = 0x5f9cff;
const FLASH_COLOUR = 0x3f7fff;

type Point = { x: number; y: number };

interface Bolt {
    group: Group;
    born: number;
    life: number;
    /** When each strike lands (ms from birth): the first at 0. */
    strikes: number[];
    materials: MeshBasicMaterial[];
    /** Each material's full opacity. */
    full: number[];
}

let flashTexture: CanvasTexture | null = null;
function flash(): CanvasTexture {
    if (flashTexture) return flashTexture;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d')!;
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    flashTexture = new CanvasTexture(canvas);
    flashTexture.colorSpace = SRGBColorSpace;
    return flashTexture;
}

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

/** A jagged path from `start` heading `angle`, `length` long, and its forks (each a shorter path of its own). */
function lightning(start: Point, angle: number, length: number, segment: number, depth = 0): Point[][] {
    const paths: Point[][] = [];
    const path = [start];
    let heading = angle, at = start;
    const steps = Math.max(3, Math.round(length / segment));
    for (let i = 0; i < steps; i++) {
        // wander, but keep the bolt's general heading
        heading += (Math.random() - 0.5) * 1.1 + (angle - heading) * 0.35;
        const step = segment * (0.6 + Math.random() * 0.8);
        at = { x: at.x + Math.cos(heading) * step, y: at.y + Math.sin(heading) * step };
        path.push(at);
        if (depth < 2 && i > 1 && Math.random() < 0.16) {
            const side = Math.random() < 0.5 ? -1 : 1;
            paths.push(...lightning(at, heading + side * (0.4 + Math.random() * 0.6), length * (0.25 + Math.random() * 0.3), segment * 0.8, depth + 1));
        }
    }
    paths.unshift(path);
    return paths;
}

/** A ribbon along the path, `width` wide, tapering to a point at its end. */
function ribbon(path: Point[], width: number): BufferGeometry {
    const positions: number[] = [];
    const sides: Point[] = path.map((p, i) => {
        const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!;
        const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy) || 1;
        const half = width / 2 * (1 - 0.7 * i / (path.length - 1));
        return { x: -dy / length * half, y: dx / length * half };
    });
    for (let i = 0; i < path.length - 1; i++) {
        const p = path[i]!, q = path[i + 1]!, s = sides[i]!, t = sides[i + 1]!;
        positions.push(p.x + s.x, p.y + s.y, 0, p.x - s.x, p.y - s.y, 0, q.x + t.x, q.y + t.y, 0);
        positions.push(q.x + t.x, q.y + t.y, 0, p.x - s.x, p.y - s.y, 0, q.x - t.x, q.y - t.y, 0);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    return geometry;
}

export class StormBolts {
    readonly group = new Group();
    private bolts: Bolt[] = [];
    private nextStrike = 0;

    constructor() {
        this.group.name = 'emStormBolts';
        this.group.position.z = BOLT_Z;
    }

    /** Whether the board should draw now: a bolt shows (every BOLT_FRAME_MS), or the next is due. */
    wantsFrame(now: number, lastFrame: number): boolean {
        if (this.bolts.length) return now - lastFrame >= BOLT_FRAME_MS;
        return now >= this.nextStrike;
    }

    /**
     * Before the board is drawn: strikes due ones round `centre` (game units, where the view is), within `radius`;
     * flickers and fades the shown ones; `pixel` is game units a screen pixel. `on`: off (no storm, no map
     * background) clears them.
     */
    update(now: number, on: boolean, centre: Point, radius: number, pixel: number): void {
        this.group.visible = on;
        if (!on) {
            for (const bolt of this.bolts) this.remove(bolt);
            this.bolts = [];
            return;
        }
        if (now >= this.nextStrike) {
            this.strike(now, centre, radius, pixel);
            // mostly apart, now and then a quick second one
            this.nextStrike = now + (Math.random() < 0.2 ? 60 + Math.random() * 160 : between(GAP_MS));
        }
        this.bolts = this.bolts.filter((bolt) => {
            const age = now - bolt.born;
            if (age >= bolt.life) {
                this.remove(bolt);
                return false;
            }
            // each strike: full at once, dropping fast; between strikes a flickering afterglow; then the fade
            const since = Math.min(...bolt.strikes.map((s) => (age >= s ? age - s : Infinity)));
            const strike = Math.exp(-since / 55);
            const flicker = 0.25 + 0.35 * Math.random();
            const fade = 1 - Math.max(0, (age - bolt.life * 0.6) / (bolt.life * 0.4));
            const level = Math.max(strike, flicker * 0.6) * fade;
            bolt.materials.forEach((m, i) => { m.opacity = bolt.full[i]! * level; });
            // a re-strike lands a little aside: the bolt crackles rather than sitting still
            if (since < BOLT_FRAME_MS && age > 0) bolt.group.position.set((Math.random() - 0.5) * 3 * pixel, (Math.random() - 0.5) * 3 * pixel, 0);
            return true;
        });
    }

    private strike(now: number, centre: Point, radius: number, pixel: number): void {
        const angle = Math.random() * Math.PI * 2, distance = Math.sqrt(Math.random()) * radius;
        const start = { x: centre.x + Math.cos(angle) * distance, y: centre.y + Math.sin(angle) * distance };
        const length = between(LENGTH) * radius * 2;
        const paths = lightning(start, Math.random() * Math.PI * 2, length, Math.max(SEGMENT, length / 24));
        const group = new Group();
        const glow = new MeshBasicMaterial({ color: GLOW_COLOUR, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false });
        const core = new MeshBasicMaterial({ color: CORE_COLOUR, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false });
        paths.forEach((path, i) => {
            const thin = i === 0 ? 1 : 0.6; // the forks thinner
            group.add(new Mesh(ribbon(path, GLOW_PX * pixel * thin), glow));
            const line = new Mesh(ribbon(path, CORE_PX * pixel * thin), core);
            line.position.z = 0.5;
            group.add(line);
        });
        // the board lit round it
        const mid = paths[0]![Math.floor(paths[0]!.length / 2)]!;
        const light = new MeshBasicMaterial({ map: flash(), color: FLASH_COLOUR, transparent: true, opacity: 0.35, blending: AdditiveBlending, depthWrite: false });
        const glowPlane = new Mesh(new PlaneGeometry(length * 1.3, length * 1.3), light);
        glowPlane.position.set(mid.x, mid.y, -0.5);
        group.add(glowPlane);

        const life = between(LIFE_MS);
        const strikes = [0];
        const count = Math.round(between(RESTRIKES));
        for (let i = 0; i < count; i++) strikes.push(life * (0.15 + Math.random() * 0.4));
        this.group.add(group);
        this.bolts.push({ group, born: now, life, strikes, materials: [glow, core, light], full: [0.55, 1, 0.35] });
    }

    private remove(bolt: Bolt): void {
        this.group.remove(bolt.group);
        bolt.group.traverse((object) => {
            const mesh = object as Mesh;
            mesh.geometry?.dispose();
        });
        for (const material of bolt.materials) material.dispose();
    }
}
