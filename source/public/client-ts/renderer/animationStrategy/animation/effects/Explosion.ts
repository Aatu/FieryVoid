// Port of client/renderer/animationStrategy/animation/effects/Explosion.js (published as
// window.Explosion). Every particle explosion in the game: gas, glow, emp and pillar types.
//
// ⚠️ A CONSTRUCTOR FUNCTION, NOT A CLASS, and not only for key order: it sets its fields and THEN
// calls ParticleAnimation's constructor, which calls this.create() - and create() reads those
// fields (type, size, position...). A class must call super() first, so create() would run on an
// unset object. BaseParticle is read from window at call time, like the legacy bare global.
import { mathlib } from '../../../../mathlib';
import type { ThreeObject } from '../../../../types/three';
import type { ParticleAnimation, ParticleAnimationConstructor } from '../ParticleAnimation';
import { scatterIn3D } from '../../../particleStreaks3D';

export interface ExplosionArgs {
    position?: { x: number; y: number };
    time?: number;
    type?: string;
    size?: number;
    speed?: number;
    ring?: boolean;
    duration?: number;
    color?: ThreeObject;
    movement?: { x: number; y: number };
    seed?: unknown;
    [other: string]: unknown;
}

export interface Explosion extends ParticleAnimation {
    position: { x: number; y: number };
    time: number;
    type: string;
    size: number;
    speed: number;
    ring: boolean;
    duration: number | undefined;
    movement: { x: number; y: number };
    createGlow(): void;
    createGas(): void;
    createPillar(): void;
    createEMP(): void;
    createWhiteCenter(size: number, opacity?: number): void;
    createShootOffs(amount: number, radius: number, args?: ShootOffArgs): void;
    createShootOff(radius: number, args?: ShootOffArgs): void;
    createPillars(amount: number, radius: number): void;
    createCore(radius: number, texture: number): void;
    createEmpGlow(amount: number, radius: number): void;
    createEmpCore(radius: number, texture: number): void;
    createMain(amount: number, radius: number): void;
    createMainGlow(amount: number, radius: number): void;
}

interface ShootOffArgs {
    fadeInSpeed?: number;
    fadeOutAt?: number;
    fadeOutSpeed?: number;
    angle?: number;
    target?: { x: number; y: number };
    position?: { x: number; y: number };
    color?: ThreeObject;
    activationTime?: number;
}

export interface ExplosionConstructor {
    new (emitterContainer: ThreeObject, args?: ExplosionArgs): Explosion;
    prototype: Explosion;
}

/** Texture atlas slots, read from window.BaseParticle when used (the legacy bare global). */
function textures() {
    return window.BaseParticle.prototype.texture;
}

/** The legacy IIFE: reads its base class while loading. */
export function createExplosion(ParticleAnimation: ParticleAnimationConstructor): ExplosionConstructor {

    const Explosion = function Explosion(this: Explosion, emitterContainer: ThreeObject, args?: ExplosionArgs) {
        if (!args) args = {};

        this.position = args.position || { x: 0, y: 0 };
        this.time = args.time || 0;
        this.type = args.type || 'gas';
        this.size = args.size || 16;
        this.speed = args.speed || 1;
        this.ring = args.ring || false;
        this.duration = args.duration;
        this.color = args.color;

        this.movement = args.movement || { x: 0, y: 0 };

        ParticleAnimation.call(this, emitterContainer, args.seed);
    } as unknown as ExplosionConstructor;

    Explosion.prototype = Object.create(ParticleAnimation.prototype);

    Explosion.prototype.create = function (this: Explosion): void {
        ParticleAnimation.prototype.create.call(this);

        switch (this.type) {
            case 'gas':
                this.createGas();
                break;

            case 'glow':
                this.createGlow();
                break;

            case 'emp':
                this.createEMP();
                break;

            case 'pillar':
                this.createPillar();
                break;
            default:
                this.createGas();
                break;
        }
    };

    Explosion.prototype.createGlow = function (this: Explosion): void {

        const amount = 3;

        this.createMainGlow(amount, this.size);
        this.createCore(this.size, textures().glow);
        this.createWhiteCenter(this.size * 2, 0.8);
    };

    Explosion.prototype.createGas = function (this: Explosion): void {
        let amount = Math.ceil(this.size / 4);
        if (amount > 6) {
            amount = 6;
        }

        const shootoffs = Math.ceil(Math.random() * 20 + 10);

        this.createShootOffs(shootoffs, this.size);
        this.createMainGlow(Math.ceil(amount / 2), this.size);
        this.createCore(this.size, textures().glow);
        this.createMain(amount, this.size);
        this.createWhiteCenter(this.size * 2, 0.5);
    };

    Explosion.prototype.createPillar = function (this: Explosion): void {
        let amount = Math.ceil(this.size / 4);
        if (amount > 6) {
            amount = 6;
        }

        const shootoffs = Math.ceil(Math.random() * 20 + 10);

        this.createPillars(shootoffs, this.size);
        this.createMainGlow(Math.ceil(amount / 2), this.size);
    };

    Explosion.prototype.createEMP = function (this: Explosion): void {
        let amount = Math.ceil(this.size / 4);
        if (amount > 6) {
            amount = 6;
        }

        this.createEmpGlow(Math.ceil(amount / 2), this.size);
        this.createWhiteCenter(this.size * 4, 0.5);
        this.createEmpCore(this.size, textures().gas);
    };

    Explosion.prototype.createWhiteCenter = function (this: Explosion, size: number, opacity?: number): void {

        if (!opacity) {
            opacity = 1.0;
        }

        const activation = this.time;
        const fadeInSpeed = 100;
        const fadeOutAt = activation + fadeInSpeed;

        this.emitterContainer.getParticle(this).setSize(size / 4)
            .setOpacity(opacity).setFadeIn(activation, fadeInSpeed).setFadeOut(fadeOutAt, 500).setColor({ r: 1, g: 1, b: 1 }).setPosition({ x: this.position.x, y: this.position.y }).setTexture(textures().glow).setActivationTime(activation);
    };

    Explosion.prototype.createShootOffs = function (this: Explosion, amount: number, radius: number, args: ShootOffArgs): void {
        while (amount--) {
            this.createShootOff(radius, args);
        }
    };

    Explosion.prototype.createShootOff = function (this: Explosion, radius: number, args?: ShootOffArgs): void {
        if (!args) {
            args = {};
        }

        const size = radius;

        const particle = this.emitterContainer.getParticle(this);
        const activationTime = this.time + Math.floor(Math.random() * 30 / this.speed);
        const fadeInSpeed = args.fadeInSpeed || Math.random() * 50 + 25;
        const fadeOutAt = args.fadeOutAt || activationTime + Math.floor(Math.random() * 50 / this.speed);
        const fadeOutSpeed = args.fadeOutSpeed || Math.random() * 500 / this.speed + 250 / this.speed;
        const angle = args.angle || Math.floor(Math.random() * 360);
        const speed = (Math.random() * 0.2 + 0.1) * this.speed * this.size * 0.01;

        const target = args.target || mathlib.getPointInDirection(speed, -angle, 0, 0, true);
        const position = args.position || this.position;
        const color = args.color || getYellowColor();

        particle.setSize(Math.floor(Math.random() * size / 2) + size / 2).setOpacity(Math.random() * 0.8 + 0.2).setFadeIn(activationTime, fadeInSpeed).setFadeOut(fadeOutAt, fadeOutSpeed).setColor(color).setPosition({ x: position.x, y: position.y }).setVelocity(target).setAngle(angle).setTexture(textures().bolt).setActivationTime(activationTime);
        scatterIn3D(particle); // 3D: flies off at a random tilt (particleStreaks3D.ts)
    };

    Explosion.prototype.createPillars = function (this: Explosion, amount: number, radius: number): void {
        const size = radius;
        while (amount--) {
            const particle = this.emitterContainer.getParticle(this);
            const activationTime = this.time + Math.floor(Math.random() * 30 / this.speed);
            const fadeOutAt = activationTime + Math.floor(Math.random() * 50 / this.speed);

            const angle = Math.floor(Math.random() * 360);
            const target = mathlib.getPointInDirection(0.1, -angle, 0, 0);

            particle.setSize(Math.floor(Math.random() * size) + size / 2).setOpacity(Math.random() * 0.1 + 0.9).setFadeIn(activationTime, Math.random() * 50 + 25).setFadeOut(fadeOutAt, Math.random() * 500 / this.speed + 250 / this.speed).setColor(getYellowColor()).setPosition({ x: this.position.x, y: this.position.y }).setVelocity(target).setAngle(angle).setTexture(textures().bolt).setActivationTime(activationTime);
            scatterIn3D(particle);

            // ⚠️ createShootOff ignores args.activationTime (see TYPESCRIPT_CLIENT_REFACTOR.md).
            this.createShootOff(radius, {
                angle: angle,
                activationTime: activationTime
            });
        }
    };

    Explosion.prototype.createCore = function (this: Explosion, radius: number, texture: number): void {
        const size = radius;

        const particle = this.emitterContainer.getParticle(this);
        const activationTime = this.time + Math.random() * 0.005 / this.speed;
        const fadeOutAt = activationTime + Math.random() * 0.02 / this.speed + 0.03 / this.speed;

        particle.setSize(Math.floor(Math.random() * size) + size / 2).setOpacity(Math.random() * 0.2 + 0.6).setFadeIn(activationTime, Math.random() * 0.005 + 0.0025).setFadeOut(fadeOutAt, Math.random() * 0.05 / this.speed + 0.025 / this.speed).setColor(getCoreColor()).setPosition({
            x: this.position.x,
            y: this.position.y
        }).setAngle(45).setTexture(texture).setVelocity(this.movement).setAngle(Math.floor(Math.random() * 360)).setAngleChange(Math.floor(Math.random() * 20 * this.speed) - 10 * this.speed).setActivationTime(activationTime);
    };

    Explosion.prototype.createEmpGlow = function (this: Explosion, amount: number, radius: number): void {
        const size = radius * 2;
        while (amount--) {
            const particle = this.emitterContainer.getParticle(this);
            const activationTime = this.time;
            const fadeOutAt = activationTime;

            particle.setSize(size).setSizeChange(0.004 * this.size).setOpacity(Math.random() * 0.1 + 0.2).setFadeIn(activationTime, Math.random() * 0.005 + 0.0025).setFadeOut(fadeOutAt, (Math.random() * 200 + 800) / this.speed).setColor(this.getWeaponColor()).setVelocity(this.movement).setPosition({ x: this.position.x, y: this.position.y }).setTexture(textures().glow).setActivationTime(activationTime);
        }
    };

    Explosion.prototype.createEmpCore = function (this: Explosion, radius: number, texture: number): void {
        const size = radius;

        const particle = this.emitterContainer.getParticle(this);
        const activationTime = this.time;
        const fadeOutAt = activationTime;

        particle.setSize(size * 0.9).setSizeChange(0.0039 * this.size).setOpacity(Math.random() * 0.1 + 0.3).setFadeIn(activationTime, 0.1).setFadeOut(fadeOutAt, (Math.random() * 200 + 800) / this.speed).setColor(getCoreColor()).setPosition({
            x: this.position.x,
            y: this.position.y
        }).setAngle(45).setTexture(texture).setVelocity(this.movement).setAngle(Math.floor(Math.random() * 360)).setAngleChange(5 * this.speed).setActivationTime(activationTime);
    };

    Explosion.prototype.createMain = function (this: Explosion, amount: number, radius: number): void {
        const size = radius;
        while (amount--) {
            const particle = this.emitterContainer.getParticle(this);
            const activationTime = this.time + Math.floor(Math.random() * 300 / this.speed);
            const fadeOutAt = activationTime + Math.floor(Math.random() * 500 / this.speed);

            particle.setSize(Math.floor(Math.random() * size) + size / 2).setSizeChange(this.size * 0.003).setOpacity(Math.random() * 0.1 + 0.05).setFadeIn(activationTime, Math.random() * 50 + 25).setFadeOut(fadeOutAt, Math.random() * 500 / this.speed + 500 / this.speed).setColor(this.getRandomColor()).setPosition({
                x: this.position.x + (Math.floor(Math.random() * radius) - radius) / 8,
                y: this.position.y + (Math.floor(Math.random() * radius) - radius) / 8
            }).setVelocity(this.movement).setAngle(Math.floor(Math.random() * 360))
                .setActivationTime(activationTime).setTexture(textures().gas);
        }
    };

    Explosion.prototype.createMainGlow = function (this: Explosion, amount: number, radius: number): void {
        const size = radius * 2;
        while (amount--) {
            const particle = this.emitterContainer.getParticle(this);
            const activationTime = this.time + Math.floor(Math.random() * 0.03 / this.speed);
            const fadeOutAt = this.duration ? activationTime + this.duration : activationTime + Math.floor(Math.random() * 0.05 / this.speed);

            particle.setSize(Math.floor(Math.random() * size) + size / 2).setOpacity(Math.random() * 0.1 + 0.4).setFadeIn(activationTime, Math.random() * 0.005 + 0.0025).setFadeOut(fadeOutAt, (Math.random() * 200 + 800) / this.speed).setColor(this.getRandomColor()).setVelocity(this.movement).setPosition({ x: this.position.x, y: this.position.y }).setTexture(textures().glow).setActivationTime(activationTime);
        }
    };

    // ⚠️ setRGB takes 0-1; 255 is an over-bright "white" (see TYPESCRIPT_CLIENT_REFACTOR.md).
    function getCoreColor(): ThreeObject {
        return new window.THREE.Color().setRGB(255, 255, 255);
    }

    function getYellowColor(): ThreeObject {
        return new window.THREE.Color().setRGB(1, (Math.floor(Math.random() * 20) + 235) / 255, (Math.floor(Math.random() * 10) + 130) / 255);
    }

    return Explosion;
}
