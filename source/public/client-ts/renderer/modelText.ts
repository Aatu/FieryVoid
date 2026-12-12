// 3D view: a material that shows text - a ship's name or a short free text (its hull number) - drawn per ship into a
// texture of its own and fitted into the material's part of the UV square (the stencil's UVs: one quad, usually). The
// text is drawn in a font (bundled ones: TEXT_FONTS, loaded on first use), a colour, with or without a stroke; what is
// not text is see-through (the stencil vanishes there).
//
// The settings, by material name, in img/3d/ships.json - a faction's ("_factions": { faction: { "text": ... } }, the
// showcase) and a class's ("text" in its entry, the ship editor), field by field: a field the class leaves out is the
// faction's, one the faction leaves out the default (DEFAULT_TEXT, no text):
//
//     "text": { "ship name": { "source": "name", "font": "Black Ops One", "colour": "#ffffff", "stroke": "#000000" },
//               "Ship number": { "source": "free", "text": "01" } }
//
// - source: none (no text), name (the ship's name, as it is) or free (text: the class's, else a player's own: the
//   lobby's Appearance, playerEditable.ts);
// - text: the free text (at most TEXT_MAX characters); font, bold, italic; colour; stroke (null: none) and strokeWidth
//   (of the letters' height); align; spacing (between letters, of their height); margin (round the text, of the
//   stencil's height); mirror, flip (upside down): for a stencil whose UVs run the other way; opacity (1: solid).
import { Box3, BufferAttribute, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Matrix3, Matrix4, Ray, SRGBColorSpace, Triangle, Vector2, Vector3, type BufferGeometry, type Material, type Mesh, type Object3D, type Texture } from 'three';

/** The most characters of a free text (the server checks the same: ShipEditorSaving::text, ShipCustomization). */
export const TEXT_MAX = 5;

export type TextSource = 'none' | 'name' | 'free';
export type TextAlign = 'left' | 'center' | 'right';

export interface TextSettings {
    source: TextSource; text: string; font: string; bold: boolean; italic: boolean; colour: string;
    stroke: string | null; strokeWidth: number; align: TextAlign; spacing: number; margin: number; mirror: boolean; flip: boolean;
    /** 1: solid; less: the hull shows through the letters. */
    opacity: number;
}

export const DEFAULT_TEXT: Readonly<TextSettings> = {
    source: 'none', text: '', font: 'Arial', bold: true, italic: false, colour: '#ffffff',
    stroke: null, strokeWidth: 0.08, align: 'center', spacing: 0, margin: 0.1, mirror: false, flip: false, opacity: 1
};

/** Ranges of the number fields (the server checks the same). */
export const TEXT_LIMITS = { strokeWidth: [0, 0.5], spacing: [-0.2, 1], margin: [0, 0.45], opacity: [0, 1] } as const;

/**
 * The fonts offered: a bundled one has its file in img/3d/fonts/ (loaded on first use), a system one none (it may look
 * a little different on each computer).
 */
export const TEXT_FONTS: readonly { name: string; file?: string; weight?: string }[] = [
    // bundled (img/3d/fonts/, each under the SIL Open Font License: its *-OFL.txt there)
    { name: 'Black Ops One', file: 'BlackOpsOne-Regular.ttf' },
    { name: 'Saira Stencil One', file: 'SairaStencilOne-Regular.ttf' },
    { name: 'Allerta Stencil', file: 'AllertaStencil-Regular.ttf' },
    { name: 'Orbitron', file: 'Orbitron-Variable.ttf', weight: '400 900' }, // a variable font: bold is its own
    // the computer's own
    { name: 'Arial' }, { name: 'Verdana' }, { name: 'Georgia' }, { name: 'Times New Roman' }, { name: 'Courier New' }, { name: 'Impact' }
];

/** A level's own text fields: each left out takes the level under it. */
export type TextOverrides = Partial<TextSettings>;

const HEX = /^#[0-9a-f]{6}$/i;
const inRange = (value: unknown, [min, max]: readonly [number, number]) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

/** A free text as it may be: at most TEXT_MAX characters, no control characters. */
export function cleanText(given: string): string {
    return [...given.replace(/[\u0000-\u001f\u007f]/g, '')].slice(0, TEXT_MAX).join('');
}

/** The well-formed fields of a level's text setting. */
export function parseTextOverrides(given: unknown): TextOverrides {
    const out: TextOverrides = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    const g = given as Record<string, unknown>;
    if (g.source === 'none' || g.source === 'name' || g.source === 'free') out.source = g.source;
    if (typeof g.text === 'string') out.text = cleanText(g.text);
    if (typeof g.font === 'string' && TEXT_FONTS.some((font) => font.name === g.font)) out.font = g.font;
    for (const key of ['bold', 'italic', 'mirror', 'flip'] as const) if (typeof g[key] === 'boolean') out[key] = g[key] as boolean;
    if (typeof g.colour === 'string' && HEX.test(g.colour)) out.colour = g.colour.toLowerCase();
    if (g.stroke === null || (typeof g.stroke === 'string' && HEX.test(g.stroke))) out.stroke = g.stroke === null ? null : (g.stroke as string).toLowerCase();
    for (const key of ['strokeWidth', 'spacing', 'margin', 'opacity'] as const) if (inRange(g[key], TEXT_LIMITS[key])) out[key] = g[key] as number;
    if (g.align === 'left' || g.align === 'center' || g.align === 'right') out.align = g.align;
    return out;
}

/** A level's text fields by material name (a material with none left out). */
export function parseTexts(given: unknown): Record<string, TextOverrides> {
    const out: Record<string, TextOverrides> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [name, settings] of Object.entries(given as Record<string, unknown>)) {
        const parsed = parseTextOverrides(settings);
        if (name && Object.keys(parsed).length) out[name] = parsed;
    }
    return out;
}

/** Every text field as it applies: each the highest level's that sets it (the last given), else the default. */
export function resolveTextFields(...levels: (TextOverrides | undefined)[]): TextSettings {
    return Object.assign({ ...DEFAULT_TEXT }, ...levels.filter(Boolean));
}

/** The text as it applies (null: none). */
export function resolveText(...levels: (TextOverrides | undefined)[]): TextSettings | null {
    const settings = resolveTextFields(...levels);
    return settings.source === 'none' ? null : settings;
}

/** What a ship's text material shows: its name, or the free text (the player's own, else the class's). */
export function textFor(settings: TextSettings, shipName: string | undefined, own: string | undefined): string {
    if (settings.source === 'name') return shipName ?? '';
    return own !== undefined ? cleanText(own) : settings.text;
}

// ---- fonts -------------------------------------------------------------------------------------------------------

const fontLoads = new Map<string, Promise<void>>();
/** The bundled fonts in (document.fonts.check is no help: it says yes to a font it has never heard of). */
const fontsIn = new Set<string>();
const fontListeners = new Set<() => void>();

/** Called when a bundled font comes in (a text drawn before it is drawn again): the views ask for a frame. */
export function onTextFontLoaded(listener: () => void): () => void {
    fontListeners.add(listener);
    return () => fontListeners.delete(listener);
}

/** Is the font ready to draw with (a system font always is); else its loading starts, and then redraw. */
function fontReady(name: string, redraw: () => void): boolean {
    const font = TEXT_FONTS.find((f) => f.name === name);
    if (!font?.file || typeof FontFace === 'undefined') return true;
    if (fontsIn.has(name)) return true;
    let load = fontLoads.get(name);
    if (!load) {
        load = new FontFace(name, `url(img/3d/fonts/${font.file})`, font.weight ? { weight: font.weight } : {}).load().then((face) => {
            document.fonts.add(face);
            fontsIn.add(name);
            for (const listener of fontListeners) listener();
        }).catch(() => { /* not there: the fallback font stays */ });
        fontLoads.set(name, load);
    }
    void load.then(redraw);
    return false;
}

// ---- drawing -----------------------------------------------------------------------------------------------------

/** The part of the UV square a mesh's UVs cover (u right, v down the picture, as glTF). */
export interface UvBox { u0: number; v0: number; u1: number; v1: number }
const uvBoxes = new WeakMap<BufferGeometry, UvBox | null>();

export function uvBoxOf(geometry: BufferGeometry): UvBox | null {
    if (uvBoxes.has(geometry)) return uvBoxes.get(geometry)!;
    const uv = geometry.getAttribute('uv');
    let box: UvBox | null = null;
    if (uv && uv.count) {
        box = { u0: Infinity, v0: Infinity, u1: -Infinity, v1: -Infinity };
        for (let i = 0; i < uv.count; i++) {
            const u = uv.getX(i), v = uv.getY(i);
            box = { u0: Math.min(box.u0, u), v0: Math.min(box.v0, v), u1: Math.max(box.u1, u), v1: Math.max(box.v1, v) };
        }
        if (!(box.u1 > box.u0 && box.v1 > box.v0)) box = null;
    }
    uvBoxes.set(geometry, box);
    return box;
}

/** A text's picture, its pixels: the long side at most this, its area at most TEXT_AREA. */
const TEXT_LONG_SIDE = 1024;
const TEXT_AREA = 512 * 512;

/** The canvas's size for a box (its proportions, as the stencil's UVs are drawn on it). */
export function textCanvasSize(box: UvBox): { width: number; height: number } {
    const aspect = (box.u1 - box.u0) / (box.v1 - box.v0);
    let width = Math.sqrt(TEXT_AREA * aspect), height = width / aspect;
    const scale = Math.min(1, TEXT_LONG_SIDE / Math.max(width, height));
    width *= scale;
    height *= scale;
    return { width: Math.max(8, Math.round(width)), height: Math.max(8, Math.round(height)) };
}

/** Draws the text on the canvas (cleared first): as large as the stencil's height allows, shrunk to fit its width. */
export function drawText(canvas: HTMLCanvasElement, settings: TextSettings, text: string, redraw: () => void): void {
    const ctx = canvas.getContext('2d')!;
    const { width, height } = canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!text) return;
    fontReady(settings.font, redraw);
    const margin = settings.margin * height;
    const room = { width: width - 2 * margin, height: height - 2 * margin };
    if (room.width <= 0 || room.height <= 0) return;
    const fontOf = (size: number) => `${settings.italic ? 'italic ' : ''}${settings.bold ? 'bold ' : ''}${size}px "${settings.font}", Arial, sans-serif`;
    // the letters' height: the room's, less the stroke round them; then smaller if the text is too wide
    const stroke = settings.stroke ? settings.strokeWidth : 0;
    let size = room.height / (1 + stroke);
    const measure = (at: number) => {
        ctx.font = fontOf(at);
        (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${settings.spacing * at}px`;
        return ctx.measureText(text).width + stroke * at;
    };
    const wide = measure(size);
    if (wide > room.width) size *= room.width / wide;
    measure(size);
    ctx.translate(width / 2, height / 2);
    ctx.scale(settings.mirror ? -1 : 1, settings.flip ? -1 : 1);
    ctx.translate(-width / 2, -height / 2);
    ctx.textBaseline = 'middle';
    ctx.textAlign = settings.align;
    const x = settings.align === 'left' ? margin + stroke * size / 2 : settings.align === 'right' ? width - margin - stroke * size / 2 : width / 2;
    const y = height / 2;
    if (settings.stroke && stroke > 0) {
        ctx.strokeStyle = settings.stroke;
        ctx.lineWidth = stroke * size;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = settings.colour;
    ctx.fillText(text, x, y);
}

// ---- the hull's bumps under a text ------------------------------------------------------------------------------

/** The hull's normal map under a text stencil: read through the stencil's second UV set (uv1), the hull's own UVs. */
export interface HullNormal { map: Texture; scale: Vector2 }
const hullNormals = new WeakMap<BufferGeometry, HullNormal | null>();

/** An affine map of UVs: x = ax . (u, v, 1), y = ay . (u, v, 1). */
interface Affine { ax: Vector3; ay: Vector3 }

/** The least-squares affine map uv0 -> hull uv of the pairs (null: too few or degenerate). */
function fitAffine(pairs: { from: Vector2; to: Vector2 }[]): Affine | null {
    if (pairs.length < 3) return null;
    // the normal equations for (u, v, 1) -> x and -> y: (R^T R) a = R^T b
    const rows = [new Vector3(), new Vector3(), new Vector3()] as const;
    const bx = new Vector3(), by = new Vector3();
    for (const { from, to } of pairs) {
        const r = new Vector3(from.x, from.y, 1);
        rows[0].addScaledVector(r, r.x);
        rows[1].addScaledVector(r, r.y);
        rows[2].addScaledVector(r, r.z);
        bx.addScaledVector(r, to.x);
        by.addScaledVector(r, to.y);
    }
    const inverse = new Matrix3().set(rows[0].x, rows[0].y, rows[0].z, rows[1].x, rows[1].y, rows[1].z, rows[2].x, rows[2].y, rows[2].z);
    if (Math.abs(inverse.determinant()) < 1e-12) return null;
    inverse.invert();
    return { ax: bx.applyMatrix3(inverse), ay: by.applyMatrix3(inverse) };
}
const applyAffine = (a: Affine, u: number, v: number) => new Vector2(a.ax.x * u + a.ax.y * v + a.ax.z, a.ay.x * u + a.ay.y * v + a.ay.z);

/** A hull triangle near a stencil, in the stencil's own space, with its UVs and the material it is drawn with. */
interface HullTriangle { a: Vector3; b: Vector3; c: Vector3; ua: Vector2; ub: Vector2; uc: Vector2; material: Material | undefined }

/** The hull's triangles within reach of the stencil's box, moved into the stencil's own space. */
function hullTrianglesNear(mesh: Mesh, hulls: Mesh[], reach: number): HullTriangle[] {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox!.clone().expandByScalar(reach);
    const toStencil = new Matrix4().copy(mesh.matrixWorld).invert();
    const out: HullTriangle[] = [];
    for (const hull of hulls) {
        const geometry = hull.geometry;
        const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
        if (!position || !uv) continue;
        // hull space to stencil space: the world matrices' squash of the board's height cancels out
        const move = new Matrix4().multiplyMatrices(toStencil, hull.matrixWorld);
        const indices = geometry.index ? geometry.index.array : null;
        const count = indices ? indices.length : position.count;
        const vertexAt = (k: number) => (indices ? indices[k] ?? 0 : k);
        const materials = hull.material;
        for (let t = 0; t + 2 < count; t += 3) {
            const [i, j, k] = [vertexAt(t), vertexAt(t + 1), vertexAt(t + 2)];
            const a = new Vector3().fromBufferAttribute(position, i).applyMatrix4(move);
            const b = new Vector3().fromBufferAttribute(position, j).applyMatrix4(move);
            const c = new Vector3().fromBufferAttribute(position, k).applyMatrix4(move);
            if (!box.intersectsBox(new Box3().setFromPoints([a, b, c]))) continue;
            let material: Material | undefined = Array.isArray(materials) ? undefined : materials;
            if (Array.isArray(materials)) {
                const group = geometry.groups.find((g) => t >= g.start && t < g.start + g.count);
                material = materials[group?.materialIndex ?? 0];
            }
            out.push({ a, b, c, ua: new Vector2(uv.getX(i), uv.getY(i)), ub: new Vector2(uv.getX(j), uv.getY(j)),
                uc: new Vector2(uv.getX(k), uv.getY(k)), material });
        }
    }
    return out;
}

/**
 * The normal map of the hull under a text stencil (null: none found), once per model (its clones share the
 * geometry), as Blender's Data Transfer would give it: each connected part of the stencil (a side) is sampled on a
 * grid, each sample followed back along the stencil's normal onto the hull, and one straight (affine) map from the
 * stencil's UVs to the hull's fitted to the hits - samples that do not fit (a bevel, another of the hull's UV
 * islands) left out. The stencil's corners take their hull UVs from it as a second UV set (uv1), which the hull's
 * normal map is read through. All in the model's own space (the board flattens heights in the world's). A side
 * whose hull UVs do not run straight under it (across a seam, or tiled in pieces) gets none: no bumps rather than
 * wrong ones. holder: the model (the meshes searched); isPrint: a mesh that is a print itself (not hull).
 */
export function hullNormalUnder(holder: Object3D, mesh: Mesh, isPrint: (mesh: Mesh) => boolean): HullNormal | null {
    const geometry = mesh.geometry;
    if (hullNormals.has(geometry)) return hullNormals.get(geometry)!;
    hullNormals.set(geometry, null);
    const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
    if (!position || !normal || !uv) return null;
    const indices = geometry.index ? Array.from(geometry.index.array) : Array.from({ length: position.count }, (_, i) => i);
    const index = (k: number) => indices[k] ?? 0;
    const triangles = Math.floor(indices.length / 3) * 3;
    holder.updateMatrixWorld(true);
    const hulls: Mesh[] = [];
    holder.traverse((object) => {
        const other = object as Mesh;
        if (other.isMesh && other !== mesh && !isPrint(other)) hulls.push(other);
    });
    // how far off the hull a stencil may lie (model units)
    const REACH = 0.5;
    const near = hullTrianglesNear(mesh, hulls, REACH);
    if (!near.length) return null;

    // the stencil's connected parts (each side of the ship its own)
    const parent = Array.from({ length: position.count }, (_, i) => i);
    const root = (i: number): number => {
        const up = parent[i] ?? i;
        return up === i ? i : (parent[i] = root(up));
    };
    for (let t = 0; t < triangles; t += 3) {
        parent[root(index(t + 1))] = root(index(t));
        parent[root(index(t + 2))] = root(index(t));
    }
    const uv1 = new Float32Array(position.count * 2);
    const used = new Map<Material, number>();
    const STEPS = 8;
    const ray = new Ray(), hit = new Vector3(), weights = new Vector3();
    const vertex = (attribute: typeof position, i: number) => new Vector3().fromBufferAttribute(attribute, i);
    for (const part of new Set(parent.map((_, i) => root(i)))) {
        const pairs: { from: Vector2; to: Vector2 }[] = [];
        for (let t = 0; t < triangles; t += 3) {
            if (root(index(t)) !== part) continue;
            const a = index(t), b = index(t + 1), c = index(t + 2);
            for (let i = 0; i <= STEPS; i++) {
                for (let j = 0; i + j <= STEPS; j++) {
                    // a grid over the triangle, a little in from its edges
                    const wb = (j + 0.25) / (STEPS + 0.75), wc = (i + 0.25) / (STEPS + 0.75), wa = 1 - wb - wc;
                    if (wa < 0) continue;
                    const mix = (attribute: typeof position) => vertex(attribute, a).multiplyScalar(wa)
                        .addScaledVector(vertex(attribute, b), wb).addScaledVector(vertex(attribute, c), wc);
                    const out = mix(normal).normalize();
                    ray.set(mix(position).addScaledVector(out, REACH), out.negate());
                    // the nearest hull face along it, either side facing
                    let best: { distance: number; tri: HullTriangle; at: Vector3 } | null = null;
                    for (const tri of near) {
                        if (!ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit)) continue;
                        const distance = hit.distanceTo(ray.origin);
                        if (distance <= 2 * REACH && (!best || distance < best.distance)) best = { distance, tri, at: hit.clone() };
                    }
                    if (!best) continue;
                    const material = best.tri.material as (Material & { normalMap?: Texture | null }) | undefined;
                    if (!material?.normalMap) continue;
                    used.set(material, (used.get(material) ?? 0) + 1);
                    Triangle.getBarycoord(best.at, best.tri.a, best.tri.b, best.tri.c, weights);
                    const to = best.tri.ua.clone().multiplyScalar(weights.x).addScaledVector(best.tri.ub, weights.y).addScaledVector(best.tri.uc, weights.z);
                    pairs.push({ from: new Vector2(uv.getX(a) * wa + uv.getX(b) * wb + uv.getX(c) * wc,
                        uv.getY(a) * wa + uv.getY(b) * wb + uv.getY(c) * wc), to });
                }
            }
        }
        // fit, leave out what does not fit, fit again; the hull's UVs must run straight under most of it
        let kept = pairs, fit = fitAffine(kept);
        for (let round = 0; round < 3 && fit; round++) {
            const errors = kept.map((p) => applyAffine(fit!, p.from.x, p.from.y).distanceTo(p.to));
            const sorted = [...errors].sort((x, y) => x - y);
            const limit = Math.min(Math.max(3 * (sorted[Math.floor(sorted.length / 2)] ?? 0), 0.002), 0.01);
            kept = kept.filter((_, k) => (errors[k] ?? Infinity) <= limit);
            fit = fitAffine(kept);
        }
        if (!fit || kept.length < 0.6 * pairs.length || kept.length < 6) return null;
        for (let i = 0; i < position.count; i++) {
            if (root(i) !== part) continue;
            const at = applyAffine(fit, uv.getX(i), uv.getY(i));
            uv1[i * 2] = at.x;
            uv1[i * 2 + 1] = at.y;
        }
    }
    // the normal map of the material most samples lay on
    const [material] = [...used].sort((x, y) => y[1] - x[1])[0] ?? [];
    const own = material as (Material & { normalMap?: Texture | null; normalScale?: Vector2 }) | undefined;
    if (!own?.normalMap) return null;
    geometry.setAttribute('uv1', new BufferAttribute(uv1, 2));
    const map = own.normalMap.clone(); // the same picture (Source): one GPU copy
    map.channel = 1;
    map.needsUpdate = true;
    const found = { map, scale: own.normalScale?.clone() ?? new Vector2(1, 1) };
    hullNormals.set(geometry, found);
    return found;
}

/**
 * A ship's own copy of a text material: its texture the text, fitted to the mesh's UV box (moved and scaled there),
 * see-through round the letters. patch: the base material's shader patch (modelCavity.ts), uniforms: the copy's own
 * (modelDecal.ts decalUniforms: no tint, the background cleared, premultiplied, no cavity shading).
 */
export function textCopy(base: Material, mesh: Mesh, settings: TextSettings, text: string, requestRender: () => void,
    uniforms: Record<string, unknown>, hullNormal: HullNormal | null = null): Material | null {
    const box = uvBoxOf(mesh.geometry);
    if (!box) return null;
    const copy = base.clone() as Material & { map?: CanvasTexture | null; color?: unknown };
    const patch = base.onBeforeCompile;
    copy.onBeforeCompile = (shader, renderer) => {
        patch.call(copy, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
    };
    copy.customProgramCacheKey = () => base.customProgramCacheKey() + '-text';
    if ((base as { color?: unknown }).color) copy.color = (base as { color?: unknown }).color;
    const canvas = document.createElement('canvas');
    Object.assign(canvas, textCanvasSize(box));
    const texture = new CanvasTexture(canvas);
    texture.flipY = false; // glTF's v runs down the picture, as the canvas's rows
    texture.colorSpace = SRGBColorSpace;
    texture.premultiplyAlpha = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    // the UV box onto the whole canvas
    texture.repeat.set(1 / (box.u1 - box.u0), 1 / (box.v1 - box.v0));
    texture.offset.set(-box.u0 / (box.u1 - box.u0), -box.v0 / (box.v1 - box.v0));
    const draw = () => {
        drawText(canvas, settings, text, () => { draw(); requestRender(); });
        texture.needsUpdate = true;
    };
    draw();
    copy.map = texture;
    // see-through letters: the material's own opacity (modelFade.ts fades from it). Every model material is drawn
    // in the transparent pass (shipModels3D.ts prepareParts), ordered by height: the text's mesh is drawn after the
    // hull's (drawOrder.ts userData.afterModel, set by modelCamo.ts) and writes depth as they do
    // the hull's bumps under it (hullNormalUnder), read through the stencil's second UVs
    if (hullNormal) {
        const lit = copy as Material & { normalMap?: Texture | null; normalScale?: Vector2 };
        lit.normalMap = hullNormal.map;
        lit.normalScale = hullNormal.scale.clone();
    }
    copy.opacity = settings.opacity;
    copy.transparent = true;
    copy.depthWrite = true;
    copy.needsUpdate = true;
    return copy;
}
