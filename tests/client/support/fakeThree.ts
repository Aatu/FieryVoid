/**
 * A recording stand-in for THREE and for <canvas>, so drawing code can be compared on DATA (what
 * it builds and calls), never pixels (TYPESCRIPT_CLIENT_PLAN.md section 4). Covers what the
 * ported files use; extend it as more renderer code is ported.
 *
 * Every fake object records its kind, constructor arguments and the calls made on it, in one
 * shared log. Compare `log` and the final object trees through toPlain().
 */
export function createFakeRenderer() {
    const log: unknown[] = [];
    let nextId = 1;

    class Vec {
        x: number; y: number; z: number;
        constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
        set(x: number, y: number, z: number): this { this.x = x; this.y = y; this.z = z; return this; }
    }

    const make = (kind: string) => class {
        id: number; kind: string; args: unknown[];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        [key: string]: any;
        constructor(...args: unknown[]) {
            this.id = nextId++;
            this.kind = kind;
            this.args = args;
            log.push(['new', kind, this.id, args]);
            if (['Vector2', 'Vector3'].includes(kind)) {
                this.x = args[0]; this.y = args[1]; if (kind === 'Vector3') this.z = args[2];
            }
            if (['Mesh', 'Line', 'Sprite', 'Group'].includes(kind)) {
                this.position = new Vec();
                this.scale = new Vec(1, 1, 1);
            }
            if (kind === 'Group') this.children = [];
            if (kind === 'Mesh' || kind === 'Line') { this.geometry = args[0]; this.material = args[1]; }
            if (kind === 'Sprite') this.material = args[0];
        }
        add(child: { id: number }) { log.push(['add', this.id, child.id]); this.children.push(child); }
        remove(child: { id: number }) {
            log.push(['remove', this.id, child.id]);
            const i = this.children.indexOf(child);
            if (i >= 0) this.children.splice(i, 1);
        }
        moveTo(x: number, y: number) { log.push(['moveTo', this.id, x, y]); }
        lineTo(x: number, y: number) { log.push(['lineTo', this.id, x, y]); }
        setFromPoints(points: { id: number }[]) { log.push(['setFromPoints', this.id, points.map((p) => p.id)]); return this; }
        dispose() { log.push(['dispose', this.id]); }
    };

    const THREE = {
        DoubleSide: 'DoubleSide',
        SRGBColorSpace: 'SRGBColorSpace',
        Group: make('Group'),
        Shape: make('Shape'),
        ShapeGeometry: make('ShapeGeometry'),
        BufferGeometry: make('BufferGeometry'),
        MeshBasicMaterial: make('MeshBasicMaterial'),
        LineBasicMaterial: make('LineBasicMaterial'),
        SpriteMaterial: make('SpriteMaterial'),
        Mesh: make('Mesh'),
        Line: make('Line'),
        Sprite: make('Sprite'),
        Vector2: make('Vector2'),
        Vector3: make('Vector3'),
        CanvasTexture: make('CanvasTexture')
    };

    /** Fake 2D canvas: records draw calls; property writes (fillStyle, font...) stay on the ctx. */
    function createCanvas() {
        const id = nextId++;
        const ctx: Record<string, unknown> = {
            beginPath: () => log.push(['ctx.beginPath', id]),
            arc: (...a: unknown[]) => log.push(['ctx.arc', id, a]),
            fill: () => log.push(['ctx.fill', id]),
            fillText: (...a: unknown[]) => log.push(['ctx.fillText', id, a, ctx.font, ctx.fillStyle, ctx.textAlign, ctx.textBaseline])
        };
        const canvas = {
            id, kind: 'canvas', width: 0, height: 0,
            getContext: (type: string) => { log.push(['getContext', id, type]); return ctx; }
        };
        log.push(['new', 'canvas', id]);
        return canvas;
    }

    const document = {
        createElement: (tag: string) => {
            if (tag !== 'canvas') throw new Error(`fake document: unexpected createElement(${tag})`);
            return createCanvas();
        }
    };

    return { THREE, document, log };
}
