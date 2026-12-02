/**
 * A recording stand-in for THREE (and a minimal fake `document` for <canvas>), so rendering code
 * can be compared on DATA - what it builds, sets and calls - never pixels
 * (.claude/skills/ts-port/SKILL.md section 4). Covers what the ported files use; extend it as more
 * renderer code is ported.
 *
 * Every fake object gets an id in creation order and records its kind and constructor arguments.
 * Method calls go to one shared log. Property writes stay on the objects, so compare both `log`
 * and the final object trees through toPlain(). Both worlds must get their own fake (same code,
 * same ids in the same order).
 */
export function createFakeRenderer() {
    const log: unknown[] = [];
    let nextId = 1;

    /** Image loads the code asked for; the test settles them (see ImageBitmapLoader). */
    const pendingLoads: Array<{ url: string; onLoad: (bitmap: unknown) => void; onError: (err: unknown) => void }> = [];

    class Vec {
        x: number; y: number; z: number;
        constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
        set(x: number, y: number, z: number): this { this.x = x; this.y = y; this.z = z; return this; }
    }

    class FakeObject {
        id: number; kind: string; args: unknown[];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        [key: string]: any;
        constructor(kind: string, args: unknown[]) {
            this.id = nextId++;
            this.kind = kind;
            this.args = args;
            log.push(['new', kind, this.id, args]);
        }
        dispose() { log.push(['dispose', this.id]); }
    }

    /** Scene-graph objects: position/scale/rotation and children. */
    class FakeObject3D extends FakeObject {
        constructor(kind: string, args: unknown[]) {
            super(kind, args);
            this.position = new Vec();
            this.scale = new Vec(1, 1, 1);
            this.rotation = new Vec();
            this.children = [];
            this.userData = {}; // as on every real THREE.Object3D
        }
        add(child: { id: number }) { log.push(['add', this.id, child.id]); this.children.push(child); }
        remove(child: { id: number }) {
            log.push(['remove', this.id, child.id]);
            const i = this.children.indexOf(child);
            if (i >= 0) this.children.splice(i, 1);
        }
    }

    const object3D = (kind: string, setup?: (o: FakeObject3D, args: unknown[]) => void) =>
        class extends FakeObject3D { constructor(...args: unknown[]) { super(kind, args); setup?.(this, args); } };

    /** Materials take a parameters object (like THREE's setValues) and can be cloned. */
    const material = (kind: string) => {
        const M = class extends FakeObject {
            constructor(...args: unknown[]) {
                super(kind, args);
                Object.assign(this, (args[0] as object) ?? {});
            }
            clone() {
                const copy = new M();
                log.push(['clone', this.id, copy.id]);
                for (const key of Object.keys(this)) if (!['id', 'kind', 'args'].includes(key)) copy[key] = this[key];
                return copy;
            }
        };
        return M;
    };

    class Texture extends FakeObject {
        constructor(kind: string, args: unknown[]) {
            super(kind, args);
            this.repeat = new Vec(1, 1, 0);
            this.offset = new Vec(0, 0, 0);
        }
    }
    const texture = (kind: string) => class extends Texture { constructor(...args: unknown[]) { super(kind, args); } };

    /** Shapes and paths record their drawing calls; a Shape also has a `holes` list. */
    const path = (kind: string) => {
        const P = plain(kind, { moveTo: () => undefined, lineTo: () => undefined, closePath: () => undefined });
        return class extends P { constructor(...args: unknown[]) { super(...args); if (kind === 'Shape') this.holes = []; } };
    };

    const plain = (kind: string, methods: Record<string, (self: FakeObject, ...a: unknown[]) => unknown> = {}) => {
        const C = class extends FakeObject { constructor(...args: unknown[]) { super(kind, args); } };
        for (const [name, fn] of Object.entries(methods)) {
            (C.prototype as Record<string, unknown>)[name] = function (this: FakeObject, ...a: unknown[]) {
                log.push([name, this.id, a]);
                return fn(this, ...a);
            };
        }
        return C;
    };

    const Vector3 = plain('Vector3', { normalize: (self) => self, set: (self) => self });
    const Vector2 = plain('Vector2');
    const LineBasicMaterial = material('LineBasicMaterial');
    const MeshBasicMaterial = material('MeshBasicMaterial');

    const CanvasTexture = texture('CanvasTexture');

    const THREE = {
        DoubleSide: 'DoubleSide',
        SRGBColorSpace: 'SRGBColorSpace',
        LinearFilter: 'LinearFilter',
        LinearMipmapLinearFilter: 'LinearMipmapLinearFilter',
        NormalBlending: 'NormalBlending',
        Texture,
        CanvasTexture,
        DataTexture: texture('DataTexture'),
        Color: plain('Color', {
            setRGB: (self, r, g, b) => { self.r = r; self.g = g; self.b = b; return self; },
            convertSRGBToLinear: (self) => self, copy: (self) => self, multiplyScalar: (self) => self, getHex: () => 0
        }),
        Vector2,
        Vector3,
        RepeatWrapping: 'RepeatWrapping',
        AdditiveBlending: 'AdditiveBlending',
        DynamicDrawUsage: 'DynamicDrawUsage',
        /** load() returns a texture straight away, as THREE's does, and records the URL. */
        TextureLoader: plain('TextureLoader', { load: (): FakeObject => new CanvasTexture('loaded') }),
        Matrix4: plain('Matrix4', { set: (self) => self }),
        OrthographicCamera: plain('OrthographicCamera', { updateProjectionMatrix: (self) => { self.projectionMatrix = { matrixOf: self.id }; } }),
        Shape: path('Shape'),
        Path: path('Path'),
        /** Like THREE's: wraps the array it is given (array, itemSize), which code then writes into. */
        Float32BufferAttribute: (() => {
            const C = plain('Float32BufferAttribute', { setUsage: (self) => self });
            return class extends C { constructor(...args: unknown[]) { super(...args); this.array = args[0]; this.itemSize = args[1]; } };
        })(),
        /** Like THREE's (1x1 segments): four corners in `position`, and a `uv` attribute code can rewrite. */
        PlaneGeometry: (() => {
            const C = plain('PlaneGeometry', { clone: (self): FakeObject => new (self.constructor as new (...a: unknown[]) => FakeObject)(...self.args) });
            return class extends C {
                constructor(...args: unknown[]) {
                    super(...args);
                    const w = Number(args[0]) / 2, h = Number(args[1]) / 2;
                    const xy = [[-w, h], [w, h], [-w, -h], [w, -h]];
                    const uv = [[0, 1], [1, 1], [0, 0], [1, 0]];
                    this.attributes = {
                        position: { count: 4, getX: (i: number) => xy[i]![0], getY: (i: number) => xy[i]![1] },
                        uv: { count: 4, values: uv, setXY: (i: number, x: number, y: number) => { log.push(['uv.setXY', this.id, i, x, y]); uv[i] = [x, y]; } }
                    };
                }
            };
        })(),
        CircleGeometry: plain('CircleGeometry'),
        ShapeGeometry: plain('ShapeGeometry', { clone: (self): FakeObject => new (self.constructor as new (...a: unknown[]) => FakeObject)(...self.args) }),
        BufferGeometry: plain('BufferGeometry', {
            setFromPoints: (self) => self,
            clone: (self): FakeObject => { const copy = new (self.constructor as new () => FakeObject)(); copy.attributes = self.attributes; return copy; },
            setAttribute: (self, name, attribute) => { (self.attributes ??= {})[name as string] = attribute; return self; },
            setIndex: () => undefined, computeBoundingSphere: () => undefined, setDrawRange: () => undefined
        }),
        BufferAttribute: plain('BufferAttribute'),
        ShaderMaterial: material('ShaderMaterial'),
        MeshBasicMaterial,
        LineBasicMaterial,
        SpriteMaterial: material('SpriteMaterial'),
        Group: object3D('Group'),
        Object3D: object3D('Object3D'),
        Mesh: object3D('Mesh', (o, args) => { o.geometry = args[0]; o.material = args[1]; }),
        Line: object3D('Line', (o, args) => { o.geometry = args[0]; o.material = args[1]; }),
        LineSegments: object3D('LineSegments', (o, args) => { o.geometry = args[0]; o.material = args[1]; }),
        Points: object3D('Points', (o, args) => { o.geometry = args[0]; o.material = args[1]; }),
        Sprite: object3D('Sprite', (o, args) => { o.material = args[0]; }),
        ArrowHelper: object3D('ArrowHelper', (o) => {
            o.line = { material: new LineBasicMaterial() };
            o.children = [o.line, { material: new MeshBasicMaterial() }];
        }),
        /** load() is recorded and parked in pendingLoads; the test calls onLoad/onError. */
        ImageBitmapLoader: plain('ImageBitmapLoader', {
            load: (_self, url, onLoad, _onProgress, onError) => {
                pendingLoads.push({ url: url as string, onLoad: onLoad as (b: unknown) => void, onError: onError as (e: unknown) => void });
                return undefined;
            }
        })
    };

    /** Fake 2D canvas for the minimal fake document: records draw calls; property writes stay on the ctx. */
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

    return { THREE, document, log, pendingLoads };
}
