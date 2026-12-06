// Port of client/renderer/animationStrategy/animation/effects/SystemDestroyedEffect.js (published as
// window.SystemDestroyedEffect). Floating "SYSTEM DESTROYED"-style texts over the map during a
// replay, nudged apart in time when several land in one hex. TextSprite is read from window at
// call time.
import { coordinateConverter } from '../../../../lib/coordinateConverter';
import { inheritLegacyConstructor, legacyPrototype } from '../../../../legacyCompat';
import type { Point } from '../../../../types/geometry';
import type { ThreeObject } from '../../../../types/three';
import type { AnimationConstructor } from '../Animation';
import { placeText3D, releaseText3D, type TextScene } from '../../../text3D';
import { replaySettings } from '../../../replaySettings';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type TextSprite = InstanceType<Window['TextSprite']>;

interface DestroyedText { time: number; position: Point; sprite: TextSprite }
interface SectionLoss { shipId: unknown; location: unknown; time: number }
export interface DestroyedName { name: string; structure?: unknown; section?: { shipId: unknown; location: unknown } | null; craft?: { shipId: unknown; systemId: unknown } | null }
/** A fighter (a flight's craft) this effect announces destroyed, and when (see getCraftLosses). */
export interface CraftLoss { shipId: unknown; systemId: unknown; time: number }

export function createSystemDestroyedEffect(Animation: AnimationConstructor) {

    class SystemDestroyedEffect extends Animation {
        declare scene: ThreeObject;
        declare duration: number;
        declare fadeOutSpeed: number;
        declare velocity: number;
        declare destroyedTexts: DestroyedText[];
        declare sectionLosses: SectionLoss[];
        declare craftLosses: CraftLoss[];

        constructor(scene: ThreeObject) {
            super();

            this.scene = scene;

            this.duration = 1000;
            this.fadeOutSpeed = 2000;
            this.velocity = 0.1;
            this.destroyedTexts = [];
            this.sectionLosses = []; //see getSectionLosses
            this.craftLosses = []; //see getCraftLosses
        }

        override cleanUp(): void {
            this.destroyedTexts.forEach(destroyedText => {
                releaseText3D(destroyedText.sprite.mesh); // 3D: its holder (text3D.ts)
                this.scene.remove(destroyedText.sprite.mesh);
                destroyedText.sprite.destroy();
            }, this);

            this.destroyedTexts = []; // ts-client-fixes: legacy reset it to an object, so add()/render() after cleanUp() threw
        }

        add(position: Point, names: DestroyedName | DestroyedName[] | null | undefined, time: number, type = 'destroyed'): void {
            const list = ([] as Array<DestroyedName | null | undefined>).concat(names);

            let color = 'rgba(206, 19, 10, 1)';
            if (type == 'crit') color = 'rgba(255, 129, 33, 0.7)';

            (list.filter(Boolean) as DestroyedName[]).forEach(name => {
                const textTime = changeTimeIfNeccessary(position, time, this.destroyedTexts);
                this.destroyedTexts.push({
                    time: textTime,
                    position: coordinateConverter.fromHexToGame(coordinateConverter.fromGameToHex(position)),
                    sprite: getSprite(name, position, this.scene, color, type)
                });
                if (name.section) {
                    this.sectionLosses.push({ shipId: name.section.shipId, location: name.section.location, time: textTime });
                }
                if (name.craft) {
                    this.craftLosses.push({ shipId: name.craft.shipId, systemId: name.craft.systemId, time: textTime });
                }
            }, this);
        }

        /* The sections (non-primary structure blocks) this effect announces as destroyed, each with the
           time its text appears - which is when the killing shot lands, after any nudge to keep texts in
           the same hex apart. The replay tears the section off the hull art at that same moment. */
        getSectionLosses(): SectionLoss[] {
            return this.sectionLosses;
        }

        /* The fighters this effect announces destroyed, each with the time its text pops (the killing shot
           landing): the replay fades the fighter out then (ReplayAnimationStrategy.animateFighterLoss). */
        getCraftLosses(): CraftLoss[] {
            return this.craftLosses;
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown): void {
            const t = total as number;
            const z = zoom as number;
            this.destroyedTexts.forEach(text => {
                const time = text.time;
                const sprite = text.sprite;

                // the simultaneous replay (replaySettings.ts) shows no damage texts
                if (replaySettings.simultaneous || t < time || t > time + this.duration + this.fadeOutSpeed) {
                    sprite.setOpacity(0);
                    return;
                }

                sprite.setScale(z, z);
                const ellapsedTime = t - time;
                // 3D: facing the player, over the game (text3D.ts); 2D: on the board, rising up it
                const page = (window as unknown as { webglScene?: TextScene }).webglScene;
                if (!placeText3D(sprite.mesh, text.position, this.velocity * z * ellapsedTime, page)) {
                    const newPos = {
                        ...text.position,
                        y: text.position.y + this.velocity * z * ellapsedTime
                    };
                    sprite.setPosition(newPos);
                }

                const fadeTime = t - (time + this.duration);

                if (fadeTime < 0) {
                    sprite.setOpacity(1);
                } else {
                    const opacity = 1 - fadeTime / this.fadeOutSpeed;
                    sprite.setOpacity(opacity);
                }

            }, this);
        }

        getDuration(): number {
            return 0;
        }
    }

    inheritLegacyConstructor(SystemDestroyedEffect);
    legacyPrototype(SystemDestroyedEffect, ['cleanUp', 'add', 'getSectionLosses', 'getCraftLosses', 'render', 'getDuration']);

    const getSprite = (name: DestroyedName, position: Point, scene: ThreeObject, color: string, type: string): TextSprite => {
        let size = '18px';
        if (name.structure) size = '24px';
        if (type == 'crit') size = '14px';

        // (The legacy code had identical structure/non-structure branches here; see the plan.)
        const sprite = new window.TextSprite(name.name.toUpperCase(), color, 500, { fontSize: size, size: 512 });

        sprite.setPosition(position);
        sprite.setOpacity(0);
        scene.add(sprite.mesh);

        return sprite;
    };

    const changeTimeIfNeccessary = (position: Point, time: number, texts: DestroyedText[]): number => {

        const inSameHex = getInSameHex(position, texts);

        if (inSameHex.length === 0) {
            return time;
        }

        while (isTooClose(time, inSameHex)) {
            time += 200;
        }

        return time;
    };

    const getInSameHex = (position: Point, texts: DestroyedText[]): DestroyedText[] => {
        const gamePosition = coordinateConverter.fromGameToHex(position);

        return texts.filter(text => coordinateConverter.fromGameToHex(text.position).equals(gamePosition));
    };

    const isTooClose = (time: number, texts: DestroyedText[]): boolean => {
        return texts.some(text => text.time - time < 200 && text.time - time > -200);
    };

    return SystemDestroyedEffect;
}
