/**
 * Comprehensive frontend tests for source/public/client/campaigns.js
 * Covers PRNG/math, map generation, jump gates, canvas rendering (galaxy/system/planet),
 * Map Studio tools/inspectors/clusters/terrain, System & Planet editors, ZIP Export/Import,
 * Player Slots/Invites, Faction filters, Campaign Lists, and Lobby flows.
 */
import { describe, expect, it } from 'vitest';
import { FakeElement, loadCampaignScript, loadZipCsv } from './campaignTestLoader';

interface SystemObj {
    id: number;
    name: string;
    x: number;
    y: number;
    planets: number;
    habitablePlanets: number;
    resources: number;
    asteroidBelts: number;
    nebulae: number;
    moons: number;
    ownerRace: string;
    isHomeworld: boolean;
    planetBodies?: Array<Record<string, unknown>>;
}

interface MapCfg {
    width: number;
    height: number;
    starSystems: number;
    habitableRate: number;
    resourceAbundance: string;
    seed: number;
    systems: SystemObj[];
    jumpGates: Array<{ from: number; to: number }>;
    terrainFeatures: Array<Record<string, unknown>>;
    fallbackTemplate?: Record<string, unknown>;
    customFallbacks?: Record<string, Record<string, unknown>>;
    startZones?: Array<{ slotNumber: number; x: number; y: number; radius: number; gatewaySystemId: number | null }>;
    raceTemplates?: Record<string, { systems: Array<Record<string, unknown>>; gates: number[][] }>;
}

interface CampaignsExports extends Record<string, unknown> {
    state: Record<string, unknown>;
    mulberry32: (seed: number) => () => number;
    clampInt: (val: unknown, min: number, max: number, fallback: number) => number;
    clampFloat: (val: unknown, min: number, max: number, fallback: number) => number;
    round1: (n: number) => number;
    escapeHtml: (s: unknown) => string;
    hashString: (s: string) => number;
    buildDefaultRaceTemplate: (race: string) => { systems: Array<Record<string, unknown>>; gates: number[][] };
    findClosestGalaxyStar: (cfg: MapCfg, x: number, y: number) => SystemObj | null;
    syncStartZones: (cfg: MapCfg, playerCount: number) => void;
    ensureRaceTemplates: (cfg: MapCfg, races: string[]) => void;
    nextSystemId: (systems: SystemObj[]) => number;
    nextTerrainId: (features: Array<{ id: number }>) => number;
    systemDistance: (a: { x: number; y: number }, b: { x: number; y: number }) => number;
    hasJumpGate: (gates: Array<{ from: number; to: number }>, a: number, b: number) => boolean;
    addJumpGate: (gates: Array<{ from: number; to: number }>, a: number, b: number) => boolean;
    toggleJumpGate: (gates: Array<{ from: number; to: number }>, a: number, b: number) => boolean;
    generateSystemsForConfig: (cfg: MapCfg) => void;
    autoConnectNearestGates: (systems: SystemObj[], gates: Array<{ from: number; to: number }>, maxRange: number) => void;
    formatMapSummary: (cfg: MapCfg) => string;
    getCanvasGeometry: (canvas: { width: number; height: number }, cfg: MapCfg, useView?: boolean) => Record<string, number>;
    renderMapCanvas: (canvas: unknown, cfg: MapCfg, opts?: Record<string, unknown>) => void;
    updateSetupMapPreview: () => void;
    getPreviewConfig: (cfg: MapCfg) => MapCfg;
    renderSimPicksBar: () => void;
    updateMapEditorCanvas: () => void;
    syncSlotArrayLength: () => void;
    renderPlayerSlots: () => void;
    isPlayerAlreadyInSlots: (playerId: number) => boolean;
    isFactionAllowedByFilters: (f: { name: string; tier: string; isCustom: boolean }) => boolean;
    getVisibleFactions: () => Array<{ name: string; tier: string; isCustom: boolean }>;
    updateRacesSummary: () => void;
    renderRacesList: () => void;
    loadFactionsIfNeeded: () => void;
    showMapStatus: (msg: string, isErr?: boolean) => void;
    clearMapStatus: () => void;
    switchMapTab: (tab: string) => void;
    switchUniverseSubtab: (sub: string) => void;
    updateSelectionDeleteButtons: () => void;
    deleteSelectedUniverseItems: (neutralOnly: boolean) => void;
    renderUniverseLists: () => void;
    toggleSystemMulti: (id: number) => void;
    toggleTerrainMulti: (id: number) => void;
    setMapTool: (tool: string) => void;
    populateRaceDropdowns: () => void;
    captureGroupScaleBase: () => void;
    applyGroupScale: (factor: number) => void;
    ensurePlanetBodies: (sys: SystemObj) => Array<Record<string, unknown>>;
    ensurePlanetMoonList: (planet: Record<string, unknown>) => Array<Record<string, unknown>>;
    syncSystemTotalsFromBodies: (sys: SystemObj) => void;
    renderPlanetBodies: (sys: SystemObj) => void;
    renderTerrainList: () => void;
    findHitTerrain: (px: number, py: number, geom: Record<string, number>) => Record<string, unknown> | null;
    findHitSystem: (px: number, py: number, geom: Record<string, number>) => SystemObj | null;
    renderSystemInspector: () => void;
    renderStartConnectionsList: () => void;
    renderRaceBlueprintEditor: () => void;
    renderHomeworldsList: () => void;
    addSurroundingToCluster: (race: string) => void;
    addHomeworldOnly: () => void;
    generateRaceCluster: () => void;
    batchGenerateAllRaceClusters: () => void;
    exportMapZip: () => void;
    importMapZip: (file: { arrayBuffer: () => Promise<ArrayBuffer> }) => Promise<void>;
    getActiveEditorSystem: () => SystemObj | null;
    setSysTool: (tool: string) => void;
    renderSystemCanvas: () => void;
    renderSystemObjList: () => void;
    renderSystemObjInspector: () => void;
    getActivePlanet: () => Record<string, unknown> | null;
    renderPlanetCanvas: () => void;
    renderPlanetMoonsList: () => void;
    updateInlinePlanetView: () => void;
    openModal: (id: string) => void;
    closeModal: (id: string) => void;
    showSetupStatus: (msg: string, isErr?: boolean) => void;
    openCampaignSetupModal: () => void;
    syncMapControlsFromDraft: () => void;
    openMapSetupModal: () => void;
    redrawView: (viewName: string) => void;
    adjustViewZoom: (viewName: string, delta: number) => void;
    resetViewZoom: (viewName: string) => void;
    setCenterView: (mode: string) => void;
    pickDefaultLobbyColor: (camp: { slots?: Array<{ color?: string }> }) => string;
    renderLobbyColorChooser: (camp: Record<string, unknown>) => void;
    selectLobbyColor: (hex: string) => void;
    stopLobbyPoll: () => void;
    loadCampaignLists: () => void;
    renderCampaignLists: (data: Record<string, unknown>) => void;
    showLobbyStatus: (msg: string, isErr?: boolean) => void;
    renderLobbyStartingLocation: (camp: Record<string, unknown>, chosenRace: string) => void;
    renderLobbyDetails: (camp: Record<string, unknown>) => void;
    openCampaignLobby: (campaignId: number) => void;
    computeEconomyModel: (
        econRules: Record<string, unknown>,
        planetQualities: Record<string, unknown>,
        mapConfig: MapCfg,
        playerCount: number,
        sdfMode: string
    ) => Record<string, unknown>;
}

const EXPORT_NAMES = [
    'state', 'mulberry32', 'clampInt', 'clampFloat', 'round1', 'escapeHtml', 'hashString',
    'computeEconomyModel',
    'buildDefaultRaceTemplate', 'findClosestGalaxyStar', 'syncStartZones', 'ensureRaceTemplates',
    'nextSystemId', 'nextTerrainId', 'systemDistance', 'hasJumpGate', 'addJumpGate', 'toggleJumpGate',
    'generateSystemsForConfig', 'autoConnectNearestGates', 'formatMapSummary', 'getCanvasGeometry',
    'renderMapCanvas', 'updateSetupMapPreview', 'getPreviewConfig', 'renderSimPicksBar',
    'updateMapEditorCanvas', 'syncSlotArrayLength', 'renderPlayerSlots', 'isPlayerAlreadyInSlots',
    'isFactionAllowedByFilters', 'getVisibleFactions', 'updateRacesSummary', 'renderRacesList',
    'loadFactionsIfNeeded', 'showMapStatus', 'clearMapStatus', 'switchMapTab', 'switchUniverseSubtab',
    'updateSelectionDeleteButtons', 'deleteSelectedUniverseItems', 'renderUniverseLists',
    'setMapTool', 'populateRaceDropdowns',
    'captureGroupScaleBase', 'applyGroupScale', 'ensurePlanetBodies', 'ensurePlanetMoonList',
    'syncSystemTotalsFromBodies', 'renderPlanetBodies', 'renderTerrainList', 'findHitTerrain',
    'findHitSystem', 'renderSystemInspector', 'renderStartConnectionsList', 'renderRaceBlueprintEditor',
    'renderHomeworldsList', 'addSurroundingToCluster', 'addHomeworldOnly', 'generateRaceCluster',
    'batchGenerateAllRaceClusters', 'exportMapZip', 'importMapZip', 'getActiveEditorSystem',
    'setSysTool', 'renderSystemCanvas', 'renderSystemObjList', 'renderSystemObjInspector',
    'getActivePlanet', 'renderPlanetCanvas', 'renderPlanetMoonsList', 'updateInlinePlanetView',
    'openModal', 'closeModal', 'showSetupStatus', 'openCampaignSetupModal', 'syncMapControlsFromDraft',
    'openMapSetupModal', 'redrawView', 'adjustViewZoom', 'resetViewZoom', 'setCenterView',
    'pickDefaultLobbyColor', 'renderLobbyColorChooser', 'selectLobbyColor', 'stopLobbyPoll',
    'loadCampaignLists', 'renderCampaignLists', 'showLobbyStatus', 'renderLobbyStartingLocation',
    'renderLobbyDetails', 'openCampaignLobby',
];

function loadHub(runReady = false) {
    return loadCampaignScript<CampaignsExports>(
        'source/public/client/campaigns.js',
        EXPORT_NAMES,
        { userid: '1', username: 'Alice', defaultCampaignName: 'Alice Campaign' },
        runReady
    );
}

function makeRichMapConfig(): MapCfg {
    return {
        width: 12,
        height: 8,
        starSystems: 4,
        habitableRate: 40,
        resourceAbundance: 'standard',
        seed: 104729,
        systems: [
            { id: 1, name: 'Epsilon', x: 5, y: 4, planets: 4, habitablePlanets: 1, resources: 6, asteroidBelts: 1, nebulae: 0, moons: 3, ownerRace: '', isHomeworld: false },
            { id: 2, name: 'Vega', x: 7, y: 4, planets: 3, habitablePlanets: 0, resources: 4, asteroidBelts: 0, nebulae: 1, moons: 1, ownerRace: '', isHomeworld: false },
            { id: 3, name: 'Sol', x: 2, y: 4, planets: 5, habitablePlanets: 1, resources: 10, asteroidBelts: 1, nebulae: 0, moons: 4, ownerRace: 'Earth Alliance', isHomeworld: true },
            { id: 4, name: 'Minbar', x: 10, y: 4, planets: 5, habitablePlanets: 1, resources: 9, asteroidBelts: 1, nebulae: 0, moons: 4, ownerRace: 'Minbari Federation', isHomeworld: true },
        ],
        jumpGates: [
            { from: 1, to: 2 },
            { from: 3, to: 1 },
            { from: 4, to: 2 },
        ],
        terrainFeatures: [
            { id: 1, type: 'nebula', name: 'Orion Nebula', x: 6, y: 3, radius: 2.0 },
            { id: 2, type: 'black_hole', name: 'Void Eye', x: 8, y: 6, radius: 1.5 },
            { id: 3, type: 'pulsar', name: 'Crab Pulsar', x: 4, y: 2, radius: 1.2 },
            { id: 4, type: 'asteroid_field', name: 'Belt Alpha', x: 6, y: 6, radius: 1.6 },
            { id: 5, type: 'ion_storm', name: 'Ion Front', x: 3, y: 6, radius: 1.8 },
            { id: 6, type: 'void_rift', name: 'Rift Nine', x: 9, y: 2, radius: 1.7 },
        ],
        fallbackTemplate: { name: 'Frontier Sector', count: 3, planetsPerSys: 3, habRate: 25, resources: 4 },
        customFallbacks: {},
        startZones: [
            { slotNumber: 1, x: 2, y: 4, radius: 1.8, gatewaySystemId: 1 },
            { slotNumber: 2, x: 10, y: 4, radius: 1.8, gatewaySystemId: 2 },
        ],
        raceTemplates: {},
    };
}

describe('campaigns.js math, PRNG, jump gates & map generation', () => {
    it('mulberry32 is deterministic and utilities clamp/round/escape/hash accurately', () => {
        const { exports: c } = loadHub();
        const a = c.mulberry32(104729);
        const b = c.mulberry32(104729);
        const d = c.mulberry32(999999);
        const seqA = [a(), a(), a()];
        expect(seqA).toEqual([b(), b(), b()]);
        expect(seqA).not.toEqual([d(), d(), d()]);

        expect(c.clampInt('25', 2, 16, 4)).toBe(16);
        expect(c.clampInt('abc', 2, 16, 4)).toBe(4);
        expect(c.clampFloat('0.05', 0.2, 10, 1)).toBe(0.2);
        expect(c.clampFloat('bad', 0.2, 10, 1.5)).toBe(1.5);
        expect(c.round1(3.14159)).toBe(3.1);
        expect(c.escapeHtml('<script>"a" & \'b\'</script>')).toBe('&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;');
        expect(c.hashString('Earth Alliance')).toBe(c.hashString('Earth Alliance'));
        expect(c.nextSystemId(makeRichMapConfig().systems)).toBe(5);
        expect(c.nextTerrainId([{ id: 3 }, { id: 7 }])).toBe(8);
    });

    it('manages jump gates symmetrically and generates deterministic connected star graphs', () => {
        const { exports: c } = loadHub();
        const gates: Array<{ from: number; to: number }> = [];
        expect(c.addJumpGate(gates, 1, 1)).toBe(false);
        expect(c.addJumpGate(gates, 1, 2)).toBe(true);
        expect(c.hasJumpGate(gates, 2, 1)).toBe(true);
        expect(c.addJumpGate(gates, 2, 1)).toBe(false);
        expect(c.toggleJumpGate(gates, 2, 1)).toBe(false);
        expect(gates).toHaveLength(0);
        expect(c.toggleJumpGate(gates, 3, 4)).toBe(true);

        const cfg1: MapCfg = { width: 10, height: 8, starSystems: 14, habitableRate: 50, resourceAbundance: 'rich', seed: 7777, systems: [], jumpGates: [], terrainFeatures: [] };
        const cfg2: MapCfg = { ...cfg1, systems: [], jumpGates: [], terrainFeatures: [] };
        c.generateSystemsForConfig(cfg1);
        c.generateSystemsForConfig(cfg2);
        expect(cfg1.systems).toEqual(cfg2.systems);
        expect(cfg1.jumpGates).toEqual(cfg2.jumpGates);
        expect(c.formatMapSummary(cfg1)).toContain('10×8 Sectors');
        expect(c.formatMapSummary(cfg1)).toContain('Rich Resources');
    });
});

describe('campaigns.js Map Studio rendering, inspectors, clusters & editors', () => {
    it('renders galaxy canvas (all terrain types, selections, marquee), race templates, start zones & preview modes', () => {
        const { exports: c, env } = loadHub();
        const cfg = makeRichMapConfig();
        c.state['mapConfig'] = cfg;
        c.state['draftMapConfig'] = cfg;
        c.state['selectedSystemId'] = 1;
        c.state['selectedSystemIds'] = new Set([1, 2]);
        c.state['selectedTerrainId'] = 1;
        c.state['selectedTerrainIds'] = new Set([1]);
        c.state['pendingGateFromId'] = 1;
        c.state['marquee'] = { x1: 10, y1: 10, x2: 120, y2: 120 };

        for (const race of ['Earth Alliance', 'Minbari Federation', 'Centauri Republic', 'Narn Regime']) {
            const tpl = c.buildDefaultRaceTemplate(race);
            expect(tpl.systems).toHaveLength(3);
            const sum = (k: string) => tpl.systems.reduce((acc, s) => acc + Number(s[k] ?? 0), 0);
            expect(sum('planets')).toBe(12);
            expect(sum('habitablePlanets')).toBe(3);
            expect(sum('resources')).toBe(20);
        }

        c.syncStartZones(cfg, 4);
        expect(cfg.startZones).toHaveLength(4);
        c.ensureRaceTemplates(cfg, ['Earth Alliance', 'Minbari Federation']);
        expect(c.findClosestGalaxyStar(cfg, 2, 4)?.id).toBe(1);

        // Render setup & editor canvases across all 3 preview modes
        c.updateSetupMapPreview();
        c.state['mapPreviewMode'] = 'racial';
        c.updateMapEditorCanvas();
        c.state['mapPreviewMode'] = 'fallback';
        c.updateMapEditorCanvas();
        c.state['mapPreviewMode'] = 'simulate';
        c.state['simulatedActiveRaces'] = new Set(['Earth Alliance']);
        c.updateMapEditorCanvas();

        const geom = c.getCanvasGeometry(env.getEl('cmpMapSetupPreview'), cfg, true);
        expect(c.findHitSystem(geom['originX']! + 5 * geom['scaleX']!, geom['originY']! + 4 * geom['scaleY']!, geom)?.id).toBe(1);
        expect(c.findHitTerrain(geom['originX']! + 6 * geom['scaleX']!, geom['originY']! + 3 * geom['scaleY']!, geom)?.['id']).toBe(1);
    });

    it('drives Map Studio tabs, universe lists, inspector, blueprint editor, homeworld clusters & deletion', () => {
        const { exports: c, env } = loadHub();
        const cfg = makeRichMapConfig();
        c.state['mapConfig'] = cfg;
        c.state['draftMapConfig'] = cfg;
        c.state['selectedFactions'] = new Set(['Earth Alliance', 'Minbari Federation', 'Narn Regime']);
        c.state['selectedSystemId'] = 1;

        c.showMapStatus('Saved draft', false);
        c.showMapStatus('Invalid input', true);
        c.clearMapStatus();
        c.switchMapTab('universe');
        c.switchUniverseSubtab('terrain');
        c.setMapTool('gate');
        c.populateRaceDropdowns();
        c.ensureRaceTemplates(cfg, ['Earth Alliance', 'Minbari Federation', 'Narn Regime']);
        c.renderStartConnectionsList();
        env.getEl('cmpBlueprintRace').value = 'Earth Alliance';
        c.renderRaceBlueprintEditor();
        c.renderHomeworldsList();
        c.renderTerrainList();
        c.renderSystemInspector();
        c.renderUniverseLists();

        // Cluster generation helpers
        env.getEl('cmpHwRace').value = 'Narn Regime';
        c.addHomeworldOnly();
        c.addSurroundingToCluster('Narn Regime');
        env.getEl('cmpHwRace').value = 'Centauri Republic';
        c.generateRaceCluster();
        c.batchGenerateAllRaceClusters();
        expect(cfg.systems.length).toBeGreaterThan(4);

        // Multi-select, scale group, and delete selected neutral items
        c.state['selectedSystemIds'] = new Set([1, 2]);
        c.state['selectedTerrainIds'] = new Set([1]);
        c.captureGroupScaleBase();
        c.applyGroupScale(1.25);
        c.updateSelectionDeleteButtons();
        const beforeCount = cfg.systems.length;
        c.deleteSelectedUniverseItems(true);
        expect(cfg.systems.length).toBeLessThan(beforeCount);
    });

    it('drives System View, Planet View, moons, zoom/pan, and ZIP export/import round-trip', async () => {
        const { exports: c, env } = loadHub();
        const cfg = makeRichMapConfig();
        c.state['mapConfig'] = cfg;
        c.state['draftMapConfig'] = cfg;
        c.state['selectedSystemId'] = 3; // Sol

        const sol = cfg.systems[2]!;
        const bodies = c.ensurePlanetBodies(sol);
        expect(bodies.length).toBeGreaterThanOrEqual(5);
        const moons = c.ensurePlanetMoonList(bodies[0]!);
        moons.push({ name: 'Extra Moon', type: 'Ice World', habitable: false, resources: 1, x: 3, y: 0 });
        c.syncSystemTotalsFromBodies(sol);
        c.renderPlanetBodies(sol);

        // System View & Planet View rendering
        c.setCenterView('system');
        c.setSysTool('planet');
        c.state['selectedBodyIdx'] = 0;
        expect(c.getActiveEditorSystem()?.id).toBe(3);
        expect(c.getActivePlanet()).toBeDefined();
        c.renderSystemCanvas();
        c.renderSystemObjList();
        c.renderSystemObjInspector();
        c.setCenterView('planet');
        c.renderPlanetCanvas();
        c.renderPlanetMoonsList();
        c.updateInlinePlanetView();

        // Zoom & pan helpers
        c.adjustViewZoom('galaxy', 0.25);
        c.redrawView('system');
        c.redrawView('planet');
        c.resetViewZoom('galaxy');
        c.setCenterView('galaxy');

        // Modals & controls
        c.openModal('cmpSetupModal');
        c.showSetupStatus('Ready', false);
        c.syncMapControlsFromDraft();
        c.openMapSetupModal();
        c.closeModal('cmpMapSetupModal');

        // ZIP Export + Import round-trip (with map_systems.csv, jump_gates.csv, map_terrain.csv, system_bodies.csv)
        c.exportMapZip();
        const zip = loadZipCsv();
        const blob = zip.buildZipBlob([
            { name: 'map_systems.csv', content: zip.toCsv(['system_id', 'system_name', 'x', 'y', 'owner_race', 'is_homeworld', 'planets', 'habitable_planets', 'resources', 'asteroid_belts', 'nebulae', 'moons'], [{ system_id: '1', system_name: 'Imported Star', x: '13.5', y: '9.5', owner_race: '', is_homeworld: '0', planets: '4', habitable_planets: '1', resources: '8', asteroid_belts: '1', nebulae: '0', moons: '2' }, { system_id: '2', system_name: 'Imported Beta', x: '5.0', y: '4.0', owner_race: 'Earth Alliance', is_homeworld: '1', planets: '5', habitable_planets: '1', resources: '9', asteroid_belts: '1', nebulae: '0', moons: '3' }]) },
            { name: 'jump_gates.csv', content: zip.toCsv(['from_system_id', 'to_system_id'], [{ from_system_id: '1', to_system_id: '2' }]) },
            { name: 'map_terrain.csv', content: zip.toCsv(['terrain_id', 'type', 'name', 'x', 'y', 'radius'], [{ terrain_id: '1', type: 'nebula', name: 'Imported Cloud', x: '6', y: '5', radius: '2.2' }]) },
            { name: 'system_bodies.csv', content: zip.toCsv(['system_id', 'system_name', 'body_index', 'category', 'name', 'type', 'habitable', 'resources', 'moons', 'x', 'y', 'linked_system_id'], [{ system_id: '1', system_name: 'Imported Star', body_index: '0', category: 'planet', name: 'Imported I', type: 'Terran', habitable: '1', resources: '4', moons: '1', x: '2', y: '0', linked_system_id: '' }]) },
        ]);
        await c.importMapZip(Object.assign(blob, { name: 'test.zip' }));
        expect((c.state['draftMapConfig'] as MapCfg).systems[0]!.name).toBe('Imported Star');
        expect((c.state['draftMapConfig'] as MapCfg).jumpGates).toHaveLength(1);
        expect((c.state['draftMapConfig'] as MapCfg).terrainFeatures).toHaveLength(1);

        // Missing map_systems.csv error path
        const badBlob = zip.buildZipBlob([{ name: 'other.csv', content: 'a\r\n1\r\n' }]);
        await c.importMapZip(Object.assign(badBlob, { name: 'bad.zip' }));
        expect(env.getEl('cmpMapStatus').textContent).toContain('map_systems.csv');
    });
});

describe('campaigns.js Hub lists, Player Slots, Faction Filters & Lobby', () => {
    it('renders player slots, filters factions, renders campaign lists & lobby details', () => {
        const { exports: c, env } = loadHub();
        c.state['userId'] = 1;
        c.state['username'] = 'Alice';
        c.state['playerCount'] = 4;
        c.syncSlotArrayLength();
        (c.state['reservedSlots'] as Array<{ id: number; username: string } | null>)[0] = { id: 2, username: 'Bob' };
        c.renderPlayerSlots();
        expect(c.isPlayerAlreadyInSlots(1)).toBe(true);
        expect(c.isPlayerAlreadyInSlots(2)).toBe(true);
        expect(c.isPlayerAlreadyInSlots(3)).toBe(false);

        // Factions loading & filtering
        env.ajaxResponses.set('campaignFactions.php', {
            ok: true,
            payload: [
                { name: 'Earth Alliance', tier: '1', isCustom: false },
                { name: 'Markab Theocracy', tier: '3', isCustom: false },
                { name: 'Homebrew Fleet', tier: 'other', isCustom: true },
            ],
        });
        const t1 = new FakeElement('input');
        t1.classes.add('cmp-tier-checkbox');
        t1.attrs.set('data-tier', '1');
        t1.props.set('checked', true);
        env.registerElement(t1);
        env.getEl('cmpShowCustomRaces').props.set('checked', false);

        c.loadFactionsIfNeeded();
        expect(c.getVisibleFactions().map(f => f.name)).toEqual(['Earth Alliance']);
        env.getEl('cmpShowCustomRaces').props.set('checked', true);
        c.renderRacesList();
        expect(c.getVisibleFactions().map(f => f.name)).toEqual(['Earth Alliance', 'Homebrew Fleet']);

        // Campaign Hub lists (empty + populated)
        c.renderCampaignLists({ yourCampaigns: [], joinCampaigns: [], recentActivity: [] });
        c.renderCampaignLists({
            yourCampaigns: [
                { id: 1, name: 'Active War', ruleSet: 'bkam', dmName: 'Alice', status: 'ACTIVE', currentTurn: 3, maxPlayers: 4, joinedCount: 4, mapWidth: 12, mapHeight: 8, myRole: 'CM', myFaction: 'Earth Alliance', myReady: true },
                { id: 2, name: 'Setup War', ruleSet: 'bkam', dmName: 'Alice', status: 'SETUP', currentTurn: 0, maxPlayers: 2, joinedCount: 1, mapWidth: 12, mapHeight: 8, myRole: 'CM', myFaction: '', myReady: false },
            ],
            joinCampaigns: [
                { id: 3, name: 'Open Frontier', ruleSet: 'bkam', dmName: 'Bob', status: 'SETUP', maxPlayers: 4, joinedCount: 2, openCount: 2, mapWidth: 12, mapHeight: 8, myInviteStatus: 'INVITED' },
            ],
            recentActivity: [
                { id: 1, campaignId: 1, campaignName: 'Active War', eventType: 'CREATED', message: 'Alice created campaign.', createdAt: Math.floor(Date.now() / 1000) },
            ],
        });
        expect(env.getEl('cmpYourCountBadge').textContent).toBe('2 Active');
        expect(env.getEl('cmpJoinCountBadge').textContent).toBe('1 Open');

        // Lobby details, color chooser & starting location preview
        const lobbyCamp = {
            id: 2,
            name: 'Setup War',
            ruleSet: 'bkam',
            dmPlayerId: 1,
            dmName: 'Alice',
            status: 'SETUP',
            maxPlayers: 2,
            acceptedRaces: ['Earth Alliance', 'Minbari Federation'],
            slots: [
                { slotNumber: 1, playerId: 1, username: 'Alice', role: 'CM', inviteStatus: 'JOINED', faction: 'Earth Alliance', color: '#4da6ff', isReady: false },
                { slotNumber: 2, playerId: null, username: null, role: 'PLAYER', inviteStatus: 'OPEN', faction: null, color: null, isReady: false },
            ],
            mySlot: { slotNumber: 1, playerId: 1, username: 'Alice', role: 'CM', inviteStatus: 'JOINED', faction: 'Earth Alliance', color: '#4da6ff', isReady: false },
            mapConfig: makeRichMapConfig(),
        };
        expect(c.pickDefaultLobbyColor({ slots: [{ color: '#4da6ff' }, { color: '#ff5c5c' }] })).toBe('#4cff8f');
        c.renderLobbyDetails(lobbyCamp);
        c.renderLobbyColorChooser(lobbyCamp);
        c.renderLobbyStartingLocation(lobbyCamp, 'Earth Alliance');
        c.showLobbyStatus('Joined!', false);
        env.ajaxResponses.set('campaignApi.php:set_color', { ok: true, payload: { ok: true, color: '#ff5c5c' } });
        c.selectLobbyColor('#ff5c5c');
        env.ajaxResponses.set('campaignApi.php:details', { ok: true, payload: lobbyCamp });
        c.openCampaignLobby(2);
        c.stopLobbyPoll();
        expect(env.getEl('campaignLobbyTitle').textContent).toBe('Setup War');
    });

    it('exercises full ready handler: setup controls, Map Studio tools/canvases, create/join/ready/cancel APIs', () => {
        const { exports: c, env } = loadHub(false);
        const campDetails = {
            id: 2,
            name: 'Setup War',
            ruleSet: 'bkam',
            dmPlayerId: 1,
            dmName: 'Alice',
            status: 'SETUP',
            maxPlayers: 2,
            acceptedRaces: ['Earth Alliance', 'Minbari Federation'],
            slots: [
                { slotNumber: 1, playerId: 1, username: 'Alice', role: 'CM', inviteStatus: 'JOINED', faction: 'Earth Alliance', color: '#4da6ff', isReady: false },
                { slotNumber: 2, playerId: null, username: null, role: 'PLAYER', inviteStatus: 'OPEN', faction: null, color: null, isReady: false },
            ],
            mySlot: { slotNumber: 1, playerId: 1, username: 'Alice', role: 'CM', inviteStatus: 'JOINED', faction: 'Earth Alliance', color: '#4da6ff', isReady: false },
            mapConfig: makeRichMapConfig(),
        };
        env.ajaxResponses.set('campaignApi.php:list', { ok: true, payload: { yourCampaigns: [], joinCampaigns: [], recentActivity: [] } });
        env.ajaxResponses.set('campaignApi.php:details', { ok: true, payload: campDetails });
        env.ajaxResponses.set('campaignApi.php:create', { ok: true, payload: { ok: true, campaignId: 9 } });
        env.ajaxResponses.set('campaignApi.php:join', { ok: true, payload: { ok: true } });
        env.ajaxResponses.set('campaignApi.php:set_faction', { ok: true, payload: { ok: true } });
        env.ajaxResponses.set('campaignApi.php:set_color', { ok: true, payload: { ok: true, color: '#00ffaa' } });
        env.ajaxResponses.set('campaignApi.php:toggle_ready', { ok: true, payload: { ok: true, started: false } });
        env.ajaxResponses.set('campaignApi.php:cancel', { ok: true, payload: { ok: true } });
        env.ajaxResponses.set('campaignFactions.php', {
            ok: true,
            payload: [
                { name: 'Earth Alliance', tier: '1', isCustom: false },
                { name: 'Minbari Federation', tier: '1', isCustom: false },
                { name: 'Custom Fleet', tier: 'other', isCustom: true },
            ],
        });

        for (const fn of env.readyCallbacks) fn();

        const trigger = (id: string, evt: string, val?: string) => {
            const el = env.getEl(id);
            if (val !== undefined) el.value = val;
            el.listeners.get(evt)?.forEach(fn => fn.call(el, { target: el, preventDefault() {}, stopPropagation() {} }));
        };

        // Open setup & map studio modals
        trigger('btnNewCampaign', 'click');
        trigger('btnRacesAll', 'click');
        trigger('btnRacesNone', 'click');
        trigger('btnRacesAll', 'click');
        trigger('cmpRuleSet', 'change', 'bkam');
        trigger('cmpPlayerCountInput', 'change', '4');
        trigger('cmpRaceSearch', 'input', 'earth');
        trigger('cmpRaceSearch', 'input', '');
        trigger('cmpShowCustomRaces', 'change');

        // Open Map Studio & test all map buttons & controls
        trigger('btnOpenMapSetup', 'click');
        trigger('cmpMapWidth', 'change', '14');
        trigger('cmpMapHeight', 'change', '10');
        trigger('cmpStarSystems', 'change', '16');
        trigger('cmpHabitableRate', 'change', '50');
        trigger('cmpResourceAbundance', 'change', 'rich');
        trigger('cmpMapPreviewMode', 'change', 'fallback');
        trigger('cmpMapPreviewMode', 'change', 'racial');
        trigger('btnRegenerateMapSeed', 'click');
        trigger('btnAutoConnectGates', 'click');
        trigger('btnAddTerrainFeature', 'click');
        trigger('btnGenerateTerrainSet', 'click');
        trigger('btnNeutralSelectAll', 'click');
        trigger('btnNeutralSelectNone', 'click');
        trigger('btnUniverseSelectAll', 'click');
        trigger('btnUniverseSelectNone', 'click');
        trigger('btnClearGroupSelect', 'click');
        trigger('cmpGroupScaleRange', 'input', '1.2');
        trigger('btnGroupScaleCommit', 'click');
        env.getEl('cmpHwRaceSelect').value = 'Earth Alliance';
        trigger('btnAddHomeworldOnly', 'click');
        trigger('btnGenerateRaceCluster', 'click');
        trigger('btnBatchGenerateClusters', 'click');
        trigger('btnExportMapZip', 'click');

        // Galaxy canvas pointer interactions across all 5 tools
        const mapCanvas = env.getEl('cmpMapSetupPreview');
        const mEvt = (x: number, y: number, shiftKey = false) => ({ clientX: x, clientY: y, button: 0, shiftKey, preventDefault() {}, stopPropagation() {} });
        for (const tool of ['select', 'box', 'add', 'gate', 'delete']) {
            c.setMapTool(tool);
            mapCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(mapCanvas, mEvt(150, 150)));
            mapCanvas.listeners.get('mousemove')?.forEach(fn => fn.call(mapCanvas, mEvt(220, 210)));
            mapCanvas.listeners.get('mouseup')?.forEach(fn => fn.call(mapCanvas, mEvt(220, 210)));
            env.emitWindow('mouseup', mEvt(220, 210));
        }

        // System View & Planet View canvas tools + buttons
        const draft = c.state['draftMapConfig'] as MapCfg;
        if (draft.systems.length > 0) {
            c.state['selectedSystemId'] = draft.systems[0]!.id;
            c.setCenterView('system');
            trigger('btnAddPlanetBody', 'click');
            trigger('btnAutoArrangeSystem', 'click');
            const sysCanvas = env.getEl('cmpSystemCanvas');
            for (const st of ['planet', 'asteroid_belt', 'comet', 'jump_gate', 'select', 'delete']) {
                c.setSysTool(st);
                sysCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(sysCanvas, mEvt(200, 180)));
                sysCanvas.listeners.get('mousemove')?.forEach(fn => fn.call(sysCanvas, mEvt(230, 190)));
                sysCanvas.listeners.get('mouseup')?.forEach(fn => fn.call(sysCanvas, mEvt(230, 190)));
            }
            c.state['selectedBodyIdx'] = 0;
            trigger('btnAddMoonToPlanet', 'click');
            const pCanvas = env.getEl('cmpPlanetCanvas');
            pCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(pCanvas, mEvt(150, 150)));
            pCanvas.listeners.get('mousemove')?.forEach(fn => fn.call(pCanvas, mEvt(170, 160)));
            pCanvas.listeners.get('mouseup')?.forEach(fn => fn.call(pCanvas, mEvt(170, 160)));
            trigger('btnSysObjDelete', 'click');
        }

        trigger('btnClearTerrain', 'click');
        trigger('btnApplyMapSetup', 'click');

        // Create campaign validation + success
        env.getEl('cmpCampaignName').value = '';
        trigger('btnCreateCampaignSubmit', 'click'); // empty name error
        env.getEl('cmpCampaignName').value = 'New Galactic War';
        (c.state['selectedFactions'] as Set<string>).add('Earth Alliance');
        trigger('btnCreateCampaignSubmit', 'click');
        expect(env.ajaxCalls.some(x => (x.data as Record<string, unknown>)?.['action'] === 'create')).toBe(true);

        // Lobby buttons: race change, custom color, join, ready, cancel
        c.openCampaignLobby(2);
        trigger('cmpLobbyRaceSelect', 'change', 'Minbari Federation');
        trigger('cmpLobbyColorCustom', 'change', '#00ffaa');
        trigger('btnLobbyJoin', 'click');
        trigger('btnLobbyReady', 'click');
        trigger('btnLobbyCancelCampaign', 'click');
        expect(env.ajaxCalls.some(x => (x.data as Record<string, unknown>)?.['action'] === 'toggle_ready')).toBe(true);
        expect(env.ajaxCalls.some(x => (x.data as Record<string, unknown>)?.['action'] === 'cancel')).toBe(true);

        // Interact with rendered controls across Universe Lists, Terrain, System Bodies, Moons, Homeworlds, Start Zones, Blueprint, and Hub Lists
        const fireSubControls = (rootId: string) => {
            const root = env.getEl(rootId);
            for (const el of root.querySelectorAll('input')) {
                el.value = el.attrs.get('type') === 'number' ? '4' : 'Updated';
                el.props.set('checked', true);
                el.listeners.get('input')?.forEach(fn => fn.call(el, { target: el, stopPropagation() {} }));
                el.listeners.get('change')?.forEach(fn => fn.call(el, { target: el, stopPropagation() {} }));
            }
            for (const el of root.querySelectorAll('select')) {
                el.listeners.get('change')?.forEach(fn => fn.call(el, { target: el, stopPropagation() {} }));
            }
            for (const el of root.querySelectorAll('button')) {
                el.listeners.get('click')?.forEach(fn => fn.call(el, { target: el, stopPropagation() {}, preventDefault() {} }));
            }
        };

        // Re-populate rich config and render all sublists
        c.state['draftMapConfig'] = makeRichMapConfig();
        c.state['selectedSystemId'] = 3;
        c.state['selectedTerrainId'] = 1;
        c.ensureRaceTemplates(c.state['draftMapConfig'] as MapCfg, ['Earth Alliance', 'Minbari Federation']);
        c.ensurePlanetBodies((c.state['draftMapConfig'] as MapCfg).systems[2]!);
        c.renderUniverseLists();
        c.renderTerrainList();
        c.renderPlanetBodies((c.state['draftMapConfig'] as MapCfg).systems[2]!);
        c.renderStartConnectionsList();
        env.getEl('cmpBlueprintRace').value = 'Earth Alliance';
        c.renderRaceBlueprintEditor();
        c.renderHomeworldsList();
        c.state['selectedBodyIdx'] = 0;
        c.renderSystemObjList();
        c.renderSystemObjInspector();
        c.renderPlanetMoonsList();

        for (const listId of [
            'cmpUniverseNeutralList', 'cmpUniverseHomeList', 'cmpUniverseTerrainList',
            'cmpTerrainList', 'cmpSysBodiesList', 'cmpStartConnectionsList',
            'cmpRaceBlueprintBody', 'cmpHomeworldsList', 'cmpSysObjList',
            'cmpSysObjInspector', 'cmpPlanetMoonsList', 'cmpRacesList',
            'cmpLobbyColorGrid', 'cmpYourList', 'cmpJoinList',
        ]) {
            fireSubControls(listId);
        }

        // Exact-coordinate hits on galaxy canvas: drag star, gate-connect two stars, delete star, drag terrain, drag start zone
        const rich = makeRichMapConfig();
        c.state['draftMapConfig'] = rich;
        const geom = c.getCanvasGeometry(mapCanvas, rich, true);
        const star1X = geom['originX']! + 5 * geom['scaleX']!;
        const star1Y = geom['originY']! + 4 * geom['scaleY']!;
        const star2X = geom['originX']! + 7 * geom['scaleX']!;
        const star2Y = geom['originY']! + 4 * geom['scaleY']!;
        const ter1X = geom['originX']! + 6 * geom['scaleX']!;
        const ter1Y = geom['originY']! + 3 * geom['scaleY']!;

        c.setMapTool('select');
        mapCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(mapCanvas, mEvt(star1X, star1Y)));
        mapCanvas.listeners.get('mousemove')?.forEach(fn => fn.call(mapCanvas, mEvt(star1X + 20, star1Y + 10)));
        mapCanvas.listeners.get('mouseup')?.forEach(fn => fn.call(mapCanvas, mEvt(star1X + 20, star1Y + 10)));
        mapCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(mapCanvas, mEvt(ter1X, ter1Y)));
        mapCanvas.listeners.get('mousemove')?.forEach(fn => fn.call(mapCanvas, mEvt(ter1X + 15, ter1Y + 10)));
        mapCanvas.listeners.get('mouseup')?.forEach(fn => fn.call(mapCanvas, mEvt(ter1X + 15, ter1Y + 10)));

        c.setMapTool('gate');
        mapCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(mapCanvas, mEvt(star1X + 20, star1Y + 10)));
        mapCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(mapCanvas, mEvt(star2X, star2Y)));

        c.setMapTool('delete');
        mapCanvas.listeners.get('mousedown')?.forEach(fn => fn.call(mapCanvas, mEvt(star2X, star2Y)));

        // Lobby non-joined viewer & ACTIVE campaign states
        c.renderLobbyDetails({
            ...campDetails,
            status: 'ACTIVE',
            dmPlayerId: 99,
            mySlot: null,
        });
        c.renderLobbyDetails({
            ...campDetails,
            status: 'SETUP',
            dmPlayerId: 99,
            mySlot: { slotNumber: 2, playerId: 1, username: 'Alice', role: 'PLAYER', inviteStatus: 'INVITED', faction: null, color: null, isReady: false },
        });

        // Exercise delegated $(document).on(...) handlers + inspector inputs + failure branches
        const docEl = env.getEl('__document__');
        const fireDelegated = (evtKey: string, attrs: Record<string, string> = {}, evObj: Record<string, unknown> = {}) => {
            const target = new FakeElement('button');
            for (const [k, v] of Object.entries(attrs)) target.attrs.set(k, v);
            docEl.listeners.get(evtKey)?.forEach(fn => fn.call(target, { target, preventDefault() {}, stopPropagation() {}, ...evObj }));
        };
        fireDelegated('click::[data-close-modal]', { 'data-close-modal': 'cmpSetupModal' });
        fireDelegated('keydown', {}, { key: 'Escape' });
        fireDelegated('click::[data-clear-slot]', { 'data-clear-slot': '0' });
        fireDelegated('click::[data-center-view]', { 'data-center-view': 'system' });
        fireDelegated('click::[data-center-view]', { 'data-center-view': 'planet' });
        fireDelegated('click::[data-center-view]', { 'data-center-view': 'galaxy' });
        fireDelegated('click::[data-zoom-view]', { 'data-zoom-view': 'galaxy', 'data-zoom-delta': '0.25' });
        fireDelegated('click::[data-zoom-reset]', { 'data-zoom-reset': 'galaxy' });
        fireDelegated('click::[data-remove-gate]', { 'data-remove-gate': '1-2' });
        fireDelegated('click::[data-focus-system]', { 'data-focus-system': '1' });
        fireDelegated('click', {});

        // Exercise system inspector & terrain inspector input handlers
        c.state['draftMapConfig'] = makeRichMapConfig();
        c.state['selectedSystemId'] = 1;
        c.state['selectedTerrainId'] = 1;
        for (const [id, evt, val] of [
            ['cmpSysName', 'input', 'Renamed Star'],
            ['cmpSysOwner', 'change', 'Earth Alliance'],
            ['cmpSysHomeworld', 'change', ''],
            ['cmpSysPlanets', 'change', '5'],
            ['cmpSysHabitable', 'change', '2'],
            ['cmpSysResources', 'change', '8'],
            ['cmpSysBelts', 'change', '2'],
            ['cmpSysNebulae', 'change', '1'],
            ['cmpSysMoons', 'change', '5'],
            ['cmpFbName', 'input', 'Outer Rim'],
            ['cmpFbCount', 'change', '3'],
            ['cmpFbPlanets', 'change', '4'],
            ['cmpFbHabRate', 'change', '30'],
            ['cmpFbRes', 'change', '5'],
            ['cmpGalaxyLayout', 'change', 'clustered'],
            ['cmpRegionCount', 'change', '4'],
            ['cmpGateDensity', 'change', 'sparse'],
            ['cmpBottleneckLevel', 'change', 'high'],
        ] as Array<[string, string, string]>) {
            trigger(id, evt, val);
        }

        // Exercise failure paths for create, join, toggle_ready, cancel, factions
        env.ajaxResponses.set('campaignApi.php:create', { ok: false, payload: { responseJSON: { error: 'Create failed' } } });
        trigger('btnCreateCampaignSubmit', 'click');
        env.ajaxResponses.set('campaignApi.php:join', { ok: false, payload: { responseJSON: { error: 'Join failed' } } });
        trigger('btnLobbyJoin', 'click');
        env.ajaxResponses.set('campaignApi.php:toggle_ready', { ok: false, payload: { responseJSON: { error: 'Ready failed' } } });
        trigger('btnLobbyReady', 'click');
        env.ajaxResponses.set('campaignApi.php:cancel', { ok: false, payload: { responseJSON: { error: 'Cancel failed' } } });
        trigger('btnLobbyCancelCampaign', 'click');

        // Exercise Map Studio beacon toggle, live move/place beacon preview, and fullscreen floating HUD mode
        c.state['draftMapConfig'] = makeRichMapConfig();
        trigger('btnToggleMapBeacons', 'click');
        expect(c.state['showAllBeacons']).toBe(true);
        trigger('btnToggleMapBeacons', 'click');
        expect(c.state['showAllBeacons']).toBe(false);

        const previewCanvas = env.getEl('cmpMapSetupPreview');
        c.renderMapCanvas(previewCanvas as unknown as { width: number; height: number }, makeRichMapConfig(), {
            interactive: true,
            showAllBeacons: true,
            draggingIds: new Set([1]),
            placePreview: { x: 2.5, y: 2.0 },
        });

        trigger('btnToggleMapFullscreen', 'click');
        expect(c.state['mapFullscreen']).toBe(true);
        expect(env.getEl('campaignMapModal').classes.has('cmp-map-fullscreen')).toBe(true);
        expect(env.getEl('btnToggleMapPanels').attrs.has('hidden')).toBe(false);

        trigger('btnToggleMapPanels', 'click');
        expect(c.state['mapPanelsHidden']).toBe(true);
        expect(env.getEl('campaignMapModal').classes.has('cmp-map-panels-hidden')).toBe(true);

        trigger('btnToggleMapFullscreen', 'click');
        expect(c.state['mapFullscreen']).toBe(false);
        expect(c.state['mapPanelsHidden']).toBe(false);
        expect(env.getEl('campaignMapModal').classes.has('cmp-map-fullscreen')).toBe(false);
    });

    it('models campaign economy & max-size fleet expectations from map settings and equal planets', () => {
        const { exports: c } = loadHub();
        const cfg: MapCfg = {
            width: 12,
            height: 8,
            starSystems: 20,
            habitableRate: 50,
            resourceAbundance: 'standard',
            seed: 42,
            systems: Array.from({ length: 16 }, (_, i) => ({
                id: i + 1,
                name: `Star ${i + 1}`,
                x: 2 + (i % 4) * 2,
                y: 2 + Math.floor(i / 4) * 1.5,
                planets: 4,
                habitablePlanets: 1,
                resources: 5, // standard 1.0x
                asteroidBelts: 1,
                nebulae: 0,
                moons: 2,
                ownerRace: '',
                isHomeworld: false,
            })),
            jumpGates: [],
            terrainFeatures: [],
        };

        const model = c.computeEconomyModel(
            {
                initialFleetPoints: 3000,
                baseFleetPoints: 3000,
                fleetHqSizeBonus: 500,
                fleetHqMaxLevel: 4,
                fleetHqUpkeepBasePct: 2,
                shipUpkeepRate: 0.10,
                systemDefenseCap: 800,
                homeworldIncome: 400,
                colonyBaseIncome: 150,
                outpostUpkeep: 50,
            },
            {},
            cfg,
            4,
            'none'
        );

        expect(model['startingGross']).toBe(700);
        expect(model['startingNet']).toBe(400);
        expect(model['startingRebuildTurns']).toBeCloseTo(7.5, 5);
        expect(model['extraColoniesPerPlayer']).toBe(4); // 16 habitable / 4 players
        expect(model['totalPlanetsPerPlayer']).toBe(7);   // 1 HW + 2 start + 4 neutral
        expect(model['equalShareGross']).toBe(1300);      // 400 + 6*150
        expect(model['maxFleet']).toBe(4500);             // 3000 + 3*500
        const targets = model['fleetTargets'] as Array<Record<string, unknown>>;
        expect(targets.length).toBe(4);
        expect(targets[0]['fleetSize']).toBe(3000);
        expect(targets[0]['hqUpkeep']).toBe(0);
        expect(targets[1]['hqUpkeep']).toBe(90);
        expect(targets[2]['hqUpkeep']).toBe(225);
        expect(targets[3]['fleetSize']).toBe(4500);
        expect(targets[3]['totalPts']).toBe(18000);
        expect(targets[3]['hqUpkeepPct']).toBe(9);
        expect(targets[3]['hqUpkeep']).toBe(405);
    });
});
