/**
 * Stands in for the legacy files that have a TS version (TYPESCRIPT_CLIENT_PLAN.md, incremental
 * swapping). For each ported file, its loader does what loading the legacy file did: publish the
 * same globals, and repeat any load-time side effects (e.g. gameOptions.js registering a jQuery
 * ready handler). Unported legacy code then keeps working unchanged.
 *
 * Each page loads exactly the files its legacy page loaded, listed in client-ts/ported.json in
 * the page's script order (load-time effects keep their relative order). Doing MORE is not
 * harmless: e.g. the lobby never loaded the hexagon classes, and savedOrders.js (loaded in the
 * lobby) checks `window.hexagon` to decide what to do.
 */
import { gameOptions, registerGameOptionsBootstrap } from './gameOptions';
import { abstractCanvas } from './lib/AbstractCanvas';
import { coordinateConverter } from './lib/coordinateConverter';
import { graphics } from './lib/graphics';
import { HexagonMath } from './lib/HexagonMath';
import { mathlib } from './mathlib';
import { Cube } from './model/hexagon/Cube';
import { Offset } from './model/hexagon/Offset';
import { createBallisticLineSprite } from './renderer/sprite/BallisticLineSprite';
import { createBallisticSprite } from './renderer/sprite/BallisticSprite';
import { createBoxSprite } from './renderer/sprite/BoxSprite';
import { createHexagonSprite, type HexagonSpriteClass } from './renderer/sprite/HexagonSprite';
import { createHexNumberSprite } from './renderer/sprite/HexNumberSprite';
import { createLineSprite } from './renderer/sprite/LineSprite';
import { createPlainSprite } from './renderer/sprite/PlainSprite';
import { createShipEWSprite } from './renderer/sprite/ShipEWSprite';
import { createShipIniOrderSprite } from './renderer/sprite/ShipIniOrderSprite';
import { createShipSelectedSprite } from './renderer/sprite/ShipSelectedSprite';
import { createTextSprite } from './renderer/sprite/TextSprite';
import { createWebglSprite, type WebglSpriteClass } from './renderer/sprite/webglSprite';
import { Animation } from './renderer/animationStrategy/animation/Animation';
import { BaseParticle } from './renderer/animationStrategy/animation/BaseParticle';
import { createParticleAnimation } from './renderer/animationStrategy/animation/ParticleAnimation';
import { createParticleEmitter } from './renderer/animationStrategy/animation/ParticleEmitter';
import { createParticleEmitterContainer } from './renderer/animationStrategy/animation/ParticleEmitterContainer';
import { StarParticle } from './renderer/animationStrategy/animation/StarParticle';
import { createStarParticleEmitter } from './renderer/animationStrategy/animation/StarParticleEmitter';
import { HexRegion } from './renderer/HexRegion';
import { StarField } from './renderer/terrain/StarField';
import { createHexagonTexture, type HexagonTexture } from './renderer/texture/HexagonTexture';
import { simultaneousMovementRule } from './gameRules/SimultaneousMovementRule';
import { damageManager } from './damage';
import { playerManager } from './player';
import { gameInfoManager } from './UI/gameInfo';
import { createSettings, type Settings } from './Settings';
import { uiEvents } from './uiEventRelay';

declare global {
    interface Window {
        mathlib: typeof mathlib;
        HexagonMath: typeof HexagonMath;
        coordinateConverter: typeof coordinateConverter;
        hexagon: { Offset: typeof Offset; Cube: typeof Cube };
        graphics: typeof graphics;
        AbstractCanvas: typeof abstractCanvas;
        Settings: Settings;
        gameOptions: typeof gameOptions;
        uiEvents: typeof uiEvents;
        webglSprite: WebglSpriteClass;
        HexagonSprite: HexagonSpriteClass;
        ShipEWSprite: ReturnType<typeof createShipEWSprite>;
        ShipSelectedSprite: ReturnType<typeof createShipSelectedSprite>;
        ShipIniOrderSprite: ReturnType<typeof createShipIniOrderSprite>;
        BoxSprite: ReturnType<typeof createBoxSprite>;
        PlainSprite: ReturnType<typeof createPlainSprite>;
        LineSprite: ReturnType<typeof createLineSprite>;
        BallisticSprite: ReturnType<typeof createBallisticSprite>;
        BallisticLineSprite: ReturnType<typeof createBallisticLineSprite>;
        TextSprite: ReturnType<typeof createTextSprite>;
        HexNumberSprite: ReturnType<typeof createHexNumberSprite>;
        HexRegion: typeof HexRegion;
        StarField: typeof StarField;
        HexagonTexture: HexagonTexture;
        SimultaneousMovementRule: typeof simultaneousMovementRule;
        damageManager: typeof damageManager;
        playerManager: typeof playerManager;
        gameInfoManager: typeof gameInfoManager;
        // window.Animation is the browser's Web Animations class in lib.dom; the legacy file
        // replaced it, and so does the loader below (see legacyAnimationTarget).
        ParticleEmitterContainer: ReturnType<typeof createParticleEmitterContainer>;
        BaseParticle: typeof BaseParticle;
        StarParticle: typeof StarParticle;
        ParticleEmitter: ReturnType<typeof createParticleEmitter>;
        StarParticleEmitter: ReturnType<typeof createStarParticleEmitter>;
        ParticleAnimation: ReturnType<typeof createParticleAnimation>;
    }
}

/** window.Animation as the legacy code sees it: FV's Animation, not the browser's. */
function legacyAnimationTarget(target: Window): { Animation: typeof Animation } {
    return target as unknown as { Animation: typeof Animation };
}

// Same as the legacy files' `if (typeof window.hexagon === 'undefined') window.hexagon = {};`
function ensureHexagon(target: Window): Window['hexagon'] {
    if (typeof target.hexagon === 'undefined') target.hexagon = {} as Window['hexagon'];
    return target.hexagon;
}

/** What loading each ported legacy file did, keyed by its path in game.php / gamelobby.php. */
const fileLoaders: Record<string, (target: Window) => void> = {
    'client/lib/graphics.js': (target) => { target.graphics = graphics; },
    'client/lib/HexagonMath.js': (target) => { target.HexagonMath = HexagonMath; },
    'client/lib/AbstractCanvas.js': (target) => { target.AbstractCanvas = abstractCanvas; },
    'client/Settings.js': (target) => { target.Settings = createSettings(); },
    'client/gameOptions.js': (target) => {
        target.gameOptions = gameOptions;
        registerGameOptionsBootstrap();
    },
    'client/uiEventRelay.js': (target) => { target.uiEvents = uiEvents; },
    // Sprites: each legacy IIFE ran its load-time work and read its base class from the global
    // object while loading (`Object.create(webglSprite.prototype)`), so the loaders do the same.
    'client/renderer/sprite/webglSprite.js': (target) => { target.webglSprite = createWebglSprite(); },
    'client/renderer/sprite/HexagonSprite.js': (target) => { target.HexagonSprite = createHexagonSprite(target.webglSprite); },
    'client/renderer/sprite/ShipEWSprite.js': (target) => { target.ShipEWSprite = createShipEWSprite(target.webglSprite); },
    'client/renderer/sprite/ShipSelectedSprite.js': (target) => { target.ShipSelectedSprite = createShipSelectedSprite(target.webglSprite); },
    'client/renderer/sprite/ShipIniOrderSprite.js': (target) => { target.ShipIniOrderSprite = createShipIniOrderSprite(target.webglSprite); },
    'client/renderer/sprite/BoxSprite.js': (target) => { target.BoxSprite = createBoxSprite(target.webglSprite); },
    'client/renderer/sprite/PlainSprite.js': (target) => { target.PlainSprite = createPlainSprite(target.webglSprite); },
    'client/renderer/sprite/LineSprite.js': (target) => { target.LineSprite = createLineSprite(); },
    'client/renderer/sprite/BallisticSprite.js': (target) => { target.BallisticSprite = createBallisticSprite(target.HexagonSprite); },
    'client/renderer/sprite/BallisticLineSprite.js': (target) => { target.BallisticLineSprite = createBallisticLineSprite(); },
    'client/renderer/sprite/TextSprite.js': (target) => { target.TextSprite = createTextSprite(); },
    'client/renderer/sprite/HexNumberSprite.js': (target) => { target.HexNumberSprite = createHexNumberSprite(target.HexagonSprite); },
    'client/renderer/HexRegion.js': (target) => { target.HexRegion = HexRegion; },
    'client/lib/coordinateConverter.js': (target) => { target.coordinateConverter = coordinateConverter; },
    // Animation and the particle system. Each legacy IIFE read its base class from window while
    // loading. ParticleEmitter.js is listed twice in game.php; it is loaded once here (see its .ts).
    'client/renderer/animationStrategy/animation/Animation.js': (target) => { legacyAnimationTarget(target).Animation = Animation; },
    'client/renderer/animationStrategy/animation/ParticleEmitterContainer.js': (target) => { target.ParticleEmitterContainer = createParticleEmitterContainer(legacyAnimationTarget(target).Animation); },
    'client/renderer/animationStrategy/animation/BaseParticle.js': (target) => { target.BaseParticle = BaseParticle; },
    'client/renderer/animationStrategy/animation/StarParticle.js': (target) => { target.StarParticle = StarParticle; },
    'client/renderer/animationStrategy/animation/ParticleEmitter.js': (target) => { target.ParticleEmitter = createParticleEmitter(legacyAnimationTarget(target).Animation, target.BaseParticle); },
    'client/renderer/animationStrategy/animation/StarParticleEmitter.js': (target) => { target.StarParticleEmitter = createStarParticleEmitter(legacyAnimationTarget(target).Animation, target.StarParticle); },
    'client/renderer/animationStrategy/animation/ParticleAnimation.js': (target) => { target.ParticleAnimation = createParticleAnimation(legacyAnimationTarget(target).Animation); },
    'client/renderer/terrain/StarField.js': (target) => { target.StarField = StarField; },
    // The legacy file built its singleton with window.graphics while loading.
    'client/renderer/texture/HexagonTexture.js': (target) => { target.HexagonTexture = createHexagonTexture(target.graphics); },
    'client/model/hexagon/Cube.js': (target) => { ensureHexagon(target).Cube = Cube; },
    'client/model/hexagon/Offset.js': (target) => { ensureHexagon(target).Offset = Offset; },
    'client/gameRules/SimultaneousMovementRule.js': (target) => { target.SimultaneousMovementRule = simultaneousMovementRule; },
    'client/mathlib.js': (target) => { target.mathlib = mathlib; },
    'client/damage.js': (target) => { target.damageManager = damageManager; },
    'client/player.js': (target) => { target.playerManager = playerManager; },
    'client/UI/gameInfo.js': (target) => { target.gameInfoManager = gameInfoManager; }
};

export function portedFileLoaders(): string[] {
    return Object.keys(fileLoaders);
}

/** Load the given ported files (one page's list from ported.json), in order. */
export function loadPortedFiles(files: readonly string[], target: Window = window): void {
    for (const file of files) {
        const load = fileLoaders[file];
        if (!load) throw new Error(`loadPortedFiles: no TS version of ${file}`);
        load(target);
    }
}
