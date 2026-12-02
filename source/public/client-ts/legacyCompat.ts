/**
 * Helpers that keep ported TS code observably identical to the legacy JS it replaces
 * (.claude/skills/ts-port/SKILL.md, incremental swapping). Unported legacy code keeps running against
 * the TS objects, so anything it could notice has to match, not just return values.
 */

/**
 * Resolve `name` the way a bare identifier in a legacy script does: the global's current value,
 * or a ReferenceError if no such global exists. Only for legacy code that refers to globals which
 * may not exist (usually latent bugs in code nobody calls), so the TS port fails the same way.
 * Typed by name: a `Window` global's own type, or a `LegacyBareGlobals` entry (legacyGlobals.d.ts).
 */
export function legacyBareGlobal<K extends keyof LegacyBareGlobals & string>(name: K): LegacyBareGlobals[K] {
    if (!(name in globalThis)) {
        throw new ReferenceError(`${name} is not defined`);
    }
    return (globalThis as unknown as LegacyBareGlobals)[name];
}

/**
 * Assign to `name` the way a legacy strict-mode script assigning to an UNDECLARED identifier does:
 * a ReferenceError unless a global of that name exists, in which case the global is overwritten.
 * Returns the value, so the port can keep reading it from a local.
 */
export function legacyAssignBareGlobal<T>(name: string, value: T): T {
    if (!(name in globalThis)) {
        throw new ReferenceError(`${name} is not defined`);
    }
    (globalThis as Record<string, unknown>)[name] = value;
    return value;
}

/**
 * For a subclass ported from `Sub.prototype = Object.create(Parent.prototype)` (with no
 * `constructor` reset): remove the class prototype's own `constructor`, so `sub.constructor`
 * resolves to the parent class exactly as it did in the legacy code. `new Sub()` and `super()`
 * don't use this property, so the class itself is unaffected.
 */
export function inheritLegacyConstructor(cls: { prototype: object }): void {
    delete (cls.prototype as { constructor?: unknown }).constructor;
}

/**
 * Make a class's prototype look like a legacy `Foo.prototype.bar = function () {}` prototype.
 *
 * ES class methods are non-enumerable, but methods assigned onto a legacy prototype are
 * enumerable. That shows up in `for...in` and in jQuery's `$.extend`, which walk inherited
 * enumerable properties. This redefines the listed prototype properties as enumerable, writable
 * and configurable, in the given order, so that `for...in` over an instance lists them exactly as
 * the legacy prototype did. `constructor` stays non-enumerable, as it was on the legacy prototype.
 *
 * `order` must name every own prototype property except `constructor`, in the legacy file's
 * assignment order. Throws if it doesn't, so a method added later can't be silently forgotten.
 */
export function legacyPrototype(cls: { prototype: object }, order: readonly string[]): void {
    const proto = cls.prototype;
    // 'constructor' is only listed when the legacy file ASSIGNED it (`Foo.prototype.constructor = Foo`
    // after Object.create), which made it an enumerable own property; it then gets redefined as one.
    const actual = Object.getOwnPropertyNames(proto).filter((name) => name !== 'constructor' || order.includes('constructor'));
    const missing = actual.filter((name) => !order.includes(name));
    const unknown = order.filter((name) => !actual.includes(name));
    if (missing.length > 0 || unknown.length > 0) {
        throw new Error(
            `legacyPrototype: order list out of date (missing: ${missing.join(', ') || '-'}; unknown: ${unknown.join(', ') || '-'})`
        );
    }

    for (const name of order) {
        const descriptor = Object.getOwnPropertyDescriptor(proto, name);
        if (!descriptor) continue;
        delete (proto as Record<string, unknown>)[name];
        Object.defineProperty(proto, name, {
            value: descriptor.value,
            enumerable: true,
            writable: true,
            configurable: true
        });
    }
}
