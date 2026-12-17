/**
 * 3D view: a destroyed ship blows up on top of its model (renderer/shipExplosion3D.ts), with blasts
 * as many and as big as the model is long; the 2D explosion (ShipExplosion) stays for 2D.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene, Vector3 } from 'three';
import { BLAST_LIFT, FINAL_BLAST_DELAY, ShipExplosion3D, blastPlan } from '../../source/public/client-ts/renderer/shipExplosion3D';
import { HIT_STANDOFF, ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { shipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';

const Z = 1e-3;

/** A random source going round a fixed list. */
function sequence(...values: number[]) {
    let i = 0;
    return () => values[i++ % values.length]!;
}

describe('blastPlan', () => {
    it('a small ship: the 2D sizes, four small blasts', () => {
        const plan = blastPlan(30, sequence(0, 0.2, 0.9, 0.2, 0.6, 0.1));
        expect(plan.slice(0, 2)).toEqual([
            { at: 'centre', size: 80, type: 'gas', delay: FINAL_BLAST_DELAY },
            { at: 'centre', size: 200, type: 'glow', delay: FINAL_BLAST_DELAY },
        ]);
        expect(plan.slice(2).map((b) => b.at)).toEqual([0, 1, 2, 3]);
        // size (r * 2 + 1) * 12, type by r < 0.5, delay r * 2000
        expect(plan[2]).toEqual({ at: 0, size: 12, type: 'gas', delay: 1800 });
        expect(plan[3]).toEqual({ at: 1, size: 1.4 * 12, type: 'pillar', delay: 200 });
    });

    it('a big ship: everything grows with its length, up to 14 small blasts', () => {
        const plan = blastPlan(300, () => 0.5);
        expect([plan[0]!.size, plan[1]!.size]).toEqual([270, 450]);
        expect(plan).toHaveLength(2 + 14);
        expect(plan[2]!.size).toBe(2 * 25);
        expect(blastPlan(120, () => 0)).toHaveLength(2 + 10);
        for (const blast of blastPlan(173)) expect(blast.delay).toBeLessThanOrEqual(FINAL_BLAST_DELAY);
    });
});

describe('ShipExplosion3D', () => {
    const page = window as unknown as { ParticleEmitterContainer?: unknown; Explosion?: unknown };
    let containers: { positions: unknown[]; renders: number; cleaned: boolean; explosion?: Record<string, unknown> }[];

    beforeEach(() => {
        shipModelCatalog.setAll({});
        containers = [];
        page.ParticleEmitterContainer = class {
            positions: unknown[] = [];
            renders = 0;
            cleaned = false;
            constructor() { containers.push(this as never); }
            setPosition(p: unknown) { this.positions.push(p); }
            render() { this.renders++; }
            cleanUp() { this.cleaned = true; }
        };
        page.Explosion = class { constructor(container: { explosion?: unknown }, args: Record<string, unknown>) { container.explosion = args; } };
    });
    afterEach(() => { delete page.ParticleEmitterContainer; delete page.Explosion; });

    async function shownShip() {
        const model = new Group();
        model.add(new Mesh(new BoxGeometry(20, 80, 8), new MeshStandardMaterial())); // nose along +y, Z up
        const models = new ShipModels3D(() => { }, null, async () => model);
        shipModelCatalog.set('Bintak', { model: 'img/3d/bintak.glb', height: 25 });
        const mesh = new Object3D();
        mesh.position.set(100, 50, 0);
        const sprite = new Object3D();
        mesh.add(sprite);
        const icon: ModelledIcon = { ship: { phpclass: 'Bintak' }, mesh, size: 200, shipSprite: { mesh: sprite } };
        const scene = new Scene();
        scene.scale.z = Z;
        scene.add(mesh);
        models.sync([icon], true, scene, Z);
        await new Promise((resolve) => setTimeout(resolve, 0));
        models.sync([icon], true, scene, Z);
        scene.updateMatrixWorld(true);
        return { models, icon, scene, view: { view3D: true, scene, shipModels: models } };
    }

    it('in 2D or without a shown model: none (the 2D explosion is used)', async () => {
        const { icon, scene, view } = await shownShip();
        expect(ShipExplosion3D.create(scene, icon, 0, { ...view, view3D: false })).toBeNull();
        expect(ShipExplosion3D.create(scene, icon, 0, { ...view, view3D: 1 as never })).toBeNull(); // the comparison tests' stand-in
        expect(ShipExplosion3D.create(scene, icon, 0, undefined)).toBeNull();
        const other: ModelledIcon = { ...icon, ship: { phpclass: 'NoModel' } };
        expect(ShipExplosion3D.create(scene, other, 0, view)).toBeNull();
        expect(containers).toHaveLength(0);
    });

    it('in 3D: its blasts on the hull\'s upper side, timed from the start, raised in 3D and flat in 2D, all cleaned up', async () => {
        const { models, icon, scene, view } = await shownShip();
        const length = models.modelLength(icon)!;
        const world = new Box3().setFromObject(icon.mesh.children.find((c) => c.userData.fit)!);
        expect(length).toBeCloseTo(world.max.x - world.min.x); // nose along +x on the board

        const explosion = ShipExplosion3D.create(scene, icon, 5000, view, sequence(0.1, 0.7, 0.3, 0.9, 0.5))!;
        const plan = blastPlan(length, () => 0.5);
        expect(containers).toHaveLength(plan.length);
        expect(containers.map((c) => c.explosion!.position)).toEqual(plan.map(() => ({ x: 0, y: 0 })));
        expect(containers.slice(0, 2).map((c) => [c.explosion!.type, c.explosion!.time])).toEqual([['gas', 5000 + FINAL_BLAST_DELAY], ['glow', 5000 + FINAL_BLAST_DELAY]]);

        explosion.render(0, 5100, 0, 0, 1, true);
        const top = world.max.z / Z; // the hull's top, in the scene's pressed frame
        const lifted = top + (HIT_STANDOFF + BLAST_LIFT) / Z; // hitPoint stands 1 off the hull towards the look
        const points = containers.map((c) => c.positions[0] as { x: number; y: number; z: number });
        // the middle ones: right over the model's middle, on its top
        expect(points[0]).toEqual({ x: expect.closeTo(100), y: expect.closeTo(50), z: expect.closeTo(lifted, -1) });
        expect(points[1]).toEqual(points[0]);
        for (const p of points) {
            expect(p.x).toBeGreaterThanOrEqual(world.min.x - 1e-6);
            expect(p.x).toBeLessThanOrEqual(world.max.x + 1e-6);
            expect(p.y).toBeGreaterThanOrEqual(world.min.y - 1e-6);
            expect(p.y).toBeLessThanOrEqual(world.max.y + 1e-6);
            expect(p.z).toBeCloseTo(lifted, -1); // a flat-topped box: all on its top
        }
        expect(new Set(points.slice(2).map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`)).size).toBeGreaterThan(1); // spread out
        // over most of the hull (BLAST_SPREAD), not only its middle half as weapon hits
        expect(Math.max(...points.map((p) => Math.abs(p.x - 100)))).toBeGreaterThan(0.25 * length);
        expect(containers.every((c) => c.renders === 1)).toBe(true);

        explosion.render(0, 5200, 0, 0, 1, false);
        expect(containers[3]!.positions[1]).toEqual({ x: points[3]!.x, y: points[3]!.y }); // 2D: on the board
        explosion.cleanUp();
        expect(containers.every((c) => c.cleaned)).toBe(true);
    });
});
