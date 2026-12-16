// Jump vortices drawn as burning cones (gateCone3D.ts) in place of their flat art: an entrance
// (SpawnJumpPoint, its art a yellow cone) as a yellow cone, an exit (SpawnJumpPointExit, a blue one) as
// a blue one, its mouth along the icon's facing as the art's. A vortex never drawn (a phase-in point, or
// one forming next turn: hidden by shipManager.shouldBeHidden) has its icon hidden, and so no cone. Both views.
//
// webglScene.render: sync() before the board is drawn (hides the icons' art, keeps one cone per shown
// vortex), render() after it.
//
// The replay's vortex forming or collapsing (ReplayAnimationStrategy.animateVortexLifecycle) plays the
// cone's opening or closing instead (VortexLifecycle below): while one runs, its vortex's own cone is
// left out, and the lifecycle's cone is drawn at the replay's time.
import { Matrix4, Quaternion, Vector3, type OrthographicCamera, type PerspectiveCamera, type WebGLRenderer } from 'three';
import type { ShipModels3D } from './shipModels3D';
import type { Ship } from '../model/ship';
import { BALL_LEAD_MS, BLUE_CONE, CONE_HEIGHT, CONE_LENGTH, CONE_TILT, GATE_CLOSE_MS, GATE_HOLD_MS, GATE_OPEN_MS, GATE_REST_MS, GateCone3D, YELLOW_CONE } from './gateCone3D';

/** What a vortex icon offers here (ShipIcon). */
interface VortexIcon {
    ship: Ship;
    /** Hidden (ShipIcon.hide): its mesh taken off the scene, still `visible`. */
    hidden?: boolean;
    mesh: { visible: boolean; position: { x: number; y: number } };
    shipSprite?: { mesh: { visible: boolean; rotation: { z: number } } } | null;
}

/** The cone's tip sits this share of its length behind the vortex's hex centre (the art's cone is about centred on it). */
export const VORTEX_TIP_BACK = 0.5;

export class JumpVortexCones {
    private readonly cones = new Map<string, { key: string; cone: GateCone3D }>();
    /** The replay's forming or collapsing vortices: their cones and where in the open/close cycle they are now. */
    private readonly lifecycles = new Map<string, { cone: GateCone3D; cycleTime: number }>();

    /** A forming or collapsing vortex at `cycleTime` (gateCycle, ms): its cone made the first time. */
    setLifecycle(id: string, at: { x: number; y: number; heading: number; exit: boolean }, cycleTime: number): void {
        let held = this.lifecycles.get(id);
        if (!held) {
            const back = CONE_LENGTH * VORTEX_TIP_BACK;
            const cone = new GateCone3D(at.x - Math.cos(at.heading) * back, at.y - Math.sin(at.heading) * back, at.exit ? BLUE_CONE : YELLOW_CONE, at.heading, false);
            this.lifecycles.set(id, held = { cone, cycleTime });
        }
        held.cycleTime = cycleTime;
    }

    /** The vortex's forming or collapsing is over (or not begun): its own cone again, if it shows. */
    endLifecycle(id: string): void {
        this.lifecycles.get(id)?.cone.dispose();
        this.lifecycles.delete(id);
    }

    /** Each frame, before the board is drawn: one cone per shown vortex icon, its flat art hidden. */
    sync(icons: readonly VortexIcon[]): void {
        const movement = window.shipManager?.movement;
        const seen = new Set<string>();
        if (movement) {
            for (const icon of icons) {
                const ship = icon.ship;
                if (!ship || !movement.isAnyJumpVortex(ship) || !icon.shipSprite) continue;
                icon.shipSprite.mesh.visible = false; // the cone instead
                const id = String(ship.id);
                if (icon.hidden || !icon.mesh.visible || this.lifecycles.has(id)) continue;
                const heading = icon.shipSprite.mesh.rotation.z;
                const { x, y } = icon.mesh.position;
                const exit = movement.isJumpVortexExit(ship);
                const key = `${x},${y},${heading.toFixed(4)},${exit}`;
                seen.add(id);
                const held = this.cones.get(id);
                if (held?.key === key) continue;
                held?.cone.dispose();
                const back = CONE_LENGTH * VORTEX_TIP_BACK;
                this.cones.set(id, {
                    key,
                    cone: new GateCone3D(x - Math.cos(heading) * back, y - Math.sin(heading) * back, exit ? BLUE_CONE : YELLOW_CONE, heading, false)
                });
            }
        }
        for (const [id, { cone }] of this.cones) {
            if (seen.has(id)) continue;
            cone.dispose();
            this.cones.delete(id);
        }
    }

    /** The cones now (for webglScene's redraw cadence). */
    all(): GateCone3D[] {
        return [...this.cones.values(), ...this.lifecycles.values()].map(({ cone }) => cone);
    }

    /** After the board is drawn: every cone over it. */
    render(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): void {
        for (const { cone } of this.cones.values()) cone.render(renderer, camera);
        for (const { cone, cycleTime } of this.lifecycles.values()) cone.render(renderer, camera, cycleTime);
    }
}

/** The page's vortex cones (webglScene's). */
const pageCones = () => (window as unknown as { webglScene?: { jumpCones?: JumpVortexCones } }).webglScene?.jumpCones;

/** How long the replay gives a vortex forming (ms): the ion balls' lead, the opening, the flash dying. */
export const FORMING_MS = BALL_LEAD_MS + GATE_OPEN_MS + 300;
/** The closing flash has died away (gateCycle's exponential fade, under 1%) this long after the gate is shut. */
const FLASH_GONE_MS = 850;
/** ... and collapsing: the closing and its flash dying away; then nothing is left (no cone, no icon, no facing arrow). */
export const COLLAPSING_MS = GATE_CLOSE_MS + FLASH_GONE_MS;

/** What a lifecycle reads of its vortex's icon (ShipIcon): a collapsed vortex's icon (its facing arrow) is hidden. */
interface LifecycleIcon { hide(): void; show(): void }

/**
 * The replay's vortex forming (opening) or collapsing (closing), from `time` (replay ms): drives the
 * vortex's cone through the gate's open/close cycle (gateCycle) at the replay's time - opened, it stays
 * open to the end of the replay; closed, it stays gone. An animation of ReplayAnimationStrategy's list.
 */
export class VortexLifecycle {
    active = false;
    /** Whether this hid the vortex's icon (collapsed): shown again if the replay goes back before that. */
    private hidIcon = false;

    constructor(readonly time: number, private readonly id: string, private readonly at: { x: number; y: number; heading: number; exit: boolean },
        private readonly closing: boolean, private readonly icon: LifecycleIcon | null = null) {}

    getDuration(): number {
        return this.closing ? COLLAPSING_MS : FORMING_MS;
    }

    render(_now?: number, total?: number): void {
        const cones = pageCones();
        // WebGL 1 (threeWebgl1.ts): no cones, the vortex keeps its flat art; a collapsing one still goes once shut
        if ((!cones && !window.fvWebgl1) || typeof total !== 'number') return;
        const elapsed = total - this.time;
        if (elapsed < 0) {
            this.showIcon();
            cones?.endLifecycle(this.id); // not yet: the vortex as it was
            return;
        }
        if (this.closing && elapsed >= GATE_CLOSE_MS) {
            // shut: its icon (the facing arrow) goes; once the flash has died, the cone too (its icon hidden, no cone of its own)
            if (this.icon && !this.hidIcon) { this.icon.hide(); this.hidIcon = true; }
            if (elapsed >= COLLAPSING_MS) { cones?.endLifecycle(this.id); return; }
        } else {
            this.showIcon();
        }
        if (!cones) return;
        const cycleTime = this.closing
            ? Math.min(GATE_OPEN_MS + GATE_HOLD_MS + elapsed, GATE_OPEN_MS + GATE_HOLD_MS + GATE_CLOSE_MS + GATE_REST_MS - BALL_LEAD_MS - 1)
            : Math.min(elapsed - BALL_LEAD_MS, GATE_OPEN_MS + GATE_HOLD_MS / 2);
        cones.setLifecycle(this.id, this.at, cycleTime);
    }

    private showIcon(): void {
        if (!this.hidIcon) return;
        this.icon?.show();
        this.hidIcon = false;
    }

    cleanUp(): void {
        pageCones()?.endLifecycle(this.id);
    }

    start(): void { this.active = true; }
    stop(): void { this.active = false; }
    reset(): void {}
    update(): void {}
}

/** The tip of a vortex's cone (world point), its icon at (x, y) facing `heading` (radians, as the icon's sprite): its mouth faces the way the vortex faces. */
export function coneTip(x: number, y: number, heading: number): Vector3 {
    const back = CONE_LENGTH * VORTEX_TIP_BACK;
    return new Vector3(x - Math.cos(heading) * back, y - Math.sin(heading) * back, CONE_HEIGHT);
}

/** How long a ship takes going into a vortex (ms), after the camera pan to it. */
export const ENTRY_MS = 1800;

const pageShipModels = () => {
    const scene = (window as unknown as { webglScene?: { view3D?: boolean; shipModels?: ShipModels3D } }).webglScene;
    return scene?.view3D === true ? scene.shipModels ?? null : null;
};

/** What this reads of a ship's icon (ShipIcon), or of a flight's jumping fighters' sprites. */
interface EntryIcon { setOpacity(opacity: number): void }

/**
 * The replay's ship jumping out through a vortex, from `time` (replay ms), in the fire step's place of the
 * ship's jump (ReplayAnimationStrategy.animateShipDestruction, with its combat log line): the camera pans
 * to it, then over ENTRY_MS the ship flies on into the vortex's cone, in at its mouth, and is gone at its tip
 * (3D: its model, by ShipModels3D.placements keyed by the icon; 2D: the icon fades out). Then it is gone.
 * An animation of ReplayAnimationStrategy's list.
 */
export class VortexEntry {
    active = false;
    private readonly pan: { render(...args: unknown[]): void; getDuration(): number; cleanUp?(): void } | null;
    private opacity = 1;

    /**
     * keys: what ShipModels3D.placements moves - the icon (a ship), or a flight's jumping fighters' sprites (default: the icon).
     * pan: the camera pans to the vortex first (standalone); without it (part of the ship's move, the camera following it)
     * it goes in straight away.
     */
    constructor(readonly time: number, private readonly icon: EntryIcon, private readonly target: Vector3, position: { x: number; y: number },
        private readonly keys: readonly object[] = [icon], pan = true) {
        this.pan = pan ? new (window as unknown as { CameraPositionAnimation: new (position: unknown, time: number) => NonNullable<VortexEntry['pan']> }).CameraPositionAnimation(position, time) : null;
    }

    private panMs(): number {
        return this.pan ? this.pan.getDuration() : 0;
    }

    getDuration(): number {
        return this.panMs() + ENTRY_MS;
    }

    render(now?: number, total?: number, ...rest: unknown[]): void {
        this.pan?.render(now, total, ...rest);
        if (typeof total !== 'number') return;
        const start = this.time + this.panMs();
        const t = Math.min(1, Math.max(0, (total - start) / ENTRY_MS));
        const e = t * t * (3 - 2 * t);
        this.setOpacity(1 - e);
        const models = pageShipModels();
        if (t <= 0 || !models) return this.clear();
        const target = this.target;
        for (const key of this.keys) {
            models.placements.set(key, (normal) => {
                const position = new Vector3(), turn = new Quaternion(), scale = new Vector3();
                normal.decompose(position, turn, scale);
                // full size all the way (shrinking as it went read as going away), gone once at the tip
                return new Matrix4().compose(position.lerp(target, e), turn, t >= 1 ? scale.multiplyScalar(1e-4) : scale);
            });
        }
    }

    private setOpacity(opacity: number): void {
        if (opacity === this.opacity) return;
        this.opacity = opacity;
        this.icon.setOpacity(opacity);
    }

    private clear(): void {
        const placements = (window as unknown as { webglScene?: { shipModels?: ShipModels3D } }).webglScene?.shipModels?.placements;
        for (const key of this.keys) placements?.delete(key);
    }

    cleanUp(): void {
        this.clear();
        this.setOpacity(1);
        this.pan?.cleanUp?.();
    }

    start(): void { this.active = true; }
    stop(): void { this.active = false; }
    reset(): void {}
    update(): void {}
}

/** How long a ship arriving through a jump point takes to come out of its cone and fade in (ms). */
export const ARRIVAL_MS = 1500;

/**
 * The replay's ship jumping in through a jump point exit, from `time` (replay ms, the start of its move): it comes out
 * of the exit's cone, at its tip, fading in over `duration` while it joins its own move (3D: its model drawn from the
 * tip towards where its move has it, by ShipModels3D.placements; 2D: the icon fades in). Before it the ship is not
 * there yet (faded out). An animation of ReplayAnimationStrategy's list.
 */
export class VortexArrival {
    active = false;
    private opacity = 1;

    constructor(readonly time: number, private readonly icon: EntryIcon, private readonly tip: Vector3, private readonly duration = ARRIVAL_MS) {}

    getDuration(): number {
        return this.duration;
    }

    render(_now?: number, total?: number): void {
        if (typeof total !== 'number') return;
        const t = Math.min(1, Math.max(0, (total - this.time) / this.duration));
        const e = t * t * (3 - 2 * t);
        this.setOpacity(e);
        const models = pageShipModels();
        if (t >= 1 || !models) return this.clear();
        const tip = this.tip;
        models.placements.set(this.icon, (normal) => {
            const position = new Vector3(), turn = new Quaternion(), scale = new Vector3();
            normal.decompose(position, turn, scale);
            // out of the tip, onto its own way
            return new Matrix4().compose(tip.clone().lerp(position, e), turn, scale);
        });
    }

    private setOpacity(opacity: number): void {
        if (opacity === this.opacity) return;
        this.opacity = opacity;
        this.icon.setOpacity(opacity);
    }

    private clear(): void {
        (window as unknown as { webglScene?: { shipModels?: ShipModels3D } }).webglScene?.shipModels?.placements.delete(this.icon);
    }

    cleanUp(): void {
        this.clear();
        this.setOpacity(1);
    }

    start(): void { this.active = true; }
    stop(): void { this.active = false; }
    reset(): void {}
    update(): void {}
}
