// Port of client/renderer/sprite/webglSprite.js (published as window.webglSprite; the class is
// named Sprite, as the legacy constructor function was).
//
// createWebglSprite() is the legacy IIFE: it runs the file's load-time work (an image loader and
// the shared shader material, read from the page's <script id="spriteVertexShader"> tags) and
// returns the class. The game page's loader calls it once (publish.ts); tests call it per world.
import { legacyPrototype } from '../../legacyCompat';
import { mathlib } from '../../mathlib';
import type { SpriteSize, ThreeObject } from '../../types/three';

export function createWebglSprite() {

    const imageBitmapLoader = new window.THREE.ImageBitmapLoader();
    const geometries: Record<string, ThreeObject> = {};
    const loadedTextures: Record<string, Promise<ThreeObject>> = {};

    const baseMaterial = new window.THREE.ShaderMaterial({
        vertexShader: document.getElementById('spriteVertexShader')!.innerHTML,
        fragmentShader: document.getElementById('spriteFragmentShader')!.innerHTML,
        transparent: true
    });

    class Sprite {
        declare z: number;
        declare mesh: ThreeObject;
        declare size: SpriteSize;
        declare texturePromise: Promise<ThreeObject> | null;
        declare damageMaterial: ThreeObject;
        declare damageTexture: ThreeObject;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        declare uniforms: Record<string, { type?: string; value: any }>;
        declare material: ThreeObject;

        constructor(image: string | null, size: SpriteSize, z?: number) {
            const THREE = window.THREE;
            this.z = z || 0;
            this.mesh = null;
            this.size = size;
            this.texturePromise = null; //set by create() for an image path - see whenTextureReady
            this.damageMaterial = null; //built on the first setDamageMap with anything to show
            this.damageTexture = null;
            this.uniforms = {
                spriteTexture: { type: 't', value: new THREE.DataTexture(null, 0, 0) },
                overlayAlpha: { type: 'f', value: 0.0 },
                overlayColor: { type: 'v3', value: new THREE.Color(0, 0, 0) },
                opacity: {
                    type: 'f', value: 1.0
                }
            };

            this.mesh = create.call(this, size, image);
        }

        hide(): this {
            this.mesh.visible = false;
            return this;
        }

        show(): this {
            this.mesh.visible = true;
            return this;
        }

        setPosition(pos: { x: number; y: number }): this {
            this.mesh.position.x = pos.x;
            this.mesh.position.y = pos.y;
            return this;
        }

        setOpacity(opacity: number): void {
            this.uniforms.opacity!.value = opacity;
        }

        setOverlayColorAlpha(alpha: number): void {
            this.uniforms.overlayAlpha!.value = alpha;
        }

        setOverlayColor(color: ThreeObject): void {
            this.uniforms.overlayColor!.value = color;
        }

        setScale(width: number, height: number): void {
            this.mesh.scale.set(width, height, 1);
        }

        destroy(): void {
            this.mesh.material.dispose();
            if (this.damageMaterial && this.damageMaterial !== this.mesh.material) this.damageMaterial.dispose();
            if (this.damageTexture) this.damageTexture.dispose();
        }

        /* Calls back with the loaded THREE texture - at once-ish if it is already in, otherwise when it
           lands. Never for a sprite built from anything but an image path, and never if the load failed. */
        whenTextureReady(callback: (texture: ThreeObject) => void): void {
            if (this.texturePromise) this.texturePromise.then(callback, function () { });
        }

        /* Show destroyed sections on the hull art. canvas is this one ship's damage map, the size of
           its art and drawn by ShipIcon.setLostSections: red = torn away, green = charred, blue =
           burning (see the shader). null puts the sprite back on the shared undamaged material, which
           matters in a replay that is rewound past the shot that took the section.

           The damaged material is a SEPARATE program (the SECTION_DAMAGE define), not a uniform branch in
           the common one: only a hull that has actually lost a section ever compiles or runs it, so the
           hundreds of other sprites - arrows, markers, every intact ship - are untouched. It shares
           this.uniforms with the base material, so opacity and the zoom overlay keep working whichever
           of the two is on the mesh.

           The map is filtered exactly as the hull art is, so the two stay in step at every zoom. No
           colour space on it: the channels are amounts, not colours. */
        setDamageMap(canvas: null): void; // clearing needs no strength (ShipIcon.setLostSections)
        setDamageMap(canvas: HTMLCanvasElement | null, scorchStrength: number): void;
        setDamageMap(canvas: HTMLCanvasElement | null, scorchStrength?: number): void {
            const THREE = window.THREE;
            if (!canvas) {
                if (this.mesh.material !== this.material) this.mesh.material = this.material;
                return;
            }

            if (this.damageTexture) this.damageTexture.dispose();
            this.damageTexture = new THREE.CanvasTexture(canvas);
            this.damageTexture.generateMipmaps = true;
            this.damageTexture.minFilter = THREE.LinearMipmapLinearFilter;
            this.damageTexture.magFilter = THREE.LinearFilter;

            if (!this.damageMaterial) {
                this.uniforms.damageMap = { value: this.damageTexture };
                this.uniforms.damageScorchStrength = { value: 0 };

                this.damageMaterial = baseMaterial.clone();
                this.damageMaterial.defines = { SECTION_DAMAGE: '' };
                this.damageMaterial.uniforms = this.uniforms;
                this.damageMaterial.depthTest = true;
            }

            this.uniforms.damageMap!.value = this.damageTexture;
            this.uniforms.damageScorchStrength!.value = scorchStrength;

            if (this.mesh.material !== this.damageMaterial) this.mesh.material = this.damageMaterial;
        }

        setFacing(facing: number): void {
            this.mesh.rotation.z = mathlib.degreeToRadian(facing);
        }
    }

    legacyPrototype(Sprite, [
        'hide', 'show', 'setPosition', 'setOpacity', 'setOverlayColorAlpha', 'setOverlayColor', 'setScale',
        'destroy', 'whenTextureReady', 'setDamageMap', 'setFacing'
    ]);

    function create(this: Sprite, size: SpriteSize, image: string | null): ThreeObject {
        const THREE = window.THREE;
        const geometry = geometries['' + size.width + '-' + size.height] || (function () {
            const geometry = new THREE.PlaneGeometry(size.width, size.height, 1, 1);
            geometries['' + size.width + '-' + size.height] = geometry;
            return geometry;
        }());

        if (typeof image == "string") {
            if (!loadedTextures[image]) {
                loadedTextures[image] = new Promise((resolve, reject) => {

                    // Simple global queue system
                    window.textureQueue = window.textureQueue || [];
                    window.activeTextureLoads = window.activeTextureLoads || 0;
                    const MAX_CONCURRENT = (window.Config && window.Config.MAX_CONCURRENT_IMAGES) ? window.Config.MAX_CONCURRENT_IMAGES : 10;

                    const processQueue = (): void => {
                        while (window.activeTextureLoads < MAX_CONCURRENT && window.textureQueue.length > 0) {
                            window.activeTextureLoads++;
                            const task = window.textureQueue.shift()!;
                            task();
                        }
                    };

                    const loadTask = (): void => {
                        const smartPath = window.AssetManager.getSmartImagePath(image);

                        const onImageSuccess = (imageBitmap: ImageBitmap): void => {
                            setTimeout(() => {
                                const cleanCanvas = document.createElement('canvas');
                                cleanCanvas.width = imageBitmap.width;
                                cleanCanvas.height = imageBitmap.height;
                                const cx = cleanCanvas.getContext('2d', { willReadFrequently: true })!;
                                cx.drawImage(imageBitmap, 0, 0);
                                const imgData = cx.getImageData(0, 0, cleanCanvas.width, cleanCanvas.height);
                                const px = imgData.data;
                                for (let i = 0; i < px.length; i += 4) {
                                    if (px[i + 3]! < 77) {
                                        px[i] = px[i + 1] = px[i + 2] = 0;
                                    }
                                }
                                cx.putImageData(imgData, 0, 0);
                                const texture = new THREE.CanvasTexture(cleanCanvas);
                                texture.colorSpace = THREE.SRGBColorSpace;
                                texture.generateMipmaps = true;
                                texture.minFilter = THREE.LinearMipmapLinearFilter;
                                texture.magFilter = THREE.LinearFilter;
                                resolve(texture);
                                window.activeTextureLoads--;
                                processQueue();
                            }, 0);
                        };

                        imageBitmapLoader.load(
                            smartPath,
                            onImageSuccess,
                            undefined,
                            (err: unknown) => {
                                if (smartPath !== image) {
                                    console.warn("WebP failed, falling back to PNG:", smartPath);
                                    imageBitmapLoader.load(
                                        image,
                                        onImageSuccess,
                                        undefined,
                                        (errFallback: unknown) => {
                                            console.error("Critical texture failure:", image, errFallback);
                                            reject(errFallback);
                                            window.activeTextureLoads--;
                                            processQueue();
                                        }
                                    );
                                } else {
                                    console.error("Error loading texture:", image, err);
                                    reject(err);
                                    window.activeTextureLoads--;
                                    processQueue();
                                }
                            }
                        );
                    };

                    window.textureQueue.push(loadTask);
                    // Defer the kickoff out of the synchronous icon-build path.
                    // Calling processQueue() inline here fires imageBitmapLoader.load()
                    // for the first MAX_CONCURRENT unique images *during* create(),
                    // which blocked first paint (~13ms locally / ~75ms at 132 ships
                    // per ?perf profiling — it was ~45% of all create() time).
                    // A macrotask lets the whole icon-build loop finish first; the
                    // task is already queued, so loads still start a tick later via
                    // the shared window.textureQueue. processQueue drains that shared
                    // queue, so a single deferred pump picks up every ship's task
                    // enqueued in the same synchronous burst.
                    setTimeout(processQueue, 0);
                });
            }

            this.texturePromise = loadedTextures[image]!;

            loadedTextures[image]!.then(texture => {
                setTimeout(() => {
                    this.uniforms.spriteTexture!.value = texture;
                    // Textures resolve asynchronously, long after the render-loop
                    // budget from page load may have drained. Without a kick the
                    // newly-textured sprite wouldn't paint until the next input
                    // (idle render-loop gating in webglScene). Safe-guarded: the
                    // scene may not exist yet for sprites built before init.
                    if (window.webglScene && window.webglScene.requestRender) {
                        window.webglScene.requestRender();
                    }
                }, 0);
            });
        }

        this.material = baseMaterial.clone();
        this.material.uniforms = this.uniforms;

        this.material.depthTest = true;

        const mesh = new THREE.Mesh(geometry, this.material);

        mesh.position.z = this.z;
        return mesh;
    }

    return Sprite;
}

export type WebglSpriteClass = ReturnType<typeof createWebglSprite>;
export type WebglSprite = InstanceType<WebglSpriteClass>;
