// Jump vortices drawn as burning cones (gateCone3D.ts) in place of their flat art: an entrance
// (SpawnJumpPoint, its art a yellow cone) as a yellow cone, an exit (SpawnJumpPointExit, a blue one) as
// a blue one, its mouth along the icon's facing as the art's. A vortex never drawn (a phase-in point,
// hidden by shipManager.shouldBeHidden) has its icon hidden, and so no cone. Both views.
//
// webglScene.render: sync() before the board is drawn (hides the icons' art, keeps one cone per shown
// vortex), render() after it.
import type { OrthographicCamera, PerspectiveCamera, WebGLRenderer } from 'three';
import type { Ship } from '../model/ship';
import { BLUE_CONE, CONE_LENGTH, GateCone3D, YELLOW_CONE } from './gateCone3D';

/** What a vortex icon offers here (ShipIcon). */
interface VortexIcon {
    ship: Ship;
    mesh: { visible: boolean; position: { x: number; y: number } };
    shipSprite?: { mesh: { visible: boolean; rotation: { z: number } } } | null;
}

/** The cone's tip sits this share of its length behind the vortex's hex centre (the art's cone is about centred on it). */
export const VORTEX_TIP_BACK = 0.5;

export class JumpVortexCones {
    private readonly cones = new Map<string, { key: string; cone: GateCone3D }>();

    /** Each frame, before the board is drawn: one cone per shown vortex icon, its flat art hidden. */
    sync(icons: readonly VortexIcon[]): void {
        const movement = window.shipManager?.movement;
        const seen = new Set<string>();
        if (movement) {
            for (const icon of icons) {
                const ship = icon.ship;
                if (!ship || !movement.isAnyJumpVortex(ship) || !icon.shipSprite) continue;
                icon.shipSprite.mesh.visible = false; // the cone instead
                if (!icon.mesh.visible) continue;
                const id = String(ship.id);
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
        return [...this.cones.values()].map(({ cone }) => cone);
    }

    /** After the board is drawn: every cone over it. */
    render(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): void {
        for (const { cone } of this.cones.values()) cone.render(renderer, camera);
    }
}
