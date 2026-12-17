// window.THREE for the TS client: the latest `three` (package.json), imported as ES modules and
// bundled by Vite (the r160 client/lib/three.shim.bundle.js went with the legacy client).
//
// Why still a global: the ported renderer reads `window.THREE` at call time, and the comparison
// tests swap in a recording fake there per test world (tests/client/support/fakeThree.ts). New code
// (the 3D view) imports from 'three' directly.
//
// Named imports only, so tree-shaking keeps the bundle to what is listed. Keep the list in step with
// ThreeShimSymbol in legacyGlobals.d.ts and with threeWebgl1.ts. Must be the entry's first import: some ported
// files build THREE objects while loading.
//
// On a device without WebGL 2, game.php has already run threeWebgl1.ts (three r162, window.fvWebgl1): its
// window.THREE stays, so the 2D board renders through WebGL 1.
import {
    Color, Vector2, Vector3, Matrix4, Plane, Triangle,
    Object3D, Group, Scene, Mesh, Line, LineSegments, Sprite, Points,
    OrthographicCamera,
    WebGLRenderer,
    BufferGeometry, PlaneGeometry, ShapeGeometry, CircleGeometry, InstancedBufferGeometry,
    BufferAttribute, Float32BufferAttribute, InterleavedBufferAttribute,
    Shape, Path, CubicBezierCurve, QuadraticBezierCurve,
    Material, MeshBasicMaterial, LineBasicMaterial, ShaderMaterial, RawShaderMaterial, SpriteMaterial,
    Texture, DataTexture, CanvasTexture, TextureLoader, ImageBitmapLoader,
    ArrowHelper, PlaneHelper,
    AmbientLight, Raycaster, MathUtils,
    NormalBlending, AdditiveBlending, SubtractiveBlending, MultiplyBlending,
    DoubleSide, RepeatWrapping, LinearFilter, NearestFilter, LinearMipmapLinearFilter,
    SRGBColorSpace, DynamicDrawUsage,
    AlwaysStencilFunc, EqualStencilFunc, ReplaceStencilOp
} from 'three';

if (!window.fvWebgl1) window.THREE = {
    Color, Vector2, Vector3, Matrix4, Plane, Triangle,
    Object3D, Group, Scene, Mesh, Line, LineSegments, Sprite, Points,
    OrthographicCamera,
    WebGLRenderer,
    BufferGeometry, PlaneGeometry, ShapeGeometry, CircleGeometry, InstancedBufferGeometry,
    BufferAttribute, Float32BufferAttribute, InterleavedBufferAttribute,
    Shape, Path, CubicBezierCurve, QuadraticBezierCurve,
    Material, MeshBasicMaterial, LineBasicMaterial, ShaderMaterial, RawShaderMaterial, SpriteMaterial,
    Texture, DataTexture, CanvasTexture, TextureLoader, ImageBitmapLoader,
    ArrowHelper, PlaneHelper,
    AmbientLight, Raycaster, MathUtils,
    NormalBlending, AdditiveBlending, SubtractiveBlending, MultiplyBlending,
    DoubleSide, RepeatWrapping, LinearFilter, NearestFilter, LinearMipmapLinearFilter,
    SRGBColorSpace, DynamicDrawUsage,
    AlwaysStencilFunc, EqualStencilFunc, ReplaceStencilOp,
    // FV's own constant, not a three export (the particle emitters reassign the same value).
    AdditiveAlphaBlending: 4
};
