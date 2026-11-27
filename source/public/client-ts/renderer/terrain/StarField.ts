// Port of client/renderer/terrain/StarField.js (published as window.StarField).
//
// The starfield is switched OFF in the legacy file: create() and render() both start with a bare
// `return;`, so the ~200 lines after them (particle stars, shining stars, gas clouds) never run,
// and nothing constructs a StarField today. Only the live behaviour is ported; the disabled
// starfield code stays in the legacy file's git history if anyone wants it back.
import { legacyPrototype } from '../../legacyCompat';
import type { ThreeObject } from '../../types/three';

export class StarField {
    declare starCount: number;
    declare emitterContainer: ThreeObject;
    declare webglScene: ThreeObject;
    declare lastAnimationTime: number | null;
    declare totalAnimationTime: number;
    declare zoomChanged: number;
    declare getRandom: (() => number) | null;

    constructor(webglScene: ThreeObject) {
        this.starCount = 5000;
        this.emitterContainer = null;
        this.webglScene = webglScene;
        this.lastAnimationTime = null;
        this.totalAnimationTime = 0;
        this.zoomChanged = 0;

        this.getRandom = null;

        this.create();
    }

    // Disabled in the legacy file (an early `return;`); see the note at the top.
    create(): undefined {
        return;
    }

    cleanUp(): void {
        if (this.emitterContainer) {
            this.emitterContainer.cleanUp();
            this.emitterContainer = null;
        }
    }

    // Disabled in the legacy file (an early `return;`); see the note at the top.
    render(): undefined {
        return;
    }
}

legacyPrototype(StarField, ['create', 'cleanUp', 'render']);
