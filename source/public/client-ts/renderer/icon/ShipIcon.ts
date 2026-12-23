// Port of client/renderer/icon/ShipIcon.js (published as window.ShipIcon). One ship on the board:
// its hull sprite and the sprites around it (EW, selection, side, not-moved and initiative
// markers, direction arrows), its movement history, and every overlay drawn on it - weapon,
// intercept, shield and structure arcs, blanket and mine-detection EW, targeted and declared
// areas, the Energy Draining Field disc and the torn-away art of destroyed sections.
//
// A constructor function, not a class: FlightIcon sets its own fields and THEN calls
// `ShipIcon.call(this, ...)`, and ShipIcon's constructor calls the overridable create(), which
// FlightIcon's version needs those fields for. The methods stay assigned (enumerable) prototype
// properties, as in the legacy file.
//
// createShipIcon() is the legacy IIFE, run by the game loader: it starts three texture loads with
// THREE while loading, which the lobby (no THREE) must never do. gamedata, shipManager, ew,
// weaponManager, damageManager, UI, gameOptions, the sprites, HexRegion and coordinateConverter
// are read from window at call time. Oddities kept as they are: see TYPESCRIPT_CLIENT_REFACTOR.md.
import { noteLostArcs } from '../modelDamageState';
import { mathlib } from '../../mathlib';
import { cinematicReplay } from '../replaySettings';
import type { Point } from '../../types/geometry';
import type { ColorRepresentation, ThreeObject } from '../../types/three';
import type { Ship } from '../../model/ship';
import type { ShipSystem, Weapon } from '../../model/shipSystem';
import { firstOf, getSystemArray, itemAt, lastOf, valuesOf } from '../../model/accessors';
import type { Loop } from '../HexRegion';
import type { IconDefaultPosition, IconMovement, IconPosition, MovementEntry } from '../../types/entries';
import type { DeclaredArea } from '../../types/system';
import type { WebglSprite } from '../sprite/webglSprite';
import type { createShipEWSprite } from '../sprite/ShipEWSprite';
import type { createShipSelectedSprite } from '../sprite/ShipSelectedSprite';
import type { createShipIniOrderSprite } from '../sprite/ShipIniOrderSprite';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/* The hull art's alpha and what measureBulk works out from it (see there). */
interface Hull {
    width: number;
    height: number;
    alpha: Uint8Array;
    bulk: Uint8Array;
    centreX: number;
    centreY: number;
    extentX: number;
    extentY: number;
    size: number;
    slenderness: number;
}

/* A lost section's arc in game bearings: { location, start, end }. */
interface SectionArc { location: number; start: number; end: number }

/* A bearing arc, ship-frame (shipManager.systems.getArcs / getMultipleArcs): start === end is the full circle. */
interface ArcBounds { start: number; end: number }

/* showCircularArc's trimmings (see there). */
interface CircularArcOptions {
    fillOpacity?: number;
    borderColour?: string;
    dashedBorder?: boolean;
    borderOpacity?: number;
    label?: { texture: ThreeObject; aspect: number }; // a getArcLabelTexture entry
}

/* A weapon's declared area as getDeclaredArea gives it; `arcs` is read but no class sets it today. */
type DeclaredAreaSpec = DeclaredArea & { arcs?: ArcBounds };

/* resolveDeclaredArea's answer: the spec with every default filled in, and the signature that says whether a drawn overlay is still right. */
interface ResolvedDeclaredArea {
    shape: string;
    hexes: number;
    arcs: ArcBounds;
    colour: string;
    opacity: number;
    borderOpacity: number;
    facing: number;
    signature: string;
}

type ShipEWSprite = InstanceType<ReturnType<typeof createShipEWSprite>>;
type ShipSelectedSprite = InstanceType<ReturnType<typeof createShipSelectedSprite>>;
type ShipIniOrderSprite = InstanceType<ReturnType<typeof createShipIniOrderSprite>>;

export interface ShipIcon {
    shipId: number;
    shipName: string;
    imagePath: string;
    ship: Ship;
    movements: IconMovement[]; // TYPE-ODDITY: null until consumeMovement runs
    preFireMovements: MovementEntry[];
    defaultPosition: IconDefaultPosition; // TYPE-ODDITY: null until consumeMovement sees a first movement entry
    mesh: ThreeObject;
    size: number;
    mine: boolean;
    ally: boolean;
    terrain: boolean;
    scene: ThreeObject;
    shipSprite: WebglSprite; // TYPE-ODDITY: null until create() runs, and on a flight for good (FlightIcon draws fighterSprites instead)
    shipEWSprite: ShipEWSprite;
    ShipSelectedSprite: ShipSelectedSprite;
    hasPriorSyncedAnimation?: boolean; // client-set by ReplayAnimationStrategy on a pod that detaches; read with `|| false`
    ShipSideSprite: ShipSelectedSprite;
    shipDirectionOfMovementSprite: WebglSprite; // TYPE-ODDITY: null on terrain other than a drifting field; read behind `!this.terrain` or a truthiness check
    shipDirectionOfProwSprite: WebglSprite; // TYPE-ODDITY: null on terrain; read behind `!this.terrain`
    facingArrowSprite: WebglSprite | null;
    weaponArcs: ThreeObject[];
    structureArcs: ThreeObject[];
    hidden: boolean;
    BDEWSprite: ThreeObject;
    MDEWSprite: ThreeObject;
    shipHexagonSpritesMap: Map<ShipSystem, ThreeObject>; // keyed by the system OBJECT (declaredAreas keys by id - see the constructor)
    iniOrderSprite: ShipIniOrderSprite | null;
    declaredAreas: Map<number, { mesh: ThreeObject; signature: string }>;
    NotMovedSprite: ShipSelectedSprite;
    chargeMarkSprite: WebglSprite | null;
    warLeaderMarkSprite: WebglSprite | null;
    warLeaderMarkColour: string | null;
    lostSectionsKey: string;
    selected: boolean;
    baseZ: number;
    edfFieldSprite?: ThreeObject;
    edfFieldKey?: string | null;

    consumeShipdata(ship: Ship): void;
    setPosition(position: Point): void;
    getPosition(): Point;
    setOpacity(opacity: number): void;
    hide(): void;
    show(): void;
    getFacing(facing?: unknown): number; // the argument is ignored
    setFacing(facing: number): void;
    setHeading(heading: number): void;
    getHeading(heading: number): void;
    setOverlayColorAlpha(alpha: number): void;
    getMovementsReplay(turn?: number): IconMovement[];
    setScale(width: number, height: number): void;
    consumeEW(ship: Ship): void;
    showEW(): void;
    hideEW(): void;
    showSideSprite(value: boolean): void;
    setHighlighted(value: boolean): void;
    setSelected(value: boolean, showMobileSprites?: boolean): void;
    setNotMoved(value: boolean): void;
    setIniOrderLabel(label: string | null): void;
    setIniOrderZoom(zoom: number): void;
    setChargeMarked(value: boolean): boolean;
    setWarLeaderMarked(colour: string | null): boolean;
    getSideSpriteArgs(ship: Ship): { type: string; teamColor: number[] | null };
    create(ship: Ship, scene: ThreeObject): void;
    consumeMovement(movements: MovementEntry[] | Record<string, MovementEntry> | null | undefined): void; // a PHP map when the server array has gaps
    movesEqual(move1: IconPosition, move2: IconPosition): boolean;
    getLastMovement(): IconMovement | IconDefaultPosition;
    /** TYPE-ODDITY: BallisticIconContainer passes a turn, which this ignores (it always gives the last movement). */
    getLastMovement(ignoredTurn: number | undefined): IconMovement | IconDefaultPosition;
    getFirstMovementOnTurn(turn: number, ignore?: unknown): IconMovement | IconDefaultPosition;
    getEndMovementOnTurn(turn: number): IconMovement | IconDefaultPosition;
    getLastMovementOnTurn(turn: number, ignore?: unknown): IconMovement | IconDefaultPosition;
    getMovementBefore(move: IconPosition): IconMovement | null; // TYPE-ODDITY: undefined before the first record
    getMovementAfter(move: IconPosition): IconMovement | null;
    showWeaponArc(ship: Ship, weapon: Any): null; // any system: a weapon, a thruster or a defensive system draw, others return early
    showRangeArc(maxHexes: number, hexDistance: number, arcsList: ArcBounds[], colour: string, fillOpacity?: number): void;
    showCircularArc(dis: number, arcs: ArcBounds, colour: string, options?: CircularArcOptions): ThreeObject;
    showInterceptArc(ship: Ship, weapon: Weapon): void;
    showThrusterIcon(ship: Ship, weapon: ShipSystem): void;
    showStraightArcs(weapon: Weapon, hexDistance: number, arcs: ArcBounds): void;
    hideWeaponArcs(): void;
    showStructureArc(ship: Ship, structure: ShipSystem | null): null; // null when the hover is not on a structure block
    hideStructureArcs(): void;
    setLostSections(locations: number[] | null | undefined): void;
    showBDEW(): null | undefined;
    hideBDEW(): void;
    showMDEW(): null | undefined;
    hideMDEW(): void;
    showTargetedHexagonInArc(shooter: Ship, shooterIcon: ShipIcon, system: ShipSystem, size: number, color?: ThreeObject, opacity?: number | null): void; // color: a CSS colour or a THREE.Color
    resolveDeclaredArea(system: ShipSystem, spec: DeclaredAreaSpec): ResolvedDeclaredArea | null;
    showDeclaredArea(system: ShipSystem, spec: DeclaredAreaSpec): void;
    removeDeclaredArea(system: ShipSystem): void;
    removeTargetedHexagonInArc(system: ShipSystem): void;
    removeHexagonArcs(): void;
    showEdfField(radius: number, color?: ThreeObject, opacity?: number | null): boolean; // color: a CSS colour or a THREE.Color
    updateEdfFieldZ(): void;
    removeEdfField(): boolean;
    positionAndFaceIcon(offset?: Point | null): void;
}

export interface ShipIconConstructor {
    new (ship: Ship, scene: ThreeObject): ShipIcon;
    prototype: ShipIcon;
    FACING_ARROW_SCALE: number;
    FACING_ARROW_OPACITY: number;
    INI_BADGE_SCALE: number;
    INI_BADGE_Z: number;
    CHARGE_MARK_SCALE: number;
    CHARGE_MARK_MIN_HEX: number;
    CHARGE_MARK_Z: number;
    WAR_LEADER_MARK_SCALE: number;
    WAR_LEADER_MARK_Z: number;
    SECTION_DAMAGE_DEPTH: number;
    SECTION_DAMAGE_MIN_DEPTH: number;
    SECTION_DAMAGE_MAX_THROUGH: number;
    SECTION_DAMAGE_RAGGED: number;
    SECTION_DAMAGE_FRAGMENT: number;
    SECTION_DAMAGE_SCORCH: number;
    SECTION_DAMAGE_SCORCH_WIDTH: number;
    SECTION_DAMAGE_FIRE: number;
    SECTION_DAMAGE_LONG_END: number;
    SECTION_DAMAGE_TWO_SECTION: number;
    isVortex(ship: Ship): boolean;
    getLostSections(ship: Ship, beforeTurn?: number): number[];
}

export function createShipIcon(): ShipIconConstructor {
    const THREE = window.THREE;

    const directionOfMovementTexture = new THREE.TextureLoader().load(window.AssetManager.getSmartImagePath('./img/directionOfMovement.png'));
    directionOfMovementTexture.colorSpace = THREE.SRGBColorSpace;
    directionOfMovementTexture.colorSpace = THREE.SRGBColorSpace;
    const directionOfProwTexture = new THREE.TextureLoader().load(window.AssetManager.getSmartImagePath('./img/directionOfProw.png'));
    directionOfProwTexture.colorSpace = THREE.SRGBColorSpace;
    directionOfProwTexture.colorSpace = THREE.SRGBColorSpace;
    const THRUSTER_TEXTURE = new THREE.TextureLoader().load(window.AssetManager.getSmartImagePath("./img/systemicons/thrusterICON1.png"));
    THRUSTER_TEXTURE.colorSpace = THREE.SRGBColorSpace;
    THRUSTER_TEXTURE.colorSpace = THREE.SRGBColorSpace;

    /* ⚠️ THE ENERGY DRAINING FIELD DISC HOLDS AN ABSOLUTE WORLD z, NOT A LOCAL ONE (user report,
       2026-09-04: the field was tinting the EW lines that crossed it).

       It is a CHILD of the ship's mesh - it has to be, so it follows the hull around the board -
       and that mesh climbs the z ladder as the icon is selected (baseZ + 100) or hovered
       (baseZ + 499). A local z would ride up with it and put a translucent purple wash over
       everything below. The EW lines are drawn straight into the scene at z -5
       (EWIconContainer's LineSprite), so the disc is pinned below that and above the hex grid
       at -500: updateEdfFieldZ() subtracts the parent's z every time the parent's z moves.

       ⭐ Generalises to any standing overlay that belongs to the BOARD rather than to the icon
       carrying it: parent it for position, but compensate the parent's z. */
    const EDF_FIELD_Z = -20;

    const ShipIcon = function ShipIcon(this: ShipIcon, ship: Ship, scene: ThreeObject) {

        this.shipId = ship.id;
        this.shipName = ship.name;
        this.imagePath = ship.imagePath;
        this.ship = ship;
        this.movements = null as unknown as IconMovement[]; // TYPE-ODDITY: null until consumeMovement runs
        this.preFireMovements = [];
        this.defaultPosition = null as unknown as IconDefaultPosition; // TYPE-ODDITY: null until a first movement entry
        this.mesh = null;
        this.size = ship.canvasSize;
        //this.mine = gamedata.isMyOrTeamOneShip(ship); //Old, singular variable.
        this.mine = window.gamedata.isMyShip(ship);
        this.ally = window.gamedata.isMyorMyTeamShip(ship);
        this.terrain = window.gamedata.isTerrain(ship.shipSizeClass, ship.userid);
        this.scene = scene;
        this.shipSprite = null as unknown as ShipIcon['shipSprite']; // TYPE-ODDITY: null until create() builds it
        this.shipEWSprite = null as unknown as ShipIcon['shipEWSprite']; // TYPE-ODDITY: null until create() builds it
        this.ShipSelectedSprite = null as unknown as ShipIcon['ShipSelectedSprite']; // TYPE-ODDITY: null until create() builds it
        this.ShipSideSprite = null as unknown as ShipIcon['ShipSideSprite']; // TYPE-ODDITY: null until create() builds it
        this.shipDirectionOfMovementSprite = null as unknown as ShipIcon['shipDirectionOfMovementSprite']; // TYPE-ODDITY: null until create() builds it
        this.shipDirectionOfProwSprite = null as unknown as ShipIcon['shipDirectionOfProwSprite']; // TYPE-ODDITY: null until create() builds it
        //Always-on facing arrow — see create(). Only units whose blueprint sets ship.facingArrow
        //have one (currently the jump vortex); it is null on everything else.
        this.facingArrowSprite = null;
        this.weaponArcs = [];
        this.structureArcs = []; //structure facing wedges (own array so they never fight the weapon arcs)
        this.hidden = false;
        this.BDEWSprite = null;
        this.MDEWSprite = null;
        this.shipHexagonSpritesMap = new Map();
        //The movement-group number drawn over an un-moved unit during the movement phase.
        //Null on terrain, which never carries one - see create().
        this.iniOrderSprite = null;
        //Declared-area overlays (see showDeclaredArea), keyed by SYSTEM ID rather than by the system
        //object: a gamedata poll rebuilds every ship and its systems, so an object key would go stale
        //each poll and leak the old mesh while a duplicate was drawn over it.
        this.declaredAreas = new Map();
        this.NotMovedSprite = null as unknown as ShipIcon['NotMovedSprite']; // TYPE-ODDITY: null until create() builds it
        //The crosshair on a unit an Expert Warrior's charge names (setChargeMarked) - built on first use, as most units never wear it.
        this.chargeMarkSprite = null;
        //...and on a unit an Expert War Leader named (setWarLeaderMarked, Stage 34), with the colour it wears
        this.warLeaderMarkSprite = null;
        this.warLeaderMarkColour = null;
        //What setLostSections last drew (locations + bearings), so an unchanged poll costs nothing.
        this.lostSectionsKey = '';

        this.selected = false;
        /* A JUMP VORTEX SITS A PLANE BELOW EVEN THE OTHER TERRAIN (user request 2026-08-23).
           -50 is enough separation to keep a ship readable over an asteroid field, but a vortex is
           200px of bright art that is routinely COPLANAR with the unit that opened it: a fixed
           gate's vortex forms in the GATE'S OWN HEX (JumpEngine::openVortexAtGate spawns it at
           $gate->getHexPos()), so at the shared terrain depth the two fight for the same pixels and
           the vortex wins on draw order, hiding the gate. Dropping it further puts it under
           everything - gate, ships, mines - which is also the honest reading: a vortex is a hole in
           space that things stand in front of.
           The gap is bigger than the +10 setHighlighted lifts terrain by, so hovering a vortex
           cannot float it back over the gate. */
        // (Inside its own initialiser the named function has only its call signature; the cast reaches the static.)
        this.baseZ = this.terrain ? ((ShipIcon as unknown as ShipIconConstructor).isVortex(ship) ? -150 : -50) : 0;

        this.create(ship, scene);
        this.consumeShipdata(ship);
    } as unknown as ShipIconConstructor;

    /* THE ALWAYS-ON FACING ARROW — the two knobs, meant to be retuned by eye. Only units whose
       blueprint sets `facingArrow` have one (currently the jump vortex, SpawnJumpPoint.php).
       SCALE is a multiple of the HEX HEIGHT, not of the unit's canvasSize, so the arrowhead lands
       on the hex side the unit faces regardless of how big its own art is — and so it matches the
       identical arrow drawn by UI.vortexFacing and by the "Jump Point Forming" ballistic marker.
       Keep all three in step: BallisticIconContainer.VORTEX_ARROW_SCALE / _OPACITY and
       UI.vortexFacing.MARKER_ARROW_SCALE / _OPACITY are the other two. */
    ShipIcon.FACING_ARROW_SCALE = 1.15;
    ShipIcon.FACING_ARROW_OPACITY = 0.85;

    /* The movement-group badge's size, as a multiple of the HEX HEIGHT rather than of the unit's
       own canvasSize - the same reasoning as the facing arrow above. Only ONE badge is drawn per
       stacked hex (MovementPhaseStrategy.refreshNotMovedMarkers), so it has to be equally legible
       standing over a 34px fighter flight and over a 330px Pirocia; sizing it off canvasSize would
       make it vanish on exactly the small units that are hardest to pick out. */
    ShipIcon.INI_BADGE_SCALE = 0.55;

    /* AND IT SITS ABOVE THE PILE, NOT JUST ABOVE ITS OWN HULL (user, 2026-09-02). The badge is a
       child of its icon's mesh, so the local z of 3 it used to be given only ever cleared the
       sprites of the unit CARRYING it - and in a stacked hex that is the wrong contest. Every ship
       of the initiative group that is moving right now is lifted a whole 100 units by setSelected
       (MovementPhaseStrategy.highlightUnmovedShips lifts them, and the player's own selected ship
       is lifted by the same call), so a mover standing in the hex of the un-moved unit the badge
       belongs to painted its hull straight over the number - and the hex a player most wants to
       read "and this pile goes at 5" off was the one hex that could not show it.

       120 clears that +100 plane and deliberately nothing else: a HOVERED unit still wins
       (baseZ + 499, which is a bring-to-front the player asked for), and weapon effects still draw
       over it (LaserEffect, 201). Safe to move a label this far forward because the board camera
       is ORTHOGRAPHIC (webglScene, near/far +/-1000) - z here buys draw order only, with no
       parallax shift and no change of size. */
    ShipIcon.INI_BADGE_Z = 120;

    /* THE CHARGE CROSSHAIR (OFFICERS_PLAN.md Stage 28; user request after play test 4509), laid over the unit an Expert Warrior's charge
       names while his ship is the selected one (PhaseStrategy.syncChargeMarker). It frames the hull - SCALE of the unit's canvasSize (the
       hull art is half of it; the ring is 72% of the sprite), but never less than MIN_HEX of a hex height, or a fighter flight's would
       vanish inside its own art.
       z 115: clear of the +100 a moving or selected unit in the same hex is lifted by, under the movement-group badge (120) it may share a
       hull with. It rides its own icon's lifts on purpose - a mark ON the unit, as that badge is. The colour is the Charge icon's
       (UI.shipMovement.chargeColour), and so is the knob for how see-through it is (UI.shipMovement.chargeTargetOpacity, user request). */
    ShipIcon.CHARGE_MARK_SCALE = 0.85;
    ShipIcon.CHARGE_MARK_MIN_HEX = 0.9;
    ShipIcon.CHARGE_MARK_Z = 115;
    ShipIcon.WAR_LEADER_MARK_SCALE = 1.0; //a ring a little wider than the charge's, so a unit charged AND named by a War Leader shows both
    ShipIcon.WAR_LEADER_MARK_Z = 116;
    const markTextures: Record<string, ThreeObject> = {}; //colour => texture, one for every icon, each built on first use

    function getChargeMarkTexture() {
        return getMarkTexture((window.UI && window.UI.shipMovement && window.UI.shipMovement.chargeColour) || "#e8432e");
    }

    //Stage 34: the crosshair in any colour - the Charge's, and an Expert War Leader's wrath and center of glory
    function getMarkTexture(colour: string) {
        if (markTextures[colour]) return markTextures[colour];
        let S = 256;
        let canvas = window.AbstractCanvas.create(S, S);
        let context = canvas.getContext("2d")!;
        let c = S / 2;
        let r = S * 0.36;
        let tick = S * 0.1;
        context.lineCap = "round";
        //a dark halo under the colour, so it reads over bright hull art and black space alike; the centre stays open over the hull
        ([["rgba(0, 0, 0, 0.6)", S * 0.065], [colour, S * 0.032]] as [string, number][]).forEach(function (pass) {
            context.strokeStyle = pass[0];
            context.lineWidth = pass[1];
            context.beginPath();
            context.arc(c, c, r, 0, Math.PI * 2);
            ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).forEach(function (d) {
                context.moveTo(c + d[0]! * (r - tick), c + d[1]! * (r - tick));
                context.lineTo(c + d[0]! * (r + tick), c + d[1]! * (r + tick));
            });
            context.stroke();
        });
        let tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        markTextures[colour] = tex;
        return tex;
    }

    /* Is this unit a jump vortex? Delegates to the ONE place that holds the class names
       (shipManager.movement) rather than repeating them here - the same discipline
       gamedata.isJumpGate follows. Guarded because this runs from the icon constructor:
       a missing shipManager should cost a vortex its z-plane, not throw.

       EITHER KIND (isAnyJumpVortex). The only thing this drives is the −150 z-plane, and an
       EXIT needs it more than an entrance does: arriving reinforcements deliberately stack in its
       hex, so the art has to sit behind them rather than over them
       (REINFORCEMENTS_PLAN.md §4 Stage 3). */
    ShipIcon.isVortex = function isVortex(ship: Ship) {
        return !!(window.shipManager && window.shipManager.movement && window.shipManager.movement.isAnyJumpVortex(ship));
    };

    ShipIcon.prototype.consumeShipdata = function (this: ShipIcon, ship: Ship) {
        this.ship = ship;
        this.consumeMovement(ship.movement);
        this.consumeEW(ship);
    };

    ShipIcon.prototype.setPosition = function (this: ShipIcon, position: Point) {
        this.mesh.position.x = position.x;
        this.mesh.position.y = position.y;
    };

    ShipIcon.prototype.getPosition = function (this: ShipIcon) {
        return { x: this.mesh.position.x, y: this.mesh.position.y };
    };

    ShipIcon.prototype.setOpacity = function (this: ShipIcon, opacity: number) {
        this.shipSprite.setOpacity(opacity);
    };

    ShipIcon.prototype.hide = function (this: ShipIcon) {
        if (this.hidden) {
            return;
        }

        this.scene.remove(this.mesh);
        this.hidden = true;
    };

    ShipIcon.prototype.show = function (this: ShipIcon) {
        if (!this.hidden) {
            return;
        }

        this.scene.add(this.mesh);
        this.hidden = false;
    };

    //shouldn't use provided heading as it's GET method
    ShipIcon.prototype.getFacing = function (this: ShipIcon, facing?: unknown) {
        let facingActual = this.shipSprite.mesh.rotation.z;
        if (!this.terrain) this.shipDirectionOfProwSprite.mesh.rotation.z = facingActual;
        return mathlib.radianToDegree(facingActual);
    };

    ShipIcon.prototype.setFacing = function (this: ShipIcon, facing: number) {

        let facingActual = mathlib.degreeToRadian(facing);
        if (!this.terrain) this.shipDirectionOfProwSprite.mesh.rotation.z = facingActual;  //No sprite for Terrain
        this.shipSprite.mesh.rotation.z = facingActual;//mathlib.degreeToRadian(facing);
        //The always-on facing arrow turns with the unit, terrain included (see create()).
        if (this.facingArrowSprite) this.facingArrowSprite.mesh.rotation.z = facingActual;

    };

    ShipIcon.prototype.setHeading = function (this: ShipIcon, heading: number) {
        if (this.shipDirectionOfMovementSprite) { //No sprite for Terrain - except drifting terrain (see create())
            this.shipDirectionOfMovementSprite.mesh.rotation.z = mathlib.degreeToRadian(heading);
        }
    };

    //this function is never used actually... and certainly shouldn't use provided heading as it's GET method
    ShipIcon.prototype.getHeading = function (this: ShipIcon, heading: number) {
        if (this.shipDirectionOfMovementSprite) this.shipDirectionOfMovementSprite.mesh.rotation.z = mathlib.degreeToRadian(heading);
    };

    ShipIcon.prototype.setOverlayColorAlpha = function (this: ShipIcon, alpha: number) {
        this.shipSprite.setOverlayColorAlpha(alpha);
    };
    //No longer called 
    /*
    ShipIcon.prototype.getMovements = function (turn) {
        return this.movements.filter(function (movement) {
            return turn === undefined || movement.turn === turn;
        }, this);
    };
    */

    //New function to fix pivot facing bug in Replay 
    ShipIcon.prototype.getMovementsReplay = function (this: ShipIcon, turn?: number) {
        if (turn === undefined) {
            return this.movements; // fallback: return everything
        }

        // movements from the requested turn
        let currentTurnMoves = this.movements.filter((m) => m.turn === turn);

        // find the last movement from the previous turn
        let prevTurnMoves = this.movements.filter((m) => m.turn === turn - 1);
        let lastPrevMove = prevTurnMoves.length > 0 ? prevTurnMoves[prevTurnMoves.length - 1] : null;

        // return combined
        if (lastPrevMove) {
            return [lastPrevMove, ...currentTurnMoves];
        }
        return currentTurnMoves;
    };


    /* Below zoom 0.5 the zoom handler shrinks the whole icon (ShipIconContainer.applyZoomToIcon) so
       ships don't balloon on screen when you zoom right in. Anything measured in GRID units rather
       than icon units has to sit that out, or it silently lies about how far it reaches: a weapon's
       10-hex arc drew as 4 hexes at full zoom-in, and the straight-arc hex highlights stopped lining
       up with the grid they are drawn on top of.

       Such children are flagged with a gridLockedOffset (their offset from the icon in game units)
       and get the icon's scale cancelled back out here. The offset is divided too: a child's local
       position is multiplied by the parent's scale just as its geometry is. Routed through setScale
       because that is the single funnel for the icon's scale, so the correction can never go stale
       while an overlay is on screen and the player zooms.

       Anything sized in ICON units stays out of this - the thruster icons and the direction arrows
       are part of the ship's iconography and are meant to shrink with it. */
    function normaliseGridLockedChildren(mesh: ThreeObject) {
        let scaleX = mesh.scale.x || 1;
        let scaleY = mesh.scale.y || 1;

        mesh.children.forEach(function (child: ThreeObject) {
            let offset = child.userData.gridLockedOffset;

            if (!offset) return;

            child.scale.set(1 / scaleX, 1 / scaleY, 1);
            child.position.x = offset.x / scaleX;
            child.position.y = offset.y / scaleY;
        });
    }

    /* Add an overlay whose size means something in hexes, so it holds that size however the icon is
       rescaled. offset is the overlay's position relative to the icon in game units - omit it for
       "centred on the icon", which is what every range overlay wants. */
    function addGridLockedOverlay(mesh: ThreeObject, overlay: ThreeObject, offset?: Point) {
        overlay.userData.gridLockedOffset = offset || { x: 0, y: 0 };
        mesh.add(overlay);
        normaliseGridLockedChildren(mesh);
    }

    ShipIcon.prototype.setScale = function (this: ShipIcon, width: number, height: number) {
        this.mesh.scale.set(width, height, 1);
        normaliseGridLockedChildren(this.mesh);
    };

    ShipIcon.prototype.consumeEW = function (this: ShipIcon, ship: Ship) {
        let dew = window.ew.getDefensiveEW(ship);
        //if (ship.flight) {
        if (ship.flight) {
            dew = window.shipManager.movement.getJinking(ship);
        }

        let ccew = window.ew.getCCEW(ship);

        this.shipEWSprite.update(dew, ccew);
    };

    ShipIcon.prototype.showEW = function (this: ShipIcon) {
        this.shipEWSprite.show();
    };

    ShipIcon.prototype.hideEW = function (this: ShipIcon) {
        if (this.shipEWSprite) {
            this.shipEWSprite.hide();
        }
    };

    ShipIcon.prototype.showSideSprite = function (this: ShipIcon, value: boolean) {
        if (value) {
            this.ShipSideSprite.show();
        } else {
            this.ShipSideSprite.hide();
        }
    };

    ShipIcon.prototype.setHighlighted = function (this: ShipIcon, value: boolean) {
        if (value) {
            this.mesh.position.z = this.baseZ + (this.terrain ? 10 : 499);
            if (!this.terrain) { //No sprite for Terrain
                this.shipDirectionOfProwSprite.show();
                this.shipDirectionOfMovementSprite.show();
            } else if (this.shipDirectionOfMovementSprite) { //a drifting field: only the heading its drift follows
                this.shipDirectionOfMovementSprite.show();
            }
        } else {
            if (this.selected) {
                this.mesh.position.z = this.baseZ + (this.terrain ? 5 : 100);
            } else {
                this.mesh.position.z = this.baseZ;
            }

            // On mobile, if selected, don't hide sprites
            if (window.matchMedia("(pointer: coarse)").matches && this.selected && !this.terrain) {
                this.shipDirectionOfProwSprite.show();
                this.shipDirectionOfMovementSprite.show();
            } else if (!this.terrain) { //No sprite for Terrain
                this.shipDirectionOfProwSprite.hide();
                this.shipDirectionOfMovementSprite.hide();
            } else if (this.shipDirectionOfMovementSprite) {
                this.shipDirectionOfMovementSprite.hide();
            }
        }
        this.updateEdfFieldZ(); //the icon's z just moved - hold the field disc where it was
        //this.selected = value; //Removed when I added code for mobile browsers to show direction sprites.        
    };

    ShipIcon.prototype.setSelected = function (this: ShipIcon, value: boolean, showMobileSprites?: boolean) {
        if (!this.terrain) { // Don't show selection circle for terrain.
            if (value) {
                this.ShipSelectedSprite.show();
                if (!this.selected) {
                    this.mesh.position.z = this.baseZ + (this.terrain ? 5 : 100);
                }
            } else {
                if (this.selected) {
                    this.mesh.position.z = this.baseZ;
                }
                this.ShipSelectedSprite.hide();
            }

            // Mobile/Tablet specific logic: Show direction sprites on selection since there is no hover
            if (window.matchMedia("(pointer: coarse)").matches) {
                if (value && showMobileSprites === true) {
                    this.shipDirectionOfProwSprite.show();
                    this.shipDirectionOfMovementSprite.show();
                } else {
                    this.shipDirectionOfProwSprite.hide();
                    this.shipDirectionOfMovementSprite.hide();
                }
            }
        }
        this.updateEdfFieldZ(); //the icon's z just moved - hold the field disc where it was
        this.selected = value;
    };

    ShipIcon.prototype.setNotMoved = function (this: ShipIcon, value: boolean) {
        if (!this.terrain) {
            if (value) {
                this.NotMovedSprite.show();
            } else {
                this.NotMovedSprite.hide();
            }
        }
        // NOTE: deliberately does NOT touch this.selected. "Not moved" is a
        // movement-phase status flag, not selection. Setting this.selected here
        // falsely marked every un-moved ship as selected, so on mobile
        // (pointer: coarse) the setHighlighted(false) path triggered by tapping
        // an empty hex would reveal all their facing/heading arrows at once.
    };

    /* Show the unit's movement-group number, or clear it with a falsy label. Driven ONLY from
       MovementPhaseStrategy, which owns the "one badge per stacked hex, lowest group wins, '+' if
       there are more" rule - an icon has no idea what else is standing in its hex.

       ⭐ THE PLAYER CAN TURN THE BADGE OFF (Settings dialog -> "Show Initiative Overlay"). The gate
       is HERE rather than in MovementPhaseStrategy's badge loop on purpose: this is the single
       door every path to the sprite goes through - FlightIcon inherits this method rather than
       carrying its own - so no caller can reach the sprite around the preference. Toggling it
       calls back into refreshNotMovedMarkers, which repaints through this same door.

       ⚠️ It suppresses the NUMBER ONLY. The neutral dotted ring over an unmoved unit is the
       NotMovedSprite and a separate marker (setNotMoved); the option does not touch it. */
    ShipIcon.prototype.setIniOrderLabel = function (this: ShipIcon, label: string | null) {
        if (this.iniOrderSprite) {
            let show = !window.gameOptions || window.gameOptions.get("showIniOverlay");
            this.iniOrderSprite.setLabel(show ? label : null);
        }
    };

    //The badge is the one thing on an icon that gets BIGGER as the board is zoomed out; the
    //reasoning lives in ShipIniOrderSprite.js. Fed from ShipIconContainer.applyZoomToIcon.
    ShipIcon.prototype.setIniOrderZoom = function (this: ShipIcon, zoom: number) {
        if (this.iniOrderSprite) {
            this.iniOrderSprite.setZoom(zoom);
        }
    };

    /* Put the charge crosshair on this unit, or take it off (ShipIcon.CHARGE_MARK_*). Driven ONLY from PhaseStrategy.syncChargeMarker,
       which knows the selected ship. Returns whether anything changed, so the caller knows to kick a render. */
    ShipIcon.prototype.setChargeMarked = function (this: ShipIcon, value: boolean) {
        if (!this.chargeMarkSprite) {
            if (!value) return false;
            let size = Math.max(window.HexagonMath.getHexHeight() * ShipIcon.CHARGE_MARK_MIN_HEX, this.size * ShipIcon.CHARGE_MARK_SCALE);
            this.chargeMarkSprite = new window.webglSprite(null, { width: size, height: size }, ShipIcon.CHARGE_MARK_Z).hide();
            this.chargeMarkSprite.uniforms.spriteTexture!.value = getChargeMarkTexture(); // webglSprite always sets spriteTexture (as ShipSelectedSprite reads it)
            this.mesh.add(this.chargeMarkSprite.mesh);
        }
        if (this.chargeMarkSprite.mesh.visible === Boolean(value)) return false;
        if (value) {
            //read each time it is put on, so a changed knob shows at the next mark
            let opacity = Number(window.UI && window.UI.shipMovement ? window.UI.shipMovement.chargeTargetOpacity : NaN);
            this.chargeMarkSprite.setOpacity(isFinite(opacity) ? opacity : 0.6);
            this.chargeMarkSprite.show();
        } else {
            this.chargeMarkSprite.hide();
        }
        return true;
    };

    /* Put an Expert War Leader's crosshair on this unit in `colour` (his wrath's red, his center of glory's green), or take it off (null) -
       OFFICERS_PLAN.md Stage 34. Driven ONLY from PhaseStrategy.syncWarLeaderMarkers. The Charge's crosshair's shape, a little wider and its
       own sprite, so a unit wearing both shows both. Returns whether anything changed, so the caller knows to kick a render. */
    ShipIcon.prototype.setWarLeaderMarked = function (this: ShipIcon, colour: string | null) {
        if (!this.warLeaderMarkSprite) {
            if (!colour) return false;
            let size = Math.max(window.HexagonMath.getHexHeight() * ShipIcon.CHARGE_MARK_MIN_HEX, this.size * ShipIcon.WAR_LEADER_MARK_SCALE);
            this.warLeaderMarkSprite = new window.webglSprite(null, { width: size, height: size }, ShipIcon.WAR_LEADER_MARK_Z).hide();
            this.mesh.add(this.warLeaderMarkSprite.mesh);
        }
        if ((this.warLeaderMarkColour || null) === (colour || null)) return false;
        this.warLeaderMarkColour = colour || null;
        if (colour) {
            this.warLeaderMarkSprite.uniforms.spriteTexture!.value = getMarkTexture(colour); // webglSprite always sets spriteTexture
            //read each time it is put on, so a changed knob shows at the next mark
            let opacity = Number(window.UI && window.UI.shipMovement ? window.UI.shipMovement.warLeaderTargetOpacity : NaN);
            this.warLeaderMarkSprite.setOpacity(isFinite(opacity) ? opacity : 0.65);
            this.warLeaderMarkSprite.show();
        } else {
            this.warLeaderMarkSprite.hide();
        }
        return true;
    };

    // Selection/side circle args, matching getShipOverlayColor. 2-team
    // participants get the friend/foe type; observers AND 3+-team participants
    // get a per-team key + colour so the filled side circle matches the
    // team-coloured ship overlay. Terrain is unaffected.
    ShipIcon.prototype.getSideSpriteArgs = function (this: ShipIcon, ship: Ship) {
        if (this.terrain) {
            return { type: 'terrain', teamColor: null };
        }

        if (!window.gamedata.isPlayerInGame() || window.gamedata.getDistinctTeamCount() !== 2) {
            return { type: 'team' + ship.team, teamColor: window.gamedata.getTeamColorRGB(ship.team) };
        }

        return {
            type: this.mine ? 'mine' : (this.ally ? 'ally' : 'enemy'),
            teamColor: null
        };
    };

    ShipIcon.prototype.create = function (this: ShipIcon, ship: Ship, scene: ThreeObject) {
        let imagePath = ship.imagePath;
        this.mesh = new THREE.Object3D();
        this.mesh.position.set(500, 0, this.baseZ);
        this.mesh.renderDepth = 10;

        // Defined a maximum width and height, some new ships like Thirdspace are MUCH larger and benefit from this - DK 25.3.24
        let maxWidth = 250;
        let maxHeight = 250;

        let spriteWidthDirection = Math.min(this.size / 1.5, maxWidth - 25);
        let spriteHeightDirection = Math.min(this.size / 1.5, maxHeight - 25);
        if (!this.terrain) { //No sprite for Terrain
            this.shipDirectionOfProwSprite = new window.webglSprite('./img/directionOfProw.png', { width: spriteWidthDirection, height: spriteHeightDirection }, -2);
            this.mesh.add(this.shipDirectionOfProwSprite.mesh);
            this.shipDirectionOfProwSprite.hide();

            this.shipDirectionOfMovementSprite = new window.webglSprite('./img/directionOfMovement.png', { width: spriteWidthDirection, height: spriteHeightDirection }, -2);
            this.mesh.add(this.shipDirectionOfMovementSprite.mesh);
            this.shipDirectionOfMovementSprite.hide();
        } else if (window.gamedata.isDriftingTerrain && window.gamedata.isDriftingTerrain(ship)) {
            /* A drifting asteroid or meteor swarm (TerrainDrift) gets back the heading arrow every ship has, shown on
               hover in the same way: its next drift goes straight along it or 60 degrees to either side. Never the prow
               arrow - a drift does not turn the field, so its facing says nothing. */
            this.shipDirectionOfMovementSprite = new window.webglSprite('./img/directionOfMovement.png', { width: spriteWidthDirection, height: spriteHeightDirection }, -2);
            this.mesh.add(this.shipDirectionOfMovementSprite.mesh);
            this.shipDirectionOfMovementSprite.hide();
        }
        /* THE ALWAYS-ON FACING ARROW. A blueprint that sets `facingArrow` (a path) gets that image
           laid over its icon, permanently — not hover-gated the way the prow/heading arrows above
           are, and NOT skipped for terrain, which is the whole point: the jump vortex is terrain
           and its facing is a rule, not decoration.

           Sized off the HEX rather than off canvasSize so it matches the identical arrow drawn by
           the Stage 2b facing control and by the "Jump Point Forming" ballistic marker — the same
           asset at the same size at all three points of a vortex's life. z 2 puts it just above the
           unit's own art (z 1) and well under the UI layers.

           Rotation is handled in setFacing alongside shipSprite, so it swings with the unit. */
        if (ship.facingArrow) {
            let arrowSize = window.HexagonMath.getHexHeight() * ShipIcon.FACING_ARROW_SCALE;
            this.facingArrowSprite = new window.webglSprite(ship.facingArrow, { width: arrowSize, height: arrowSize }, 2);
            this.facingArrowSprite.setOpacity(ShipIcon.FACING_ARROW_OPACITY);
            this.facingArrowSprite.mesh.visible = !cinematicReplay(); // not in the cinematic replay (replaySettings.showCinematicHidden)
            this.mesh.add(this.facingArrowSprite.mesh);
        }

        this.shipSprite = new window.webglSprite(imagePath, { width: this.size / 2, height: this.size / 2 }, 1);

        this.shipSprite.setOverlayColor(
            window.gamedata.getShipOverlayColor(ship, this.mine, this.ally, this.terrain)
        );

        //if (ship.imageFlipped) { //Old variable used to manually flip iamges in older version of THREE.js - DK
        //    this.shipSprite.mesh.scale.y = -1;
        //}

        this.mesh.add(this.shipSprite.mesh);

        //29.03.2022: people called for more visible circles - change from the same as ship image to half again as large (original: this.size / 2, new: this.size*0.75 ); unit icon and arrows size left as previously
        let spriteWidth = Math.min(this.size * 0.75, maxWidth);
        let spriteHeight = Math.min(this.size * 0.75, maxHeight);

        this.shipEWSprite = new window.ShipEWSprite({ width: spriteWidth, height: spriteHeight }, -2);
        this.mesh.add(this.shipEWSprite.mesh);
        this.shipEWSprite.hide();

        let sideArgs = this.getSideSpriteArgs(ship);

        //teamColor goes to BOTH sprites: the selection ring is shown for every ship
        //active in the current simultaneous-movement bracket, not just a ship the
        //viewer can select, so it needs the per-team colour as much as the side
        //circle does. Passing null here left 'teamN' unmatched in chooseTexture and
        //collapsed every ring to the neutral orange one.
        this.ShipSelectedSprite = new window.ShipSelectedSprite(
            { width: spriteWidth, height: spriteHeight },
            -2,
            sideArgs.type,
            true,
            sideArgs.teamColor
        ).hide();
        this.mesh.add(this.ShipSelectedSprite.mesh);

        this.ShipSideSprite = new window.ShipSelectedSprite(
            { width: spriteWidth, height: spriteHeight },
            -2,
            sideArgs.type,
            false,
            sideArgs.teamColor
        ).hide();
        this.mesh.add(this.ShipSideSprite.mesh);

        this.NotMovedSprite = new window.ShipSelectedSprite({ width: spriteWidth, height: spriteHeight }, -2, 'neutral', false).hide();
        this.mesh.add(this.NotMovedSprite.mesh);

        /* The movement-group number that accompanies that dotted ring - see ShipIniOrderSprite.js.
           z 3 puts it above the hull art (1) and above the always-on facing arrow (2), which is the
           point: it is a label ON the unit. Terrain never gets one, exactly like the ring, so
           asteroid fields don't each carry an unused mesh. */
        if (!this.terrain) {
            let badgeSize = window.HexagonMath.getHexHeight() * ShipIcon.INI_BADGE_SCALE;
            this.iniOrderSprite = new window.ShipIniOrderSprite({ width: badgeSize, height: badgeSize }, ShipIcon.INI_BADGE_Z);
            this.mesh.add(this.iniOrderSprite.mesh);
        }

        scene.add(this.mesh);
    };


    ShipIcon.prototype.consumeMovement = function (this: ShipIcon, movements: MovementEntry[] | Record<string, MovementEntry> | null | undefined) {

        let movesByHexAndTurn: IconMovement[] = [];

        /* Defensive normalisation. PHP's json_encode emits a JSON OBJECT rather than an
           array whenever the server-side movement array has gaps in its integer keys -
           i.e. any unset() that wasn't followed by array_values() (TacGamedata's hide*
           helpers strip an enemy's in-progress moves while keeping start/deploy markers
           and the Gravitic Augmenter's transient forced jink, which sits LAST). An object
           has no .filter, so a single affected ship used to throw out of createIcon and
           abort setShips' whole loop - the board came up empty. Object.values() walks
           integer-like keys in ascending order, so the move order is preserved and a
           server slip degrades to a correctly ordered array instead of a dead board.
           Both branches warn: this should never happen, and we want it in the console. */
        if (movements && !Array.isArray(movements) && typeof movements === 'object') {
            console.warn('ShipIcon.consumeMovement: ship ' + this.shipId +
                ' received movement as an object (gappy server array?); coercing.', movements);

            let normalised = Object.values(movements);
            // Also repair the shared gamedata ship, otherwise every array-only consumer
            // (shipManager.movement's .length/.splice, ajaxInterface.construcGamedata,
            // the attached-pod mirroring in PhaseStrategy) still trips over the object.
            if (this.ship && this.ship.movement === (movements as unknown)) { // the ship holds the same map: Ship types movement as an array
                this.ship.movement = normalised;
            }
            movements = normalised;
        }

        if (!Array.isArray(movements)) {
            if (movements !== undefined && movements !== null) {
                console.warn('ShipIcon.consumeMovement: ship ' + this.shipId +
                    ' received unusable movement; treating as empty.', movements);
            }
            movements = [];
        }

        if (movements.length > 0 && movements[0]) {
            this.defaultPosition = {
                turn: movements[0].turn,
                facing: movements[0].facing,
                heading: movements[0].heading,
                position: new window.hexagon.Offset(movements[0].position),
                offset: { x: movements[0].xOffset || 0, y: movements[0].yOffset || 0 }
            };
        }

        let lastMovement: MovementEntry | null = null;

        /*movements.filter(function (movement) { //This seemed to cause issues when I added Deployment Zones outside Turn 1 - DK
            return movement.type !== 'start';
        }).filter(function (movement) {
            return movement.commit;
        }).forEach(function (movement) { */

        //Replacement code below
        movements.filter(function (movement: MovementEntry) {
            return movement.type !== 'start';
        })
            // During replay, exclude preFire moves from the main movement path – they will
            // be animated separately in ReplayAnimationStrategy, after the relevant weapon hits.
            // A Gravity Well's pull ('gravity', GRAVITY_WELL_PLAN.md) is animated the same way, after its log line.
            .filter(function (movement: MovementEntry) {
                return !(window.gamedata.replay && (movement.type === 'prefire' || movement.type === 'gravity') && movement.turn === window.gamedata.turn);
            })
            .filter(function (movement: MovementEntry) {
                return movement.commit;
            }).forEach(function (movement: MovementEntry) {

                if (lastMovement && movement.turn !== lastMovement.turn) {

                    if (movement.type === "move" || movement.type === "slipleft" || movement.type === "slipright") {
                        addMovementToRegistry(movesByHexAndTurn, {
                            turn: movement.turn,
                            facing: movement.facing,
                            heading: movement.heading,
                            position: new window.hexagon.Offset(lastMovement.position),
                            oldFacings: [],
                            oldHeadings: []
                        });
                    }
                }

                addMovementToRegistry(movesByHexAndTurn, movement);

                lastMovement = movement;
            });

        this.preFireMovements = []; //reset
        movements.filter(function (m: MovementEntry) { return m.type === 'prefire' || m.type === 'gravity'; })
            .forEach(function (this: ShipIcon, m: MovementEntry) {
                if (!this.preFireMovements.some((existing) => existing.id === m.id)) {
                    if (m.turn == window.gamedata.turn) this.preFireMovements.push(m);
                }
            }, this);


        this.movements = movesByHexAndTurn;
    };

    function addMovementToRegistry(movesByHexAndTurn: IconMovement[], movement: MovementEntry | IconMovement) {

        let getPreviousMatchingMove = function (moves: IconMovement[], move: MovementEntry | IconMovement) {
            let previousMove = moves[moves.length - 1];
            if (!previousMove) {
                return null;
            }

            if (previousMove.turn === move.turn && previousMove.position.q === move.position.q && previousMove.position.r === move.position.r) {
                return previousMove;
            }
            return null;
        }

        let previousMove = getPreviousMatchingMove(movesByHexAndTurn, movement);


        if (previousMove) {
            let saved = previousMove

            if (saved.facing !== movement.facing) {
                saved.oldFacings.push(saved.facing);
            }

            saved.facing = movement.facing;

            if (saved.heading !== movement.heading) {
                saved.oldHeadings.push(saved.heading);
            }

            saved.heading = movement.heading;
            saved.type = movement.type;
            saved.value = movement.value;

            saved.position = new window.hexagon.Offset(movement.position);
        } else if (!window.gamedata.replay) {
            movesByHexAndTurn.push({
                //id: movement.id,
                //type: movement.type,
                turn: movement.turn,
                facing: movement.facing,
                heading: movement.heading,
                position: new window.hexagon.Offset(movement.position),
                oldFacings: [],
                oldHeadings: []
            });
        } else {
            movesByHexAndTurn.push({
                //id: movement.id,
                type: movement.type, //use type for Replays, is really helpful for animations
                value: movement.value, //host ship ID for attached/detach orders
                turn: movement.turn,
                facing: movement.facing,
                heading: movement.heading,
                position: new window.hexagon.Offset(movement.position),
                oldFacings: [],
                oldHeadings: []
            });
        }
    }

    ShipIcon.prototype.movesEqual = function (this: ShipIcon, move1: IconPosition, move2: IconPosition) {
        return move1.turn === move2.turn && move1.position.equals(move2.position); // &&
        //move1.facing === move2.facing &&
        //move1.heading === move2.heading &&
        //move1.offset.x === move2.offset.x &&
        //move1.offset.y === move2.offset.y;
    };

    ShipIcon.prototype.getLastMovement = function (this: ShipIcon) {
        if (this.movements.length === 0) {
            return this.defaultPosition;
        }

        return lastOf(this.movements);
    };

    ShipIcon.prototype.getFirstMovementOnTurn = function (this: ShipIcon, turn: number, ignore?: unknown) {
        let movement = this.movements.filter(function (move) {
            return move.turn === turn;
        }).shift();

        if (!movement) {
            return this.getLastMovement();
        }

        return movement;
    };

    ShipIcon.prototype.getEndMovementOnTurn = function (this: ShipIcon, turn: number) {
        // Filter movements on the given turn that are of type 'end'
        let movementsOnTurn = this.movements.filter(function (move) {
            return move.turn === turn && move.type === 'end';
        });

        // Get the last one
        let lastMovement = movementsOnTurn.pop();

        // If none found, fallback to the last movement overall
        if (!lastMovement) {
            return this.getLastMovement();
        }

        return lastMovement;
    };

    ShipIcon.prototype.getLastMovementOnTurn = function (this: ShipIcon, turn: number, ignore?: unknown) {
        let movement = this.movements.filter(function (move) {
            return move.turn === turn;
        }).pop(); // Use pop() to get the last element in the filtered array

        if (!movement) {
            return this.getLastMovement(); // Fallback to the last movement overall
        }

        return movement;
    };

    ShipIcon.prototype.getMovementBefore = function (this: ShipIcon, move: IconPosition) {
        // `i` is a for...in key, a STRING: `i - 1` coerces it to a number, as in the legacy code.
        for (let i in this.movements) {
            if (this.movements[i] === move) {
                return itemAt(this.movements, Number(i) - 1); // Number(i) - 1 is what legacy's `i - 1` coerced to
            }
        }

        return null;
    };

    // ts-client-fixes: legacy added 1 to the for...in key, a STRING ("2" + 1 = "21"), so the next move was never found.
    ShipIcon.prototype.getMovementAfter = function (this: ShipIcon, move: IconPosition) {
        for (let i in this.movements) {
            if (this.movements[i] === move) {
                if (itemAt(this.movements, Number(i) + 1)) {
                    return itemAt(this.movements, Number(i) + 1);
                }
                return null;
            }
        }

        return null;
    };


    /* Overlap of two circular arcs, or null if they don't overlap. Used to combine a jammed turret's
       restricted arc (ReducedArcs critical) with its firing-link wedge - a weapon under both may only
       bear where the two agree.

       Assumes the two arcs together span less than 360 degrees, which is what makes the result a
       single contiguous piece: two arcs can only overlap at BOTH ends (two separate pieces) when
       their lengths sum past a full circle. Every mount this is used for is far below that (a 60
       degree jam arc plus a 120 degree spread wedge), so the single-piece result is exact. */
    function intersectArcs(a: ArcBounds, b: ArcBounds) {
        let start = mathlib.isInArc(b.start, a.start, a.end) ? b.start
                  : (mathlib.isInArc(a.start, b.start, b.end) ? a.start : null);
        let end = mathlib.isInArc(b.end, a.start, a.end) ? b.end
                : (mathlib.isInArc(a.end, b.start, b.end) ? a.end : null);

        if (start === null || end === null) return null;
        return { start: start, end: end };
    }

    ShipIcon.prototype.showWeaponArc = function (this: ShipIcon, ship: Ship, weapon: Any) { // a weapon, a thruster or a defensive system (others return early); passed on to Weapon helpers
        /* ⭐ WALKERS OF SIGMA-957 - THE EW DETECTOR IS NOT A WEAPON AND STILL HAS A REACH, and it
           is answered FIRST, ahead of the weapon gate below (which would return null on it) and
           ahead of showInterceptArc (which has nothing to say about a support system).

           An omnidirectional disc, because the detection is: the class declares 0..360 precisely so
           addSystem's section-arc trap cannot stamp a facing on it. Everything else - the hex
           mapping, the grid lock, the sweep on mouse-out - is the ordinary weapon-arc machinery,
           which is what "like weapons do" asked for: showRangeArc pushes into this.weaponArcs, so
           PhaseStrategy.refreshSystemArcs raises and drops it exactly as it does a gun's.

           No info-bleed question to answer: the range is already printed on the system's own
           datasheet (EWDetector::setSystemDataWindow writes data["Range"]) and the ship's hex is on
           the board, so the disc restates two things the viewer can already see - the same footing
           showBDEW has drawn an enemy's blanket on for years. */
        let detectorReach = getEwDetectorReach(weapon);
        if (detectorReach > 0) {
            this.showRangeArc(detectorReach, window.coordinateConverter.getHexDistance(),
                              [{ start: 0, end: 360 }],
                              EW_DETECTOR_ARC_COLOUR, EW_DETECTOR_ARC_FILL_OPACITY);
            return null;
        }

        /* KIRISHIAC_ORBITAL_REFITS_PLAN.md §8.7 - AN ELINT SENSOR MODULE'S ARC (user request 2026-10-08).
           Not a weapon, but its arc decides what its points can reach (§8.3), so it is drawn the way a
           weapon's is: the hex-edged range arc, out to the 30 hexes DIST, SOEW and Jamming reach, in the
           ELINT teal of the ship window's EW panel. getArcs mirrors it when the ship is rolled. */
        if (weapon.name === 'KirishiacElintModule') {
            this.showRangeArc(ELINT_ARC_HEXES, window.coordinateConverter.getHexDistance(),
                              [window.shipManager.systems.getArcs(ship, weapon)], ELINT_ARC_COLOUR, ELINT_ARC_FILL_OPACITY);
            return null;
        }

        if (!(weapon instanceof window.Weapon) && !(weapon instanceof window.Thruster) && !(weapon.defensiveSystem)) return null; // Only show arcs for weapons
        if(weapon.stowed && weapon.stowedArcStart == null) return null; //stowed weapon with no stowed arc (Kirishiac Orbital docked) - non-operational, no arc to show. A stowed arc set (Heavy Orbital) keeps the weapon live: draw its current (reduced) arc.

        let hexDistance = window.coordinateConverter.getHexDistance();

        //Drawn BEFORE the firing-arc branches, because one of them can bail out early: a linked-fire
        //wedge that doesn't overlap a jammed turret's arc means nothing can be FIRED at, but the
        //weapon can still intercept, so its intercept wedge must survive that return.
        this.showInterceptArc(ship, weapon);

        if (weapon instanceof window.Thruster) {

            this.showThrusterIcon(ship, weapon); //Creates small thruster icon on relevant side of ship on hover over system.

        } else if (weapon.defensiveSystem) {
            //Shields are BEARING-based, not ranged: the wedge only says which way the shield faces,
            //and there is no reach in hexes to map onto the grid (a Shield is a ShipSystem, so it has
            //neither range nor rangePenalty). It keeps the smooth wedge it always had, at the same
            //one-hex radius the old NaN fallback gave it - which now also reads as a deliberate
            //distinction on screen: hex-edged means "these hexes are in reach", smooth means "this
            //way is covered, at any range".
            this.showCircularArc(SHIELD_ARC_RADIUS, window.shipManager.systems.getArcs(ship, weapon), SHIELD_ARC_COLOUR,
                {
                    fillOpacity: SHIELD_ARC_COLOUR_OPACITY,
                    borderColour: SHIELD_ARC_BORDER_COLOUR,
                    borderOpacity: SHIELD_ARC_BORDER_OPACITY
                });

        } else if (weapon.shootsStraight) { //Some weapons can only fire in straight lines e.g. Transverse Drive.  Show rectangular arcs along hex lines instead.
            let arcs = window.shipManager.systems.getArcs(ship, weapon);
            this.showStraightArcs(weapon, hexDistance, arcs);

        } else if (weapon.splitArcs) { //Some weapons might have two separate arcs, like Shadow Battlecruiser.
            //One overlay for BOTH arcs rather than one per arc: the arcs are separate regions of the
            //same set of reachable hexes, and drawing them as one keeps any hexes they share from
            //being filled - and so alpha-blended - twice.
            this.showRangeArc(getWeaponReachInHexes(weapon), hexDistance, window.shipManager.systems.getMultipleArcs(ship, weapon), "rgb(20,80,128)");

        } else { //Normal weapons with circular weapon arcs
            let arcs: ArcBounds | null = window.shipManager.systems.getArcs(ship, weapon);
            /* JUMP_POINTS_PLAN.md Stage 6 - THE JUMP ENGINE'S REACH IS YELLOW, not the cobalt every
               gun uses (user request 2026-08-22). It is not a firing arc: it is where this ship can
               project a jump point, and it reads in the same --fv-warn yellow as everything else in
               that feature - the Stage 2b facing control, the "Jump Point Forming" hex marker, and
               the vortex unit's own zoomed-out overlay. A player who has seen one has seen them all.
               Opacity comes down with it for the same reason REDUCED_ARC_COLOUR's does: yellow over
               the dark map reads a good deal hotter than cobalt at the same alpha. */
            let isVortexReach = weapon.name === 'jumpEngine';
            let arcColour = isVortexReach ? VORTEX_ARC_COLOUR : "rgb(20,80,128)";
            let arcFillOpacity = isVortexReach ? VORTEX_ARC_FILL_OPACITY : ARC_FILL_OPACITY;

            //Firing-link reduced arc (e.g. Vree turret): if this weapon shares an angular-spread
            //group and any member has declared fire this turn (a sibling, OR this weapon itself once
            //its own order is locked), it can now only bear within linkedFiringSpread degrees of that
            //target. Draw that reduced wedge in a distinct amber colour so the restriction is visible
            //on hover. The wedge is centred on the target's bearing and expressed in the same
            //ship-frame as getArcs(), so it drops straight into the same arc test as any other arc.
            //
            //A weapon can be under BOTH restrictions at once: a turret that has JAMMED (ReducedArcs
            //critical - the server sends the reduced startArc/endArc) is no longer a full circle, and
            //the link wedge still applies on top. Then only the OVERLAP can actually be fired into, so
            //that is what gets drawn - and an empty overlap means the weapon cannot bear at all this
            //turn, so no arc is shown. (For the Vree numbers the jam arc is 60 degrees and the spread
            //is 60, so the overlap is always the whole jam arc; the intersection matters for any
            //future mount whose restricted arc is wider than its spread.)
            let baseArcLength = arcs.start === arcs.end ? 360 : mathlib.getArcLength(arcs.start, arcs.end);
            if (weapon.linkedFiringSpread != null) {
                //A bearing, not a ship - the committed order may be on a HEX (Shredder mode 1).
                let centreBearing = window.weaponManager.getLinkedGroupDeclaredBearing(ship, weapon);
                if (centreBearing !== null) {
                    let spread = weapon.linkedFiringSpread;
                    //Rounded facing - see showTargetedHexagonInArc: getFacing() round-trips through
                    //radians, and dust on an arc BOUND silently drops the hexes sitting exactly on it.
                    let centreRel = mathlib.addToDirection(centreBearing, -Math.round(this.getFacing()));
                    let wedge = { start: mathlib.addToDirection(centreRel, -spread), end: mathlib.addToDirection(centreRel, spread) };
                    arcs = baseArcLength >= 360 ? wedge : intersectArcs(arcs, wedge);
                    if (!arcs) return null; //restricted arc and link wedge don't overlap - nothing can be fired at
                    arcColour = REDUCED_ARC_COLOUR; //amber: reduced (linked) arc
                    arcFillOpacity = REDUCED_ARC_FILL_OPACITY;
                }
            }

            this.showRangeArc(getWeaponReachInHexes(weapon), hexDistance, [arcs], arcColour, arcFillOpacity);
        }

        return null;
    };

    /* A weapon's reach in whole hexes. A range penalty caps the useful reach at the point the penalty
       would reach 50, and weapon.range caps it again when it is set. Systems that land in the arc code
       without being weapons at all (shields) have neither, and fall back to a single hex as they always
       did. 0 means "no reach at all" - e.g. a Warp Jump whose nacelle damage has taken its range to
       0 - and the callers draw nothing for it. */
    function getWeaponReachInHexes(weapon: Weapon) {
        /* ⭐ A WEAPON WHOSE REACH IS NOT ITS RANGE. `range` 0 means "no range limit" and
           `rangePenalty` 0 means "no penalty", and a weapon carrying BOTH works out to a reach of
           zero here - so nothing was drawn at all. The Sensor Charge Transceiver is exactly that:
           its reach is the charge's own hex budget, which has nothing to do with how far a target
           sits from the ship, so it publishes that budget as arcDisplayRange for this one purpose
           (user report 2026-09-06: "not showing any arcs on normal hover like it should"). */
        if (weapon.arcDisplayRange > 0) return Math.floor(weapon.arcDisplayRange);

        let maxHexes = weapon.rangePenalty === 0 ? weapon.range : Math.floor(50 / weapon.rangePenalty);

        if (weapon.range > 0 && maxHexes > weapon.range) maxHexes = weapon.range;

        maxHexes = Math.floor(maxHexes);
        if (isNaN(maxHexes) || !isFinite(maxHexes)) maxHexes = 1;

        return maxHexes < 1 ? 0 : maxHexes;
    }

    /* How far a weapon arc is drawn, at most. Reach is very often nominal rather than real: a
       weapon with no declared range and a -1/2 hex penalty works out at 50 hexes, one at -1/4 at 200,
       and the TestLaser in customs.php at -0.1/hex comes to 500. Those are "no practical range limit"
       dressed up as a number, and drawing them literally means sweeping a quarter of a million grid
       positions for an arc whose far side is several screens off the map.

       60 hexes is past any engagement that happens on an FV map, so a weapon that nominally reaches
       further simply has its arc drawn to here. The point of the cap is not just cost: it is what
       lets EVERY ranged weapon be hex-mapped, so there is no second, smooth-edged look to jar
       against. The smooth wedge is reserved for the BEARING-based overlays - shields, the intercept
       envelope, the structure sections - where it says something different on purpose. */
    const MAX_ARC_HEXES = 60;

    /* ---- Hex-edged range-arc strengths. THESE ARE THE KNOBS ---------------------------------
       The colour itself is opaque (THREE.Color has no alpha - see the note further down), so how
       strong an arc looks on the map is these opacities, not the rgb(). 0 = invisible fill,
       1 = solid; raise for a stronger arc, lower for a fainter one.

       The reduced (linked / jammed) arc is filled fainter than the normal one on purpose: amber
       over the dark map reads a good deal hotter than cobalt does at the same alpha, so matching
       the numbers would NOT match the apparent brightness. Its outline stays at the shared border
       opacity, which is what keeps the restricted wedge crisply readable while its fill is quiet. */
    const ARC_FILL_OPACITY = 0.35;                     //normal (cobalt) firing arc
    const ARC_BORDER_OPACITY = 0.9;                   //outline of every hex-edged arc, in the arc's own colour
    const REDUCED_ARC_COLOUR = "rgb(170,95,25)";      //amber: this weapon's arc is restricted this turn
    const REDUCED_ARC_FILL_OPACITY = 0.25;             //fainter than ARC_FILL_OPACITY - see above
    /* --fv-warn (#e1b000), the jump-point yellow. Written as an rgb() literal like every other arc
       colour here rather than read from the CSS token, because these are consumed by THREE.Color
       inside a WebGL scene that has no computed style to read. Keep it in step with
       BallisticIconContainer's 'Jump Point Forming' text colour and UI.vortexFacing's arrow. */
    const VORTEX_ARC_COLOUR = "rgb(225,176,0)";
    const VORTEX_ARC_FILL_OPACITY = 0.22;              //see REDUCED_ARC_FILL_OPACITY - yellow runs hot

    /* ⭐ WALKERS OF SIGMA-957 - THE EW DETECTOR'S REACH (user request 2026-09-10: "make EWDetector
       display its 20 hex arc like weapons do, so when the player hovers over it they can see area
       of effect"). #e0d39a is the same soft gold the ship window's EW panel gives the "Saved EW"
       row (reactJs/shipWindow/ShipWindowEw.js EW_LABEL_COLORS) - a player who has seen the number
       recognises the area it comes from. Filled quietly for the same reason the vortex yellow is:
       it is a 20-hex disc, so a normal firing-arc fill would wash out everything under it. */
    const EW_DETECTOR_ARC_COLOUR = "rgb(224,211,154)";
    const EW_DETECTOR_ARC_FILL_OPACITY = 0.15;         //a 1,261-hex disc - see VORTEX_ARC_FILL_OPACITY

    /* Kirishiac ELINT Sensor Module (KIRISHIAC_ORBITAL_REFITS_PLAN.md §8.7). #9ad4cf is the ELINT row of the
       ship window's EW panel; filled as quietly as the EW Detector's disc, for the same reason - a 30-hex
       half-disc is some 1,400 hexes, and a firing-arc fill would wash out the map under it. */
    const ELINT_ARC_COLOUR = "rgb(154,212,207)";
    const ELINT_ARC_FILL_OPACITY = 0.15;
    const ELINT_ARC_HEXES = 30;                        //DIST, SOEW and Jamming reach (shipTooltipInitialOrdersMenu isInElintDistance(30))

    /* This system's detection reach in hexes, or 0 if it is not a detector (or is dead/unpowered).
       ⚠️ SAME READ AS ew.collectEwDetectors, INCLUDING THE FALLBACK: `effectiveRange` is the
       server's answer after destruction and power-down and is what the in-game payload carries;
       `range` is the blueprint value the lobby has instead. A destroyed or offlined detector
       publishes effectiveRange 0, so it draws nothing - which is the honest answer, since it is
       granting nobody an allowance either. */
    function getEwDetectorReach(system: Weapon) {
        if (!system || system.name !== 'EWDetector') return 0;

        let published = parseInt(system.effectiveRange, 10);
        let reach = isNaN(published) ? (parseInt(system.range, 10) || 0) : published;

        return reach > 0 ? reach : 0;
    }

    /* A ranged weapon's arc, as the grid hexes it covers. arcsList is one or more ship-frame arcs -
       a split-arc mount hands both over at once, so its two regions share a single overlay and any
       hex they have in common is filled once rather than blended twice.

       Built in the icon's LOCAL space, where a ship-frame bearing b sits at math angle -b, so the
       arcs go in exactly as getArcs() gives them and the finished mesh is simply turned to the ship's
       facing (a pointy-top hex maps onto itself under any 60 degree turn, and facings are always
       multiples of 60). No facing arithmetic on the arc bounds, and so no chance of float dust on
       one - the trap that cost showTargetedHexagonInArc a whole wedge edge. */
    ShipIcon.prototype.showRangeArc = function (this: ShipIcon, maxHexes: number, hexDistance: number, arcsList: ArcBounds[], colour: string, fillOpacity?: number) {
        if (!maxHexes || !arcsList.length) return; //no reach, or nothing to bear with

        let loops = buildHexRegion(Math.min(maxHexes, MAX_ARC_HEXES), hexDistance, function (x, y) {
            /* The ship's own hex is not a member in its own right: the centreSectors argument below
               splits it into its six corner-to-corner triangles, each filled exactly when the range-1
               hex it faces is. So the wedge runs unbroken from the ship's centre out to its far edge,
               and where the arc turns you get a clean radial line from the centre to the hex corner
               between the two directions - leaving the part of its own hex the weapon does not bear
               on visibly empty. A 0-360 mount has no such turn and fills the hex outright.

               It used to be left wholly empty, on the grounds that a fill identical for every system
               hovered told the player nothing while sitting right on top of the stacked icons. That
               holds for a FLAT fill; a sectored one is the opposite, and is in fact the only place
               the arc's real bounds are drawn as lines rather than approximated by a hex staircase.

               None of this is a claim about what may be SHOT AT at range 0. By the rules a target
               sharing your hex is in arc for every weapon on the ship - its bearing is genuinely
               undefined, the game falls back to the previous turn's positions to get an arc out of it
               (mathlib.getCompassHeadingOfShip) and ballistics ignore arc at range 0 outright. The
               declared-area overlay, which IS such a claim, keeps its whole centre hex - see
               DECLARED_AREA_SHAPES. */
            let bearing = bearingFromOrigin(x, y);

            for (const arc of arcsList) {
                if (mathlib.isInArc(bearing, arc.start, arc.end)) return true;
            }

            return false;
        }, true);

        if (!loops.length) return;

        //Border in the arc's own colour, the way the structure wedge outlines itself, so the amber
        //linked-fire arc stays amber. Fill strength is the caller's when it gives one - the amber
        //arc is filled fainter than the cobalt one (see REDUCED_ARC_FILL_OPACITY).
        let arcColour = new THREE.Color(colour);
        let hexes = buildRegionOverlay(loops, arcColour, fillOpacity === undefined ? ARC_FILL_OPACITY : fillOpacity, arcColour, ARC_BORDER_OPACITY);

        hexes.rotation.z = mathlib.degreeToRadian(this.getFacing());

        addGridLockedOverlay(this.mesh, hexes, getHexAnchor(this).offset);
        this.weaponArcs.push(hexes);
    };

    /* ---- The bearing-based wedges: shields, and the intercept envelope ----------------------
       Radii are in GAME UNITS, and one hex is coordinateConverter.getHexDistance() ~= 86.6 of them,
       so 250 is a shade under three hexes. Change either number here and nothing else needs to move:
       the outline, the label and the label's placement are all derived from the radius.

       Neither wedge is a statement about range. A shield covers a direction at any distance, and
       interception is decided purely by the bearing of the incoming shot (weaponManager.
       isPosOnWeaponArc - no distance test anywhere in it), so both are drawn just far enough out to
       be read at a glance.

       A COLOUR HERE IS OPAQUE. THREE.Color has no alpha channel: a fourth component in an rgb()
       string is parsed and then silently thrown away, so "rgb(35,100,200, 0.5)" renders as solid
       cobalt, not half-strength cobalt. Transparency belongs to the material - that is what the
       matching *_OPACITY constants below are, and they are the ones to turn to soften an edge. */
    const SHIELD_ARC_RADIUS = 250;
    const SHIELD_ARC_COLOUR = "rgb(20,80,128)";
    const SHIELD_ARC_COLOUR_OPACITY = 0.4; //under showCircularArc's default 0.5 - the fill is a backdrop for the border, not the read
    const SHIELD_ARC_BORDER_COLOUR = "rgb(35,100,200)"; //cobalt - lifted off the fill the way the structure wedge's outline is
    const SHIELD_ARC_BORDER_OPACITY = 0.8; //softer than the structure wedge's 0.9: a shield is often on screen next to a weapon arc

    const INTERCEPT_ARC_RADIUS = 150;
    const INTERCEPT_ARC_COLOUR = "rgba(240, 237, 228)"; //off-white: no other overlay is neutral, so it can't be mistaken for a firing arc
    const INTERCEPT_ARC_FILL_OPACITY = 0.05; //barely a tint - the hex-edged firing arc underneath has to stay the thing you read first
    const INTERCEPT_ARC_BORDER_OPACITY = 0.6; //the dotting already lightens the edge, so the dots themselves stay crisp

    /* ---- Wedge labels -----------------------------------------------------------------------
       Off-white, on the same reasoning as INTERCEPT_ARC_COLOUR: no wedge fill on the map is
       neutral, so a neutral word can never be mistaken for part of one. The structure wedge is
       green and the intercept wedge is off-white, and the same lettering reads on both. */
    const ARC_LABEL_COLOUR = 'rgba(240, 237, 228)';
    const ARC_LABEL_FONT = 'bold 30px "Trebuchet MS", Helvetica, Arial, sans-serif';
    const ARC_LABEL_CANVAS_HEIGHT = 64;   //the plane's height maps onto this, so it sets the glyph scale
    const ARC_LABEL_PADDING = 8;          //room for the 6-wide stroke, so no glyph is clipped at the edge
    const ARC_LABEL_PLACEMENT = 0.72;     //how far out along the arc's mid-bearing the word sits

    const ARC_LABEL_TEXTURES: Record<string, { texture: ThreeObject; aspect: number }> = {};

    /* A word as a texture, drawn once on first use and shared by every wedge that asks for it
       afterwards (only one system's arcs are on screen at a time, but the icons rebuild their
       overlays on every hover, and a section label is wanted on every hull the player hovers).
       Kept out of disposeOverlay's way by the fact that Material.dispose() doesn't touch textures -
       the same reason the shared thruster icon survives. The cache is bounded by the number of
       distinct words: INTERCEPT plus the nine section names.

       The canvas is fitted to the WORD rather than being a fixed 256 wide, so a short label
       ("Aft") is drawn at the same glyph size as a long one ("INTERCEPT") instead of shrinking to
       fit the same plane. Its aspect ratio goes back with the texture, which is what lets
       buildArcLabel size the plane from a height alone.

       The word is stroked in near-black before it is filled, so it stays legible where it crosses a
       bright ship sprite or the fill of the arc underneath. */
    function getArcLabelTexture(text: string) {
        if (ARC_LABEL_TEXTURES[text]) return ARC_LABEL_TEXTURES[text]!;

        let canvas = document.createElement('canvas');
        let context = canvas.getContext('2d')!;

        //Measured before the resize and set up again after it: assigning width or height RESETS
        //every bit of 2D context state, the font included.
        context.font = ARC_LABEL_FONT;
        canvas.width = Math.ceil(context.measureText(text).width) + ARC_LABEL_PADDING * 2;
        canvas.height = ARC_LABEL_CANVAS_HEIGHT;

        context.font = ARC_LABEL_FONT;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.lineJoin = 'round';
        context.lineWidth = 6;
        context.strokeStyle = 'rgba(0,12,20,0.9)';
        context.strokeText(text, canvas.width / 2, 34);
        context.fillStyle = ARC_LABEL_COLOUR;
        context.fillText(text, canvas.width / 2, 34);

        let texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;

        ARC_LABEL_TEXTURES[text] = { texture: texture, aspect: canvas.width / canvas.height };

        return ARC_LABEL_TEXTURES[text]!;
    }

    /* The tallest a label can be drawn and still sit inside its own wedge. At the placement radius
       a wedge is 2 x r x tan(half its angle) across, and a long word on a narrow section (an
       eight-section base's quarter arcs) would otherwise hang out over both edges. Past 120 degrees
       the wedge is wider than it is deep and the constraint stops meaning anything, hence the cap -
       which also keeps tan() away from the vertical. The 0.9 leaves a margin off the edges. */
    function fitArcLabel(height: number, aspect: number, radius: number, arcLength: number) {
        let halfAngle = Math.min(arcLength, 120) / 2;
        let available = 2 * radius * ARC_LABEL_PLACEMENT * Math.tan(mathlib.degreeToRadian(halfAngle)) * 0.9;

        return height * aspect > available ? available / aspect : height;
    }

    /* The wedge's label, in the CircleGeometry's own local frame - where the wedge is built centred
       on +X, so sitting the label on that axis puts it on the arc's mid-bearing whatever the arc is.
       Placed as a fraction of the radius; sized from `height` (defaulting to the same 0.105r the
       intercept label has always used) and the texture's own aspect, so the plane hugs the word. */
    function buildArcLabel(label: { texture: ThreeObject; aspect: number }, radius: number, height?: number) {
        if (height === undefined) height = radius * 0.105;

        let mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(height * label.aspect, height),
            new THREE.MeshBasicMaterial({ map: label.texture, transparent: true, opacity: 0.85 })
        );

        mesh.position.set(radius * ARC_LABEL_PLACEMENT, 0, 0.02); //clear of both the fill and the outline at 0.01

        return mesh;
    }

    /* The smooth pie wedge every weapon arc used to be. Now only the BEARING-based overlays use it,
       deliberately - a shield and an interceptor both answer "which way is covered?" rather than
       "which hexes can I reach?", so the smooth shape is the honest picture for them and the
       contrast with the hex-edged ranged arcs carries meaning. See showWeaponArc.

       dis is in game units and arcs is ship-frame. options carries the trimmings - fillOpacity,
       borderColour, dashedBorder, label (a getArcLabelTexture entry) - and left out entirely gives
       the plain half-opaque wedge outlined solid in its own colour, which is what a shield was
       before any of this. */
    ShipIcon.prototype.showCircularArc = function (this: ShipIcon, dis: number, arcs: ArcBounds, colour: string, options?: CircularArcOptions) {
        options = options || {};

        let arcLength = arcs.start === arcs.end ? 360 : mathlib.getArcLength(arcs.start, arcs.end);
        let arcStart = mathlib.addToDirection(0, arcLength * -0.5);
        let arcFacing = mathlib.addToDirection(arcs.end, arcLength * -0.5);

        let thetaStart = mathlib.degreeToRadian(arcStart);
        let thetaLength = mathlib.degreeToRadian(arcLength);

        let geometry = new THREE.CircleGeometry(dis, 32, thetaStart, thetaLength);
        let material = new THREE.MeshBasicMaterial({
            color: new THREE.Color(colour),
            opacity: options.fillOpacity === undefined ? 0.5 : options.fillOpacity,
            transparent: true
        });
        let circle = new THREE.Mesh(geometry, material);
        circle.rotation.z = mathlib.degreeToRadian(-mathlib.addToDirection(arcFacing, -this.getFacing()));
        circle.position.z = -1;

        //Outline, on the same reasoning as the structure wedge's (buildArcOutline): a 1px LINE, not
        //a world-unit ring, so the edge stays crisp at every zoom instead of fattening as you zoom
        //in and vanishing as you zoom out. A CHILD, so it inherits the wedge's rotation, its
        //grid-lock correction and its removal.
        circle.add(buildArcOutline(
            dis,
            thetaStart,
            thetaLength,
            options.borderColour === undefined ? colour : options.borderColour,
            options.dashedBorder,
            options.borderOpacity
        ));

        if (options.label) {
            let label = buildArcLabel(options.label, dis);
            //Counter-rotated out of the wedge's own rotation so the word reads upright however the
            //ship is pointing - safe because the map camera never rotates. Its POSITION still turns
            //with the parent, which is what keeps it on the mid-bearing.
            label.rotation.z = -circle.rotation.z;
            circle.add(label);
        }

        addGridLockedOverlay(this.mesh, circle); //radius is a hex range - hold it against the icon's zoom rescale
        this.weaponArcs.push(circle);

        return circle;
    };

    /* A weapon's INTERCEPT envelope, drawn alongside - and inside - its firing arc.

       The hex-edged firing arc is exact about where a weapon can shoot, and that precision is
       misleading about interception, which is a different question with a different answer: a shot
       is interceptable if its bearing from this ship falls in the weapon's arc, full stop. There is
       no hex test and no range test in that decision (weaponManager.isPosOnWeaponArc), so the
       envelope is drawn as a smooth wedge - the same shape language as the shields, and the visible
       opposite of "these hexes".

       Deliberately small, faint and neutral: it sits on top of the firing arc, so it has to be
       legible without competing with it. Ships that can't intercept never see it. */
    ShipIcon.prototype.showInterceptArc = function (this: ShipIcon, ship: Ship, weapon: Weapon) {
        if (weapon instanceof window.Thruster || weapon.defensiveSystem) return; //no interception from either
        if (weapon.specialArcs) return; //arc isn't a wedge at all (isPosOnSpecialArc decides it) - a wedge would misdescribe it
        if (getInterceptRating(weapon) <= 0) return;

        //ONE WEDGE PER ARC. A split-arc mount (Shadow Battlecruiser's Heavy Slicer) intercepts in
        //every arc it has - the server tests the incoming bearing against all of them at once
        //(mathlib::isInAnyArc in Firing::isLegalIntercept) - so all of them have to be drawn.
        //
        //getArcs() would give a single arc, and on a split mount not even a meaningful one: both
        //changeFiringMode implementations index startArcArray by FIRING MODE (weapon.php and
        //shipSystem.js updateFiringModeData), and a split pair is stored at indices 0 and 1, so
        //selecting mode 1 leaves the live startArc/endArc holding the SECOND arc. That is why this
        //wedge used to appear on the Heavy Slicer's rear arc alone.
        let arcs = getInterceptArcs(ship, weapon);
        let interceptArcRange = INTERCEPT_ARC_RADIUS;
        if(ship.flight) interceptArcRange = 100;

        for (let i = 0; i < arcs.length; i++) {
            let arc = this.showCircularArc(
                interceptArcRange,
                arcs[i] as ArcBounds, //the weapon's real bearing arc, jam critical and all - the linked-fire wedge restricts FIRING, not interception
                INTERCEPT_ARC_COLOUR,
                {
                    fillOpacity: INTERCEPT_ARC_FILL_OPACITY,
                    //Dotted, where every other wedge on the map is outlined solid. Doing the distinction
                    //twice - neutral colour AND broken line - is what lets the wedge be this faint and
                    //still read as its own thing rather than as an edge of the arc underneath it.
                    dashedBorder: true,
                    borderOpacity: INTERCEPT_ARC_BORDER_OPACITY,
                    //Labelled individually rather than once for the pair: the wedges of a split mount
                    //are on opposite sides of the hull, so an unlabelled one has nothing near it to
                    //explain what it is.
                    label: getArcLabelTexture('INTERCEPT')
                }
            );

            //Every other range overlay sits at z -1, and this one shares the screen with the firing arc
            //it belongs to. Two transparent meshes at the SAME depth are ordered by nothing more
            //meaningful than the order they were created in, so lift this one clear: it is the smaller
            //and much fainter of the two and has to be the one on top to be read at all.
            arc.position.z = -0.9;
        }
    };

    /* Every arc this weapon can intercept in, as a list - one entry for an ordinary mount, one per
       arc for a split mount. Falls back to the single live arc if a weapon claims splitArcs without
       usable arrays, so a blueprint mistake costs the second wedge rather than the whole overlay. */
    function getInterceptArcs(ship: Ship, weapon: Weapon) {
        if (weapon.splitArcs) {
            let arcs = window.shipManager.systems.getMultipleArcs(ship, weapon);
            if (arcs.length) return arcs;
        }

        return [window.shipManager.systems.getArcs(ship, weapon)];
    }

    /* Intercept rating in this weapon's CURRENT firing mode. getInterceptRating() is where a weapon
       whose rating isn't a constant computes it (a Particle Impeder's climbs with its boost), and
       plain Weapons just return this.intercept from it - but shields and thrusters reach this code
       too and are not Weapons at all, hence the guard. */
    function getInterceptRating(weapon: Weapon) {
        if (typeof weapon.getInterceptRating === 'function') return weapon.getInterceptRating() || 0;

        return weapon.intercept || 0;
    }

    ShipIcon.prototype.showThrusterIcon = function (this: ShipIcon, ship: Ship, weapon: ShipSystem) {
        let graphicSize = 32;
        let geometry = new THREE.PlaneGeometry(graphicSize, graphicSize);
        let material = new THREE.MeshBasicMaterial({
            map: THRUSTER_TEXTURE, // Use the preloaded texture
            transparent: true,
            opacity: 0.7
        });

        let meshGraphic = new THREE.Mesh(geometry, material);

        let shipFacing = this.getFacing();
        let offsetDistance = 80;
        let offsetX = 0;
        let offsetY = 0;
        let rolled = window.shipManager.movement.isRolled(ship);
        let rollAdd = rolled ? 180 : 0;

        switch (weapon.direction) {
            case 1:
                offsetX = Math.cos(mathlib.degreeToRadian(shipFacing)) * offsetDistance;
                offsetY = Math.sin(mathlib.degreeToRadian(shipFacing)) * offsetDistance;
                break;
            case 2:
                offsetX = Math.cos(mathlib.degreeToRadian(shipFacing + 180)) * offsetDistance;
                offsetY = Math.sin(mathlib.degreeToRadian(shipFacing + 180)) * offsetDistance;
                break;
            case 3:
                offsetX = Math.cos(mathlib.degreeToRadian(shipFacing + 90 + rollAdd)) * offsetDistance;
                offsetY = Math.sin(mathlib.degreeToRadian(shipFacing + 90 + rollAdd)) * offsetDistance;
                break;
            case 4:
                offsetX = Math.cos(mathlib.degreeToRadian(shipFacing + 270 + rollAdd)) * offsetDistance;
                offsetY = Math.sin(mathlib.degreeToRadian(shipFacing + 270 + rollAdd)) * offsetDistance;
                break;
            default:
                offsetX = 0;
                offsetY = 0;
        }

        meshGraphic.position.set(offsetX, offsetY, 1);

        let arcs = window.shipManager.systems.getArcs(ship, weapon);
        let arcLength = arcs.start === arcs.end ? 360 : mathlib.getArcLength(arcs.start, arcs.end);
        let arcFacing = mathlib.addToDirection(arcs.end, arcLength * -0.5);
        meshGraphic.rotation.z = mathlib.degreeToRadian(-mathlib.addToDirection(arcFacing, -this.getFacing()));

        this.mesh.add(meshGraphic);
        this.weaponArcs.push(meshGraphic);
    };


    const STRAIGHT_ARC_FILL_COLOUR = 0x11446e;

    /* Clockwise compass bearing of a point from the origin, 0 = East - the same convention and the
       same answer as mathlib.getCompassHeadingOfPoint, without an object allocated per call and
       without its two instanceof checks. An arc filter runs this once per hex in range, which at the
       60-hex cap is nearly eleven thousand times. */
    function bearingFromOrigin(x: number, y: number) {
        let heading = mathlib.radianToDegree(Math.atan2(y, x));

        return heading > 0 ? 360 - heading : Math.abs(heading);
    }

    /* The region pipeline - a patch of grid hexes built into ONE blanket polygon with a hex-true
       outline - moved to HexRegion.js so BallisticIconContainer can share it for terrain footprints
       and weapon splash areas. The geometry is subtle enough (winding, hole nesting, corner
       rounding) that a second copy of it would be a liability.

       These wrappers keep every call site below unchanged, and they bind LATE - reading
       window.HexRegion when called rather than when this IIFE runs - so this file stays independent
       of script order. */
    function buildHexRegion(range: number, hexDistance: number, accept: (x: number, y: number, a: number, b: number) => boolean, centreSectors?: boolean) {
        return window.HexRegion.buildRegion(range, hexDistance, accept, centreSectors);
    }

    function buildRegionOverlay(loops: Loop[], colour: ColorRepresentation, fillOpacity: number, borderColour?: ColorRepresentation, borderOpacity?: number) {
        return window.HexRegion.buildOverlay(loops, colour, fillOpacity, borderColour, borderOpacity);
    }

    /* Overlays measured in hexes have to sit on the GRID rather than on the sprite: an icon is
       nudged off its hex centre when several ships share a hex (ShipIconContainer.getHexOffset) and
       it sits between hexes mid-animation. This is the centre of the hex the icon is currently over,
       plus the offset from the icon to it - the offset addGridLockedOverlay records so that
       normaliseGridLockedChildren can hold both position and scale right through a zoom rescale. */
    function getHexAnchor(icon: ShipIcon) {
        let position = icon.getPosition();
        let centre = window.coordinateConverter.fromHexToGame(window.coordinateConverter.fromGameToHex(position));

        return { centre: centre, offset: { x: centre.x - position.x, y: centre.y - position.y } };
    }

    /* A weapon that shoots straight (Transverse Drive, Warp Jump) can only reach the hexes lying on
       the six grid lines out of its own hex, so its arc is drawn as those actual hexes rather than
       an approximating oblong. The firing ship's own hex is never a target, so the arms start one
       hex out - which leaves the star with a hole in the middle when the arc is a full circle, and
       that hole is the reason HexRegion.buildFill knows how to punch one.

       In axial terms the six grid lines are exactly the hexes with a, b or a+b zero, so membership
       is that plus the same arc test every other overlay uses. */
    ShipIcon.prototype.showStraightArcs = function (this: ShipIcon, weapon: Weapon, hexDistance: number, arcs: ArcBounds) {
        let maxHexes = getWeaponReachInHexes(weapon);
        if (!maxHexes) return; //genuinely no reach (e.g. a Warp Jump whose nacelle damage has taken its range to 0) - nothing to highlight

        //Capped like the circular arcs even though the six arms only grow linearly: buildHexRegion
        //sweeps the whole range-N square looking for members, so the cost is the same either way.
        let loops = buildHexRegion(Math.min(maxHexes, MAX_ARC_HEXES), hexDistance, function (x: number, y: number, a: number, b: number) {
            if (a === 0 && b === 0) return false; //the ship's own hex is never a target
            if (a !== 0 && b !== 0 && a + b !== 0) return false; //off the six grid lines

            return mathlib.isInArc(bearingFromOrigin(x, y), arcs.start, arcs.end);
        });

        if (!loops.length) return;

        let hexes = buildRegionOverlay(loops, STRAIGHT_ARC_FILL_COLOUR, 0.5);
        hexes.rotation.z = mathlib.degreeToRadian(this.getFacing());

        addGridLockedOverlay(this.mesh, hexes, getHexAnchor(this).offset);
        this.weaponArcs.push(hexes);
    };


    /* Every overlay here is rebuilt from scratch each time it is shown, so once one leaves the scene
       its buffers are dead - but THREE frees a geometry's GPU memory on dispose(), not on remove().
       That was survivable while an arc was a 32-segment pie wedge; a hex-mapped one runs to a few
       hundred KB and hovering along a ship's weapon list builds one per system. Children (the
       silhouette outline) go with their parent. Materials only ever reference shared textures
       (the thruster icon), and Material.dispose() leaves those alone.

       Implementation moved to HexRegion.js with the rest of the pipeline; see the note there. */
    function disposeOverlay(overlay: ThreeObject) {
        window.HexRegion.dispose(overlay);
    }

    ShipIcon.prototype.hideWeaponArcs = function (this: ShipIcon) {
        this.weaponArcs.forEach(function (this: ShipIcon, arc) {
            this.mesh.remove(arc);
            disposeOverlay(arc);
        }, this);

        //The array was never emptied, so every arc ever drawn stayed referenced for the icon's whole
        //lifetime - and re-removed on every subsequent hide. hideStructureArcs already got this right.
        this.weaponArcs = [];
    };


    /* What a section's wedge calls itself: the ship window's SECTION_NAMES word for word (see
       reactJs/shipWindow/ShipSection.js) - MIRROR, EDIT BOTH. The wedge is raised by hovering the
       section's health bar, so the map has to answer in the same words the bar does; a wedge
       reading "Stbd Fwd" against a bar reading "Starboard Forward" would leave the player matching
       up two vocabularies for no reason. Long names cost nothing here - buildArcLabel sizes the
       plane to the word and fitArcLabel shrinks whatever will not fit its wedge.

       Location 0 is PRIMARY, which showStructureArc only draws at all for the smallest hulls -
       everything bigger takes primary hits from every facing and gets no wedge. 5 is the
       structure-less placeholder section (the window gives it an empty name), and anything
       unrecognised falls through to no label rather than to a wrong one: the wedge itself is still
       worth drawing.

       Not the last word on a quarter section - getSideStructureLabel below collapses one to its
       plain side name on the hulls where that is what it really is, exactly as the window's
       nameOverride does. */
    const STRUCTURE_ARC_LABELS: Record<string, string> = {
        0: 'Primary',
        1: 'Forward',
        2: 'Aft',
        3: 'Port',
        4: 'Starboard',
        31: 'Port Fwd',
        32: 'Port Aft',
        41: 'Stbd Fwd',
        42: 'Stbd Aft'
    };

    /* Sides whose quarter sections can collapse into one name, mid location FIRST - see
       getSideStructureLabel. */
    const STRUCTURE_SIDES = [
        { locations: [3, 31, 32], label: 'Port' },
        { locations: [4, 41, 42], label: 'Starboard' }
    ];

    /* MIRROR OF getSectionNameOverrides in reactJs/shipWindow/ShipWindow.js - EDIT BOTH.

       A hull can use both quarter sections on a side purely to place systems while carrying only
       ONE structure between them, and then there is no fore/aft distinction to draw: the section
       is simply that side. Vorlon capitals are the case in point - VorlonCapitalShip::getLocations
       puts the port structure in 32 and gives it the arc 210-330, the WHOLE port side, with 31 a
       structureless weapons shelf that cannot be hit at all. Its wedge is a full 120 degree side,
       so calling it "Port Aft" would misdescribe both the bar it feeds and the shape on screen.

       A structure already sitting in the mid location (3/4) reads "Port"/"Starboard" from the table
       anyway, hence the "not the first entry" test - the same reason the window's version compares
       against side.locations[0].

       hideInShipWindow is honoured so the count can never disagree with the window's; no structure
       actually sets it, but the two rules are only worth mirroring if they mirror exactly. */
    function getSideStructureLabel(ship: Ship, structure: ShipSystem) {
        // (Asserted, not annotated: assigned inside a callback, which flow analysis can't see.)
        let side = null as { locations: number[]; label: string } | null;

        STRUCTURE_SIDES.forEach(function (candidate) {
            if (candidate.locations.indexOf(Number(structure.location)) > 0) side = candidate;
        });

        if (!side || !ship.systems) return null;

        let withStructure = side.locations.filter(function (location) {
            return getSystemArray(ship).some(function (system: ShipSystem) {
                return system.location == location && system.name === 'structure' && !system.hideInShipWindow;
            });
        });

        return withStructure.length === 1 ? side.label : null;
    }

    function getStructureArcLabel(ship: Ship, structure: ShipSystem) {
        return getSideStructureLabel(ship, structure) || STRUCTURE_ARC_LABELS[structure.location] || null;
    }

    /* Structure arc indicator (STRUCTURE_ARCS_PLAN.md). Hovering / long-pressing a section's
       structure health bar in the ship window draws that section's facing coverage on the icon,
       the sibling of showWeaponArc. The arcs are the ones getLocations() uses to allocate
       incoming hits, filled onto the Structure by BaseShip::addSystem and carried in the STATIC
       ship bundle, so nothing extra travels in gamedata.

       Unlike a weapon, a structure has no range to size the wedge from - it uses a fixed radius
       that clears the icon silhouette (the selection circle sits at size * 0.375) with a floor
       for the smallest hulls. Own array + own hide, so weapon and structure arcs are independent. */
    ShipIcon.prototype.showStructureArc = function (this: ShipIcon, ship: Ship, structure: ShipSystem | null) {
        if (!structure || structure.name !== 'structure') return null;
        if (structure.location == 0 && ship.shipSizeClass > 1) return null; //PRIMARY is hit from every facing - no wedge to draw
        if (ship.flight) return null; //fighter flights have no sections
        if (typeof structure.startArc !== 'number' || typeof structure.endArc !== 'number') return null;

        let hexDistance = window.coordinateConverter.getHexDistance();
        let dis = Math.max(this.size * 0.5, hexDistance * 0.75);

        let arcs = window.shipManager.systems.getArcs(ship, structure); //applies the rolled-ship flip
        let arcLength = arcs.start === arcs.end ? 360 : mathlib.getArcLength(arcs.start, arcs.end);
        let arcStart = mathlib.addToDirection(0, arcLength * -0.5);
        let arcFacing = mathlib.addToDirection(arcs.end, arcLength * -0.5);

        let thetaStart = mathlib.degreeToRadian(arcStart);
        let thetaLength = mathlib.degreeToRadian(arcLength);

        let geometry = new THREE.CircleGeometry(dis, 32, thetaStart, thetaLength);
        //health-bar green (theme.colors.healthOk), so the wedge reads as "this bar's section"
        let color = new THREE.Color("rgb(66,114,49)");
        let material = new THREE.MeshBasicMaterial({ color: color, opacity: 0.5, transparent: true });
        let circle = new THREE.Mesh(geometry, material);
        circle.rotation.z = mathlib.degreeToRadian(-mathlib.addToDirection(arcFacing, -this.getFacing()));
        circle.position.z = -1;
        //outline, same idea as the BDEW hexagon's border: the fill alone bleeds into the map at
        //low zoom, a crisper edge defines where the section's coverage actually stops. Drawn as a
        //LINE rather than the BDEW's inset-hole ring so it stays 1px on screen at every zoom -
        //a world-unit border would vanish when zoomed out on a wedge this small. Added as a CHILD
        //so it inherits the wedge's rotation/position (and its removal).
        circle.add(buildArcOutline(dis, thetaStart, thetaLength, color));

        /* The section's name across the wedge, the way the intercept envelope names itself - and
           for the same reason. A wedge on its own says "damage from here", but not into WHICH bar,
           and on an eight-section base the quarter arcs are neighbours a player has no way to tell
           apart by shape. Named from the section rather than from the bearing on purpose: a ROLLED
           ship's port wedge is drawn on the starboard side (getArcs applies the flip), and it is
           still the Port bar it feeds - which is exactly what the label has to say.

           Sized in HEXES rather than as a fraction of the wedge, so a corvette's label and a
           dreadnought's read the same size on the map instead of scaling with the hull; the fit
           keeps it inside a narrow section. hexDistance * 0.18 is the intercept label's own height
           (0.105 x its 150 radius), so the two match wherever they appear together. */
        let label = getStructureArcLabel(ship, structure);

        if (label) {
            let labelTexture = getArcLabelTexture(label);
            let labelMesh = buildArcLabel(labelTexture, dis,
                fitArcLabel(hexDistance * 0.18, labelTexture.aspect, dis, arcLength));

            //upright however the ship is pointing - see showCircularArc's label
            labelMesh.rotation.z = -circle.rotation.z;
            circle.add(labelMesh);
        }

        //Grid-locked with the weapon arcs. This one is the odd case: a structure has no range, so the
        //radius is arbitrary (roughly the icon's own size) rather than a count of hexes. It is held
        //fixed anyway so a section wedge and a weapon wedge - routinely on screen together - stay in
        //the same proportion to each other at every zoom instead of only below 0.5.
        addGridLockedOverlay(this.mesh, circle);
        this.structureArcs.push(circle);

        return null;
    };

    /* Perimeter of the pie wedge in the CircleGeometry's own local frame: apex, out along the
       arc, back to the apex. A full-circle wedge skips the apex so no spurious radius line is
       drawn across it. Segment count matches the fill's 32 so the two edges sit flush.

       `dashed` dots the CURVE only and leaves the two radii solid - the wedge's sides are hard
       edges (the weapon either bears or it doesn't), while the curve is the arbitrary one, drawn
       where it is only so the wedge can be seen at all. Dotting says so. A full circle has no radii
       and is dotted all the way round. `opacity` defaults to the 0.9 the structure wedge has
       always used. */
    function buildArcOutline(radius: number, thetaStart: number, thetaLength: number, color: ColorRepresentation, dashed?: boolean, opacity?: number) {
        let segments = 32;
        let curve = [];
        let fullCircle = thetaLength >= Math.PI * 2 - 0.0001;
        let apex = new THREE.Vector3(0, 0, 0);
        let i;

        for (i = 0; i <= segments; i++) {
            let theta = thetaStart + (i / segments) * thetaLength;
            curve.push(new THREE.Vector3(radius * Math.cos(theta), radius * Math.sin(theta), 0));
        }

        let material = new THREE.LineBasicMaterial({
            color: color,
            opacity: opacity === undefined ? 0.9 : opacity,
            transparent: true
        });

        if (!dashed) {
            //One unbroken run: apex, out along the arc, back to the apex. A full-circle wedge skips
            //the apex so no spurious radius line is drawn across it.
            let points = fullCircle ? curve : [apex].concat(curve, [apex]);

            let line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
            line.position.z = 0.01; //clear of the coplanar fill, still behind the ship sprite

            return line;
        }

        //Dots and solid radii go in ONE LineSegments - a dash and a radius are both just segments,
        //so there is no reason to pay for a second geometry, material and draw call.
        let positions = dashPolyline(curve, radius * ARC_DASH_LENGTH, radius * ARC_DASH_GAP, fullCircle);

        if (!fullCircle) {
            let last = lastOf(curve);

            positions.push(apex.x, apex.y, 0, firstOf(curve).x, firstOf(curve).y, 0);
            positions.push(last.x, last.y, 0, apex.x, apex.y, 0);
        }

        let geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        let outline = new THREE.LineSegments(geometry, material);
        outline.position.z = 0.01; //clear of the coplanar fill, still behind the ship sprite

        return outline;
    }

    /* Dash pattern for a dotted outline, as fractions of the wedge's radius so the dotting keeps its
       proportions if the radius is retuned. At the 250 the intercept wedge uses these come out at 5
       units on, 6 off - about 5px on, 6px off at default zoom. */
    const ARC_DASH_LENGTH = 0.02;
    const ARC_DASH_GAP = 0.024;

    /* The same path as a DOTTED line: walk the polyline and emit the on-parts as separate segments,
       for a LineSegments rather than a Line. Done as geometry instead of THREE's LineDashedMaterial
       for two reasons - it needs no new symbol in the tree-shaken THREE shim, and the dash length
       ends up measured along the real path rather than in the material's own scaled space.

       The pattern is always STRETCHED to fit the path rather than left to stop wherever it happens
       to run out, which is what would otherwise leave a ragged part-dash at one end. How it is
       stretched depends on what the path is:

       - `closed` (a full circle): a whole number of dash+gap periods, so the pattern meets itself
         at the seam with a proper gap rather than two dashes butting together.
       - open (a wedge's curve, running between two solid radii): a dash at BOTH ends, so the dotting
         visibly joins the lines it runs between. That is n dashes with n-1 gaps between them, which
         spans n-1+duty periods, not n. */
    function dashPolyline(points: ThreeObject[], dashLength: number, gapLength: number, closed: boolean) {
        let lengths = [];
        let total = 0;
        let i;

        for (i = 1; i < points.length; i++) {
            let length = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);

            lengths.push(length);
            total += length;
        }

        if (!total) return [];

        let duty = dashLength / (dashLength + gapLength);
        let period;

        if (closed) {
            period = total / Math.max(1, Math.round(total / (dashLength + gapLength)));
        } else {
            //+gapLength in the count because n dashes need only n-1 gaps
            let count = Math.max(1, Math.round((total + gapLength) / (dashLength + gapLength)));

            period = total / (count - 1 + duty); //count 1 gives period = total/duty, i.e. one dash the whole way
        }

        let dash = period * duty;

        let positions = [];
        let walked = 0; //distance along the whole path at the start of the segment being walked

        for (i = 1; i < points.length; i++) {
            let from = points[i - 1];
            let to = points[i];
            let segment = lengths[i - 1]!;

            if (segment > 0) {
                //every dash that opens before this segment ends, clipped to the part inside it - a
                //dash longer than one chord simply reappears in the next segment's pass
                for (let start = Math.floor(walked / period) * period; start < walked + segment; start += period) {
                    let on = Math.max(start, walked);
                    let off = Math.min(start + dash, walked + segment);

                    if (off <= on) continue;

                    positions.push(
                        from.x + (to.x - from.x) * (on - walked) / segment,
                        from.y + (to.y - from.y) * (on - walked) / segment,
                        0,
                        from.x + (to.x - from.x) * (off - walked) / segment,
                        from.y + (to.y - from.y) * (off - walked) / segment,
                        0
                    );
                }
            }

            walked += segment;
        }

        return positions;
    }

    ShipIcon.prototype.hideStructureArcs = function (this: ShipIcon) {
        this.structureArcs.forEach(function (this: ShipIcon, arc) {
            this.mesh.remove(arc);
            disposeOverlay(arc);
        }, this);
        this.structureArcs = [];
    };

    /* DESTROYED SECTIONS ON THE HULL ART. When a section's structure block is destroyed, that part of
       the icon is torn away along a ragged, scorched, here-and-there burning edge. Fiery Void did
       this in the canvas renderer (client/damageDrawer.js, removed in f05215cbc when WebGL took
       over) by stamping a hole on the hull image. Here each damaged ship gets its own DAMAGE MAP
       instead - a canvas the size of its art, drawn below and laid over the art by the sprite's
       shader (webglSprite.setDamageMap) - so nothing is baked into the texture the class shares.

       WHERE: the section's structure ARC (startArc/endArc - filled from getLocations() and carried in
       the static bundle, see showStructureArc), so every hull the game knows places itself: HCV,
       capital, six-sided, the base layouts, Vree rings. getArcs applies the roll, so a rolled ship's
       port loss shows on the side it now presents, exactly as the structure wedge does. The arc is
       read in the hull's OWN PROPORTIONS (see getSectionFrame): on a long hull the forward section
       is the nose, and a side section the whole flank between nose and stern.

       WHAT: a band of hull stripped off the section's outer edge, following the silhouette along
       the whole of the section - not a bite out of one spot. (It was a bite until 2026-11-12. User,
       game 4556: on a Sharlin the aft bite only ever found the tail fin, on a Primus a side bite
       cut a fin loose and left it hanging in space, and most bites were too narrow for the section
       they stood for.) The band is measured from the hull's BULK - the art less its spikes, blades
       and barrels (measureBulk) - so it always lands on hull, and such clutter standing outside a
       torn stretch goes with it.

       HOW DEEP: DEPTH is the band as a fraction of how far the hull stands out from its middle on
       that bearing - so a bow or stern, which can only be as wide as the hull, loses a good length
       of it, and a flank a shallower strip all the way along, deeper where the hull is broad.
       MIN_DEPTH is a floor on that, as a fraction of the hull's size (measureBulk), so a slim
       hull's flank still shows (a Targath's spine is 6px from its centreline). MAX_THROUGH then
       caps the band on every line at that fraction of the hull the line actually crosses, so a
       thin spine keeps its core even with both sides gone, where the masses either side of it
       lose the full band. RAGGED is how far the band's depth wanders along the edge. FRAGMENT: a
       piece the tearing leaves cut off from the rest is dropped if it is smaller than this
       fraction of the hull (bigger ones stay - that is the ship broken, not debris). SCORCH is how
       dark the char gets, SCORCH_WIDTH how far in from the tear it reaches (of the hull's size),
       FIRE roughly the share of the torn edge that is burning.

       LONG_END: on a long, slim hull - Omega, Hyperion, Tinashi, a Targath, Babylon 5 - the bow and
       stern are narrow, so the same share of the LENGTH as any other ship loses reads as a nick
       off the tip (user, 2026-11-12: "take slightly more hull off the front and aft sections of
       really long ships"). So a section facing down the hull's length goes this much deeper again
       on a hull whose length is over SECTION_SLENDER_TO times its average width, easing in from
       SECTION_SLENDER_FROM. Measured: Omega ~7, Hyperion ~9, Tinashi ~4.5, B5 ~12; G'Quan, Sharlin,
       Primus and an Artemis all ~2-2.6, so they are untouched. The flanks are never deepened.

       TWO_SECTION: a hull with only two outer sections - an HCV's fore and aft, a Drazi's port and
       starboard - has each one stand for half the ship, so its band goes this much deeper (DEPTH
       and MIN_DEPTH alike; user, 2026-11-12: "cut deeper into the hull when a ship only has two
       external structures"). MAX_THROUGH goes up by the same factor, so a Drazi's spine is cut
       deeper too, but no further than SECTION_THROUGH_MOST: with both halves gone a fifth of the
       hull is still left between the two bands. That limit holds whether or not the other half
       is lost - were it eased while it stood, the first band would shrink back when it fell.

       All of these are meant to be tuned by eye; a sweep of 262 hull shapes in 27 factions has one section taking 4-27% of the art
       (typically 14%) and every section together typically 44%. */
    ShipIcon.SECTION_DAMAGE_DEPTH = 0.35;
    ShipIcon.SECTION_DAMAGE_MIN_DEPTH = 0.12;
    ShipIcon.SECTION_DAMAGE_MAX_THROUGH = 0.35;
    ShipIcon.SECTION_DAMAGE_RAGGED = 0.35;
    ShipIcon.SECTION_DAMAGE_FRAGMENT = 0.06;
    ShipIcon.SECTION_DAMAGE_SCORCH = 0.85;
    ShipIcon.SECTION_DAMAGE_SCORCH_WIDTH = 0.12;
    ShipIcon.SECTION_DAMAGE_FIRE = 0.35;
    ShipIcon.SECTION_DAMAGE_LONG_END = 0.5;
    ShipIcon.SECTION_DAMAGE_TWO_SECTION = 1.7;

    //Used only when a structure carries no usable arc (a stale static bundle): the standard B5W layout.
    const SECTION_FALLBACK_BEARINGS: Record<string, number> = { 1: 0, 2: 180, 3: 270, 4: 90, 31: 300, 32: 240, 41: 60, 42: 120 };
    const HULL_SOLID_ALPHA = 128;  //counts as hull when measuring it
    const HULL_PIECE_ALPHA = 48;   //holds two parts of the art together when looking for loose pieces
    const HULL_DRAWN_ALPHA = 13;   //the sprite shader discards anything fainter
    const SECTION_REACH_FLOOR = 0.6; //of the hull's full reach on a bearing: the least any stretch of it is reckoned to stand out (cutSection)
    const SECTION_ARC_FLOOR = 52;  //degrees either side of its bearing that even a narrow section reaches on the art (getSectionFrame)
    const SECTION_SLENDER_FROM = 2.8; //hull slenderness (measureBulk) where the deeper bow and stern of SECTION_DAMAGE_LONG_END...
    const SECTION_SLENDER_TO = 6;     //...start, and where they are at full depth
    const SECTION_TORN_SPREAD = 16;   //pixels: how far into the empty space round torn-away art the map still reads torn (drawDamageMap)
    const SECTION_THROUGH_MOST = 0.4; //the furthest TWO_SECTION takes MAX_THROUGH: two opposite bands still leave a fifth of the hull between them
    const SECTION_EDGE_SLOPE = 1;     //steps deeper per line along the edge: the steepest a torn edge turns where it runs in behind a pod or fin (1 = 45 degrees; easeSteps)
    const CUT_DROPPED = 255;          //in a damage map's cut[]: a loose piece dropped, rather than a section's number (drawDamageMap)

    /* The locations whose section is lost: any NON-primary structure block destroyed (one entry per
       location - a Vree section has an outer ring block as well as its own). Primary never appears:
       losing it loses the ship. beforeTurn, if given, counts only blocks destroyed on an EARLIER turn,
       which is what a replay of that turn opens with. Terrain and flights have no sections to lose. */
    ShipIcon.getLostSections = function (ship: Ship, beforeTurn?: number) {
        let lost: number[] = [];
        if (!ship || ship.flight || !ship.systems) return lost;

        for (const system of valuesOf(ship.systems)) {
            if (!system || system.name !== 'structure' || system.location == 0) continue;
            if (lost.indexOf(system.location) !== -1) continue;

            if (beforeTurn === undefined) {
                if (!window.shipManager.systems.isDestroyed(ship, system)) continue;
            } else {
                let turn = window.damageManager.getTurnDestroyed(ship, system);
                if (turn === null || turn >= beforeTurn) continue;
            }
            lost.push(system.location);
        }

        return lost.sort(function (a, b) { return a - b; });
    };

    /* Show exactly these locations as lost (and every other section intact). Cheap to call on every
       poll and every replay frame - it returns at once unless the set, or a rolled ship's arcs,
       changed. The art may still be loading on a fresh icon, so the map waits for it. */
    ShipIcon.prototype.setLostSections = function (this: ShipIcon, locations: number[] | null | undefined) {
        if (!this.shipSprite || this.terrain) return;

        let ship = this.ship;
        let sections = (locations || []).map(function (location: number) {
            return getSectionArc(ship, location);
        });
        let key = sections.map(function (s: SectionArc) { return s.location + '@' + Math.round(s.start) + '-' + Math.round(s.end); }).join(',');
        if (key === this.lostSectionsKey) return;
        this.lostSectionsKey = key;
        noteLostArcs(this, sections, Boolean(window.shipManager.movement.isRolled(ship))); //the 3D model's damage (modelDamageState.ts)

        let sprite = this.shipSprite;
        if (sections.length === 0) {
            sprite.setDamageMap(null);
            requestSceneRender();
            return;
        }

        let self = this;
        let deeper = countOuterSections(ship) === 2 ? ShipIcon.SECTION_DAMAGE_TWO_SECTION : 1;
        sprite.whenTextureReady(function (texture: ThreeObject) {
            if (self.lostSectionsKey !== key) return; //superseded while the art was loading
            let hull = getHullAlpha(texture);
            if (!hull) return;
            sprite.setDamageMap(drawDamageMap(hull, ship.id, sections, deeper), ShipIcon.SECTION_DAMAGE_SCORCH);
            requestSceneRender();
        });
    };

    //How many sections the hull has outside its primary (distinct non-primary structure locations).
    function countOuterSections(ship: Ship) {
        let seen: Record<string, boolean> = {};
        let count = 0;
        for (const s of valuesOf(ship.systems)) {
            if (!s || s.name !== 'structure' || s.location == 0 || seen[s.location]) continue;
            seen[s.location] = true;
            count++;
        }
        return count;
    }

    function requestSceneRender() {
        if (window.webglScene && window.webglScene.requestRender) window.webglScene.requestRender();
    }

    //A section's arc as game bearings (clockwise from the prow), after any roll: { location, start, end }.
    function getSectionArc(ship: Ship, location: number) {
        for (const s of valuesOf(ship.systems)) {
            if (!s || s.name !== 'structure' || s.location != location) continue;
            if (typeof s.startArc !== 'number' || typeof s.endArc !== 'number' || s.startArc === s.endArc) continue;
            let arcs = window.shipManager.systems.getArcs(ship, s);
            return { location: location, start: arcs.start, end: arcs.end };
        }

        let bearing = SECTION_FALLBACK_BEARINGS[location] || 0;
        if (window.shipManager.movement.isRolled(ship)) bearing = (360 - bearing) % 360;
        return { location: location, start: (bearing + 315) % 360, end: (bearing + 45) % 360 };
    }

    /* The hull art's alpha, read once per IMAGE (cached on the shared texture) and only for a class
       that has actually lost a section - an intact fleet never pays for it. texture.image is the
       cleaned canvas webglSprite built the texture from. */
    function getHullAlpha(texture: ThreeObject) {
        let data = texture.userData || (texture.userData = {});
        if (data.hullAlpha !== undefined) return data.hullAlpha;
        data.hullAlpha = null;

        let canvas = texture.image;
        if (!canvas || !canvas.width || !canvas.height || typeof canvas.getContext !== 'function') return null;

        try {
            let width = canvas.width;
            let height = canvas.height;
            let rgba = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, width, height).data;
            let alpha = new Uint8Array(width * height);
            for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];

            let hull = { width: width, height: height, alpha: alpha };
            measureBulk(hull);
            data.hullAlpha = hull;
        } catch (e) {
            //an unreadable canvas leaves the hull drawn intact rather than throwing out of a poll
        }

        return data.hullAlpha;
    }

    /* THE BULK of a hull: its art with the appendages taken off - antennae, gun barrels, a Primus's
       tail spike, the tail and trailing prongs of a Sharlin. Sections are placed and measured on
       the bulk, because that is where a section IS: read off the whole art, a Primus's aft third
       was nothing but its spike, and an aft loss never reached the hull (user, game 4556).

       An appendage is art THIN FOR THIS HULL - narrower than about half the hull's typical
       thickness, so an Omega keeps its spine (it IS the hull) while a Primus, three times as
       stout, sheds a spike as wide as that spine - together with anything that only hangs on by
       something that thin and is small beside the main body (the Sharlin's tail). A hull with
       hardly any bulk by that measure (spidery art) is treated as all bulk.

       Sets on hull: bulk (1 per bulk pixel), centreX / centreY (the middle of the bulk's box, in
       pixels from the image centre, v up), extentX / extentY (that box's half-length and
       half-beam), size - the one figure everything about the damage is scaled by. It is the
       mean of the two extents the way an area would have it, so a station eight times as long as
       it is wide isn't charred right through by a scorch sized for its length - and slenderness,
       the bulk's length over its AVERAGE width (see SECTION_DAMAGE_LONG_END). Average, not the
       box's: a Tinashi's swept wings make its box nearly square, but the hull is a long spine. */
    function measureBulk(hull: Any) { // hull: a Hull (above), left Any here and in the pixel helpers below: their typed-array index reads (alpha[i] >= ...) would need a `!` each under noUncheckedIndexedAccess
        let width = hull.width;
        let height = hull.height;
        let alpha = hull.alpha;
        let count = width * height;
        let i;

        //how deep inside the art each pixel is
        let inside = new Float32Array(count);
        let depths: number[] = [];
        for (i = 0; i < count; i++) {
            if (alpha[i] >= HULL_SOLID_ALPHA) inside[i] = count;
        }
        spreadDistance(width, height, inside, true);
        for (i = 0; i < count; i++) {
            if (inside[i]! > 0) depths.push(inside[i]!);
        }
        depths.sort(function (a, b) { return a - b; });
        let thin = Math.max(2, 0.5 * (depths[depths.length >> 1] || 0));

        //the cores: art deeper than thin. Keep the main one and any other of real size.
        let core = new Uint8Array(count);
        for (i = 0; i < count; i++) core[i] = inside[i]! > thin ? 1 : 0;
        let cores = labelPieces(width, height, core);
        let largest = 0;
        for (i = 1; i < cores.sizes.length; i++) largest = Math.max(largest, cores.sizes[i]!);

        //...and everything within thin of a kept core is bulk
        let toCore = new Float32Array(count);
        for (i = 0; i < count; i++) {
            toCore[i] = cores.labels[i] && cores.sizes[cores.labels[i]!]! >= 0.15 * largest ? 0 : count;
        }
        spreadDistance(width, height, toCore, false);

        let bulk = new Uint8Array(count);
        let bulkCount = 0;
        for (i = 0; i < count; i++) {
            if (alpha[i] < HULL_SOLID_ALPHA || toCore[i]! > thin + 1) continue;
            bulk[i] = 1;
            bulkCount++;
        }
        if (bulkCount < 0.35 * depths.length) {
            for (i = 0; i < count; i++) bulk[i] = alpha[i] >= HULL_SOLID_ALPHA ? 1 : 0;
            bulkCount = depths.length;
        }

        let minX = width, maxX = -1, minY = height, maxY = -1;
        for (i = 0; i < count; i++) {
            if (!bulk[i]) continue;
            let x = i % width;
            let y = (i - x) / width;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
        if (maxX < 0) { //no solid art at all: call the whole image the hull
            minX = 0; maxX = width - 1; minY = 0; maxY = height - 1;
        }

        hull.bulk = bulk;
        hull.centreX = (minX + maxX + 1) / 2 - width / 2;
        hull.centreY = height / 2 - (minY + maxY + 1) / 2;
        hull.extentX = Math.max(1, (maxX - minX + 1) / 2);
        hull.extentY = Math.max(1, (maxY - minY + 1) / 2);
        hull.size = Math.sqrt(hull.extentX * hull.extentY);

        let length = 2 * Math.max(hull.extentX, hull.extentY);
        hull.slenderness = length * length / Math.max(1, bulkCount); //length over average width
    }

    /* One ship's damage map: a canvas the size of its art, opaque, the three colour channels being
       amounts for the sprite shader - RED how much of the hull is torn away, GREEN how charred what
       is left is, BLUE where the torn edge burns. Drawn once per change in what the ship has lost
       (a few milliseconds), never per frame. deeper: the TWO_SECTION factor, or 1. */
    function drawDamageMap(hull: Any, shipId: number, sections: SectionArc[], deeper: number) { // hull: see measureBulk
        let width = hull.width;
        let height = hull.height;
        let alpha = hull.alpha;
        let cut = new Uint8Array(width * height);
        //cut[] marks each torn pixel with the section that took it (1, 2, ... in order) or CUT_DROPPED
        let parts = sections.map(function (section: SectionArc, index: number) {
            return cutSection(hull, shipId, section, sections, cut, deeper, index + 1);
        });
        dropLooseFragments(hull, cut);
        let eased = false;
        parts.forEach(function (part) {
            if (easeSteps(hull, part, cut)) eased = true;
        });
        if (eased) dropLooseFragments(hull, cut); //a stub the easing cut through at its root

        let scorchWidth = Math.max(3, ShipIcon.SECTION_DAMAGE_SCORCH_WIDTH * hull.size);
        let fireWidth = Math.max(2.5, 0.05 * hull.size);
        let firePatch = Math.max(3, 0.08 * hull.size);  //how long a stretch of edge burns or doesn't
        let fireFrom = 0.5 + (0.5 - ShipIcon.SECTION_DAMAGE_FIRE) * 0.75;
        let seed = getDamageSeed(shipId, 0);

        //distance from the nearest torn-away piece of HULL. Faint fringe that went with the tear
        //doesn't count, so the char follows where art really came off.
        let distance = new Float32Array(width * height);
        let i;
        for (i = 0; i < distance.length; i++) distance[i] = cut[i] && alpha[i] >= HULL_PIECE_ALPHA ? 0 : scorchWidth + 2;
        spreadDistance(width, height, distance, false);

        /* The empty space round the torn-away art reads torn as well, out to SECTION_TORN_SPREAD,
           wherever torn art is nearer than art that is left. The shader multiplies the art's alpha
           by (1 - torn), and both textures are filtered: with the map left at 0 out there, it blends
           back toward "intact" across the old silhouette just where the art is fading out over it,
           and the art's dark outline came back as a faint ghost of the lost hull (user, 2026-11-12:
           "lingering outlines of their undamaged hull shapes") - more of it the further out the
           camera, as the mipmaps average wider. Nearer art that is LEFT keeps its own surround at 0,
           so a whole edge isn't thinned. */
        let toTorn = new Float32Array(width * height);
        let toLeft = new Float32Array(width * height);
        for (i = 0; i < toTorn.length; i++) {
            toTorn[i] = cut[i] ? 0 : SECTION_TORN_SPREAD + 1;
            toLeft[i] = !cut[i] && alpha[i] >= HULL_DRAWN_ALPHA ? 0 : SECTION_TORN_SPREAD + 1;
        }
        spreadDistance(width, height, toTorn, false);
        spreadDistance(width, height, toLeft, false);

        let canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        let context = canvas.getContext('2d')!;
        let image = context.createImageData(width, height);
        let px = image.data;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                i = y * width + x;
                let o = i * 4;
                px[o + 3] = 255;
                if (cut[i] || (alpha[i] < HULL_DRAWN_ALPHA && toTorn[i]! <= SECTION_TORN_SPREAD && toTorn[i]! < toLeft[i]!)) {
                    px[o] = 255;
                    continue;
                }

                let d = distance[i]!;
                if (d >= scorchWidth || alpha[i] < HULL_DRAWN_ALPHA) continue;

                //char: darkest against the tear, mottled, fading into clean hull
                let char = 1 - (d - 1) / scorchWidth;
                px[o + 1] = 255 * Math.min(1, char * char * (0.75 + 0.5 * valueNoise(x / 3, y / 3, seed)));

                //fire: a thin glowing rim, alight along some stretches of the tear and dark on others.
                //Only where there is hull behind it to burn - not along a severed antenna.
                if (d < fireWidth + 1 && hull.bulk[i]) {
                    let alight = smoothstep(fireFrom, fireFrom + 0.1, valueNoise(x / firePatch, y / firePatch, seed + 1));
                    let heat = 1 - (d - 1) / fireWidth;
                    px[o + 2] = 255 * alight * heat * heat * (0.55 + 0.45 * valueNoise(x / 1.5, y / 1.5, seed + 2));
                }
            }
        }

        context.putImageData(image, 0, 0);
        return canvas;
    }

    /* Tear one lost section's band off the hull: marks cut[] (1 = gone) for every pixel of the art
       it takes.

       The section is worked in its own frame - p running OUTWARD along its bearing, s along its
       edge. Each line of constant s is walked in from outside the art until it meets the hull's
       BULK (measureBulk); the band is everything from there to a set depth further in, and
       everything outside that point too. So the band follows the silhouette of the hull proper
       all along the section, and whatever thin clutter stood outside that stretch of hull - a
       spike, a blade, a barrel - goes with it rather than being all that is lost. MAX_THROUGH
       caps the depth at a fraction of the bulk the line crosses.

       The band's depth wanders along the edge (RAGGED) and grain breaks it up pixel by pixel, which
       is what leaves the edge torn rather than drawn. Only pixels inside the section's own arc go:
       toward a neighbour that is still intact the band shallows out to nothing, with a little
       reach past the arc's end so the two never meet on a ruled line. Toward a neighbour that is
       lost too it runs full depth to the boundary, or the corner between them would stand proud.

       deeper: the TWO_SECTION factor on a hull with just two outer sections, otherwise 1. mark: what
       this section writes into cut[]. Returns what easeSteps needs to work in the same frame. */
    function cutSection(hull: Any, shipId: number, section: SectionArc, sections: SectionArc[], cut: Any, deeper: number, mark: number) { // hull, cut: see measureBulk
        let width = hull.width;
        let height = hull.height;
        let alpha = hull.alpha;
        let bulk = hull.bulk;
        let cx = width / 2;
        let cy = height / 2;
        let seed = getDamageSeed(shipId, section.location);
        let frame = getSectionFrame(hull, section, sections);
        let dx = frame.dx;
        let dy = frame.dy;

        let size = Math.ceil(Math.hypot(width, height)) + 2; //lines across the art, and steps along each
        let half = size / 2;

        //how far the hull stands out from its middle on this bearing, hence how deep the band: on each
        //line a fraction of how far out THAT stretch of hull stands (a G'Quan's wing loses more than
        //the slim hull forward of it) - though never reckoned at under SECTION_REACH_FLOOR of the full
        //reach, nor the band at under MIN_DEPTH
        let reach = Math.abs(dx) * hull.extentX + Math.abs(dy) * hull.extentY;
        let middleStep = hull.centreX * dx + hull.centreY * dy + half;
        let leastBand = ShipIcon.SECTION_DAMAGE_MIN_DEPTH * deeper * hull.size;
        //the bow or stern of a LONG hull goes deeper (SECTION_DAMAGE_LONG_END): `along` is how squarely
        //this section faces down the hull's length, squared so a diagonal quarter barely moves
        let along = hull.extentX >= hull.extentY ? dx : dy;
        let endDepth = ShipIcon.SECTION_DAMAGE_DEPTH * deeper * (1 + ShipIcon.SECTION_DAMAGE_LONG_END * along * along *
            smoothstep(SECTION_SLENDER_FROM, SECTION_SLENDER_TO, hull.slenderness));
        let faceBand = Math.max(ShipIcon.SECTION_DAMAGE_DEPTH * deeper * reach, leastBand); //the deepest it gets, LONG_END apart
        //a two-section hull's band may also cross more of the hull, up to SECTION_THROUGH_MOST (see TWO_SECTION)
        let through = Math.max(ShipIcon.SECTION_DAMAGE_MAX_THROUGH,
            Math.min(ShipIcon.SECTION_DAMAGE_MAX_THROUGH * deeper, SECTION_THROUGH_MOST));
        let broad = Math.max(6, 0.25 * hull.size);  //the long swells in the band's depth...
        let fine = Math.max(2.5, 0.07 * hull.size); //...and the teeth on them

        let contact = new Int16Array(size);   //per line: the step at which it first meets bulk, -1 if never
        let lineBand = new Float32Array(size); //per line: how deep the band is there
        let weights = new Float32Array(width * height); //per pixel: how far inside the section's arc (for easeSteps)
        let middle = 0.2 * (Math.abs(dy) * hull.extentX + Math.abs(dx) * hull.extentY); //lines this near the bearing's own...
        let face = -1;                                                                  //...set where the section's face is

        for (let si = 0; si < size; si++) {
            let s = si - half + 0.5;
            let first = -1;
            let crossed = 0;
            for (let pi = size - 1; pi >= 0; pi--) {
                let p = pi - half + 0.5;
                let hx = Math.floor(cx + p * dx - s * dy);
                let hy = Math.floor(cy - (p * dy + s * dx)); //canvas rows run down, the frame's v runs up
                if (hx < 0 || hy < 0 || hx >= width || hy >= height || !bulk[hy * width + hx]) continue;
                if (first < 0) first = pi;
                crossed++;
            }
            contact[si] = first;
            if (first < 0) continue;
            if (Math.abs(s) <= middle && first > face) face = first;

            let wander = valueNoise(s / broad, 0, seed) + valueNoise(s / fine, 7, seed) - 1; //-1..1
            let standsOut = Math.max(first + 1 - middleStep, SECTION_REACH_FLOOR * reach);
            let here = Math.max(endDepth * standsOut, leastBand);
            lineBand[si] = Math.min(here * (1 + ShipIcon.SECTION_DAMAGE_RAGGED * wander), through * crossed);
        }

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let i = y * width + x;
                if (alpha[i] === 0 || cut[i]) continue;

                let px = x + 0.5 - cx;
                let py = cy - (y + 0.5);
                let lineIndex = Math.floor(px * -dy + py * dx + half);
                if (contact[lineIndex]! < 0) continue;

                //where this pixel stands in the section's arc: 1 well inside, 0 outside
                let bearing = -mathlib.radianToDegree(Math.atan2((py - hull.centreY) / hull.extentY, (px - hull.centreX) / hull.extentX));
                let off = ((bearing - frame.centre) % 360 + 540) % 360 - 180; //-180..180, positive toward the arc's end
                let edge = frame.halfSpan - Math.abs(off);                     //degrees inside the arc
                let weight;
                if (off >= 0 ? frame.taperEnd : frame.taperStart) {
                    let wobble = frame.margin * 1.2 * (valueNoise(Math.hypot(px, py) / fine, 3, seed) - 0.5);
                    weight = smoothstep(-frame.margin, frame.margin, edge + wobble);
                    if (weight < 1 && frame.wideSpan > frame.halfSpan) {
                        //a narrow arc's wider reach (see getSectionFrame) - but only along the section's own
                        //face, not onto hull that merely looks out the same way from further back (an Omega's
                        //rotating section, seen past its bow). Judged by the band BEFORE a long hull's deeper
                        //ends: that deepening is for the end itself, not licence to reach further round it
                        let behind = face - contact[lineIndex]!;
                        let wide = smoothstep(-frame.margin, frame.margin, frame.wideSpan - Math.abs(off) + wobble) *
                            (1 - smoothstep(faceBand, 2 * faceBand, behind));
                        if (wide > weight) weight = wide;
                    }
                } else {
                    weight = edge >= 0 ? 1 : 0;
                }
                if (weight <= 0) continue;
                weights[i] = weight;

                let inward = contact[lineIndex]! - Math.floor(px * dx + py * dy + half); //steps in from where the hull starts; negative = outside it
                if (inward < 0) {
                    if (weight >= 0.5) cut[i] = mark; //clutter standing off a stretch of hull that is going
                    continue;
                }
                let depth = lineBand[lineIndex]! * weight * (0.7 + 0.3 * valueNoise(x / 2.2, y / 2.2, seed + 1));
                if (depth >= 1 && inward < depth) cut[i] = mark;
            }
        }

        return { dx: dx, dy: dy, size: size, contact: contact, lineBand: lineBand, weights: weights, seed: seed, mark: mark };
    }

    /* Bevel the cliffs in a lost section's torn edge. Where a stretch of hull had pods or a fin
       standing off it, the band was measured from them and ran out before the hull behind (or
       left a stub of the fin's root on it), while the stretch beside, with nothing standing off
       it, lost a strip off the same surface - so the torn edge stepped back at a right angle where
       the pods began (user, 2026-11-12, a Drazi's spine: "smoother with a diagonal line instead").

       So wherever the edge (the outermost hull left on each line, AFTER dropLooseFragments has
       taken the pods) jumps out sharply from one line to the next - a CLIFF, more than half what
       the deeper line lost - the shallower side is bevelled down to it, the edge rising no steeper
       than SECTION_EDGE_SLOPE. The bevel is never taller than what the deeper line lost: it joins
       the torn edge back up to the surface it was torn from, so a Drazi's spine gets a diagonal,
       while a G'Quan's wing standing far out beyond the torn hull only has its torn corner taken
       off, not its root. The ordinary raggedness of the edge is far short of a cliff and is left
       alone. Works in cutSection's frame (part), inside the section's arc. True if it cut anything. */
    function easeSteps(hull: Any, part: Any, cut: Any) {
        let width = hull.width;
        let height = hull.height;
        let alpha = hull.alpha;
        let bulk = hull.bulk;
        let cx = width / 2;
        let cy = height / 2;
        let dx = part.dx;
        let dy = part.dy;
        let size = part.size;
        let half = size / 2;
        let si;

        let pixelAt = function (s: number, pi: number) { //the pixel at step pi of the line through s, -1 if off the art
            let p = pi - half + 0.5;
            let hx = Math.floor(cx + p * dx - s * dy);
            let hy = Math.floor(cy - (p * dy + s * dx));
            return hx < 0 || hy < 0 || hx >= width || hy >= height ? -1 : hy * width + hx;
        };

        let surface = new Float32Array(size); //per line: the step of the outermost hull left on it, Infinity if none
        let lostHere = new Float32Array(size); //...and how much was torn off the hull it belongs to: the tallest bevel it can carry
        for (si = 0; si < size; si++) {
            surface[si] = Infinity;
            if (part.contact[si] < 0) continue;
            let s = si - half + 0.5;
            for (let pi = size - 1; pi >= 0; pi--) {
                let at = pixelAt(s, pi);
                if (at < 0 || !bulk[at] || cut[at]) continue;
                surface[si] = pi;
                //up through the torn-off hull that was joined to it - not across a gap to a pod - and
                //only what THIS section's band tore, never deeper than that band: a cliff in another
                //lost section's edge is that one's to bevel (bevelling against it ate the corners
                //between two lost sections), and a sliver dropped off the side of a spar is no tear
                //(counted, it let the bevel cut through an Alykent's spar at the root)
                let top = pi;
                while (top + 1 < size && (at = pixelAt(s, top + 1)) >= 0 && bulk[at] && cut[at] === part.mark) top++;
                lostHere[si] = Math.min(top - pi, part.lineBand[si]);
                break;
            }
        }

        //per line: how far down its edge is bevelled (a step; Infinity = not at all)
        let bevelTo = new Float32Array(size).fill(Infinity);
        let bevelled = false;
        for (si = 0; si < size; si++) {
            if (surface[si] === Infinity) continue;
            let lost = lostHere[si]!;
            let torn = surface[si]! + lost; //where this line's surface was before the tear
            for (let side = -1; side <= 1; side += 2) {
                let next = si + side;
                if (next < 0 || next >= size || surface[next]! - surface[si]! <= Math.max(2, 0.5 * lost)) continue;
                for (let d = 1; d * SECTION_EDGE_SLOPE < lost; d++) {
                    let line = si + side * d;
                    //hull standing out past where this line's surface was is a fin, a prong, a wing - not
                    //the same surface left whole beside the tear - and keeps its shape
                    if (line < 0 || line >= size || surface[line] === Infinity || surface[line]! > torn + 1) break;
                    let bottom = surface[si]! + d * SECTION_EDGE_SLOPE;
                    if (bottom < bevelTo[line]!) bevelTo[line] = bottom;
                    bevelled = true;
                }
            }
        }
        if (!bevelled) return false;

        let any = false;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let i = y * width + x;
                if (alpha[i] === 0 || cut[i] || !part.weights[i]) continue;

                //the line and step pixelAt reaches this pixel by (it samples on pixel corners, so the
                //pixel's centre sits half a step past it)
                let px = x + 0.5 - cx;
                let py = cy - (y + 0.5);
                let lineIndex = Math.floor(px * -dy + py * dx + half - 0.5);
                if (lineIndex < 0 || lineIndex >= size || bevelTo[lineIndex]! >= surface[lineIndex]!) continue;

                let into = surface[lineIndex]! - Math.floor(px * dx + py * dy + half - 0.5); //steps in from the edge
                let ramp = (surface[lineIndex]! - bevelTo[lineIndex]!) * part.weights[i] * (0.7 + 0.3 * valueNoise(x / 2.2, y / 2.2, part.seed + 1));
                if (into >= 0 && ramp >= 1 && into < ramp) {
                    cut[i] = part.mark;
                    any = true;
                }
            }
        }
        return any;
    }

    /* A section's frame on the hull art: (dx, dy) the unit vector pointing OUT of the hull along
       its bearing (pixels, v up), and its arc as centre / halfSpan in degrees.

       The ARC is read in the hull's OWN PROPORTIONS (cutSection measures each pixel's bearing from
       the middle of the bulk, on the bulk squashed to a square). On a long hull that makes a
       base's 60-degree quarter the forward half of one flank, where that section is, rather than
       a wedge a plain 60-degree ray would carry out of a thin hull almost at once, and it makes a
       capital ship's side arc the whole flank. The direction the band is stripped along is the
       plain bearing: that quarter's edge is the station's flank, and it is torn from the side -
       along a bearing squashed the same way the cut ran nearly down the station's length and took
       the boom off it.

       wideSpan: a NARROW arc also reaches out to SECTION_ARC_FLOOR either side of its centre.
       Squashed to a square, a capital ship's 60-degree bow or stern arc covers only the middle of
       that end of the box, and on a hull whose stern is hollow - a Sharlin's, set well forward of
       its fin tips - that wedge has narrowed to a sliver by the time it reaches the hull. A
       little over 45 degrees is the whole end of the box, which is what the section is on the art.
       cutSection only lets that wider reach take hull lying along the section's own FACE: an
       Omega's rotating section looks forward too, from well inside 52 degrees, and is no part of
       its bow. The flanks' arcs are wider than the floor already, so a side loss still leaves bow
       and stern alone.

       taperStart / taperEnd: whether the band fades out toward that end of the arc - it does unless
       the section next door is lost too (its arc starts or ends on the same bearing). margin is
       the width of that fade, in degrees. */
    function getSectionFrame(hull: Any, section: SectionArc, sections: SectionArc[]) {
        let span = mathlib.getArcLength(section.start % 360, section.end % 360) || 360;
        let centre = mathlib.getArcCentre(section.start, section.end);
        let angle = -mathlib.degreeToRadian(centre); //game bearings run clockwise; setFacing(-facing)

        let meets = function (bearing: number, which: 'start' | 'end') {
            return sections.some(function (other: SectionArc) {
                return other !== section && mathlib.getAngleDistance(other[which], bearing) <= 5;
            });
        };

        return {
            dx: Math.cos(angle),
            dy: Math.sin(angle),
            centre: centre,
            halfSpan: span / 2,
            wideSpan: Math.max(span / 2, SECTION_ARC_FLOOR),
            margin: Math.min(12, span * 0.15),
            taperStart: span < 359 && !meets(section.start, 'end'),
            taperEnd: span < 359 && !meets(section.end, 'start')
        };
    }

    /* Drop the debris. Tearing a band off can leave bits of art joined to nothing - the outer end of
       a fin whose root went, a tooth of the ragged edge - and a loose scrap hanging beside the ship
       reads as a drawing error, not damage. So: split the art into joined-up pieces before and
       after the cut. Where one original piece is now several, the biggest is the ship and stays;
       any other is cut too if it is under SECTION_DAMAGE_FRAGMENT of the hull. A piece that was
       ALREADY separate in the art (a detached pod, a ring) is its own biggest piece and is never
       touched. The faint fringe a dropped piece was drawn with goes with it. */
    function dropLooseFragments(hull: Any, cut: Any) {
        let width = hull.width;
        let height = hull.height;
        let alpha = hull.alpha;
        let i;

        //joined = through art solid enough to be seen holding the two parts together
        let before = new Uint8Array(width * height);
        let after = new Uint8Array(width * height);
        for (i = 0; i < before.length; i++) {
            if (alpha[i] < HULL_PIECE_ALPHA) continue;
            before[i] = 1;
            if (!cut[i]) after[i] = 1;
        }
        let whole = labelPieces(width, height, before);
        let left = labelPieces(width, height, after);

        let owner: number[] = [];   //left piece -> the original piece it came from
        for (i = 0; i < left.labels.length; i++) {
            if (left.labels[i]) owner[left.labels[i]!] = whole.labels[i]!;
        }

        let biggest: number[] = []; //original piece -> the largest piece left of it
        let hullSize = 0;
        for (let piece = 1; piece < left.sizes.length; piece++) {
            let from = owner[piece]!;
            if (biggest[from] === undefined || left.sizes[piece]! > left.sizes[biggest[from]!]!) biggest[from] = piece;
        }
        for (i = 1; i < whole.sizes.length; i++) hullSize += whole.sizes[i]!;

        let limit = ShipIcon.SECTION_DAMAGE_FRAGMENT * hullSize;
        let dropped = new Uint8Array(width * height);
        let any = false;
        for (i = 0; i < left.labels.length; i++) {
            let label = left.labels[i];
            if (!label || biggest[owner[label]!] === label || left.sizes[label]! >= limit) continue;
            cut[i] = CUT_DROPPED;
            dropped[i] = 1;
            any = true;
        }
        if (!any) return;

        for (let pass = 0; pass < 2; pass++) {
            let fringe = [];
            for (let y = 1; y < height - 1; y++) {
                for (let x = 1; x < width - 1; x++) {
                    i = y * width + x;
                    if (cut[i] || alpha[i] === 0 || alpha[i] >= HULL_PIECE_ALPHA) continue;
                    if (dropped[i - 1] || dropped[i + 1] || dropped[i - width] || dropped[i + width]) fringe.push(i);
                }
            }
            for (let f = 0; f < fringe.length; f++) {
                cut[fringe[f]!] = CUT_DROPPED;
                dropped[fringe[f]!] = 1;
            }
        }
    }

    /* The joined-up pieces of a mask (1 per member pixel): { labels, sizes } - labels[pixel] is its
       piece's number (0 = not a member), sizes[number] that piece's pixel count. Joined means
       touching, corners included. */
    function labelPieces(width: number, height: number, member: Uint8Array) {
        let labels = new Int32Array(width * height);
        let sizes = [0];
        let stack = new Int32Array(width * height);

        for (let start = 0; start < labels.length; start++) {
            if (labels[start] || !member[start]) continue;

            let label = sizes.length;
            let count = 0;
            let top = 0;
            stack[top++] = start;
            labels[start] = label;

            while (top > 0) {
                let at = stack[--top]!;
                let ax = at % width;
                let ay = (at - ax) / width;
                count++;

                for (let ny = ay - 1; ny <= ay + 1; ny++) {
                    if (ny < 0 || ny >= height) continue;
                    for (let nx = ax - 1; nx <= ax + 1; nx++) {
                        if (nx < 0 || nx >= width) continue;
                        let next = ny * width + nx;
                        if (labels[next] || !member[next]) continue;
                        labels[next] = label;
                        stack[top++] = next;
                    }
                }
            }
            sizes.push(count);
        }

        return { labels: labels, sizes: sizes };
    }

    /* Two-pass chamfer distance, in place: distance[] comes in 0 at the sources and large everywhere
       else, and leaves as each pixel's distance in pixels from the nearest source. edgeIsSource
       treats everything beyond the image as a source too. */
    function spreadDistance(width: number, height: number, distance: Any, edgeIsSource: boolean) {
        let diagonal = Math.SQRT2;
        let x, y, i, d;

        for (y = 0; y < height; y++) {
            for (x = 0; x < width; x++) {
                i = y * width + x;
                d = distance[i];
                if (d === 0) continue;
                if (edgeIsSource && (x === 0 || y === 0 || x === width - 1 || y === height - 1)) d = Math.min(d, 1);
                if (x > 0) d = Math.min(d, distance[i - 1] + 1);
                if (y > 0) {
                    d = Math.min(d, distance[i - width] + 1);
                    if (x > 0) d = Math.min(d, distance[i - width - 1] + diagonal);
                    if (x < width - 1) d = Math.min(d, distance[i - width + 1] + diagonal);
                }
                distance[i] = d;
            }
        }

        for (y = height - 1; y >= 0; y--) {
            for (x = width - 1; x >= 0; x--) {
                i = y * width + x;
                d = distance[i];
                if (d === 0) continue;
                if (x < width - 1) d = Math.min(d, distance[i + 1] + 1);
                if (y < height - 1) {
                    d = Math.min(d, distance[i + width] + 1);
                    if (x < width - 1) d = Math.min(d, distance[i + width + 1] + diagonal);
                    if (x > 0) d = Math.min(d, distance[i + width - 1] + diagonal);
                }
                distance[i] = d;
            }
        }
    }

    function smoothstep(from: number, to: number, value: number) {
        let t = Math.min(1, Math.max(0, (value - from) / (to - from)));
        return t * t * (3 - 2 * t);
    }

    //Stable per ship and section, so a tear looks the same every poll, every replay and to every player.
    function getDamageSeed(shipId: number, location: number) {
        return (Math.imul(Number(shipId) || 0, 40503) + Math.imul(location + 1, 9973)) | 0;
    }

    //0..1, the same for the same lattice point and seed on every machine (integer maths only).
    function hashUnit(x: number, y: number, seed: number) {
        let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177)) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }

    //Smooth 0..1 noise over the plane; one lattice cell per unit of x and y.
    function valueNoise(x: number, y: number, seed: number) {
        let xi = Math.floor(x);
        let yi = Math.floor(y);
        let fx = x - xi;
        let fy = y - yi;
        fx = fx * fx * (3 - 2 * fx);
        fy = fy * fy * (3 - 2 * fy);
        let a = hashUnit(xi, yi, seed);
        let b = hashUnit(xi + 1, yi, seed);
        let c = hashUnit(xi, yi + 1, seed);
        let d = hashUnit(xi + 1, yi + 1, seed);
        return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }

    const BDEW_HEXES = 20; //the blanket is 20 hexes whatever the ship's BDEW rating - 25 with an Expert ELINT Officer (ew.elintRange)

    /* Blanket EW, drawn as the actual grid hexes it covers rather than a smooth hexagon
       approximating them - same treatment as the straight weapon arcs, so "am I under that
       blanket?" is answered by the hex the ship sits in instead of by eye.

       The hexes a range-20 disc covers do NOT make a clean hexagon: every side of the union is a
       zigzag, and the old smooth outline (a hexagon of circumradius 20.6 hexes, the extra 0.6 there
       to reach the far corner of the 20th hex) cut across those hexes on both sides of it. */
    ShipIcon.prototype.showBDEW = function (this: ShipIcon) {
        let BDEW = window.ew.getBDEW(this.ship);
        if (!BDEW || this.BDEWSprite) {
            return;
        }

        let hexDistance = window.coordinateConverter.getHexDistance();
        //no arc to test - the blanket covers every hex in range, so the region is the whole disc
        //an Expert ELINT Officer's 25% longer reach, off the number the server publishes to every viewer (OFFICERS_PLAN.md Stage 20)
        let loops = buildHexRegion(window.ew.elintRange(this.ship, BDEW_HEXES), hexDistance, function () { return true; });

        let color = window.gamedata.isMyShip(this.ship) ? new THREE.Color(160 / 255, 250 / 255, 100 / 255).convertSRGBToLinear() : new THREE.Color(255 / 255, 157 / 255, 0 / 255).convertSRGBToLinear();

        //Border in the same colour, defining where the blanket stops. It traces the blanket's own
        //zigzag boundary - 246 segments, not the edges of 1261 little hexagons.
        let hexagon = buildRegionOverlay(loops, color, 0.2, color, 0.4);

        //the blanket has to cover its 20 (25) hexes at every zoom, and sit on the grid rather than the sprite
        addGridLockedOverlay(this.mesh, hexagon, getHexAnchor(this).offset);
        this.BDEWSprite = hexagon;

        return null;
    };


    ShipIcon.prototype.hideBDEW = function (this: ShipIcon) {
        this.mesh.remove(this.BDEWSprite);
        disposeOverlay(this.BDEWSprite); //1261 hexes of buffers - see disposeOverlay
        this.BDEWSprite = null;
    };

    // Mine Detection (MDEW) overlay. Mirrors showBDEW, but the detection range is
    // variable: a mine is detected when Detect Mines EW > distance + mine signature,
    // so the radius equals the ship's Detect Mines amount (in hexes) rather than the
    // fixed 20-hex BDEW blanket. Uses a single base colour (#5e338a) for all ships.
    // Hex-mapped like the blanket - the range is a whole number of hexes, so the hexes
    // themselves are what it should be showing.
    ShipIcon.prototype.showMDEW = function (this: ShipIcon) {
        let MDEW = window.ew.getDetectMEW(this.ship);
        if (!MDEW || !window.gamedata.areMinesPresent || this.MDEWSprite) {
            return;
        }

        let hexDistance = window.coordinateConverter.getHexDistance();
        let loops = buildHexRegion(Math.floor(MDEW), hexDistance, function () { return true; });

        // Brightened a touch over BDEW (0.4 fill / stronger border) so the purple reads clearly.
        let color = new THREE.Color(0x5e338a).convertSRGBToLinear();
        let colorBorder = new THREE.Color(0x8c57c1).convertSRGBToLinear();

        //boundary of the detection area, in the lighter purple
        let hexagon = buildRegionOverlay(loops, color, 0.4, colorBorder, 0.7);

        //the detection radius is a hex count - hold it, and sit it on the grid rather than the sprite
        addGridLockedOverlay(this.mesh, hexagon, getHexAnchor(this).offset);
        this.MDEWSprite = hexagon;

        return null;
    };


    ShipIcon.prototype.hideMDEW = function (this: ShipIcon) {
        this.mesh.remove(this.MDEWSprite);
        disposeOverlay(this.MDEWSprite);
        this.MDEWSprite = null;
    };

    /* Where a shot can still go once a target is designated: every hex within `size` of the TARGET
       that also lies inside the SHOOTER's firing arc. A Gravitic's net shows the hexes it could shove
       its target into (size = the weapon's moveDistance); a Particle Repeater's shows where the rest
       of a split burst may spill (size = 1). It hangs off the target's icon, which is why both ships
       have to be passed in.

       Hex-mapped like the weapon arcs: the area is the hexes it actually covers, so its edges land
       on hex boundaries instead of slicing hexes in half and leaving the player to guess which side
       a hex fell on.

       That also disposes of the old construction - a smooth hexagon of (size + 0.6) hexes sliced by
       two WORLD-space THREE.Plane clipping planes through the shooter, plus two more sheared meshes
       to draw the cut edges. The planes belonged to one icon and the geometry to another, so the two
       had to be kept in step across icons that rescale independently; an arc test per hex has no
       such coupling, and the border falls out of the ordinary silhouette routine.

       Arc membership is measured the way weaponManager.isPosOnWeaponArc measures it: the clockwise
       compass bearing of the hex from the shooter's hex, against the weapon's arc turned into world
       bearings by the shooter's facing. getArcs() is ship-frame and already roll-corrected. The
       facing is read off the icon rather than the movement data so the overlay follows what is drawn
       on screen while a ship is animating. */
    ShipIcon.prototype.showTargetedHexagonInArc = function (this: ShipIcon, shooter: Ship, shooterIcon: ShipIcon, system: ShipSystem, size: number, color: ThreeObject = null, opacity: number | null = null) {

        //Check if we already have a sprite for this system, if so, remove it.
        if (this.shipHexagonSpritesMap.has(system)) {
            this.removeTargetedHexagonInArc(system);
        }

        size = Math.floor(size);
        if (isNaN(size) || size < 0) return; //no reach to show

        let hexDistance = window.coordinateConverter.getHexDistance();
        let systemArcs = window.shipManager.systems.getArcs(shooter, system);
        /* Icon space is counter-clockwise and bearings are clockwise, hence the negated facing.
           Rounded because getFacing() reads the sprite's rotation back out of radians and the round
           trip leaves ~1e-14 of dust on it: isInArc rounds the BEARING to a whole degree but compares
           it against the arc bounds raw, so an arc ending a hair under 120 silently drops every hex
           sitting exactly on 120 - the whole edge of the wedge. Facings are multiples of 60 and arcs
           are whole degrees, so rounding is exact, and it puts this in step with
           weaponManager.isPosOnWeaponArc, which takes its facing straight from the movement data. */
        let shooterFacing = mathlib.addToDirection(0, -Math.round(shooterIcon.getFacing()));
        let arcStart = mathlib.addToDirection(systemArcs.start, shooterFacing);
        let arcEnd = mathlib.addToDirection(systemArcs.end, shooterFacing);

        let anchor = getHexAnchor(this);
        let shooterHexCentre = getHexAnchor(shooterIcon).centre;

        /* The region is measured from the TARGET but the arc from the SHOOTER, so unlike every other
           overlay here the bearing is taken in world space - hence the offset back onto the target's
           hex centre. A 360 degree arc keeps every hex: getArcs returns start === end for one, and
           isInArc says yes to everything in that case. */
        let loops = buildHexRegion(size, hexDistance, function (x, y) {
            let bearing = mathlib.getCompassHeadingOfPoint(shooterHexCentre, {
                x: anchor.centre.x + x,
                y: anchor.centre.y + y
            });

            return mathlib.isInArc(bearing, arcStart, arcEnd);
        });

        if (!loops.length) return; //the whole area is outside the arc - nothing to draw

        if (color == null) {
            color = new THREE.Color(0.1, 0.5, 0.1).convertSRGBToLinear()
        }

        if (opacity == null) {
            opacity = 0.3
        }

        //Border in the caller's colour, fully opaque so the boundary carries over the pale fill.
        let hexagon = buildRegionOverlay(loops, color, opacity, color, 1);

        //size is a count of hexes, so grid-lock it like the other range overlays, and anchor it on
        //the target's hex rather than on its sprite
        addGridLockedOverlay(this.mesh, hexagon, anchor.offset);
        this.shipHexagonSpritesMap.set(system, hexagon);
    };

    /* ---- Declared-area overlay -------------------------------------------------------------------
       The hexes a weapon has COMMITTED to, drawn on its own ship's icon and left up until the order
       is withdrawn. A different question from the arcs above, so it gets a different answer: an arc
       says "where COULD this shoot" and lives only while the system is hovered; this says "where IS
       this shot going", in its own colour, for as long as the order stands.

       Any weapon on your own side can raise one - it declares a shape from its own client class
       (Weapon.getDeclaredArea) and PhaseStrategy.syncDeclaredAreas keeps the picture in step with its
       fire orders. The shape is the only thing that varies between weapons, so it is the only thing a
       caller has to name:

         'forward'  the straight line of hexes off the nose   - Planet-Cracker Beam
         'arc'      the weapon's own wedge, out to its reach  - any ordinary directional mount
         'radius'   every hex within reach, arc ignored       - an omnidirectional / area effect

       'arc' and 'radius' include the ship's OWN hex; 'forward' does not, because a beam fired down
       the ship's nose cannot hit the hex it is fired from.

       Everything else in the spec is optional and defaults to what the weapon itself says (see
       resolveDeclaredArea) or, for the outline strength, to what the shape says - so opting a weapon
       in is usually one line: `return { shape: 'arc' };`.

       Built in the icon's LOCAL frame like the firing arcs - axial `a` steps along local direction 0
       and the finished mesh is turned to the ship's facing, so 'forward' is the line off the nose and
       'arc' is the weapon's wedge, whichever way the ship is pointing. */
    const DECLARED_AREA_COLOUR = 0xd8c02a;        //yellow: reads as a declared kill zone, not as one more cobalt arc
    const DECLARED_AREA_FILL_OPACITY = 0.35;

    /* `directional` says whether turning the ship changes the region, and so whether the facing
       belongs in the rebuild signature: a combat pivot must re-aim a 'forward' line or an 'arc'
       wedge, while a 'radius' is symmetric under the 60 degree steps a facing takes and would only
       be rebuilt for nothing.

       `borderOpacity` is the shape's DEFAULT outline strength, which a spec can override. It belongs
       to the shape rather than being one shared number because how hard an outline reads depends on
       how much of it there is: a four-hex line wants a solid edge to be findable at all, while the
       perimeter of a forty-hex blanket at the same strength is a bright ring around the whole map
       - and the fainter the fill, the more the outline is all you see. */
    const DECLARED_AREA_SHAPES: Record<string, { directional: boolean; borderOpacity: number; accept: (spec: ResolvedDeclaredArea) => (x: number, y: number, a: number, b: number) => boolean }> = {
        forward: {
            directional: true,
            borderOpacity: 0.8,
            //starts one hex out - the firing ship's own hex is never a declared target
            accept: function (spec: ResolvedDeclaredArea) {
                return function (x: number, y: number, a: number, b: number) { return b === 0 && a >= 1; };
            }
        },
        arc: {
            directional: true,
            borderOpacity: 0.3,
            accept: function (spec: ResolvedDeclaredArea) {
                //The ship's own hex counts, whatever the arc says - a unit sharing your hex is at
                //range 0, inside every reach, and its bearing is genuinely undefined.
                //
                //The hovered arcs (showRangeArc) fill their centre hex only in the SECTORS the arc
                //bears on, so don't "fix" one to match the other: they answer different questions. A
                //hover arc is a transient legibility aid and its centre is drawn to show which way it
                //points, not what it may hit. A declared area names a shot that has actually been
                //committed, and a unit in the firing ship's own hex is a legal target of it - so the
                //whole hex stays in the region however the arc runs.
                return function (x: number, y: number, a: number, b: number) {
                    if (a === 0 && b === 0) return true;

                    return mathlib.isInArc(bearingFromOrigin(x, y), spec.arcs.start, spec.arcs.end);
                };
            }
        },
        radius: {
            directional: false,
            borderOpacity: 0.3,
            //everything in reach, centre hex included
            accept: function (spec: ResolvedDeclaredArea) {
                return function () { return true; };
            }
        }
    };

    /* A caller's spec filled out with the weapon's own numbers, plus a signature that says whether an
       overlay already on screen is still the right one. Returns null when there is nothing to draw.

       The signature is what makes the sync cheap AND live: syncDeclaredAreas runs on every gamedata
       poll and every SystemDataChanged, so rebuilding blindly would churn geometry constantly, while
       never rebuilding would leave a stale overlay behind a combat pivot (which turns the ship, and so
       turns 'forward' and 'arc' with it) or behind an arc narrowed by a jamming critical. */
    ShipIcon.prototype.resolveDeclaredArea = function (this: ShipIcon, system: ShipSystem, spec: DeclaredAreaSpec) {
        let shape = spec ? DECLARED_AREA_SHAPES[spec.shape] : null;
        if (!shape) return null;

        //Only the 'arc' shape reads the arcs, so only it pays for getArcs - and a system that somehow
        //has none still gets a usable pair rather than throwing on .start below.
        let arcs = spec.arcs;
        if (arcs === undefined && spec.shape === 'arc') arcs = window.shipManager.systems.getArcs(this.ship, system);
        if (!arcs) arcs = { start: 0, end: 0 }; //start === end - isInArc reads that as the full circle

        let resolved = { // signature is filled in below, hence the cast
            shape: spec.shape,
            hexes: spec.hexes === undefined ? getWeaponReachInHexes(system as Weapon) : spec.hexes,
            arcs: arcs,
            //null as well as undefined falls back - getAnimationColourCss returns null for a weapon
            //that declares no animation colour, and THREE.Color(null) is not a colour
            colour: (spec.color === undefined || spec.color === null) ? DECLARED_AREA_COLOUR : spec.color,
            opacity: (spec.opacity === undefined || spec.opacity === null) ? DECLARED_AREA_FILL_OPACITY : spec.opacity,
            borderOpacity: (spec.borderOpacity === undefined || spec.borderOpacity === null) ? shape.borderOpacity : spec.borderOpacity,
            //rounded: getFacing() reads the sprite's rotation back out of radians, and mid-animation it
            //is between facings - see showTargetedHexagonInArc for the same round trip
            facing: shape.directional ? Math.round(this.getFacing()) : 0
        } as ResolvedDeclaredArea;

        resolved.hexes = Math.floor(resolved.hexes);
        if (isNaN(resolved.hexes) || resolved.hexes < 1) return null; //no reach - nothing to show
        resolved.hexes = Math.min(resolved.hexes, MAX_ARC_HEXES); //a nominal range of 100 is "no limit" dressed up as a number

        resolved.signature = [resolved.shape, resolved.hexes, resolved.arcs.start, resolved.arcs.end,
            resolved.colour, resolved.opacity, resolved.borderOpacity, resolved.facing].join('|');

        return resolved;
    };

    ShipIcon.prototype.showDeclaredArea = function (this: ShipIcon, system: ShipSystem, spec: DeclaredAreaSpec) {
        let resolved = this.resolveDeclaredArea(system, spec);

        if (!resolved) {
            this.removeDeclaredArea(system);
            return;
        }

        let existing = this.declaredAreas.get(system.id);
        if (existing && existing.signature === resolved.signature) return; //already up, and still correct

        this.removeDeclaredArea(system);

        let loops = buildHexRegion(resolved.hexes, window.coordinateConverter.getHexDistance(),
            DECLARED_AREA_SHAPES[resolved.shape]!.accept(resolved));

        if (!loops.length) return;

        //border in the same colour, at the shape's own strength (see DECLARED_AREA_SHAPES)
        let colour = new THREE.Color(resolved.colour);
        let overlay = buildRegionOverlay(loops, colour, resolved.opacity, colour, resolved.borderOpacity);

        //Turned to the ship only for the shapes that mean something relative to it. A 'radius' is
        //not one of them, and rotating it would be actively wrong mid-animation, when getFacing()
        //reads back a part-way angle that is not a multiple of 60 and so would tilt the region off
        //the grid.
        if (DECLARED_AREA_SHAPES[resolved.shape]!.directional) overlay.rotation.z = mathlib.degreeToRadian(this.getFacing());

        //measured in hexes, so grid-locked and anchored on the hex rather than on the sprite
        addGridLockedOverlay(this.mesh, overlay, getHexAnchor(this).offset);
        this.declaredAreas.set(system.id, { mesh: overlay, signature: resolved.signature });
    };

    ShipIcon.prototype.removeDeclaredArea = function (this: ShipIcon, system: ShipSystem) {
        let existing = this.declaredAreas.get(system.id);
        if (!existing) return;

        this.mesh.remove(existing.mesh);
        disposeOverlay(existing.mesh);
        this.declaredAreas.delete(system.id);
    };

    ShipIcon.prototype.removeTargetedHexagonInArc = function (this: ShipIcon, system: ShipSystem) {
        if (this.shipHexagonSpritesMap.has(system)) {
            this.mesh.remove(this.shipHexagonSpritesMap.get(system));
            disposeOverlay(this.shipHexagonSpritesMap.get(system));
            this.shipHexagonSpritesMap.delete(system);
        }
    }

    //Map.forEach hands over (value, key), so the first argument is the MESH and the second the system
    //it was drawn for - the parameter names here used to say the opposite. Called on phase teardown,
    //so the map is emptied too rather than left holding every mesh the phase ever drew.
    ShipIcon.prototype.removeHexagonArcs = function (this: ShipIcon) {
        this.shipHexagonSpritesMap.forEach(function (this: ShipIcon, hexagon) {
            this.mesh.remove(hexagon);
            disposeOverlay(hexagon);
        }, this);

        this.shipHexagonSpritesMap.clear();
    };

    /* ---- Energy Draining Field overlay ---------------------------------------------------------
       WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 2.1, Stage 4). A translucent disc around a
       unit projecting an Energy Draining Field, so the thing that is costing everyone a to-hit
       penalty and draining their thrust is actually visible on the map.

       ⚠️ NOT drawn from gamedata.edfHexes. That map is COLLAPSED by hex and by team - it is built
       for the penalty arithmetic and cannot say which source a hex came from - so drawing from it
       would fuse two overlapping fields into one shapeless blob with no border between them. Each
       source draws its own disc; where two overlap the fills compound, which reads correctly.

       ⚠️ The radius comes off the SYSTEM as effectiveRadius, published by the server after
       criticals and boost. Do not recompute it here: mirroring the crit ladder would be a second
       implementation of a rule that changes.

       Standing, not hover-only: an EDF is a persistent feature of the board, unlike a weapon arc.
       One overlay per icon.

       ⭐⭐ RETURNS TRUE ONLY WHEN IT ACTUALLY REDREW, AND REDRAWS ONLY WHEN SOMETHING CHANGED
       (user, 2026-09-04: "gate the expensive processes"). syncAllEdfFields runs on EVERY poll of
       the game, and buildHexRegion sweeps the whole range-N square and builds fresh geometry
       every time it is called - at radius 8 that is 289 hex tests, a new BufferGeometry and a
       disposal, for a disc pixel-identical to the one already on screen. A disc is fully
       described by its RADIUS and the HEX it is anchored on, so those two are the cache key.
       ⚠️ The return value is also what stops a standing field waking the idle-gated render loop
       on every poll (trap 10 in reverse): requestRender is for changes, and nothing changed. */
    ShipIcon.prototype.showEdfField = function (this: ShipIcon, radius: number, color?: ThreeObject, opacity?: number | null) {
        radius = Math.floor(radius);
        if (isNaN(radius) || radius < 0) return this.removeEdfField();

        //Anchored on the hex rather than on the sprite - the icon is nudged off centre in a
        //stacked hex and sits between hexes mid-animation. Resolved before the cache test
        //because the hex it lands on is half of the key.
        let anchor = getHexAnchor(this);
        let key = radius + '@' + Math.round(anchor.centre.x) + ',' + Math.round(anchor.centre.y);
        if (this.edfFieldSprite && this.edfFieldKey === key) return false; //identical disc already up

        this.removeEdfField();

        let hexDistance = window.coordinateConverter.getHexDistance();
        //A full disc: every hex within range is in, the projecting unit's own hex included.
        let loops = buildHexRegion(radius, hexDistance, function () { return true; });
        if (!loops.length) return false;

        if (color == null) color = new THREE.Color(0.55, 0.15, 0.75).convertSRGBToLinear();
        if (opacity == null) opacity = 0.1; //it can cover a lot of board - keep it faint

        //Border at a higher opacity than the fill so the edge of the field is readable at a glance,
        //which is the number that actually matters when plotting a course around it.
        let hexagon = buildRegionOverlay(loops, color, opacity, color, 0.55);

        //Measured in hexes, so grid-locked (see normaliseGridLockedChildren).
        addGridLockedOverlay(this.mesh, hexagon, anchor.offset);
        this.edfFieldSprite = hexagon;
        this.edfFieldKey = key;
        this.updateEdfFieldZ();
        return true;
    };

    /* Hold the disc at EDF_FIELD_Z in WORLD space however the parent icon rises - see the
       constant. Called from showEdfField and from both places that move the icon's z.
       normaliseGridLockedChildren only ever touches x, y and scale, so this is not fighting it. */
    ShipIcon.prototype.updateEdfFieldZ = function (this: ShipIcon) {
        if (!this.edfFieldSprite) return;
        this.edfFieldSprite.position.z = EDF_FIELD_Z - this.mesh.position.z;
    };

    /* Returns whether it removed anything, so callers can tell a real change from a no-op. */
    ShipIcon.prototype.removeEdfField = function (this: ShipIcon) {
        if (!this.edfFieldSprite) return false;
        this.mesh.remove(this.edfFieldSprite);
        disposeOverlay(this.edfFieldSprite);
        this.edfFieldSprite = null;
        this.edfFieldKey = null;
        return true;
    };

    ShipIcon.prototype.positionAndFaceIcon = function (this: ShipIcon, offset: Point) {
        let movement = this.getLastMovement();
        let gamePosition = window.coordinateConverter.fromHexToGame(movement.position);

        if (offset) {
            gamePosition.x += offset.x;
            gamePosition.y += offset.y;
        }

        let facing = mathlib.hexFacingToAngle(movement.facing);
        let heading = mathlib.hexFacingToAngle(movement.heading);

        this.setPosition(gamePosition);
        this.setFacing(-facing);
        this.setHeading(-heading);

    };

    return ShipIcon;
}
