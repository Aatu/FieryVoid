import{$ as e,Bt as t,C as n,Et as r,Ht as i,J as a,K as o,R as s,Rt as c,S as l,St as u,Vt as d,Wt as f,X as p,Z as m,a as h,bt as g,f as _,gt as v,l as y,q as b,qt as x,s as S,w as C,wt as w,z as T}from"./three.module-CoFm5MQa.js";function legacyBareGlobal(e){if(!(e in globalThis))throw ReferenceError(`${e} is not defined`);return globalThis[e]}function legacyAssignBareGlobal(e,t){if(!(e in globalThis))throw ReferenceError(`${e} is not defined`);return globalThis[e]=t,t}function inheritLegacyConstructor(e){delete e.prototype.constructor}function legacyPrototype(e,t){let n=e.prototype,r=Object.getOwnPropertyNames(n).filter(e=>e!==`constructor`||t.includes(`constructor`)),i=r.filter(e=>!t.includes(e)),a=t.filter(e=>!r.includes(e));if(i.length>0||a.length>0)throw Error(`legacyPrototype: order list out of date (missing: ${i.join(`, `)||`-`}; unknown: ${a.join(`, `)||`-`})`);for(let e of t){let t=Object.getOwnPropertyDescriptor(n,e);t&&(delete n[e],Object.defineProperty(n,e,{value:t.value,enumerable:!0,writable:!0,configurable:!0}))}}function getLastMove(e){return e.movement[e.movement.length-1]}function getPreviousMove(e){return e.movement[e.movement.length-2]}function getFirstMove(e){return e.movement[0]}function getRotationMove(e){return e.movement[1]}function getThrust(e,t){return e[t]}function getMovesNewestFirst(e){return entriesNewestFirst(e.movement).map(([,e])=>e)}function getMoves(e){return items(e.movement)}function valuesOf(e){return Object.values(e||{})}function getSystemArray(e){return e.systems}function getSystemAt(e,t){return e.systems[t]}function items(e){let t=e,n=t.length;if(Array.isArray(t))return t;let r=[];for(let e=0;e<n;e++)r.push(t[e]);return r}function getFighters(e){return e.systems}function firstOf(e){return e[0]}function firstElement(e){return e[0]}function itemAt(e,t){return e[t]}function lastOf(e){let t=e;return t[t.length-1]}function entriesNewestFirst(e){let t=e,n=[];for(let e=t.length-1;e>=0;e--)n.push([e,t[e]]);return n}function valueAt(e,t){return e[t]}function countOf(e,t){return e[t]}var E={value:0},D={value:0},ee=`
uniform vec3 modelOverlayColor;
uniform float modelOverlayAlpha;
`,te=`
outgoingLight = mix(outgoingLight, modelOverlayColor, modelOverlayAlpha);
`;function overlayColourUniform(e){return e.userData.overlayColour??={value:new _(0,0,0)}}function overlayUniformsOf(e){return{modelOverlayColor:overlayColourUniform(e),modelOverlayAlpha:e.userData.fighter?D:E}}function setOverlayColour(e,t){overlayColourUniform(e).value.copy(t)}var ne={grid:10,symbol:0,colour:null,clear:!1,opacity:1},O=[1,32],k=[0,1],re=/^#[0-9a-f]{6}$/i;function parseDecalOverrides(e,t=!1){if(e===null)return{show:!1};if(!e||typeof e!=`object`||Array.isArray(e))return null;let{show:n,grid:r,symbol:i,colour:a,clear:o,opacity:s}=e,c={};return typeof n==`boolean`?c.show=n:t&&(c.show=!0),Number.isInteger(r)&&r>=O[0]&&r<=O[1]&&(c.grid=r),Number.isInteger(i)&&i>=0&&i<O[1]**2&&(c.symbol=i),(a===null||typeof a==`string`&&re.test(a))&&(c.colour=a===null?null:a.toLowerCase()),typeof o==`boolean`&&(c.clear=o),typeof s==`number`&&s>=k[0]&&s<=k[1]&&(c.opacity=s),c}function parseDecals(e,t=!1){let n={};if(!e||typeof e!=`object`||Array.isArray(e))return n;for(let[r,i]of Object.entries(e)){let e=parseDecalOverrides(i,t);e&&r&&Object.keys(e).length&&(n[r]=e)}return n}function resolveDecalFields(...e){return Object.assign({show:!1,...ne},...e.filter(Boolean))}function resolveDecal(...e){let{show:t,grid:n,symbol:r,colour:i,clear:a,opacity:o}=resolveDecalFields(...e);return t?{grid:n,symbol:r<n*n?r:0,colour:i,clear:a,opacity:o}:null}function decalOffset(e){let t=e.symbol%e.grid,n=Math.floor(e.symbol/e.grid);return{x:t/e.grid,y:n/e.grid}}var ie={modelTextureTint:{value:new _(1,1,1)},modelTextureTintOn:{value:0},modelClearBackground:{value:0},modelNoCavity:{value:0},modelTexturePremultiplied:{value:0}};function decalUniforms(e){return{modelTextureTint:{value:new _(e.colour??`#ffffff`)},modelTextureTintOn:{value:+!!e.colour},modelClearBackground:{value:+!!e.clear},modelNoCavity:{value:1},modelTexturePremultiplied:{value:1}}}function liftOffHull(e){e.polygonOffset=!0,e.polygonOffsetFactor=ae[0],e.polygonOffsetUnits=ae[1]}var ae=[-2,-4],oe={value:0},se=[30,60],ce=.6,le=[.012,.01,.008],ue=[1,.32,.04],A=[[210,2.5],[420,4]],de=[.55,.04,0],fe=[1,.95,.85],j=[.3,1.6],pe=.19,newWearUniforms=()=>({modelWearSeed:{value:0},modelWearTime:oe,modelWearSections:{value:Array.from({length:8},()=>new i(0,0,0,0))},modelWearToShip:{value:new b},modelWearHalf:{value:new t(.5,.5)}}),me=newWearUniforms(),M=new WeakMap;function wearUniformsOf(e){return M.get(e)??me}function damageShows(e){return!!e?.lost.length}function damageKey(e){return damageShows(e)?`!`+e.lost.map(e=>Math.round(e.start)+`-`+Math.round(e.end)).join(`,`):``}function sectionDirection(e){let t=(e.start%360+360)%360,n=(e.end%360+360)%360;n<=t&&(n+=360);let r=(t+n)/2*Math.PI/180,i=Math.min(Math.max((n-t)/2,se[0]),se[1])*Math.PI/180;return{x:Math.cos(r),y:-Math.sin(r),cosHalf:Math.cos(i)}}function hashUnit$1(e){let t=2166136261;for(let n=0;n<e.length;n++)t=Math.imul(t^e.charCodeAt(n),16777619);return t^=t>>>15,t=Math.imul(t,2246822507),t^=t>>>13,(t>>>0)/4294967296}x(hashUnit$1,`hashUnit`);var he=x(e=>Array.isArray(e)?e:[e],`materialsOf`);function applyDamage(e,t,n,r,i){let a=newWearUniforms();a.modelWearSeed.value=hashUnit$1(n)*97;let o=t.lost.slice(0,8).map(sectionDirection),s=e.userData.modelBox?.getSize(new d),c=a.modelWearHalf.value;s&&c.set(Math.max(s.y,1e-6)/2/r,Math.max(s.x,1e-6)/2/r),o.forEach((e,t)=>a.modelWearSections.value[t].set(e.x,e.y,e.cosHalf,1));let u=[];e.traverse(e=>{let t=e;t.isMesh&&u.push(t)});let f=e.children[0]??e,p=new l;p.name=`damage frame`,p.rotation.z=Math.PI/2,f.add(p);let m=a.modelWearToShip.value,h=new b().makeScale(1/r,1/r,1/r),follow=()=>{m.copy(p.matrixWorld).invert().premultiply(h)},g=i?f.getObjectByName(i):void 0,_={...a,modelWearToShip:{value:new b}},v=new b,y=new b,followSpin=()=>{let e=g.userData.spinBase??g.quaternion;v.compose(g.position,e,g.scale),g.parent&&v.premultiply(g.parent.matrixWorld),_.modelWearToShip.value.copy(p.matrixWorld).invert().premultiply(h).multiply(v).multiply(y.copy(g.matrixWorld).invert())},x=new Map,spinCopy=e=>{let t=x.get(e);return t||(x.set(e,t=e.clone()),t.userData.cavity=!1,t.userData.patchShader=e.userData.patchShader,e.userData.overlayColour&&(t.userData.overlayColour=e.userData.overlayColour),patchCavity(t)),t};for(let e of u){let t=g!==void 0&&spinsWith(e,g);t&&(e.material=Array.isArray(e.material)?e.material.map(spinCopy):spinCopy(e.material));let n=t?_:a;for(let t of he(e.material))M.set(t,n);e.userData.wear=n,e.onBeforeRender=t?followSpin:follow}o.length&&(e.userData.damageAnimated=!0),o.length}function spinsWith(e,t){for(let n=e;n;n=n.parent)if(n===t)return!0;return!1}new t;var N=`
uniform mat4 modelWearToShip;
varying vec3 vWearPosition;
`,P=`
vWearPosition = (modelWearToShip * modelMatrix * vec4(transformed, 1.0)).xyz;
`,ge=`
uniform float modelWearSeed;
uniform float modelWearTime;
uniform vec4 modelWearSections[8];
uniform vec2 modelWearHalf;
varying vec3 vWearPosition;
float wearHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wearNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(wearHash(i), wearHash(i + vec3(1, 0, 0)), f.x), mix(wearHash(i + vec3(0, 1, 0)), wearHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(wearHash(i + vec3(0, 0, 1)), wearHash(i + vec3(1, 0, 1)), f.x), mix(wearHash(i + vec3(0, 1, 1)), wearHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float wearFbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * wearNoise(p);
        p = p * 2.03 + 17.1;
        a *= 0.5;
    }
    return v / 0.9375;
}
// 0 clean .. 1 black with soot
// how much of a blot's glowing middle this is (wearSoot sets it): 0 .. 1
float wearEmber = 0.0;
// where on the hull, for wearEmberColour
vec3 wearEmberAt = vec3(0.0);
float wearSoot() {
    float section = 0.0;
    // the hull stretched to a square: a long hull's flanks are its sides'
    vec2 d = vWearPosition.xy / modelWearHalf;
    float r = length(d);
    for (int i = 0; i < 8; i++) {
        vec4 s = modelWearSections[i];
        if (s.w <= 0.0 || r < 1e-4) continue;
        float c = dot(d / r, s.xy);
        section = max(section, clamp((c - (s.z - 0.15)) / 0.25, 0.0, 1.0) * clamp((r - 0.06) / 0.34, 0.0, 1.0));
    }
    float cover = section * ${ce.toFixed(3)};
    if (cover <= 0.0) return 0.0;
    vec3 p = vWearPosition * ${30 .toFixed(1)} + modelWearSeed;
    float n = wearFbm(p);
    // the noise lies round 0.5 (spread ~0.12): cover moves the cut across it; blots darkest in their middle
    float cut = 0.28 + 0.45 * cover;
    float soot = smoothstep(-0.01, 0.1, cut - n);
    // the deepest of it glows, flecked by a finer noise
    wearEmberAt = vWearPosition;
    wearEmber = smoothstep(${pe.toFixed(3)}, ${.27.toFixed(3)}, cut - n) * smoothstep(0.45, 0.7, wearNoise(p * 3.0 + 41.0));
    // a finer grain through it
    soot *= 0.8 + 0.2 * wearNoise(p * 5.0);
    return clamp(soot, 0.0, 1.0);
}
// an ember's light (times wearEmber): its heat from two noises drifting over the hull, dim red .. orange .. white
vec3 wearEmberColour() {
    float t = modelWearTime;
    vec3 p = wearEmberAt + modelWearSeed;
    float a = wearNoise(p * ${A[0][0].toFixed(2)} + vec3(0.8, 0.5, 0.2) * t * ${A[0][1].toFixed(2)});
    float b = wearNoise(p * ${A[1][0].toFixed(2)} - vec3(0.3, 0.9, 0.4) * t * ${A[1][1].toFixed(2)} + 17.0);
    float heat = clamp((a * 0.55 + b * 0.45 - 0.3) / 0.45, 0.0, 1.0);
    vec3 colour = mix(vec3(${de.join(`, `)}), vec3(${ue.join(`, `)}), smoothstep(0.0, 0.5, heat));
    colour = mix(colour, vec3(${fe.join(`, `)}), smoothstep(0.6, 1.0, heat));
    return colour * mix(${j[0].toFixed(3)}, ${j[1].toFixed(3)}, heat);
}
`,_e=`
float modelSoot = modelWearSections[0].w > 0.0 ? wearSoot() : 0.0;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${le.join(`, `)}), modelSoot);
`,ve=`
roughnessFactor = mix(roughnessFactor, 1.0, modelSoot);
`,ye=`
if (wearEmber > 0.0) totalEmissiveRadiance += wearEmberColour() * ${1 .toFixed(3)} * wearEmber;
`,be=`
metalnessFactor = mix(metalnessFactor, 0.0, modelSoot * 0.8);
`,xe=1.5,F={cavityMap:{value:null},cavityTexel:{value:new t(1,1)},cavityRadius:{value:xe},cavityPixelAngle:{value:.001},cavitySlope:{value:4},cavityRidge:{value:2},cavityRidgeLight:{value:.05},cavityValley:{value:1},cavityOn:{value:0}},Se=`
uniform sampler2D cavityMap;
uniform vec2 cavityTexel;
uniform float cavityRadius;
uniform float cavityPixelAngle;
uniform float cavitySlope;
uniform float cavityRidge;
uniform float cavityRidgeLight;
uniform float cavityValley;
uniform float cavityOn;

// a neighbour's normal if it is the same surface, otherwise the pixel's own
vec3 cavityNeighbour(vec2 uv, vec4 centre, float tolerance) {
    vec4 s = texture2D(cavityMap, uv);
    return (s.a > 0.0 && abs(s.a - centre.a) < tolerance) ? s.xyz : centre.xyz;
}

// > 0 on a ridge, < 0 in a groove (the divergence of the view-space normals)
float cavityCurvature() {
    vec2 uv = gl_FragCoord.xy * cavityTexel;
    vec4 centre = texture2D(cavityMap, uv);
    if (centre.a <= 0.0) return 0.0;
    // gone as the model turns into its side's colour (zoomed out; modelOverlay.ts)
    float fade = 1.0 - modelOverlayAlpha;
    if (fade <= 0.0) return 0.0;
    vec2 step = cavityTexel * cavityRadius;
    // what the distance may change by across cavityRadius pixels on one surface
    float tolerance = centre.a * cavityPixelAngle * cavityRadius * cavitySlope;
    vec3 left = cavityNeighbour(uv - vec2(step.x, 0.0), centre, tolerance);
    vec3 right = cavityNeighbour(uv + vec2(step.x, 0.0), centre, tolerance);
    vec3 down = cavityNeighbour(uv - vec2(0.0, step.y), centre, tolerance);
    vec3 up = cavityNeighbour(uv + vec2(0.0, step.y), centre, tolerance);
    return fade * 0.5 * ((right.x - left.x) + (up.y - down.y));
}
`,Ce=`
if (cavityOn > 0.5 && modelNoCavity < 0.5) { // not on a symbol (modelDecal.ts): flat print, no ridges
    float curvature = cavityCurvature();
    float ridge = clamp(curvature, 0.0, 1.0);
    float groove = clamp(-curvature, 0.0, 1.0);
    outgoingLight = outgoingLight * (1.0 + ridge * cavityRidge) + vec3(ridge * cavityRidgeLight);
    outgoingLight *= 1.0 - groove * cavityValley;
}
`,we=`
#ifdef USE_MAP
    vec4 sampledDiffuseColor = texture2D( map, vMapUv );
    if ( modelTexturePremultiplied > 0.5 && sampledDiffuseColor.a > 0.0 ) sampledDiffuseColor.rgb /= sampledDiffuseColor.a;
    vec3 textureColour = mix( sampledDiffuseColor.rgb, modelTextureTint, modelTextureTintOn );
    if ( modelClearBackground > 0.5 ) {
        // a see-through background on an opaque material: cut at half cover, the rest the texture's own colour (a
        // half-covered pixel drawn solid would rim the symbol with the base colour)
        if ( sampledDiffuseColor.a < 0.5 ) discard;
        diffuseColor.rgb = textureColour;
    } else {
        diffuseColor.rgb = mix( diffuseColor.rgb, textureColour, sampledDiffuseColor.a );
    }
#endif
`,Te=`
#ifdef USE_MAP
    vec4 sampledDiffuseColor = texture2D( map, vMapUv );
    if ( modelTexturePremultiplied > 0.5 && sampledDiffuseColor.a > 0.0 ) sampledDiffuseColor.rgb /= sampledDiffuseColor.a;
    sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, modelTextureTint, modelTextureTintOn );
    diffuseColor *= sampledDiffuseColor;
    if ( modelClearBackground > 0.5 && diffuseColor.a < 0.01 ) discard;
#endif
`,Ee=`
uniform vec3 modelTextureTint;
uniform float modelTextureTintOn;
uniform float modelClearBackground;
uniform float modelNoCavity;
uniform float modelTexturePremultiplied;
`;function patchCavity(e){if(e.userData.cavity)return;e.userData.cavity=!0;let t=e.userData.textureOverBase===!0,n=e.userData.patchShader,r=typeof e.userData.patchKey==`string`?`-`+e.userData.patchKey:``;e.onBeforeCompile=r=>{n?.(r),Object.assign(r.uniforms,F,overlayUniformsOf(e),ie,wearUniformsOf(e)),r.vertexShader=r.vertexShader.replace(`void main() {`,N+`
void main() {`).replace(`#include <project_vertex>`,`#include <project_vertex>
`+P),r.fragmentShader=r.fragmentShader.replace(`void main() {`,ee+Se+Ee+ge+`
void main() {`).replace(`#include <opaque_fragment>`,Ce+te+`
#include <opaque_fragment>`).replace(`#include <map_fragment>`,(t?we:Te)+_e).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
`+ve).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
`+be).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
`+ye)},e.customProgramCacheKey=()=>(t?`fieryvoid-cavity-over-base`:`fieryvoid-cavity`)+r,e.needsUpdate=!0}var De=`
varying vec3 vViewNormal;
varying float vDistance;
void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vDistance = -viewPosition.z;
    gl_Position = projectionMatrix * viewPosition;
}
`,Oe=`
varying vec3 vViewNormal;
varying float vDistance;
void main() {
    vec3 n = normalize(vViewNormal);
    gl_FragColor = vec4(gl_FrontFacing ? n : -n, vDistance);
}
`,I=new t,ModelCavity=class{target=null;clearColor=new _;material=new r({vertexShader:De,fragmentShader:Oe,side:2});dispose(){this.target?.dispose(),this.target=null,this.material.dispose()}render(t,r,i){t.getDrawingBufferSize(I),this.target?(this.target.width!==I.x||this.target.height!==I.y)&&this.target.setSize(I.x,I.y):this.target=new f(I.x,I.y,{type:n,minFilter:e,magFilter:e});let a=i.layers.mask,o=r.overrideMaterial,s=r.environment,c=t.shadowMap.autoUpdate,l=t.getClearAlpha(),u=t.getClearColor(this.clearColor),d=t.getRenderTarget();i.layers.set(1),r.overrideMaterial=this.material,r.environment=null,t.shadowMap.autoUpdate=!1,t.setClearColor(0,0),t.setRenderTarget(this.target),t.clear(),t.render(r,i),t.setRenderTarget(d),t.setClearColor(u,l),t.shadowMap.autoUpdate=c,r.environment=s,r.overrideMaterial=o,i.layers.mask=a;let p=t.getPixelRatio();F.cavityMap.value=this.target.texture,F.cavityTexel.value.set(1/I.x,1/I.y),F.cavityRadius.value=xe*p,F.cavityPixelAngle.value=2*Math.tan(i.fov*Math.PI/360)/I.y,F.cavityOn.value=1}},ke=/^#[0-9a-f]{6}$/i;function parseColours(e){let t={};if(e&&typeof e==`object`&&!Array.isArray(e))for(let[n,r]of Object.entries(e))typeof r==`string`&&ke.test(r)&&(t[n]=r.toLowerCase());return t}function modelMaterials(e){let t=[];return e.traverse(e=>{let n=e.material;for(let e of Array.isArray(n)?n:n?[n]:[])e.color?.isColor&&!t.includes(e)&&t.push(e)}),t}function ownMaterials(e){let t=e.clone(!0),n=new Map,own=e=>{let t=n.get(e);return t||n.set(e,t=e.clone()),t};return t.traverse(e=>{let t=e;t.isMesh&&(t.material=Array.isArray(t.material)?t.material.map(own):own(t.material))}),t}function colourOf(e){return`#`+e.color.getHexString()}function defaultColourOf(e){return e.userData.defaultColour??colourOf(e)}function modelColourOf(e){return e.userData.modelColour??colourOf(e)}function applyColours(e,t,n){for(let r of modelMaterials(e)){r.userData.modelColour??=colourOf(r);let e=t?.[r.name],i=n?.[r.name]??r.userData.modelColour;r.userData.defaultColour=i,e?r.userData.ownColour=e:delete r.userData.ownColour,r.color.set(e??i)}}function repaint(e,t){for(let n of modelMaterials(e)){if(n.userData.modelColour===void 0)continue;let e=t[n.name]??n.userData.modelColour;n.userData.defaultColour=e,n.color.set(n.userData.ownColour??e)}}function changedColours(e){let t={};for(let n of modelMaterials(e)){let e=colourOf(n);n.name&&e!==defaultColourOf(n)&&(t[n.name]=e)}return t}var Ae={source:`none`,text:``,font:`Arial`,bold:!0,italic:!1,colour:`#ffffff`,stroke:null,strokeWidth:.08,align:`center`,spacing:0,margin:.1,mirror:!1,flip:!1,opacity:1},je={strokeWidth:[0,.5],spacing:[-.2,1],margin:[0,.45],opacity:[0,1]},L=[{name:`Black Ops One`,file:`BlackOpsOne-Regular.ttf`},{name:`Saira Stencil One`,file:`SairaStencilOne-Regular.ttf`},{name:`Allerta Stencil`,file:`AllertaStencil-Regular.ttf`},{name:`Orbitron`,file:`Orbitron-Variable.ttf`,weight:`400 900`},{name:`Arial`},{name:`Verdana`},{name:`Georgia`},{name:`Times New Roman`},{name:`Courier New`},{name:`Impact`}],Me=/^#[0-9a-f]{6}$/i,Ne=x((e,[t,n])=>typeof e==`number`&&Number.isFinite(e)&&e>=t&&e<=n,`inRange`);function cleanText(e){return[...e.replace(/[\u0000-\u001f\u007f]/g,``)].slice(0,5).join(``)}function parseTextOverrides(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;let n=e;(n.source===`none`||n.source===`name`||n.source===`free`)&&(t.source=n.source),typeof n.text==`string`&&(t.text=cleanText(n.text)),typeof n.font==`string`&&L.some(e=>e.name===n.font)&&(t.font=n.font);for(let e of[`bold`,`italic`,`mirror`,`flip`])typeof n[e]==`boolean`&&(t[e]=n[e]);typeof n.colour==`string`&&Me.test(n.colour)&&(t.colour=n.colour.toLowerCase()),(n.stroke===null||typeof n.stroke==`string`&&Me.test(n.stroke))&&(t.stroke=n.stroke===null?null:n.stroke.toLowerCase());for(let e of[`strokeWidth`,`spacing`,`margin`,`opacity`])Ne(n[e],je[e])&&(t[e]=n[e]);return(n.align===`left`||n.align===`center`||n.align===`right`)&&(t.align=n.align),t}function parseTexts(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let[n,r]of Object.entries(e)){let e=parseTextOverrides(r);n&&Object.keys(e).length&&(t[n]=e)}return t}function resolveTextFields(...e){return Object.assign({...Ae},...e.filter(Boolean))}function resolveText(...e){let t=resolveTextFields(...e);return t.source===`none`?null:t}function textFor(e,t,n){return e.source===`name`?t??``:n===void 0?e.text:cleanText(n)}var R=new Map,z=new Set,Pe=new Set;function fontReady(e,t){let n=L.find(t=>t.name===e);if(!n?.file||typeof FontFace>`u`||z.has(e))return!0;let r=R.get(e);return r||(r=new FontFace(e,`url(img/3d/fonts/${n.file})`,n.weight?{weight:n.weight}:{}).load().then(t=>{document.fonts.add(t),z.add(e);for(let e of Pe)e()}).catch(()=>{}),R.set(e,r)),r.then(t),!1}var B=new WeakMap;function uvBoxOf(e){if(B.has(e))return B.get(e);let t=e.getAttribute(`uv`),n=null;if(t&&t.count){n={u0:1/0,v0:1/0,u1:-1/0,v1:-1/0};for(let e=0;e<t.count;e++){let r=t.getX(e),i=t.getY(e);n={u0:Math.min(n.u0,r),v0:Math.min(n.v0,i),u1:Math.max(n.u1,r),v1:Math.max(n.v1,i)}}n.u1>n.u0&&n.v1>n.v0||(n=null)}return B.set(e,n),n}var Fe=1024,Ie=262144;function textCanvasSize(e){let t=(e.u1-e.u0)/(e.v1-e.v0),n=Math.sqrt(Ie*t),r=n/t,i=Math.min(1,Fe/Math.max(n,r));return n*=i,r*=i,{width:Math.max(8,Math.round(n)),height:Math.max(8,Math.round(r))}}function drawText(e,t,n,r){let i=e.getContext(`2d`),{width:a,height:o}=e;if(i.setTransform(1,0,0,1,0,0),i.clearRect(0,0,a,o),!n)return;fontReady(t.font,r);let s=t.margin*o,c={width:a-2*s,height:o-2*s};if(c.width<=0||c.height<=0)return;let fontOf=e=>`${t.italic?`italic `:``}${t.bold?`bold `:``}${e}px "${t.font}", Arial, sans-serif`,l=t.stroke?t.strokeWidth:0,u=c.height/(1+l),measure=e=>(i.font=fontOf(e),i.letterSpacing=`${t.spacing*e}px`,i.measureText(n).width+l*e),d=measure(u);d>c.width&&(u*=c.width/d),measure(u),i.translate(a/2,o/2),i.scale(t.mirror?-1:1,t.flip?-1:1),i.translate(-a/2,-o/2),i.textBaseline=`middle`,i.textAlign=t.align;let f=t.align===`left`?s+l*u/2:t.align===`right`?a-s-l*u/2:a/2,p=o/2;t.stroke&&l>0&&(i.strokeStyle=t.stroke,i.lineWidth=l*u,i.lineJoin=`round`,i.strokeText(n,f,p)),i.fillStyle=t.colour,i.fillText(n,f,p)}var V=new WeakMap;function fitAffine(e){if(e.length<3)return null;let t=[new d,new d,new d],n=new d,r=new d;for(let{from:i,to:a}of e){let e=new d(i.x,i.y,1);t[0].addScaledVector(e,e.x),t[1].addScaledVector(e,e.y),t[2].addScaledVector(e,e.z),n.addScaledVector(e,a.x),r.addScaledVector(e,a.y)}let i=new o().set(t[0].x,t[0].y,t[0].z,t[1].x,t[1].y,t[1].z,t[2].x,t[2].y,t[2].z);return Math.abs(i.determinant())<1e-12?null:(i.invert(),{ax:n.applyMatrix3(i),ay:r.applyMatrix3(i)})}var applyAffine=(e,n,r)=>new t(e.ax.x*n+e.ax.y*r+e.ax.z,e.ay.x*n+e.ay.y*r+e.ay.z);function hullTrianglesNear(e,n,r){e.geometry.boundingBox||e.geometry.computeBoundingBox();let i=e.geometry.boundingBox.clone().expandByScalar(r),a=new b().copy(e.matrixWorld).invert(),o=[];for(let e of n){let n=e.geometry,r=n.getAttribute(`position`),s=n.getAttribute(`uv`);if(!r||!s)continue;let c=new b().multiplyMatrices(a,e.matrixWorld),l=n.index?n.index.array:null,u=l?l.length:r.count,vertexAt=e=>l?l[e]??0:e,f=e.material;for(let e=0;e+2<u;e+=3){let[a,l,u]=[vertexAt(e),vertexAt(e+1),vertexAt(e+2)],p=new d().fromBufferAttribute(r,a).applyMatrix4(c),m=new d().fromBufferAttribute(r,l).applyMatrix4(c),g=new d().fromBufferAttribute(r,u).applyMatrix4(c);if(!i.intersectsBox(new h().setFromPoints([p,m,g])))continue;let _=Array.isArray(f)?void 0:f;Array.isArray(f)&&(_=f[n.groups.find(t=>e>=t.start&&e<t.start+t.count)?.materialIndex??0]),o.push({a:p,b:m,c:g,ua:new t(s.getX(a),s.getY(a)),ub:new t(s.getX(l),s.getY(l)),uc:new t(s.getX(u),s.getY(u)),material:_})}}return o}function hullNormalUnder(e,n,r){let i=n.geometry;if(V.has(i))return V.get(i);V.set(i,null);let a=i.getAttribute(`position`),o=i.getAttribute(`normal`),s=i.getAttribute(`uv`);if(!a||!o||!s)return null;let l=i.index?Array.from(i.index.array):Array.from({length:a.count},(e,t)=>t),index=e=>l[e]??0,u=Math.floor(l.length/3)*3;e.updateMatrixWorld(!0);let f=[];e.traverse(e=>{let t=e;t.isMesh&&t!==n&&!r(t)&&f.push(t)});let p=.5,m=hullTrianglesNear(n,f,p);if(!m.length)return null;let h=Array.from({length:a.count},(e,t)=>t),root=e=>{let t=h[e]??e;return t===e?e:h[e]=root(t)};for(let e=0;e<u;e+=3)h[root(index(e+1))]=root(index(e)),h[root(index(e+2))]=root(index(e));let _=new Float32Array(a.count*2),v=new Map,y=new g,b=new d,x=new d,vertex=(e,t)=>new d().fromBufferAttribute(e,t);for(let e of new Set(h.map((e,t)=>root(t)))){let n=[];for(let r=0;r<u;r+=3){if(root(index(r))!==e)continue;let i=index(r),l=index(r+1),u=index(r+2);for(let e=0;e<=8;e++)for(let r=0;e+r<=8;r++){let d=(r+.25)/8.75,f=(e+.25)/8.75,h=1-d-f;if(h<0)continue;let mix=e=>vertex(e,i).multiplyScalar(h).addScaledVector(vertex(e,l),d).addScaledVector(vertex(e,u),f),g=mix(o).normalize();y.set(mix(a).addScaledVector(g,p),g.negate());let _=null;for(let e of m){if(!y.intersectTriangle(e.a,e.b,e.c,!1,b))continue;let t=b.distanceTo(y.origin);t<=2*p&&(!_||t<_.distance)&&(_={distance:t,tri:e,at:b.clone()})}if(!_)continue;let S=_.tri.material;if(!S?.normalMap)continue;v.set(S,(v.get(S)??0)+1),c.getBarycoord(_.at,_.tri.a,_.tri.b,_.tri.c,x);let C=_.tri.ua.clone().multiplyScalar(x.x).addScaledVector(_.tri.ub,x.y).addScaledVector(_.tri.uc,x.z);n.push({from:new t(s.getX(i)*h+s.getX(l)*d+s.getX(u)*f,s.getY(i)*h+s.getY(l)*d+s.getY(u)*f),to:C})}}let r=n,i=fitAffine(r);for(let e=0;e<3&&i;e++){let e=r.map(e=>applyAffine(i,e.from.x,e.from.y).distanceTo(e.to)),t=[...e].sort((e,t)=>e-t),n=Math.min(Math.max(3*(t[Math.floor(t.length/2)]??0),.002),.01);r=r.filter((t,r)=>(e[r]??1/0)<=n),i=fitAffine(r)}if(!i||r.length<.6*n.length||r.length<6)return null;for(let t=0;t<a.count;t++){if(root(t)!==e)continue;let n=applyAffine(i,s.getX(t),s.getY(t));_[t*2]=n.x,_[t*2+1]=n.y}}let[C]=[...v].sort((e,t)=>t[1]-e[1])[0]??[],w=C;if(!w?.normalMap)return null;i.setAttribute(`uv1`,new S(_,2));let T=w.normalMap.clone();T.channel=1,T.needsUpdate=!0;let E={map:T,scale:w.normalScale?.clone()??new t(1,1)};return V.set(i,E),E}function textCopy(e,t,n,r,i,a,o=null){let c=uvBoxOf(t.geometry);if(!c)return null;let l=e.clone(),u=e.onBeforeCompile;l.onBeforeCompile=(e,t)=>{u.call(l,e,t),Object.assign(e.uniforms,a)},l.customProgramCacheKey=()=>e.customProgramCacheKey()+`-text`,e.color&&(l.color=e.color);let d=document.createElement(`canvas`);Object.assign(d,textCanvasSize(c));let f=new y(d);f.flipY=!1,f.colorSpace=w,f.premultiplyAlpha=!0,f.minFilter=T,f.magFilter=s,f.repeat.set(1/(c.u1-c.u0),1/(c.v1-c.v0)),f.offset.set(-c.u0/(c.u1-c.u0),-c.v0/(c.v1-c.v0));let draw=()=>{drawText(d,n,r,()=>{draw(),i()}),f.needsUpdate=!0};if(draw(),l.map=f,o){let e=l;e.normalMap=o.map,e.normalScale=o.scale.clone()}return l.opacity=n.opacity,l.transparent=!0,l.depthWrite=!0,l.needsUpdate=!0,l}var Le={random:!1,turn:!1,mirror:!1,scale:1},H=[.05,20];function parseCamoOverrides(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let{random:t,turn:n,mirror:r,scale:i}=e,a={};return typeof t==`boolean`&&(a.random=t),typeof n==`boolean`&&(a.turn=n),typeof r==`boolean`&&(a.mirror=r),typeof i==`number`&&Number.isFinite(i)&&i>=H[0]&&i<=H[1]&&(a.scale=i),a}function parseCamo(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let[n,r]of Object.entries(e)){let e=parseCamoOverrides(r);e&&n&&Object.keys(e).length&&(t[n]=e)}return t}function resolveCamo(...e){return Object.assign({...Le},...e.filter(Boolean))}function camoActive(e){return!!(e&&(e.random||e.turn||e.mirror||e.scale!==1))}function hashUnit(e){let t=2166136261;for(let n=0;n<e.length;n++)t=Math.imul(t^e.charCodeAt(n),16777619);return t^=t>>>15,t=Math.imul(t,2246822507),t^=t>>>13,t=Math.imul(t,3266489909),t^=t>>>16,(t>>>0)/4294967296}function camoPlacement(e,t,n){let pick=e=>hashUnit(`${t}|${n}|${e}`);return{x:e.random?pick(`x`):0,y:e.random?pick(`y`):0,turns:e.turn?Math.floor(pick(`turn`)*4):0,mirrored:e.mirror?pick(`mirror`)<.5:!1}}var U=new WeakMap;function camoCopy(e,t,n,r,i=null){let a=e.clone(),o=e.onBeforeCompile;if(r){let e=decalUniforms(r);a.onBeforeCompile=(t,n)=>{o.call(a,t,n),Object.assign(t.uniforms,e)}}else a.onBeforeCompile=o;a.customProgramCacheKey=e.customProgramCacheKey,e.color&&(a.color=e.color);let s=e.map.clone();if(a.map=s,U.set(a,e),r){let e=decalOffset(r);s.offset.set(e.x,e.y),s.premultiplyAlpha=!0,s.needsUpdate=!0,liftOffHull(a),a.opacity=r.opacity,a.transparent=!0,a.depthWrite=!0;let t=a,n=!t.normalMap&&i?i():null;return n&&(t.normalMap=n.map,t.normalScale=n.scale.clone()),a.needsUpdate=!0,a}t=t;let c=camoPlacement(t,n,e.name);return s.wrapS=s.wrapT=u,s.center.set(.5,.5),s.rotation=c.turns*Math.PI/2,s.repeat.set(t.scale*(c.mirrored?-1:1),t.scale),s.offset.set(c.x,c.y),s.needsUpdate=!0,a}var W=x(e=>Array.isArray(e)?e:[e],`materialsOf`);function applyCamo(e,t,n,r={},i){let prints=e=>{let t=U.get(e)??e;return!!i?.settings[t.name]||!!(r[t.name]&&t.map)},isPrint=e=>W(e.material).every(prints);e.traverse(a=>{let o=a;if(!o.isMesh)return;let s=0,c=0,l=!1,u=isPrint(o),d=u?()=>hullNormalUnder(e,o,isPrint):null,swap=a=>{let f=U.get(a)??a;a!==f&&(a.map?.dispose(),a.dispose());let p=i?.settings[f.name];if(p){let t=textCopy(f,o,p,textFor(p,i.shipName,i.own?.[f.name]),i.requestRender,decalUniforms({grid:1,symbol:0,colour:null,clear:!0,opacity:1}),hullNormalUnder(e,o,isPrint));if(t)return liftOffHull(t),U.set(t,f),s++,l=!0,t}let m=t[f.name],h=r[f.name]??void 0;return h&&f.map?s++:c++,f.map?(h&&u&&(l=!0),h||camoActive(m)?camoCopy(f,m,n,h,d):f):f};o.material=Array.isArray(o.material)?W(o.material).map(swap):swap(o.material),l?o.userData.afterModel=!0:delete o.userData.afterModel,s&&!c?o.layers.disable(1):o.layers.enable(1)})}var G=[`symbol`,`colour`,`clear`,`text`,`pearlNose`,`pearlBlotches`],isRecord=e=>!!e&&typeof e==`object`&&!Array.isArray(e);function parsePlayerEditable(e){if(!isRecord(e))return null;let t={};if(isRecord(e.materials)){let n={};for(let[t,r]of Object.entries(e.materials))t&&typeof r==`boolean`&&(n[t]=r);Object.keys(n).length&&(t.materials=n)}if(isRecord(e.decal)){let n={};for(let[t,r]of Object.entries(e.decal)){if(!t||!isRecord(r))continue;let e={};for(let t of G)typeof r[t]==`boolean`&&(e[t]=r[t]);Object.keys(e).length&&(n[t]=e)}Object.keys(n).length&&(t.decal=n)}return t.materials||t.decal?t:null}function playerMark(e,t,n){return n?e?.decal?.[t]?.[n]:e?.materials?.[t]}function withPlayerMark(e,t,n,r){let i=structuredClone(e??{});if(n){let e={...i.decal?.[t]};r===null?delete e[n]:e[n]=r;let a={...i.decal,[t]:e};Object.keys(e).length||delete a[t],Object.keys(a).length?i.decal=a:delete i.decal}else{let e={...i.materials};r===null?delete e[t]:e[t]=r,Object.keys(e).length?i.materials=e:delete i.materials}return i}function isPlayerEditable(e,t,n,r){return playerMark(r,e,t)??playerMark(n,e,t)??!1}function parseCustomization(e){if(!isRecord(e))return{};let t={};if(isRecord(e.materials)){let n={};for(let[t,r]of Object.entries(e.materials))typeof r==`string`&&/^#[0-9a-f]{6}$/i.test(r)&&(n[t]=r.toLowerCase());Object.keys(n).length&&(t.materials=n)}if(isRecord(e.decal)){let n={};for(let[t,r]of Object.entries(e.decal)){if(!isRecord(r))continue;let e={};if(Number.isInteger(r.symbol)&&r.symbol>=0&&(e.symbol=r.symbol),typeof r.colour==`string`&&/^#[0-9a-f]{6}$/i.test(r.colour)&&(e.colour=r.colour.toLowerCase()),typeof r.clear==`boolean`&&(e.clear=r.clear),typeof r.text==`string`&&(e.text=cleanText(r.text)),typeof r.pearlNose==`string`&&/^#[0-9a-f]{6}$/i.test(r.pearlNose)&&(e.pearlNose=r.pearlNose.toLowerCase()),r.pearlBlotches&&typeof r.pearlBlotches==`object`){let t={};for(let[e,n]of Object.entries(r.pearlBlotches))/^[0-3]$/.test(e)&&typeof n==`string`&&/^#[0-9a-f]{6}$/i.test(n)&&(t[e]=n.toLowerCase());Object.keys(t).length&&(e.pearlBlotches=t)}Object.keys(e).length&&(n[t]=e)}Object.keys(n).length&&(t.decal=n)}return t}var customizationEmpty=e=>!e||!e.materials&&!e.decal,Re={on:!1,iridescence:1,filmMin:250,filmMax:900,tint:.55,swirls:3,roughness:.25,reflections:6,nose:!0,noseColour:`#0a1450`,noseLength:.45,noseStrength:.9,layers:1},ze={colour:`#1a1d5e`,size:14,cover:.5,softness:.06,strength:.45},K={iridescence:[0,1],filmMin:[0,2e3],filmMax:[0,2e3],tint:[0,1],swirls:[.1,50],roughness:[0,1],reflections:[0,50],noseLength:[0,1],noseStrength:[0,1],layers:[0,4],size:[.1,200],cover:[0,1],softness:[0,.5],strength:[0,1]},q=/^#[0-9a-f]{6}$/i,inRange=(e,[t,n])=>typeof e==`number`&&Number.isFinite(e)&&e>=t&&e<=n,Be=[`iridescence`,`filmMin`,`filmMax`,`tint`,`swirls`,`roughness`,`reflections`,`noseLength`,`noseStrength`];function parsePearlOverrides(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;let n=e;typeof n.on==`boolean`&&(t.on=n.on),typeof n.nose==`boolean`&&(t.nose=n.nose),typeof n.noseColour==`string`&&q.test(n.noseColour)&&(t.noseColour=n.noseColour.toLowerCase());for(let e of Be)inRange(n[e],K[e])&&(t[e]=n[e]);if(Number.isInteger(n.layers)&&inRange(n.layers,K.layers)&&(t.layers=n.layers),n.blotches&&typeof n.blotches==`object`&&!Array.isArray(n.blotches)){let e={};for(let[t,r]of Object.entries(n.blotches)){if(!/^[0-3]$/.test(t)||!r||typeof r!=`object`)continue;let n=r,i={};typeof n.colour==`string`&&q.test(n.colour)&&(i.colour=n.colour.toLowerCase());for(let e of[`size`,`cover`,`softness`,`strength`])inRange(n[e],K[e])&&(i[e]=n[e]);Object.keys(i).length&&(e[t]=i)}Object.keys(e).length&&(t.blotches=e)}return t}function parsePearls(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let[n,r]of Object.entries(e)){let e=parsePearlOverrides(r);n&&Object.keys(e).length&&(t[n]=e)}return t}function resolvePearlFields(e,t){let{blotches:n,...r}=e??{},{blotches:i,...a}=t??{},o={...Re,...r,...a},s=Array.from({length:o.layers},(n,r)=>({...ze,...e?.blotches?.[String(r)],...t?.blotches?.[String(r)]}));return{...o,blotches:s}}function resolvePearl(e,t){let n=resolvePearlFields(e,t);return n.on?{iridescence:n.iridescence,thickness:[n.filmMin,n.filmMax],tint:n.tint,swirls:n.swirls,roughness:n.roughness,reflections:n.reflections,nose:n.nose?{colour:n.noseColour,length:n.noseLength,strength:n.noseStrength}:null,blotches:n.blotches}:null}function pearlShapeKey(e){return Object.entries(e??{}).sort(([e],[t])=>e<t?-1:1).map(([e,t])=>e+`:`+t.blotches.length).join(`|`)}var Ve=`
varying vec3 vPearlPosition;
`,He=`
vPearlPosition = position;
`,Ue=`
{
    float swirl = pearlSwirl(vPearlPosition * pearlFrequency);
    // the nose's darker colour, fading toward the tail: 1 at the nose, 0 at the fade's end (its edge bent by the swirls)
    float along = (pearlNose.x - vPearlPosition.y) / max(pearlNose.y, 1e-6) + (swirl - 0.5) * 0.25;
    float nose = pearlNose.z * (1.0 - smoothstep(0.0, 1.0, along));
    #ifdef USE_IRIDESCENCE
        material.iridescenceThickness = mix(pearlThickness.x, pearlThickness.y, swirl);
        material.iridescence *= 1.0 - 0.6 * nose; // the dark nose shimmers less: its film would wash it out
    #endif
    float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    vec3 sheen = pearlPalette(swirl * 0.8 + (1.0 - facing) * 0.9);
    float light = dot(material.diffuseColor, vec3(0.2126, 0.7152, 0.0722));
    material.diffuseColor = mix(material.diffuseColor, sheen * max(light, 0.08) * 2.2, pearlTint);
    // the blotches, layer over layer (each its own noise, moved away from the others): the noise's peaks over the
    // threshold, soft-edged; a little matte. Where layers overlap the colour goes on twice: darker
    #if PEARL_BLOTCH_LAYERS > 0
    for (int i = 0; i < PEARL_BLOTCH_LAYERS; i++) {
        float spot = pearlBlotchSpot(vPearlPosition, pearlBlotch[i], i, pearlOffset);
        material.diffuseColor = mix(material.diffuseColor, pearlBlotchColour[i], spot);
        material.roughness = mix(material.roughness, min(material.roughness + 0.3, 1.0), spot);
    }
    #endif
    // last, so the sheen does not lift it back toward grey-blue
    material.diffuseColor = mix(material.diffuseColor, pearlNoseColour, nose);
    // what three (r187) lights the diffuse with: set from the colour before this patch, so set again
    material.diffuseContribution = material.diffuseColor * (1.0 - metalnessFactor);
}
`,J=new Map,We=1;function setPearl(e,t,n){let{uniforms:r,bounds:a,size:o}=t,s=n.nose;e.iridescence=n.iridescence,e.iridescenceThicknessMinimum=n.thickness[0],e.iridescenceThicknessMaximum=n.thickness[1],e.roughness=n.roughness,e.envMapIntensity=n.reflections,r.pearlFrequency.value=n.swirls/Math.max(o,1e-6),r.pearlTint.value=n.tint,r.pearlThickness.value=[n.thickness[0],n.thickness[1]],r.pearlNoseColour.value.set(s?.colour??`#000000`),r.pearlNose.value=[a.max.y,(s?.length??1)*(a.max.y-a.min.y),s?.strength??0],n.blotches.forEach((e,t)=>{(r.pearlBlotchColour.value[t]??=new _).set(e.colour),(r.pearlBlotch.value[t]??=new i).set(e.size/Math.max(o,1e-6),.75-.5*e.cover,e.softness,e.strength)})}function pearlMaterial(e,t,n,r){if(!(e instanceof m))return e;let i=t.blotches.length,a=new p;m.prototype.copy.call(a,e),a.defines={STANDARD:``,PHYSICAL:``},a.name=e.name,a.iridescenceIOR=1.3;let o={uniforms:{pearlFrequency:{value:0},pearlTint:{value:0},pearlThickness:{value:[0,0]},pearlNoseColour:{value:new _},pearlNose:{value:[0,1,0]},pearlBlotchColour:{value:[]},pearlBlotch:{value:[]}},layers:i,bounds:n.clone(),size:r};setPearl(a,o,t);let s=We++;return J.set(s,o),a.userData.pearlId=s,a.userData.patchShader=pearlPatch(i,{...o.uniforms,pearlOffset:{value:new d}}),a.userData.patchKey=`pearl-${i}`,a}function pearlPatch(e,t){return n=>{Object.assign(n.uniforms,t),n.vertexShader=n.vertexShader.replace(`void main() {`,Ve+`
void main() {`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
`+He),n.fragmentShader=n.fragmentShader.replace(`void main() {`,`#define PEARL_BLOTCH_LAYERS ${e}\n
varying vec3 vPearlPosition;
uniform float pearlFrequency;
uniform float pearlTint;
uniform vec2 pearlThickness;
uniform vec3 pearlNoseColour;
uniform vec3 pearlNose; // the nose's y, the fade's length (model units), the strength
uniform vec3 pearlOffset; // the ship's blotches' place in the noise (seedPearls)
#if PEARL_BLOTCH_LAYERS > 0
uniform vec3 pearlBlotchColour[PEARL_BLOTCH_LAYERS];
uniform vec4 pearlBlotch[PEARL_BLOTCH_LAYERS];
#endif

float pearlHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float pearlValue(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(pearlHash(i), pearlHash(i + vec3(1, 0, 0)), f.x), mix(pearlHash(i + vec3(0, 1, 0)), pearlHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(pearlHash(i + vec3(0, 0, 1)), pearlHash(i + vec3(1, 0, 1)), f.x), mix(pearlHash(i + vec3(0, 1, 1)), pearlHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// soft swirls: fBm of value noise, its lookup bent by another (domain warp)
float pearlSwirl(vec3 p) {
    vec3 q = p + 1.7 * vec3(pearlValue(p + 3.1), pearlValue(p + 7.4), pearlValue(p + 1.3));
    return 0.55 * pearlValue(q) + 0.3 * pearlValue(q * 2.1) + 0.15 * pearlValue(q * 4.3);
}
// the blotches' noise: fBm, bent a little so the spots are lumpy, not round; peaks about 0.7, mean about 0.5
float pearlBlotchNoise(vec3 p) {
    p += 41.7; // away from the swirls' noise
    vec3 q = p + 0.6 * vec3(pearlValue(p * 0.5 + 9.2), pearlValue(p * 0.5 + 2.8), pearlValue(p * 0.5 + 5.5));
    return 0.6 * pearlValue(q) + 0.28 * pearlValue(q * 2.3) + 0.12 * pearlValue(q * 5.1);
}
// one blotch layer's spot (0..its strength); b: frequency (per model unit), threshold, softness, strength; offset:
// the ship's own place in the noise (its seed)
float pearlBlotchSpot(vec3 position, vec4 b, int layer, vec3 offset) {
    return b.w * smoothstep(b.y - b.z, b.y + b.z, pearlBlotchNoise(position * b.x + offset + float(layer) * 37.3));
}

// blue - teal - violet round the circle (a cosine palette)
vec3 pearlPalette(float t) {
    return vec3(0.55, 0.62, 0.82) + vec3(0.25, 0.22, 0.18) * cos(6.28318 * (t + vec3(0.62, 0.42, 0.22)));
}

void main() {`).replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
`+Ue)}}function seedPearls(e,t){let n=e.userData.pearlOffset;if(!n){let t=n={value:new d};e.userData.pearlOffset=t;let r=new Map,copyOf=e=>{let n=J.get(e.userData.pearlId);if(!n)return e;let i=r.get(e);return i||(i=e.clone(),i.userData.cavity=!1,e.userData.overlayColour&&(i.userData.overlayColour=e.userData.overlayColour),i.userData.patchShader=pearlPatch(n.layers,{...n.uniforms,pearlOffset:t}),patchCavity(i),r.set(e,i)),i};e.traverse(e=>{let t=e;t.isMesh&&(t.material=Array.isArray(t.material)?t.material.map(copyOf):copyOf(t.material))})}n.value.set(hashUnit(t+`|x`)*1e3,hashUnit(t+`|y`)*1e3,hashUnit(t+`|z`)*1e3)}var materialsOf=e=>Array.isArray(e.material)?e.material:[e.material];function applyPearl(e,t){if(!Object.keys(t).length)return;let n=Math.max(...new h().setFromObject(e).getSize(new d).toArray());e.traverse(e=>{let r=e;if(!r.isMesh)return;let swap=e=>{let i=t[e.name];return i?(r.geometry.boundingBox||r.geometry.computeBoundingBox(),pearlMaterial(e,i,r.geometry.boundingBox,n)):e};r.material=Array.isArray(r.material)?r.material.map(swap):swap(r.material)})}function updatePearls(e,t){e.traverse(e=>{let n=e;if(n.isMesh)for(let e of materialsOf(n)){let n=J.get(e.userData.pearlId),r=t[e.name];n&&r&&e instanceof p&&r.blotches.length===n.uniforms.pearlBlotch.value.length&&setPearl(e,n,r)}})}function mergeVertices(e,t=1e-4){t=Math.max(t,2**-52);let n={},r=e.getIndex(),i=e.getAttribute(`position`),a=r?r.count:i.count,o=0,s=Object.keys(e.attributes),c={},l={},u=[],d=[`getX`,`getY`,`getZ`,`getW`],f=[`setX`,`setY`,`setZ`,`setW`];for(let t=0,n=s.length;t<n;t++){let n=s[t],r=e.attributes[n];c[n]=new S(new r.array.constructor(r.count*r.itemSize),r.itemSize,r.normalized);let i=e.morphAttributes[n];i&&(l[n]=new S(new i.array.constructor(i.count*i.itemSize),i.itemSize,i.normalized))}let p=t*.5,m=10**Math.log10(1/t),h=p*m;for(let t=0;t<a;t++){let i=r?r.getX(t):t,a=``;for(let t=0,n=s.length;t<n;t++){let n=s[t],r=e.getAttribute(n),o=r.itemSize;for(let e=0;e<o;e++)a+=`${~~(r[d[e]](i)*m+h)},`}if(a in n)u.push(n[a]);else{for(let t=0,n=s.length;t<n;t++){let n=s[t],r=e.getAttribute(n),a=e.morphAttributes[n],u=r.itemSize,p=c[n],m=l[n];for(let e=0;e<u;e++){let t=d[e],n=f[e];if(p[n](o,r[t](i)),a)for(let e=0,r=a.length;e<r;e++)m[e][n](o,a[e][t](i))}}n[a]=o,u.push(o),o++}}let g=e.clone();for(let t in e.attributes){let e=c[t];if(g.setAttribute(t,new S(e.array.slice(0,o*e.itemSize),e.itemSize,e.normalized)),t in l)for(let e=0;e<l[t].length;e++){let n=l[t][e];g.morphAttributes[t][e]=new S(n.array.slice(0,o*n.itemSize),n.itemSize,n.normalized)}}return g.setIndex(u),g}function toTrianglesDrawMode(e,t){if(t===0)return console.warn(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.`),e;if(t===2||t===1){let n=e.getIndex();if(n===null){let t=[],r=e.getAttribute(`position`);if(r!==void 0){for(let e=0;e<r.count;e++)t.push(e);e.setIndex(t),n=e.getIndex()}else return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.`),e}let r=n.count-2,i=[];if(t===2)for(let e=1;e<=r;e++)i.push(n.getX(0)),i.push(n.getX(e)),i.push(n.getX(e+1));else for(let e=0;e<r;e++)e%2==0?(i.push(n.getX(e)),i.push(n.getX(e+1)),i.push(n.getX(e+2))):(i.push(n.getX(e+2)),i.push(n.getX(e+1)),i.push(n.getX(e)));i.length/3!==r&&console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.`);let a=e.clone();return a.setIndex(i),a.clearGroups(),a}return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:`,t),e}var Ge={bumps:.32,lumpiness:2.4,craters:7,craterSize:.32,craterDepth:.3,rocks:1,size:1,elongation:.35,colour:`#6b6560`,detail:1,bodyHeight:.65,grain:.8,grainScale:.3},Ke={bumps:[0,.6,.01],lumpiness:[.3,5,.05],craters:[0,20,1],craterSize:[.05,.8,.01],craterDepth:[0,.6,.01],rocks:[.2,3,.05],size:[.1,6,.05],elongation:[0,.8,.01],detail:[.3,2,.05],bodyHeight:[.1,2,.01],grain:[0,4,.05],grainScale:[.05,1.5,.01]},Y={settings:{...Ge},classes:{},version:0};function setAsteroidLook(e){Y.settings={...Y.settings,...parseAsteroids(e)},Y.version++}function setClassLook(e,t){let n=parseAsteroids(t);Object.keys(n).length?Y.classes[e]=n:delete Y.classes[e],Y.version++}function lookFor(e){return{...Y.settings,...e?Y.classes[e]:void 0}}function lookDiff(e,t){let n={};for(let r of Object.keys(e))e[r]!==t[r]&&(n[r]=e[r]);return n}function parseAsteroids(e){let t={};if(!e||typeof e!=`object`)return t;let n=e;for(let[e,[r,i]]of Object.entries(Ke)){let a=n[e];typeof a==`number`&&Number.isFinite(a)&&a>=r&&a<=i&&(t[e]=a)}return typeof n.colour==`string`&&/^#[0-9a-f]{6}$/i.test(n.colour)&&(t.colour=n.colour),t}var X={MeteorSwarm:`swarm`,asteroidSNew:`small`,asteroidS:`small`,asteroidMNew:`medium`,asteroidM:`medium`,asteroidLNew:`large`,asteroidL:`large`,asteroidTwoHex:`body`,asteroidThreeHex:`body`,moonSmallNew:`body`,moonNew:`moon`,moonLarge:`moon`},qe=`procedural:`,asteroidPath=e=>`procedural:asteroid-`+e;function asteroidKindOf(e){let t=e?.match(/^procedural:asteroid-(swarm|small|medium|large|body|moon)$/);return t?t[1]:null}var Je={swarm:{count:[26,36],radius:[1.6,4],spread:40},small:{count:[7,10],radius:[3.5,8],spread:36},medium:{count:[4,6],radius:[6,13],spread:32},large:{count:[2,4],radius:[10,20],spread:26}},Ye=46,Xe=90,Ze=4*Math.PI*10*10;function buildAsteroids(e,t,n=[{x:0,y:0}],r=Y.settings){let i=seeded(t),o=new l,s=rockMaterial(r);if(e===`body`||e===`moon`){let t=new a(e===`moon`?moonGeometry(n,i,r):bodyGeometry(n,i,r),s);if(e===`moon`){let e=t.geometry;e.computeBoundingSphere();let n=e.boundingSphere.center.clone();e.translate(-n.x,-n.y,-n.z),e.computeBoundingSphere(),t.position.copy(n);let r=new d((i()-.5)*.4,(i()-.5)*.4,1).normalize(),a=lerp(Qe[0],Qe[1],i())*(i()<.5?-1:1);t.userData.tumble={axis:r,rpm:a,phase:i()*Math.PI*2,base:t.quaternion.clone()}}return o.add(t),o.name=`asteroid`,o}let c=Je[e],u=Math.max(1,Math.round(lerp(c.count[0],c.count[1],i())*r.rocks)),f=[];for(let e=0;e<u;e++){let e=lerp(c.radius[0],c.radius[1],i()**1.6)*r.size,t={x:0,y:0};for(let n=0;n<12;n++){let n=i()*Math.PI*2,r=Math.sqrt(i())*c.spread;if(t={x:Math.cos(n)*r,y:Math.sin(n)*r},f.every(n=>Math.hypot(n.x-t.x,n.y-t.y)>(n.r+e)*.9))break}f.push({...t,r:e});let n=new a(rockGeometry(e,i,r),s);n.position.set(t.x,t.y,(i()-.5)*e*1.2),n.rotation.set(i()*Math.PI*2,i()*Math.PI*2,i()*Math.PI*2);let l=lerp(Z[0],Z[1],i())*(c.radius[1]/Math.max(e,1))**.5*(i()<.5?-1:1);n.userData.tumble={axis:randomAxis(i),rpm:l,phase:i()*Math.PI*2,base:n.quaternion.clone()},o.add(n)}return o.name=`asteroid`,o}var Z=[.25,.7],Qe=[.08,.16];function randomAxis(e){let t=e()*2-1,n=e()*Math.PI*2,r=Math.sqrt(1-t*t);return new d(Math.cos(n)*r,Math.sin(n)*r,t)}function tumbleAsteroids(e,t){let n=!1;return e.traverse(e=>{let r=e.userData.tumble;if(!r)return;n=!0;let i=r.phase+r.rpm*t/6e4*Math.PI*2;e.quaternion.copy(r.base).premultiply($e.setFromAxisAngle(r.axis,i))}),n}var $e=new v;function rockGeometry(e,t,n){let r=new d(1,1,1).multiplyScalar(e).multiply(new d(1+n.elongation*(t()*2-1),1+n.elongation*(t()*2-1),1+n.elongation*(t()*2-1)));return shape(segmentsFor(Math.max(r.x,r.y,r.z),n),e=>e.clone().multiply(r),e,t,n)}function bodyGeometry(e,t,n){let r=e.reduce((t,n)=>({x:t.x+n.x/e.length,y:t.y+n.y/e.length}),{x:0,y:0}),i=e.map(e=>({x:e.x-r.x,y:e.y-r.y,r:Ye*n.size*(.85+t()*.3)})),a=n.bodyHeight*(1+n.elongation*(t()-.5)),o=Math.max(...i.map(e=>e.r)),distance=e=>{let t=1/0;for(let n of i)t=smoothMin(t,Math.hypot(e.x-n.x,e.y-n.y,e.z/a)-n.r,Xe);return t},s=0,c=0,l=0;for(let e of i)s+=e.x*e.x,c+=e.y*e.y,l+=e.x*e.y;let u=.5*Math.atan2(2*l,s-c),f=new d(Math.cos(u),Math.sin(u),0),p=new d(-Math.sin(u),Math.cos(u),0),along=e=>Math.max(...i.map(t=>Math.abs(t.x*e.x+t.y*e.y)))+o,m=along(f),h=along(p),g=o*a,_=Math.max(m,h)*1.5,v=shape(segmentsFor(Math.max(m,h),n),e=>{let t=f.clone().multiplyScalar(e.x*m).addScaledVector(p,e.y*h).add(new d(0,0,e.z*g)).normalize(),n=0,r=_;for(let e=0;e<22;e++){let e=(n+r)/2;distance(t.clone().multiplyScalar(e))<0?n=e:r=e}return t.multiplyScalar((n+r)/2)},o*.55,t,n);return v.translate(r.x,r.y,0),v}function moonGeometry(e,t,n){let r=e.reduce((t,n)=>({x:t.x+n.x/e.length,y:t.y+n.y/e.length}),{x:0,y:0}),i=(Math.max(...e.map(e=>Math.hypot(e.x-r.x,e.y-r.y)))+et)*n.size,a=shape(segmentsFor(i,n),e=>e.clone().multiplyScalar(i),i*tt,t,n);return a.translate(r.x,r.y,0),a}var et=40,tt=.3;function segmentsFor(e,t){return Math.round(Math.min(40,Math.max(2,3+e*.3*t.detail)))}function shape(e,t,n,r,i){let a=new C(1,e);a.deleteAttribute(`normal`),a.deleteAttribute(`uv`),a=mergeVertices(a);let o=a.getAttribute(`position`),s=new d;for(let e=0;e<o.count;e++){s.fromBufferAttribute(o,e).normalize();let n=t(s);o.setXYZ(e,n.x,n.y,n.z)}a.computeVertexNormals();let c=a.getAttribute(`normal`),l=Array.from({length:o.count},(e,t)=>new d().fromBufferAttribute(o,t)),u=0,f=a.getIndex();for(let e=0;e<f.count;e+=3){let t=l[f.getX(e)],n=l[f.getX(e+1)],r=l[f.getX(e+2)];u+=n.clone().sub(t).cross(r.clone().sub(t)).length()/2}let p=Math.round(i.craters*MathClamp(Math.sqrt(u/Ze),.3,6)),m=Array.from({length:p},()=>{let e=i.craterSize*n*(.3+.7*r()**2);return{centre:l[Math.floor(r()*l.length)],size:e,depth:i.craterDepth*e}}),h=new d(r()*100,r()*100,r()*100),g=i.lumpiness/n,_=new Float32Array(o.count*3),v=new d;for(let e=0;e<o.count;e++){let t=l[e],r=i.bumps*n*(fbm(t.clone().multiplyScalar(g).add(h))-.5)*2,a=0;for(let e of m){let n=t.distanceTo(e.centre)/e.size;n>2||(r+=(n<1?e.depth*(n*n-1):0)+.3*e.depth*Math.exp(-(((n-1)/.28)**2)),n<1&&(a=Math.max(a,1-n*n)))}v.fromBufferAttribute(c,e),o.setXYZ(e,t.x+v.x*r,t.y+v.y*r,t.z+v.z*r);let s=MathClamp(.78+r/n*1.1-a*.28,.4,1.1);_[e*3]=_[e*3+1]=_[e*3+2]=s}return a.setAttribute(`color`,new S(_,3)),a.computeVertexNormals(),a.computeBoundingSphere(),a}function rockMaterial(e){let t=new m({color:new _(e.colour),vertexColors:!0,roughness:.95,metalness:0}),n={rockGrain:{value:e.grain},rockGrainScale:{value:e.grainScale}};return t.userData.patchKey=`rock`,t.userData.patchShader=e=>{Object.assign(e.uniforms,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vRockPos;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vRockPos = transformed;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
`+nt).replace(`#include <color_fragment>`,`#include <color_fragment>
`+rt).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
`+it)},t}var nt=`
varying vec3 vRockPos;
uniform float rockGrain;
uniform float rockGrainScale;
float rockHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}
float rockNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(mix(rockHash(i), rockHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(rockHash(i + vec3(0.0, 1.0, 0.0)), rockHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
        mix(mix(rockHash(i + vec3(0.0, 0.0, 1.0)), rockHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(rockHash(i + vec3(0.0, 1.0, 1.0)), rockHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
        f.z);
}
// ridged octaves (sharp crests, as broken rock), each faded out once finer than a pixel
float rockHeight(vec3 p, float footprint) {
    float h = 0.0;
    float a = 0.5;
    float s = 1.0;
    for (int i = 0; i < 5; i++) {
        float fade = 1.0 - smoothstep(0.25, 0.6, footprint * s);
        float n = rockNoise(p * s + float(i) * 17.3);
        h += a * fade * (1.0 - abs(n * 2.0 - 1.0));
        s *= 2.07;
        a *= 0.5;
    }
    return h;
}
`,rt=`
vec3 rockP = vRockPos * rockGrainScale;
float rockH = rockHeight(rockP, length(fwidth(rockP)));
diffuseColor.rgb *= 0.78 + 0.45 * rockH;
`,it=`
{
    // the grain's height (game units) as a bump: view units per game unit from the derivatives
    vec3 rockSx = dFdx(-vViewPosition);
    vec3 rockSy = dFdy(-vViewPosition);
    float rockUnits = (length(rockSx) + length(rockSy)) / max(length(dFdx(vRockPos)) + length(dFdy(vRockPos)), 1e-6);
    vec3 rockR1 = cross(rockSy, normal);
    vec3 rockR2 = cross(normal, rockSx);
    float rockDet = dot(rockSx, rockR1) * faceDirection;
    vec2 rockDh = vec2(dFdx(rockH), dFdy(rockH)) * rockGrain * rockUnits;
    vec3 rockGrad = sign(rockDet) * (rockDh.x * rockR1 + rockDh.y * rockR2);
    normal = normalize(abs(rockDet) * normal - rockGrad);
}
`;function seeded(e){let t=(Math.floor(e)^2654435769)>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var hash=(e,t,n)=>{let r=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,2147483647);return r=Math.imul(r^r>>>13,1274126177),((r^r>>>16)>>>0)/4294967296};function noise(e){let t=Math.floor(e.x),n=Math.floor(e.y),r=Math.floor(e.z),i=e.x-t,a=e.y-n,o=e.z-r,s=i*i*(3-2*i),c=a*a*(3-2*a),l=o*o*(3-2*o),corner=(e,i,a)=>hash(t+e,n+i,r+a),u=lerp(corner(0,0,0),corner(1,0,0),s),d=lerp(corner(0,1,0),corner(1,1,0),s),f=lerp(corner(0,0,1),corner(1,0,1),s),p=lerp(corner(0,1,1),corner(1,1,1),s);return lerp(lerp(u,d,c),lerp(f,p,c),l)}function fbm(e){let t=0,n=.5,r=0,i=e.clone();for(let e=0;e<5;e++)t+=noise(i)*n,r+=n,i.multiplyScalar(2.03),n*=.5;return t/r}function smoothMin(e,t,n){if(!Number.isFinite(e))return t;let r=Math.max(n-Math.abs(e-t),0)/n;return Math.min(e,t)-r*r*n*.25}var lerp=(e,t,n)=>e+(t-e)*n,MathClamp=(e,t,n)=>Math.min(n,Math.max(t,e)),at=`img/3d/ships.json`;function builtInEntry(e){let t=e?X[e]:void 0;return t?{model:asteroidPath(t),scale:1,height:27}:void 0}var Q={run:43,approach:26,curve:.6,lift:0,flightMs:1400,gapMs:140,startSize:.5,settle:.2,ease:3},ot={run:[0,500],approach:[0,500],curve:[0,2],lift:[-500,500],flightMs:[100,1e4],gapMs:[0,5e3],startSize:[.01,1],settle:[0,1],ease:[1,8]},st=Object.keys(Q),ct={...Q},lt={launch:Q,dock:ct},ut=`_default`,$=`_factions`;function parseFactionCamo(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let[n,r]of Object.entries(e)){let e=parseCamo(r?.camo);Object.keys(e).length&&(t[n]=e)}return t}function parseFactionDecals(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let[n,r]of Object.entries(e)){let e=parseDecals(r?.decal,!0);Object.keys(e).length&&(t[n]=e)}return t}function parsePalettes(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let[n,r]of Object.entries(e)){let e=parseColours(r?.materials);Object.keys(e).length&&(t[n]=e)}return t}function parseLaunch(e){if(!e||typeof e!=`object`)return null;let t={};for(let n of st){let r=e[n],[i,a]=ot[n];finite(r)&&r>=i&&r<=a&&(t[n]=r)}return Object.keys(t).length?t:null}function parseSpin(e){if(!e||typeof e!=`object`)return null;let{node:t,axis:n,rpm:r}=e;return typeof t!=`string`||!t||n!==`x`&&n!==`y`&&n!==`z`||!finite(r)||Math.abs(r)>60?null:{node:t,axis:n,rpm:r}}function parseSystems(e){let t={};if(!e||typeof e!=`object`)return t;for(let[n,r]of Object.entries(e))Array.isArray(r)&&r.length===3&&r.every(finite)&&(t[n]=[r[0],r[1],r[2]]);return t}var finite=e=>typeof e==`number`&&Number.isFinite(e);function parseCatalog(e){let t={};if(!e||typeof e!=`object`||Array.isArray(e))return t;for(let[n,r]of Object.entries(e)){if(!r||typeof r!=`object`)continue;let e={...r};if(typeof e.model==`string`&&e.model){if((!finite(e.scale)||e.scale<=0)&&delete e.scale,finite(e.height)||delete e.height,e.materials!==void 0){let t=parseColours(e.materials);Object.keys(t).length?e.materials=t:delete e.materials}if(e.camo!==void 0){let t=parseCamo(e.camo);Object.keys(t).length?e.camo=t:delete e.camo}if(e.decal!==void 0){let t=parseDecals(e.decal);Object.keys(t).length?e.decal=t:delete e.decal}if(e.text!==void 0){let t=parseTexts(e.text);Object.keys(t).length?e.text=t:delete e.text}if(e.pearl!==void 0){let t=parsePearls(e.pearl);Object.keys(t).length?e.pearl=t:delete e.pearl}if(e.player!==void 0){let t=parsePlayerEditable(e.player);t?e.player=t:delete e.player}if(e.spin!==void 0){let t=parseSpin(e.spin);t?e.spin=t:delete e.spin}for(let t of[`launch`,`dock`]){if(e[t]===void 0)continue;let n=parseLaunch(e[t]);n?e[t]=n:delete e[t]}if(e.systems!==void 0){let t=parseSystems(e.systems);Object.keys(t).length?e.systems=t:delete e.systems}t[n]=e}}return t}var ShipModelCatalog=class{fetcher;entries=null;launchDefaults={};dockDefaults={};palettes={};factionCamos={};factionDecalSets={};factionTextSets={};factionPearlSets={};factionPlayers={};version=0;loading=null;constructor(e=()=>fetch){this.fetcher=e}load(){return this.loading??=(async()=>{try{let e=await this.fetcher()(at,{cache:`no-cache`}),t=e.ok?await e.json():{};this.entries=parseCatalog(t),this.palettes=parsePalettes(t?.[$]),this.factionCamos=parseFactionCamo(t?.[$]),this.factionDecalSets=parseFactionDecals(t?.[$]),this.factionTextSets={},this.factionPearlSets={},this.factionPlayers={};let n=t?.[$];if(n&&typeof n==`object`)for(let[e,t]of Object.entries(n)){let n=parseTexts(t?.text);Object.keys(n).length&&(this.factionTextSets[e]=n);let r=parsePearls(t?.pearl);Object.keys(r).length&&(this.factionPearlSets[e]=r);let i=parsePlayerEditable(t?.player);i&&(this.factionPlayers[e]=i)}this.version++;let r=t?.[ut];this.launchDefaults=parseLaunch(r?.launch)??{},this.dockDefaults=parseLaunch(r?.dock)??{},setAsteroidLook(r?.asteroids);for(let e of Object.keys(X)){let n=t?.[e]?.asteroids;n&&setClassLook(e,n)}}catch{this.entries={}}})(),this.loading}get loaded(){return this.entries!==null}settingsFor(e,t){if(!this.entries)return;let n=(e?this.entries[e]:void 0)??builtInEntry(e);return n?{path:n.model,scale:n.scale??1,height:n.height??25,materials:{...n.materials},palette:this.palette(t),...this.textureSettings(n,t),spin:n.spin?{...n.spin}:null,pearl:this.pearlSettings(n,t)}:null}palette(e){return{...e?this.palettes[e]:void 0}}setPalette(e,t){Object.keys(t).length?this.palettes[e]={...t}:delete this.palettes[e],this.version++}textureSettings(e,t){let n=this.factionCamo(t),r=this.factionDecals(t),i={},a={};for(let t of new Set([...Object.keys(n),...Object.keys(e.camo??{})]))i[t]=resolveCamo(n[t],e.camo?.[t]);for(let t of new Set([...Object.keys(r),...Object.keys(e.decal??{})]))a[t]=resolveDecal(r[t],e.decal?.[t]);let o=this.factionTexts(t),s={};for(let t of new Set([...Object.keys(o),...Object.keys(e.text??{})]))s[t]=resolveText(o[t],e.text?.[t]);return{camo:i,decal:a,text:s}}pearlSettings(e,t){let n=this.factionPearls(t),r={};for(let t of new Set([...Object.keys(n),...Object.keys(e.pearl??{})])){let i=resolvePearl(n[t],e.pearl?.[t]);i&&(r[t]=i)}return r}factionPearls(e){return structuredClone(e?this.factionPearlSets[e]??{}:{})}setFactionPearl(e,t,n){let r=this.factionPearls(e);n&&Object.keys(n).length?r[t]=structuredClone(n):delete r[t],Object.keys(r).length?this.factionPearlSets[e]=r:delete this.factionPearlSets[e],this.version++}factionPlayer(e){return structuredClone(e?this.factionPlayers[e]??{}:{})}setFactionPlayer(e,t){t.materials||t.decal?this.factionPlayers[e]=structuredClone(t):delete this.factionPlayers[e],this.version++}factionTexts(e){return structuredClone(e?this.factionTextSets[e]??{}:{})}setFactionText(e,t,n){let r=this.factionTexts(e);n&&Object.keys(n).length?r[t]={...n}:delete r[t],Object.keys(r).length?this.factionTextSets[e]=r:delete this.factionTextSets[e],this.version++}factionCamo(e){return structuredClone(e?this.factionCamos[e]??{}:{})}factionDecals(e){return structuredClone(e?this.factionDecalSets[e]??{}:{})}setFactionDecal(e,t,n){let r=this.factionDecals(e);n&&Object.keys(n).length?r[t]={...n}:delete r[t],Object.keys(r).length?this.factionDecalSets[e]=r:delete this.factionDecalSets[e],this.version++}setFactionCamo(e,t,n){let r=this.factionCamo(e);n&&Object.keys(n).length?r[t]={...n}:delete r[t],Object.keys(r).length?this.factionCamos[e]=r:delete this.factionCamos[e],this.version++}systemPosition(e,t){let n=e?this.entries?.[e]?.systems?.[String(t)]:void 0;return n?[n[0],n[1],n[2]]:null}launchSettings(e){return{...this.defaultLaunch(),...e?this.entries?.[e]?.launch:void 0}}defaultLaunch(){return{...Q,...this.launchDefaults}}setDefaultLaunch(e){this.launchDefaults={...e}}dockSettings(e){return{...this.defaultDock(),...e?this.entries?.[e]?.dock:void 0}}defaultDock(){return{...ct,...this.dockDefaults}}setDefaultDock(e){this.dockDefaults={...e}}pathSettings(e,t){return e===`dock`?this.dockSettings(t):this.launchSettings(t)}defaultPath(e){return e===`dock`?this.defaultDock():this.defaultLaunch()}setDefaultPath(e,t){e===`dock`?this.setDefaultDock(t):this.setDefaultLaunch(t)}entry(e){let t=this.entries?.[e];return t?structuredClone(t):null}set(e,t){this.entries??={},t?this.entries[e]=structuredClone(t):delete this.entries[e],this.version++}setAll(e){this.entries=parseCatalog(e),this.loading=Promise.resolve(),this.version++}},dt=new ShipModelCatalog;export{N as $,playerMark as A,inheritLegacyConstructor as At,resolveTextFields as B,resolvePearlFields as C,getSystemAt as Ct,customizationEmpty as D,lastOf as Dt,G as E,items as Et,resolveCamo as F,modelColourOf as G,changedColours as H,L as I,repaint as J,modelMaterials as K,je as L,H as M,legacyBareGlobal as Mt,applyCamo as N,legacyPrototype as Nt,isPlayerEditable as O,valueAt as Ot,camoActive as P,P as Q,cleanText as R,resolvePearl as S,getSystemArray as St,updatePearls as T,itemAt as Tt,colourOf as U,applyColours as V,defaultColourOf as W,patchCavity as X,ModelCavity as Y,ge as Z,tumbleAsteroids as _,getLastMove as _t,ot as a,k as at,applyPearl as b,getPreviousMove as bt,Ke as c,D as ct,Y as d,countOf as dt,applyDamage as et,buildAsteroids as f,entriesNewestFirst as ft,setClassLook as g,getFirstMove as gt,setAsteroidLook as h,getFighters as ht,st as i,O as it,withPlayerMark as j,legacyAssignBareGlobal as jt,parseCustomization as k,valuesOf as kt,qe as l,E as lt,lookFor as m,firstOf as mt,Q as n,damageShows as nt,dt as o,resolveDecal as ot,lookDiff as p,firstElement as pt,ownMaterials as q,lt as r,oe as rt,X as s,resolveDecalFields as st,ut as t,damageKey as tt,asteroidKindOf as u,setOverlayColour as ut,toTrianglesDrawMode as v,getMoves as vt,seedPearls as w,getThrust as wt,pearlShapeKey as x,getRotationMove as xt,K as y,getMovesNewestFirst as yt,resolveText as z};
//# sourceMappingURL=shipModelCatalog-DTY3R3e5.js.map