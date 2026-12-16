// window.THREE for the 2D board on devices without WebGL 2: three r162, the last three that falls back to WebGL 1
// (r163 dropped it). Its own Vite entry (dist/threeWebgl1.js), which game.php loads before game.js only when the
// browser cannot create a WebGL 2 context (or with ?webgl1=1 in the URL, for testing). threeGlobal.ts then keeps
// this one, and the 3D view stays off (window.fvWebgl1): the 3D code imports the latest 'three' directly, and
// objects of two three versions must never meet in one renderer.
//
// A stopgap for old devices, not a long-term second renderer. Keep the list in step with threeGlobal.ts.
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
} from 'three-webgl1';

window.fvWebgl1 = true;
window.THREE = {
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
