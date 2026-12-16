// three r162 under the npm alias three-webgl1 (threeWebgl1.ts): typed as the latest three, since window.THREE
// only exposes the symbols both versions share (ThreeShimSymbol in legacyGlobals.d.ts).
declare module 'three-webgl1' {
    export * from 'three';
}
