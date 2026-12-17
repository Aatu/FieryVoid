// 3D view: effect particles drawn with the bolt picture (explosion shoot-offs and pillars, impact
// sparks, glow streaks) as streaks lying along their flight, not as points turned on the screen.
//
// A point sprite turns its picture on the screen (the effect shader's angle), which only lines up
// with the particle's flight when looked at from straight above. Each ParticleEmitter gets, on its
// first 3D frame, a twin: one pair of crossed planes per particle (instanced), flat on the board and
// standing up, both along the particle's angle - the board direction (cos a, sin a) its velocity
// takes (mathlib.getPointInDirection). The twin reads the emitter's own particle data and works out
// time, fade, size and movement as the effect shader does (shaders.php effectVertexShader), so the
// effects write their particles as before. In 3D the points leave the bolt picture to the twin
// (hideTexture); back in 2D the twin hides and the points draw everything again.
//
// The twin and the uniform appear only in 3D: the comparison tests (legacy has no 3D) never see them.
import {
    BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial,
    type BufferAttribute, type Blending, type Object3D, type Texture
} from 'three';
import { RAISED_EFFECT_LAYER } from './drawOrder';

/** The particle data the effect shader reads, by attribute name (the twin's name, where it differs). */
const PARTICLE_ATTRIBUTES: Record<string, string> = {
    position: 'particlePosition', color: 'particleColor', velocity: 'velocity', acceleration: 'acceleration',
    sizeAngleData: 'sizeAngleData', fadeData: 'fadeData', timeTextureData: 'timeTextureData'
};

/** The effect shader's timing, fade and movement (effectVertexShader), for the particle; `visible` false when it draws nothing. */
const PARTICLE_STATE = /* glsl */ `
    float elapsedTime = gameTime - timeTextureData.x;
    float fadeInTime = fadeData.x;
    float fadeInSpeed = fadeData.y;
    float fadeOutTime = fadeData.z;
    float fadeOutSpeed = fadeData.w;
    float opacity = timeTextureData.z;
    float currentOpacity = 0.0;
    if (fadeInSpeed == 0.0) currentOpacity = opacity;
    if (fadeInSpeed > 0.0 && gameTime > fadeInTime) currentOpacity = opacity * min((gameTime - fadeInTime) / fadeInSpeed, 1.0);
    if (fadeOutSpeed > 0.0 && gameTime > fadeOutTime) currentOpacity = currentOpacity * (1.0 - min((gameTime - fadeOutTime) / fadeOutSpeed, 1.0));
    bool ended = fadeOutTime > 0.0 && gameTime - (fadeOutTime + fadeOutSpeed) > 0.0;
    bool visible = elapsedTime >= 0.0 && !ended && currentOpacity > 0.0 && abs(timeTextureData.y - streakTexture) < 0.5;
`;

const VERTEX = /* glsl */ `
    uniform float gameTime;
    uniform float streakTexture;
    uniform float zUnscale;
    attribute vec3 particlePosition;
    attribute vec3 particleColor;
    attribute vec3 velocity;
    attribute vec3 acceleration;
    attribute vec4 sizeAngleData;
    attribute vec4 fadeData;
    attribute vec3 timeTextureData;
    attribute float scatterTime;
    varying vec4 vColor;
    varying vec2 vUv;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
        ${PARTICLE_STATE}
        if (!visible) {
            vColor = vec4(0.0);
            gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // past the far plane: clipped
            return;
        }
        vColor = vec4(particleColor, currentOpacity);
        vUv = uv;
        float size = clamp(sizeAngleData.x + sizeAngleData.y * elapsedTime, 0.0, 1024.0);
        float angle = sizeAngleData.z + sizeAngleData.w * elapsedTime;
        vec3 forward = vec3(cos(angle), sin(angle), 0.0);
        vec3 move = velocity * elapsedTime;
        // a scattered spark (scatterIn3D: marked with its activation time) tips up or down at random,
        // spread evenly over the sphere: its streak and its flight together
        if (abs(scatterTime - timeTextureData.x) < 0.5) {
            float elevation = asin(2.0 * hash(float(gl_InstanceID) * 12.9898 + timeTextureData.x * 0.0137) - 1.0);
            forward = vec3(forward.xy * cos(elevation), sin(elevation));
            move = forward * length(velocity.xy) * elapsedTime;
        }
        vec3 side = vec3(-forward.y, forward.x, 0.0);
        side = dot(side, side) > 1e-6 ? normalize(side) : vec3(0.0, 1.0, 0.0);
        vec3 top = cross(forward, side);
        // the corner: x along the flight, y beside it, z its top (world); the board is pressed: zUnscale
        vec3 corner = (forward * position.x + side * position.y + top * position.z) * size;
        corner.z *= zUnscale;
        move.z *= zUnscale;
        vec3 at = particlePosition + move + 0.5 * elapsedTime * elapsedTime * acceleration;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(at + corner, 1.0);
    }
`;

/** The effect shader's picture lookup (effectFragmentShader), the plane's uv in place of the turned point coordinate. */
const FRAGMENT = /* glsl */ `
    uniform sampler2D spriteTexture;
    uniform float streakTexture;
    varying vec4 vColor;
    varying vec2 vUv;
    void main() {
        gl_FragColor = vColor;
        if (gl_FragColor.a == 0.0) discard;
        float textureAmount = 8.0;
        vec2 cell = vec2(mod(streakTexture, textureAmount) / textureAmount, floor(streakTexture / textureAmount) / textureAmount);
        gl_FragColor = gl_FragColor * texture2D(spriteTexture, vec2(vUv.x / textureAmount + cell.x, 1.0 - (vUv.y / textureAmount + cell.y)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

/**
 * Two crossed unit squares along +x: one flat (x, y), one standing (x, z). uv as the point sprite's
 * coordinate: u along the flight (the picture's head at +x), v down the picture.
 */
export function crossedQuads<G extends BufferGeometry>(geometry: G = new BufferGeometry() as G): G {
    const corners = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
    const position: number[] = [];
    const uv: number[] = [];
    for (const standing of [false, true]) {
        for (const [x, y] of corners) {
            position.push(x!, standing ? 0 : y!, standing ? y! : 0);
            uv.push(x! + 0.5, 0.5 - y!);
        }
    }
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    return geometry;
}

/** The parts of a ParticleEmitter this reads. */
export interface StreakEmitter {
    particleGeometry: { attributes: Record<string, BufferAttribute> };
    particleMaterial: { blending: Blending; uniforms: Record<string, { value: unknown }> };
    mesh: Object3D;
}

interface Twin { mesh: Mesh; material: ShaderMaterial; mirrors: [BufferAttribute, InstancedBufferAttribute][]; scatter: Scatter; scatterMirror: InstancedBufferAttribute; scatterVersion: number }

const twins = new WeakMap<object, Twin>();

/** Per emitter geometry: each particle's scatter mark (its activation time; -1 none), and a count of changes. */
interface Scatter { array: Float32Array; version: number }
const scatters = new WeakMap<object, Scatter>();

function scatterOf(geometry: StreakEmitter['particleGeometry']): Scatter {
    let scatter = scatters.get(geometry);
    if (!scatter) {
        scatter = { array: new Float32Array(geometry.attributes.timeTextureData!.count).fill(-1), version: 0 };
        scatters.set(geometry, scatter);
    }
    return scatter;
}

/**
 * Marks an explosion's spark (just written: the emitter's shared particle object, at its index) to fly
 * in 3D at a random tilt off the board. The mark is the particle's activation time, so a later
 * particle in the same slot (a missile's head) is not scattered.
 */
export function scatterIn3D(particle: { geometry: StreakEmitter['particleGeometry']; index: number }): void {
    const scatter = scatterOf(particle.geometry);
    scatter.array[particle.index] = particle.geometry.attributes.timeTextureData!.array[particle.index * 3]!;
    scatter.version++;
}

function makeTwin(emitter: StreakEmitter, texture: number): Twin {
    const geometry = crossedQuads(new InstancedBufferGeometry());
    const mirrors: Twin['mirrors'] = [];
    let count = Infinity;
    for (const [name, as] of Object.entries(PARTICLE_ATTRIBUTES)) {
        const source = emitter.particleGeometry.attributes[name]!;
        const mirror = new InstancedBufferAttribute(source.array, source.itemSize); // sent on the first render (version)
        geometry.setAttribute(as, mirror);
        mirrors.push([source, mirror]);
        count = Math.min(count, source.count);
    }
    geometry.instanceCount = count;
    const scatter = scatterOf(emitter.particleGeometry);
    const scatterMirror = new InstancedBufferAttribute(scatter.array, 1);
    geometry.setAttribute('scatterTime', scatterMirror);
    const uniforms = emitter.particleMaterial.uniforms;
    const material = new ShaderMaterial({
        uniforms: {
            gameTime: { value: 0 },
            streakTexture: { value: texture },
            zUnscale: { value: 1 },
            spriteTexture: { value: uniforms.spriteTexture?.value as Texture | null }
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: emitter.particleMaterial.blending
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.userData.solid3D = true; // drawn with the models, depth-tested (drawOrder.ts)
    mesh.userData.renderLayer = RAISED_EFFECT_LAYER;
    emitter.mesh.add(mesh);
    return { mesh, material, mirrors, scatter, scatterMirror, scatterVersion: -1 };
}

/**
 * Each frame, after the emitter's own render: in 3D, its bolt-picture particles as streaks (made on
 * the first 3D frame) and the points without them; in 2D, the points as they were.
 * boardZScale: the 3D view's pressed board (its scene's scale.z).
 */
export function renderStreaks3D(emitter: StreakEmitter, view3D: boolean, texture: number, boardZScale: number): void {
    const uniforms = emitter.particleMaterial.uniforms;
    let twin = twins.get(emitter);
    if (!view3D) {
        if (twin) twin.mesh.visible = false;
        if (uniforms.hideTexture) uniforms.hideTexture.value = 0;
        return;
    }
    if (!twin) {
        twin = makeTwin(emitter, texture);
        twins.set(emitter, twin);
    }
    // the points leave the picture to the twin (withHiddenTexture: texture + 1, 0 hides nothing)
    uniforms.hideTexture ??= { value: 0 };
    uniforms.hideTexture.value = texture + 1;
    twin.mesh.visible = true;
    twin.material.uniforms.gameTime!.value = uniforms.gameTime?.value ?? 0;
    twin.material.uniforms.zUnscale!.value = 1 / boardZScale;
    if (twin.scatterVersion !== twin.scatter.version) {
        twin.scatterVersion = twin.scatter.version;
        twin.scatterMirror.needsUpdate = true;
    }
    for (const [source, mirror] of twin.mirrors) {
        if (mirror.version !== source.version) mirror.version = source.version; // re-sent with the emitter's changes
    }
}

/** The emitter's end: its twin goes. */
export function disposeStreaks3D(emitter: object): void {
    const twin = twins.get(emitter);
    if (!twin) return;
    twin.mesh.removeFromParent();
    twin.mesh.geometry.dispose();
    twin.material.dispose();
    twins.delete(emitter);
}

/** For tests: an emitter's twin mesh, if made. */
export function streaksOf(emitter: object): Mesh | null {
    return twins.get(emitter)?.mesh ?? null;
}

/**
 * The effect shader, its points skipping one picture where uniform hideTexture says (texture + 1;
 * 0, or unset, hides nothing). Unchanged if the shader is not the effect shader (the tests' stubs).
 */
export function withHiddenTexture(vertexShader: string): string {
    const opacity = /(float\s+opacity\s*=\s*timeTextureData\.z\s*;)/;
    if (!opacity.test(vertexShader)) return vertexShader;
    return 'uniform float hideTexture;\n' + vertexShader.replace(opacity,
        '$1\n        if (hideTexture > 0.5 && abs(textureNumber - (hideTexture - 1.0)) < 0.5) opacity = 0.0;');
}
