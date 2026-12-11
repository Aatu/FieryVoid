/**
 * Legacy vs TS: the ported system and weapon class files (batch 21 on), through the shared harness in
 * support/classFiles.ts: prototype shapes, ships built through Ship + SystemFactory, every class constructed
 * and every own prototype method called with arguments chosen by parameter name, call logs and state.
 *
 * To add a ported class file: add it to FILES with the still-legacy class files it needs at call time.
 * CLASSFILE_STATS=<file> writes the guard numbers.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classFileScenario, legacyClassWorld, newStats, tsClassWorld, type ClassFileStats } from './support/classFiles';
import { toPlain } from './support/plain';

const FILES: Record<string, string[]> = {
    'client/model/system/baseSystems.js': ['client/model/system/defensive.js'],
    'client/model/system/defensive.js': ['client/model/system/baseSystems.js'],
    'client/model/weapon/ammo.js': [],
    'client/model/weapon/ammoWeapons.js': [],
    'client/model/weapon/laser.js': [],
    'client/model/weapon/particle.js': [],
    'client/model/weapon/matter.js': [],
    'client/model/weapon/plasma.js': [],
    'client/model/weapon/special.js': [],
    'client/model/weapon/supportWeapons.js': ['client/model/system/defensive.js'],
    'client/model/weapon/torpedo.js': [],
    'client/model/weapon/pulse.js': ['client/model/weapon/particle.js'],
    'client/model/weapon/electromagnetic.js': ['client/model/weapon/particle.js', 'client/model/weapon/pulse.js'],
    'client/model/weapon/aoe.js': [],
    'client/model/weapon/molecular.js': [],
    'client/model/weapon/antimatter.js': [],
    'client/model/weapon/gravitic.js': ['client/model/weapon/particle.js', 'client/model/weapon/pulse.js'],
    'client/model/weapon/missile.js': [],
    'client/model/weapon/ion.js': [],
    'client/model/weapon/customs.js': ['client/model/weapon/laser.js', 'client/model/weapon/particle.js', 'client/model/weapon/matter.js', 'client/model/weapon/pulse.js', 'client/model/weapon/molecular.js', 'client/model/weapon/gravitic.js'],
    'client/model/weapon/customSW.js': ['client/model/weapon/ammo.js', 'client/model/weapon/torpedo.js', 'client/model/weapon/missile.js'],
    'client/model/weapon/customNexus.js': ['client/model/weapon/laser.js', 'client/model/weapon/particle.js', 'client/model/weapon/matter.js', 'client/model/weapon/plasma.js', 'client/model/weapon/torpedo.js'],
    'client/model/weapon/customEscalation.js': ['client/model/weapon/laser.js', 'client/model/weapon/particle.js', 'client/model/weapon/pulse.js', 'client/model/weapon/gravitic.js', 'client/model/weapon/missile.js'],
    'client/model/weapon/customDevelopment.js': ['client/model/weapon/laser.js', 'client/model/weapon/particle.js', 'client/model/weapon/plasma.js', 'client/model/weapon/torpedo.js', 'client/model/weapon/pulse.js', 'client/model/weapon/electromagnetic.js', 'client/model/weapon/molecular.js', 'client/model/weapon/antimatter.js'],
    'client/model/weapon/customBSG.js': [],
    'client/model/weapon/customTrek.js': ['client/model/system/baseSystems.js', 'client/model/weapon/ammo.js', 'client/model/weapon/torpedo.js', 'client/model/weapon/missile.js'],
    'client/model/weapon/customCW.js': []
};
const SEEDS = 80;
// Methods the guard lets fail every time, with the reason.
const NEVER_OK: Record<string, string> = {
    // legacy's `while (true)` never exits when firingMode is past the end of missileCount (TYPESCRIPT_CLIENT_REFACTOR.md),
    // and a synchronous hang can't be timed out, so the harness sends no missileCount and the method throws first
    'MissileLauncher.changeFiringMode': 'hangs',
    // calls this.getRemainingHealth(), which no system has (shipManager.systems has it): always throws (refactor list)
    'StructureSelfRepair.getCurrentMaxRepairPoints': 'legacy bug'
};
// Accepted static-inheritance deviations (classes batches 9-13, TYPESCRIPT_CLIENT_LOG.md "Static inheritance"): an ES
// subclass inherits its parent's enumerable statics (for...in over it lists them), legacy's functions none. Nobody
// reads them through the subclass or walks a class with for...in. Class -> the parent it may inherit from; any other
// class with inherited statics fails.
const INHERITED_STATICS_OK: Record<string, string> = {
    ChameleonSensors: 'ElintScanner', ProtectedCnC: 'CnC', PakmaraCnC: 'CnC', ShadowPilot: 'CnC', PhasingDrive: 'JumpEngine',
    MediumLightningArray: 'LightningArray'
};
const dropAcceptedInheritedStatics = (shapes: unknown) => {
    for (const s of shapes as { name?: string; parent?: string; inheritedStatics?: string[] }[]) {
        if (s && s.name && s.inheritedStatics?.length && INHERITED_STATICS_OK[s.name] === s.parent) s.inheritedStatics = [];
    }
};
const allStats: Record<string, ClassFileStats> = {};

for (const [file, extra] of Object.entries(FILES)) {
    describe(file, () => {
        const stats = (allStats[file] = newStats());
        for (let seed = 1; seed <= SEEDS; seed++) {
            it(`seed ${seed}: same classes, construction, method results, calls and state`, () => {
                const L = legacyClassWorld(seed, [file], extra);
                const legacy = classFileScenario(L, file, seed);
                const T = tsClassWorld(seed, [file], extra);
                let ts: Record<string, unknown>;
                try { ts = classFileScenario(T, file, seed, stats); } finally { T.restore(); }
                dropAcceptedInheritedStatics(ts.shapes);
                for (const key of Object.keys(legacy)) expect(toPlain(ts[key]), key).toEqual(toPlain(legacy[key]));
            });
        }
        it('guards: every method ran, most without throwing, and talked to its collaborators', () => {
            const s = stats;
            if (process.env.CLASSFILE_STATS) {
                const prev = fs.existsSync(process.env.CLASSFILE_STATS) ? JSON.parse(fs.readFileSync(process.env.CLASSFILE_STATS, 'utf8')) : {};
                prev[file] = { ...s, methodsCalled: s.methodsCalled.size, methodsOk: s.methodsOk.size, neverOk: [...s.methodsCalled].filter((m) => !s.methodsOk.has(m)) };
                fs.writeFileSync(process.env.CLASSFILE_STATS, JSON.stringify(prev, null, 1));
            }
            expect(s.constructed).toBeGreaterThan(0);
            expect(s.ctorThrows).toBe(0);
            expect(s.callThrows).toBeLessThanOrEqual(s.calls / 3);
            expect(s.shipSystems).toBeGreaterThan(SEEDS * 5);
            expect([...s.methodsCalled].filter((m) => !s.methodsOk.has(m) && !NEVER_OK[m])).toEqual([]);
        });
    });
}
