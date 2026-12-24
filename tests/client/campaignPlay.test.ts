/**
 * Comprehensive frontend tests for source/public/client/campaignPlay.js
 * Covers icons, colors, geometry, galaxy map rendering, 28x24 / 15x9 system hex map,
 * planet/moon view, outliner, context menu, object/hex details, initial fleet catalog,
 * Turn 1/2+ deploy panel, fleet manager (rename/group/undeploy), phase flow, and API flows.
 */
import { describe, expect, it } from 'vitest';
import { FakeElement, loadCampaignScript } from './campaignTestLoader';

interface CampaignPlayExports extends Record<string, unknown> {
    state: Record<string, unknown>;
    escapeHtml: (s: unknown) => string;
    getSlotByPlayerId: (id: number) => Record<string, unknown> | null;
    getSlotByFaction: (f: string) => Record<string, unknown> | null;
    getPlayerColor: (id: number, fallback?: string) => string;
    getRaceColor: (f: string) => string;
    normalizeBuildingIconType: (bType: string) => string;
    classifyFleetIconType: (fleet: Record<string, unknown>) => string;
    getCanvasDpr: () => number;
    drawCampaignIcon: (ctx: Record<string, unknown>, type: string, x: number, y: number, r: number, color: string, isSelected: boolean) => void;
    getIconSvg: (type: string, color: string, size: number) => string;
    mulberry32: (seed: number) => () => number;
    getGeometry: (canvas: { width: number; height: number }, cfg: { width: number; height: number }) => Record<string, number>;
    resizeCanvas: () => void;
    renderMap: () => void;
    buildGalaxyEntitiesForSystem: (sys: Record<string, unknown>) => Array<Record<string, unknown>>;
    formatHexCode: (col: number, row: number) => string;
    openSystemHexWindow: () => void;
    closeSystemHexWindow: () => void;
    closeSysPlanetView: () => void;
    getPlanetMoonsForView: (sys: Record<string, unknown>, planetObj: Record<string, unknown>) => Array<Record<string, unknown>>;
    renderSysPlanetCanvas: (sys: Record<string, unknown>, planetObj: Record<string, unknown>, moons: Array<Record<string, unknown>>) => void;
    openSysPlanetView: (sys: Record<string, unknown>, planetObj: Record<string, unknown>) => void;
    getHexGeometry: (viewW: number, viewH: number) => { R: number; dx: number; dy: number; startX: number; startY: number };
    hexCenter: (geom: { R: number; dx: number; dy: number; startX: number; startY: number }, col: number, row: number) => { cx: number; cy: number };
    hexDistance: (c1: number, r1: number, c2: number, r2: number) => number;
    getHexRing: (cc: number, cr: number, dist: number) => Array<[number, number]>;
    drawHexAsteroids: (ctx: Record<string, unknown>, cx: number, cy: number, R: number, seed: number) => void;
    drawHexPolygon: (ctx: Record<string, unknown>, cx: number, cy: number, r: number) => void;
    getPlanetPalette: (b: Record<string, unknown>, idx: number) => Record<string, string>;
    drawBrightPlanet: (ctx: Record<string, unknown>, x: number, y: number, rad: number, palette: Record<string, string>) => void;
    buildSystemHexLayout: (sys: Record<string, unknown>) => Map<string, Array<Record<string, unknown>>>;
    renderHexLegend: () => void;
    renderSystemHexMap: () => void;
    closeContextMenu: () => void;
    openObjectContextMenu: (ent: Record<string, unknown>, x: number, y: number) => void;
    closeDetailsPanel: () => void;
    openObjectDetails: (ent: Record<string, unknown>) => void;
    openHexDetails: (sys: Record<string, unknown>, col: number, row: number) => void;
    focusSystemOnMap: (sys: Record<string, unknown>) => void;
    selectSystem: (sysId: number, openHexTab?: boolean) => void;
    renderOutliner: () => void;
    showInitialStatus: (msg: string) => void;
    flattenFactionShips: (raw: Record<string, unknown>) => Array<{ category: string; phpclass: string; shipClass: string; pointCost: number }>;
    loadFactionShipCatalog: (faction: string) => void;
    renderShipCatalog: () => void;
    addInitialShip: (sh: Record<string, unknown>) => void;
    removeInitialShip: (shipId: number) => void;
    getMyShips: () => Array<Record<string, unknown>>;
    renderDeployPanel: () => void;
    openFleetScsInspector: (fleetId: number, fleetName: string) => void;
    closeFleetScsInspector: () => void;
    showFmStatus: (msg: string) => void;
    openFleetManager: () => void;
    closeFleetManager: () => void;
    renderFleetManager: () => void;
    renderPhaseFlowWidget: () => void;
    renderPhaseActionButton: () => void;
    renderInitialFleetPanel: () => void;
    loadCampaign: (openInitialOnLoad?: boolean) => void;
    assessFleetMoveTarget: (fleet: Record<string, unknown>, targetSys: Record<string, unknown>) => Record<string, unknown>;
    findFleetPath: (fleet: Record<string, unknown>, targetSys: Record<string, unknown>, pathMode?: string) => Record<string, unknown>;
    computeValidMoveTargets: (fleet: Record<string, unknown>) => Map<number, Record<string, unknown>>;
    getSystemBuildLocations: (sys: Record<string, unknown>) => Array<Record<string, unknown>>;
    evaluateFacilityPlacement: (fac: Record<string, unknown>, loc: Record<string, unknown> | null, sysBldgs: Array<Record<string, unknown>>) => Record<string, unknown>;
    computeEconomyLedger: (camp: Record<string, unknown>, userId: number) => Record<string, unknown>;
    openEconomyLedger: (tab?: string) => void;
    closeEconomyLedger: () => void;
    renderEconomyLedger: () => void;
}

const EXPORT_NAMES = [
    'state', 'escapeHtml', 'getSlotByPlayerId', 'getSlotByFaction', 'getPlayerColor', 'getRaceColor',
    'normalizeBuildingIconType', 'classifyFleetIconType', 'getCanvasDpr', 'drawCampaignIcon', 'getIconSvg',
    'mulberry32', 'getGeometry', 'resizeCanvas', 'renderMap', 'buildGalaxyEntitiesForSystem',
    'formatHexCode', 'openSystemHexWindow', 'closeSystemHexWindow', 'closeSysPlanetView',
    'getPlanetMoonsForView', 'renderSysPlanetCanvas', 'openSysPlanetView', 'getHexGeometry',
    'hexCenter', 'hexDistance', 'getHexRing', 'drawHexAsteroids', 'drawHexPolygon',
    'getPlanetPalette', 'drawBrightPlanet', 'buildSystemHexLayout', 'renderHexLegend',
    'renderSystemHexMap', 'closeContextMenu', 'openObjectContextMenu', 'closeDetailsPanel',
    'openObjectDetails', 'openHexDetails', 'focusSystemOnMap', 'selectSystem', 'renderOutliner',
    'showInitialStatus', 'flattenFactionShips', 'loadFactionShipCatalog', 'renderShipCatalog',
    'addInitialShip', 'removeInitialShip', 'getMyShips', 'renderDeployPanel',
    'openFleetScsInspector', 'closeFleetScsInspector', 'showFmStatus', 'openFleetManager',
    'closeFleetManager', 'renderFleetManager', 'renderPhaseFlowWidget', 'renderPhaseActionButton',
    'renderInitialFleetPanel', 'loadCampaign',
    'assessFleetMoveTarget', 'findFleetPath', 'computeValidMoveTargets', 'getSystemBuildLocations', 'evaluateFacilityPlacement',
    'computeEconomyLedger', 'openEconomyLedger', 'closeEconomyLedger', 'renderEconomyLedger',
];

function sampleCampaign(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
        id: 7,
        name: 'Babylon Sector',
        dmPlayerId: 1,
        status: 'ACTIVE',
        phase: 'campaign_initial',
        currentTurn: 1,
        phases: {
            campaign_initial: { label: 'Initial Fleet Build', auto: false, actionLabel: 'End Initial Build', description: 'Build 3000 pt fleet' },
            campaign_supply_repair: { label: '1. Supply', auto: true, actionLabel: '', description: 'Auto repair' },
            campaign_deploy: { label: '2. Deploy Ships', auto: false, actionLabel: 'End Deploy Phase', description: 'Deploy ships' },
            campaign_orders: { label: '3. Player Turns', auto: false, actionLabel: 'End Turn', description: 'Orders' },
            campaign_combat: { label: '5. Tactical Combat', auto: false, actionLabel: 'End Combat Phase', description: 'Combat' },
        },
        slots: [
            { slotNumber: 1, playerId: 1, username: 'Alice', role: 'CM', inviteStatus: 'JOINED', faction: 'Earth Alliance', color: '#4da6ff', isReady: false, treasury: 2050 },
            { slotNumber: 2, playerId: 2, username: 'Bob', role: 'PLAYER', inviteStatus: 'JOINED', faction: 'Minbari Federation', color: '#ff5c5c', isReady: true, treasury: 3000 },
        ],
        mySlot: { slotNumber: 1, playerId: 1, username: 'Alice', role: 'CM', inviteStatus: 'JOINED', faction: 'Earth Alliance', color: '#4da6ff', isReady: false, treasury: 2050 },
        buildings: [
            { id: 101, playerId: 1, systemId: 10, buildingType: 'shipyard', fvPhpclass: 'smallBase', name: 'Sol Starship Yard', hullPercent: 100, inSupply: true, status: 'ACTIVE', hexCol: null, hexRow: null },
            { id: 102, playerId: 1, systemId: 10, buildingType: 'star_base', fvPhpclass: 'starbase', name: 'Babylon 5', hullPercent: 90, inSupply: true, status: 'ACTIVE', hexCol: 10, hexRow: 8 },
            { id: 103, playerId: 1, systemId: 10, buildingType: 'mining_facility', fvPhpclass: 'mining', name: 'Belt Rig', hullPercent: 100, inSupply: true, status: 'ACTIVE', hexCol: null, hexRow: null },
            { id: 104, playerId: 1, systemId: 10, buildingType: 'mine_field', fvPhpclass: 'minefield', name: 'Gate Mines', hullPercent: 100, inSupply: true, status: 'ACTIVE', hexCol: null, hexRow: null },
        ],
        fleets: [
            {
                id: 201,
                playerId: 1,
                name: 'Earth Alliance 1st Fleet',
                systemId: 10,
                status: 'ACTIVE',
                hexCol: 14,
                hexRow: 14,
                ships: [
                    { id: 301, playerId: 1, fleetId: 201, systemId: 10, phpclass: 'Omega', shipClass: 'Omega Destroyer', name: 'EAS Agamemnon', pointCost: 950, status: 'DEPLOYED', hullPercent: 100, inSupply: true, state: {} },
                ],
            },
            {
                id: 202,
                playerId: 1,
                name: 'Empty Reserve Fleet',
                systemId: 10,
                status: 'ACTIVE',
                ships: [],
            },
            {
                id: 203,
                playerId: 1,
                name: 'Supply Convoy',
                systemId: 10,
                status: 'ACTIVE',
                hexCol: 14,
                hexRow: 14,
                ships: [
                    { id: 304, playerId: 1, fleetId: 203, systemId: 10, phpclass: 'Freighter', shipClass: 'Heavy Freighter', name: 'SS Cargo', pointCost: 100, status: 'DEPLOYED', hullPercent: 100, inSupply: true, state: {} },
                ],
            },
        ],
        unassignedShips: [
            { id: 302, playerId: 1, fleetId: null, systemId: null, phpclass: 'Hyperion', shipClass: 'Hyperion Cruiser', name: 'EAS Clarkstown', pointCost: 600, status: 'BUILT', hullPercent: 100, inSupply: true, state: {} },
            { id: 303, playerId: 2, fleetId: null, systemId: null, phpclass: 'Sharlin', shipClass: 'Sharlin Warcruiser', name: 'Valen\'tha', pointCost: 1100, status: 'BUILT', hullPercent: 100, inSupply: true, state: {} },
        ],
        mapConfig: {
            width: 12,
            height: 8,
            seed: 42,
            systems: [
                {
                    id: 10, name: 'Sol', x: 2, y: 4, ownerRace: 'Earth Alliance', isHomeworld: true,
                    planets: 4, habitablePlanets: 1, resources: 10, asteroidBelts: 1, nebulae: 0, moons: 3,
                    planetBodies: [
                        { category: 'planet', name: 'Earth', type: 'Terran', habitable: true, resources: 5, moons: 1, moonList: [{ name: 'Luna', type: 'Barren', habitable: false, resources: 1 }] },
                        { category: 'planet', name: 'Mars', type: 'Volcanic', habitable: false, resources: 3, moons: 2 },
                        { category: 'planet', name: 'Jupiter', type: 'Gas Giant', habitable: false, resources: 1, moons: 0 },
                        { category: 'planet', name: 'Pluto', type: 'Ice World', habitable: false, resources: 0, moons: 0 },
                        { category: 'asteroid_belt', name: 'Main Belt', type: 'Mining', habitable: false, resources: 2, moons: 0 },
                    ],
                },
                { id: 11, name: 'Proxima', x: 4, y: 4, ownerRace: 'Earth Alliance', isHomeworld: false, planets: 3, habitablePlanets: 1, resources: 5, asteroidBelts: 1, moons: 2 },
                { id: 20, name: 'Minbar', x: 10, y: 4, ownerRace: 'Minbari Federation', isHomeworld: true, planets: 5, habitablePlanets: 1, resources: 10, asteroidBelts: 0, moons: 2 },
            ],
            jumpGates: [
                { from: 10, to: 11 },
                { from: 11, to: 20 },
            ],
            terrainFeatures: [
                { id: 1, type: 'nebula', name: 'Orion Nebula', x: 6, y: 4, radius: 2.0 },
                { id: 2, type: 'black_hole', name: 'Event Horizon', x: 8, y: 2, radius: 1.5 },
                { id: 3, type: 'pulsar', name: 'Vela Pulsar', x: 5, y: 6, radius: 1.2 },
                { id: 4, type: 'asteroid_field', name: 'Debris Belt', x: 7, y: 5, radius: 1.4 },
                { id: 5, type: 'ion_storm', name: 'Ion Front', x: 3, y: 2, radius: 1.6 },
                { id: 6, type: 'void_rift', name: 'Dark Rift', x: 9, y: 6, radius: 1.8 },
            ],
        },
        ...overrides,
    };
}

function loadPlay(bodyDataset: Record<string, string> = { campaignId: '7', userid: '1', username: 'Alice' }, runReady = false) {
    return loadCampaignScript<CampaignPlayExports>('source/public/client/campaignPlay.js', EXPORT_NAMES, bodyDataset, runReady);
}

describe('campaignPlay.js icons, colors, palettes & ship catalog', () => {
    it('normalizes building icon types, classifies fleets/freighters, and draws all icon types on canvas + SVG', () => {
        const { exports: p } = loadPlay();
        expect(p.escapeHtml('<a>"x"&\'y\'</a>')).toBe('&lt;a&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/a&gt;');
        expect(p.normalizeBuildingIconType('shipyard')).toBe('shipyard');
        expect(p.normalizeBuildingIconType('ship_yard')).toBe('shipyard');
        expect(p.normalizeBuildingIconType('starbase')).toBe('star_base');
        expect(p.normalizeBuildingIconType('mining')).toBe('mining_facility');
        expect(p.normalizeBuildingIconType('minefield')).toBe('mine_field');
        expect(p.normalizeBuildingIconType('unknown_type')).toBe('star_base');

        expect(p.classifyFleetIconType({ name: '1st Battle Fleet', ships: [{ shipClass: 'Omega Destroyer' }] })).toBe('fleet');
        expect(p.classifyFleetIconType({ name: 'Supply Convoy Alpha', ships: [{ shipClass: 'Omega Destroyer' }] })).toBe('freighter');
        expect(p.classifyFleetIconType({ name: 'Group 2', ships: [{ shipClass: 'Heavy Freighter' }, { shipClass: 'Cargo Transport' }] })).toBe('freighter');

        const ctx = new FakeElement('canvas').getContext();
        for (const t of ['fleet', 'jump_gate', 'star_base', 'shipyard', 'mining_facility', 'freighter', 'mine_field', 'star', 'planet', 'asteroid_belt']) {
            p.drawCampaignIcon(ctx, t, 50, 50, 12, '#4da6ff', true);
            p.drawCampaignIcon(ctx, t, 50, 50, 12, '#4da6ff', false);
        }
        for (const t of ['fleet', 'jump_gate', 'star_base', 'shipyard', 'mining_facility', 'freighter', 'mine_field']) {
            const svg = p.getIconSvg(t, '#4da6ff', 18);
            expect(svg).toContain('<svg');
            expect(svg).toContain('#4da6ff');
            expect(svg).toContain('width="18"');
        }
        expect(p.getCanvasDpr()).toBeGreaterThanOrEqual(1);
    });

    it('resolves player/race colors, planet palettes, and bright planet / asteroid rendering', () => {
        const { exports: p } = loadPlay();
        p.state['campaign'] = sampleCampaign();
        expect(p.getPlayerColor(1)).toBe('#4da6ff');
        expect(p.getPlayerColor(2)).toBe('#ff5c5c');
        expect(p.getPlayerColor(999, '#abcdef')).toBe('#abcdef');
        expect(p.getRaceColor('Minbari Federation')).toBe('#ff5c5c');
        expect(p.getRaceColor('Unknown Race')).toBe('#8ca5c0');

        const ctx = new FakeElement('canvas').getContext();
        for (const [i, body] of [
            { type: 'Terran', habitable: true },
            { type: 'Gas Giant', habitable: false },
            { type: 'Ice World', habitable: false },
            { type: 'Volcanic', habitable: false },
            { type: 'Mining', habitable: false },
            { type: 'Barren', habitable: false },
        ].entries()) {
            const pal = p.getPlanetPalette(body, i);
            expect(pal['mid']).toBeDefined();
            p.drawBrightPlanet(ctx, 40, 40, 14, pal);
        }
        p.drawHexAsteroids(ctx, 40, 40, 20, 123);
        p.drawHexPolygon(ctx, 40, 40, 20);
    });

    it('flattens ship catalog, loads catalog via AJAX, filters, and adds/removes initial ships', () => {
        const { exports: p, env } = loadPlay();
        p.state['campaignId'] = 7;
        p.state['userId'] = 1;
        p.state['campaign'] = sampleCampaign();

        const rawCatalog = {
            'Capital Ships': [
                { phpclass: 'Omega', shipClass: 'Omega Destroyer', pointCost: 950, isd: '2250' },
                { phpclass: 'BadZero', shipClass: 'Broken', pointCost: 0 },
                { shipClass: 'NoPhpClass', pointCost: 500 },
            ],
            'Medium Ships': [
                { phpclass: 'Hyperion', shipClass: 'Hyperion Cruiser', pointCost: 600, isd: '2245' },
                { phpclass: 'Artemis', shipClass: 'Artemis Frigate', pointCost: 600, isd: '2240' },
            ],
        };
        const flat = p.flattenFactionShips(rawCatalog);
        expect(flat.map(s => s.phpclass)).toEqual(['Artemis', 'Hyperion', 'Omega']);

        env.ajaxResponses.set('gamelobbyloader.php', { ok: true, payload: rawCatalog });
        p.loadFactionShipCatalog('Earth Alliance');
        expect((p.state['factionShips'] as unknown[]).length).toBe(3);

        // Search filter
        env.getEl('cpShipSearch').value = 'hyperion';
        p.renderShipCatalog();
        expect(env.getEl('cpShipCatalog').children).toHaveLength(1);
        env.getEl('cpShipSearch').value = 'nomatch';
        p.renderShipCatalog();
        expect(env.getEl('cpShipCatalog').innerHTML).toContain('No matching ships');

        // addInitialShip & removeInitialShip (success + failure status)
        env.ajaxResponses.set('campaignApi.php:add_initial_ship', { ok: false, payload: { responseJSON: { error: 'Not enough pts' } } });
        p.addInitialShip(flat[0]!);
        expect(env.getEl('cpInitialStatus').textContent).toBe('Not enough pts');

        env.ajaxResponses.set('campaignApi.php:remove_initial_ship', { ok: true, payload: { ok: true, refunded: 600 } });
        env.ajaxResponses.set('campaignApi.php:details', { ok: true, payload: sampleCampaign() });
        p.removeInitialShip(302);
        expect(env.ajaxCalls.some(c => (c.data as Record<string, unknown>)?.['action'] === 'remove_initial_ship')).toBe(true);
    });
});

describe('campaignPlay.js galaxy map, system hex map, planet view & details', () => {
    it('renders galaxy map, builds entities, and handles system hex layout + hex math', () => {
        const { exports: p, env } = loadPlay();
        const camp = sampleCampaign();
        p.state['campaign'] = camp;
        p.state['userId'] = 1;
        const systems = (camp['mapConfig'] as { systems: Array<Record<string, unknown>> }).systems;
        const sol = systems[0]!;
        const proxima = systems[1]!;

        p.resizeCanvas();
        p.renderMap();
        expect((p.state['mapIconHits'] as unknown[]).length).toBeGreaterThan(0);

        const entities = p.buildGalaxyEntitiesForSystem(sol);
        const types = entities.map(e => e['iconType']);
        expect(types).toContain('shipyard');
        expect(types).toContain('fleet');
        expect(types).toContain('freighter');
        expect(types).toContain('jump_gate');

        expect(p.formatHexCode(8, 5)).toBe('0805');
        expect(p.formatHexCode(15, 9)).toBe('1509');
        expect(p.hexDistance(8, 5, 8, 5)).toBe(0);
        expect(p.hexDistance(8, 5, 9, 5)).toBe(1);
        expect(p.getHexRing(8, 5, 1).length).toBe(6);

        const geom = p.getHexGeometry(640, 390);
        const c1 = p.hexCenter(geom, 1, 1);
        const c2 = p.hexCenter(geom, 2, 1);
        expect(c2.cy - c1.cy).toBeCloseTo(geom.dy * 0.5, 4);

        // Layout for system WITH planetBodies (Sol) and WITHOUT planetBodies (Proxima)
        const solLayout = p.buildSystemHexLayout(sol);
        const allSol = Array.from(solLayout.values()).flat();
        expect(allSol.some(o => o['iconType'] === 'star')).toBe(true);
        expect(allSol.some(o => o['iconType'] === 'shipyard')).toBe(true);
        expect(allSol.some(o => o['iconType'] === 'fleet')).toBe(true);
        expect(allSol.some(o => o['iconType'] === 'jump_gate')).toBe(true);

        const proxLayout = p.buildSystemHexLayout(proxima);
        const allProx = Array.from(proxLayout.values()).flat();
        expect(allProx.filter(o => o['iconType'] === 'planet').length).toBe(3);

        // Render system hex window & legend
        p.selectSystem(10, true);
        expect(p.state['selectedSystemId']).toBe(10);
        expect(env.getEl('cpHexWindow').attrs.has('hidden')).toBe(false);
        p.renderHexLegend();
        p.renderSystemHexMap();
        p.focusSystemOnMap(sol);

        // Planet/Moon view
        const earthObj = allSol.find(o => o['iconType'] === 'planet')!;
        const moons = p.getPlanetMoonsForView(sol, earthObj);
        expect(moons.length).toBeGreaterThanOrEqual(1);
        p.openSysPlanetView(sol, earthObj);
        expect(env.getEl('cpSysPlanetPanel').attrs.has('hidden')).toBe(false);
        p.closeSysPlanetView();
        expect(env.getEl('cpSysPlanetPanel').attrs.has('hidden')).toBe(true);

        // Object details, hex details, context menu
        for (const ent of entities) {
            p.openObjectDetails(ent);
            expect(env.getEl('cpDetailsPanel').attrs.has('hidden')).toBe(false);
        }
        p.openObjectDetails(earthObj);
        p.openHexDetails(sol, 14, 14);
        p.openHexDetails(sol, 1, 1); // empty hex
        p.openObjectContextMenu(entities[0]!, 100, 100);
        p.closeContextMenu();
        p.closeDetailsPanel();
        p.closeSystemHexWindow();
        expect(env.getEl('cpDetailsPanel').attrs.has('hidden')).toBe(true);
    });
});

describe('campaignPlay.js UI panels, deploy, fleet manager, phase flow & API', () => {
    it('renders outliner, phase flow, phase action button, and initial fleet banner', () => {
        const { exports: p, env } = loadPlay();
        p.state['userId'] = 1;
        p.state['campaign'] = sampleCampaign({ phase: 'campaign_initial' });

        expect(p.getMyShips().map(s => s['id'])).toEqual([301, 304, 302]);

        p.renderOutliner();
        expect(env.getEl('cpOutlinerCount').textContent).toBe('2');

        p.renderPhaseFlowWidget();
        expect(env.getEl('cpPhaseFlow').children.length).toBeGreaterThan(7);
        const phaseLabels = env.getEl('cpPhaseFlow').children.map(ch => ch.textContent);
        expect(phaseLabels.join(' ')).not.toContain('Supply');
        expect(phaseLabels.join(' ')).toContain('1. Deploy');
        expect(phaseLabels.join(' ')).toContain('4. Declare');
        expect(phaseLabels.join(' ')).toContain('5. Combat');
        expect(phaseLabels.join(' ')).toContain('6. Clean Up');

        p.renderPhaseActionButton();
        expect(env.getEl('btnEndPhaseTurn').attrs.has('hidden')).toBe(false);

        p.renderInitialFleetPanel();
        expect(env.getEl('cpInitialBanner').attrs.has('hidden')).toBe(false);
        expect(env.getEl('cpInitialBannerMeta').textContent).toContain('3 unit(s)');
        expect(env.getEl('cpInitialBannerMeta').textContent).toContain('950 / 3000 pts spent');

        p.state['campaign'] = sampleCampaign({ phase: 'campaign_deploy' });
        p.renderInitialFleetPanel();
        expect(env.getEl('cpInitialBanner').attrs.has('hidden')).toBe(true);
    });

    it('renders deploy panel (Turn 1 vs Turn 2+) and Fleet Manager + SCS inspector', () => {
        const { exports: p, env } = loadPlay();
        p.state['campaignId'] = 7;
        p.state['userId'] = 1;

        // Turn 1: all 3 ships shown in deploy panel
        p.state['campaign'] = sampleCampaign({ phase: 'campaign_deploy', currentTurn: 1 });
        p.renderDeployPanel();
        expect(env.getEl('cpDeployPanel').attrs.has('hidden')).toBe(false);
        expect(env.getEl('cpDeployCountBadge').textContent).toBe('1 Un-deployed');
        expect(env.getEl('cpDeployList').children.length).toBeGreaterThanOrEqual(1);

        // Turn 2: only undeployed (BUILT) ships shown
        p.state['campaign'] = sampleCampaign({ phase: 'campaign_deploy', currentTurn: 2 });
        p.renderDeployPanel();
        expect(env.getEl('cpDeployHelp').textContent).toContain('Starship Yards');

        // Fleet Manager & SCS Inspector
        p.openFleetManager();
        expect(env.getEl('cpFleetManagerModal').attrs.has('hidden')).toBe(false);
        p.renderFleetManager();
        p.showFmStatus('Grouped successfully');
        expect(env.getEl('cpFmStatus').textContent).toBe('Grouped successfully');
        p.showFmStatus('');
        expect(env.getEl('cpFmStatus').attrs.has('hidden')).toBe(true);
        p.closeFleetManager();

        p.openFleetScsInspector(201, 'Earth Alliance 1st Fleet');
        expect(env.getEl('cpFleetInspectWindow').attrs.has('hidden')).toBe(false);
        p.closeFleetScsInspector();
        expect(env.getEl('cpFleetInspectWindow').attrs.has('hidden')).toBe(true);
    });

    it('loadCampaign hydrates HUD badges, CM menu visibility, and End Turn POST', () => {
        const { env } = loadPlay({ campaignId: '7', userid: '1', username: 'Alice' }, false);
        const camp = sampleCampaign({ phase: 'campaign_orders', currentTurn: 2 });
        env.ajaxResponses.set('campaignApi.php:details', { ok: true, payload: camp });
        env.ajaxResponses.set('campaignApi.php:submit_phase_ready', { ok: true, payload: { ok: true, advanced: false, phase: 'campaign_orders' } });
        env.ajaxResponses.set('campaignApi.php:cancel', { ok: true, payload: { ok: true } });

        for (const fn of env.readyCallbacks) fn();

        expect(env.getEl('cpCampaignTitle').textContent).toBe('Babylon Sector');
        expect(env.getEl('cpTurnBadge').textContent).toBe('Turn 2');
        expect(env.getEl('cpPhaseReadyBadge').textContent).toBe('1 / 2 Ready');
        expect(env.getEl('cpTreasuryBadge').textContent).toBe('2050 pts');
        expect(env.getEl('cpCmMenuWrap').attrs.has('hidden')).toBe(false);

        // End Turn button click -> POST submit_phase_ready
        env.getEl('btnEndPhaseTurn').listeners.get('click')?.[0]?.();
        const postCall = env.ajaxCalls.find(c => c.method === 'POST' && (c.data as Record<string, unknown>)?.['action'] === 'submit_phase_ready');
        expect(postCall?.data).toEqual({ action: 'submit_phase_ready', campaignId: 7, ready: true });

        // CM menu toggle & close campaign click
        env.getEl('btnCmFunctions').listeners.get('click')?.[0]?.({ stopPropagation() {} });
        env.getEl('btnCloseCampaign').listeners.get('click')?.[0]?.();
        expect(env.ajaxCalls.some(c => (c.data as Record<string, unknown>)?.['action'] === 'cancel')).toBe(true);
    });

    it('exercises galaxy/hex canvas interactions, window drag/resize, panel toggles, and fleet/deploy actions', () => {
        const { exports: p, env } = loadPlay({ campaignId: '7', userid: '1', username: 'Alice' }, false);

        // Pre-register draggable/resizable window handles before readyCallbacks run
        const setupHandle = (winId: string, handleCls: string) => {
            const win = env.getEl(winId);
            const h = new FakeElement('div');
            h.classes.add(handleCls);
            win.appendChild(h);
            return { win, h };
        };
        const { h: detH } = setupHandle('cpDetailsPanel', 'cp-details-head');
        const { win: depWin } = setupHandle('cpDeployPanel', 'cp-initial-head');
        const depResize = new FakeElement('div');
        depResize.attrs.set('data-deploy-resize', 'se');
        depResize.dataset['deployResize'] = 'se';
        depWin.appendChild(depResize);

        const { win: insWin } = setupHandle('cpFleetInspectWindow', 'cp-inspect-head');
        const insResize = new FakeElement('div');
        insResize.attrs.set('data-inspect-resize', 'se');
        insResize.dataset['inspectResize'] = 'se';
        insWin.appendChild(insResize);

        const { win: hexWin } = setupHandle('cpSystemHexWindow', 'cp-hex-window-head');
        const hexResize = new FakeElement('div');
        hexResize.classes.add('cp-resize-handle');
        hexResize.dataset['resizeDir'] = 'nw';
        hexWin.appendChild(hexResize);

        const camp = sampleCampaign({ phase: 'campaign_deploy', currentTurn: 1 });
        env.ajaxResponses.set('campaignApi.php:details', { ok: true, payload: camp });
        env.ajaxResponses.set('campaignApi.php:deploy_ship', { ok: true, payload: { ok: true, fleetId: 201, systemId: 10 } });
        env.ajaxResponses.set('campaignApi.php:undeploy_ship', { ok: true, payload: { ok: true, shipId: 301, status: 'BUILT' } });
        env.ajaxResponses.set('campaignApi.php:rename_fleet', { ok: true, payload: { ok: true, name: 'Renamed' } });
        env.ajaxResponses.set('campaignApi.php:group_fleet', { ok: true, payload: { ok: true, fleetId: 201, shipCount: 2 } });

        for (const fn of env.readyCallbacks) fn();

        // Toggle panels & phase action toggle
        env.getEl('btnToggleDeployPanel').listeners.get('click')?.[0]?.call(env.getEl('btnToggleDeployPanel'));
        env.getEl('btnToggleDeployPanel').listeners.get('click')?.[0]?.call(env.getEl('btnToggleDeployPanel'));
        env.getEl('btnToggleOutliner').listeners.get('click')?.[0]?.call(env.getEl('btnToggleOutliner'));
        env.getEl('btnToggleOutliner').listeners.get('click')?.[0]?.call(env.getEl('btnToggleOutliner'));
        env.getEl('btnPhaseActionToggle').listeners.get('click')?.[0]?.();
        env.getEl('btnPhaseActionToggle').listeners.get('click')?.[0]?.();

        // Drag window & resize windows
        const fakeEvt = (x: number, y: number, target?: unknown) => ({ button: 0, clientX: x, clientY: y, target: target ?? new FakeElement('div'), preventDefault() {}, stopPropagation() {} });
        detH.listeners.get('mousedown')?.[0]?.(fakeEvt(100, 100));
        env.emitWindow('mousemove', fakeEvt(140, 130));
        env.emitWindow('mouseup', fakeEvt(140, 130));

        insResize.listeners.get('mousedown')?.[0]?.(fakeEvt(200, 200));
        env.emitWindow('mousemove', fakeEvt(260, 250));
        env.emitWindow('mouseup', fakeEvt(260, 250));

        depResize.listeners.get('mousedown')?.[0]?.(fakeEvt(200, 200));
        env.emitWindow('mousemove', fakeEvt(260, 250));
        env.emitWindow('mouseup', fakeEvt(260, 250));

        hexResize.listeners.get('mousedown')?.[0]?.(fakeEvt(200, 200));
        env.emitWindow('mousemove', fakeEvt(160, 170));
        env.emitWindow('mouseup', fakeEvt(160, 170));

        // Galaxy canvas wheel, drag-pan, click on icon, click on star, click on empty space
        const mapCanvas = env.getEl('cpMapCanvas');
        mapCanvas.listeners.get('wheel')?.[0]?.({ deltaY: -100, preventDefault() {} });
        mapCanvas.listeners.get('wheel')?.[0]?.({ deltaY: 100, preventDefault() {} });
        env.getEl('cpZoomReset').listeners.get('click')?.[0]?.call(env.getEl('cpZoomReset'));

        // Pan drag (> 4px)
        mapCanvas.listeners.get('mousedown')?.[0]?.(fakeEvt(10, 10));
        env.emitWindow('mousemove', fakeEvt(40, 30));
        env.emitWindow('mouseup', fakeEvt(40, 30));

        // Click on first map icon hit
        const firstHit = (p.state['mapIconHits'] as Array<{ x: number; y: number }>)[0];
        if (firstHit) {
            mapCanvas.listeners.get('mousedown')?.[0]?.(fakeEvt(firstHit.x, firstHit.y));
            env.emitWindow('mouseup', fakeEvt(firstHit.x, firstHit.y));
        }

        // Click on empty space to deselect
        mapCanvas.listeners.get('mousedown')?.[0]?.(fakeEvt(1, 1));
        env.emitWindow('mouseup', fakeEvt(1, 1));

        // Select system 10 -> interact with hex canvas (hover, leave, click planet hex, click fleet hex, click empty hex)
        p.selectSystem(10, true);
        p.renderSystemHexMap();
        const hexCanvas = env.getEl('cpHexCanvas');
        const cells = p.state['hexCells'] as Array<{ col: number; row: number; cx: number; cy: number }>;
        expect(cells.length).toBeGreaterThan(0);

        // Hover & leave
        hexCanvas.listeners.get('mousemove')?.[0]?.(fakeEvt(cells[0]!.cx, cells[0]!.cy));
        hexCanvas.listeners.get('mouseleave')?.[0]?.();

        // Click on a planet hex, a fleet hex, and an empty hex
        const hexObjs = p.state['hexObjectsByKey'] as Map<string, Array<{ iconType: string; hexCol: number; hexRow: number }>>;
        for (const [, objs] of hexObjs.entries()) {
            const first = objs[0];
            if (!first) continue;
            const cell = cells.find(c => c.col === first.hexCol && c.row === first.hexRow);
            if (cell) {
                hexCanvas.listeners.get('click')?.[0]?.(fakeEvt(cell.cx, cell.cy));
            }
        }
        // Empty hex 0101
        const emptyCell = cells.find(c => c.col === 1 && c.row === 1);
        if (emptyCell) {
            hexCanvas.listeners.get('click')?.[0]?.(fakeEvt(emptyCell.cx, emptyCell.cy));
        }
        // Click outside grid
        hexCanvas.listeners.get('click')?.[0]?.(fakeEvt(0, 0));

        expect(p.state['zoom']).toBe(1);
    });

    it('clicks rendered buttons in context menu, outliner, deploy list, fleet manager, and error paths', () => {
        const { exports: p, env } = loadPlay({ campaignId: '7', userid: '1', username: 'Alice' }, false);
        const camp = sampleCampaign({ phase: 'campaign_deploy', currentTurn: 1 });
        env.ajaxResponses.set('campaignApi.php:details', { ok: true, payload: camp });
        env.ajaxResponses.set('campaignApi.php:deploy_ship', { ok: true, payload: { ok: true, fleetId: 201, systemId: 10 } });
        env.ajaxResponses.set('campaignApi.php:undeploy_ship', { ok: true, payload: { ok: true, shipId: 301, status: 'BUILT' } });
        env.ajaxResponses.set('campaignApi.php:rename_fleet', { ok: true, payload: { ok: true, name: 'New Name' } });
        env.ajaxResponses.set('campaignApi.php:group_fleet', { ok: true, payload: { ok: true, fleetId: 201, shipCount: 2 } });

        for (const fn of env.readyCallbacks) fn();

        const clickAllButtons = (root: FakeElement) => {
            for (const btn of root.querySelectorAll('button')) {
                btn.listeners.get('click')?.forEach(fn => fn.call(btn, { target: btn, stopPropagation() {}, preventDefault() {} }));
            }
            for (const sel of root.querySelectorAll('select')) {
                sel.listeners.get('change')?.forEach(fn => fn.call(sel, { target: sel }));
            }
        };

        // 1. Outliner buttons (systems & fleets)
        p.renderOutliner();
        clickAllButtons(env.getEl('cpOutlinerList'));
        clickAllButtons(env.getEl('cpOutlinerFleets'));

        // 2. Context menu for fleet, shipyard, and jump_gate
        const sol = ((camp['mapConfig'] as { systems: Array<Record<string, unknown>> }).systems)[0]!;
        for (const ent of p.buildGalaxyEntitiesForSystem(sol)) {
            p.openObjectContextMenu(ent, 1200, 700); // near edge to exercise viewport clamping
            clickAllButtons(env.getEl('cpContextMenu'));
        }

        // 3. Deploy list buttons (success + failure)
        p.renderDeployPanel();
        clickAllButtons(env.getEl('cpDeployList'));
        env.ajaxResponses.set('campaignApi.php:deploy_ship', { ok: false, payload: { responseJSON: { error: 'Deploy err' } } });
        env.ajaxResponses.set('campaignApi.php:undeploy_ship', { ok: false, payload: { responseJSON: { error: 'Undo err' } } });
        clickAllButtons(env.getEl('cpDeployList'));

        // 4. Fleet manager buttons (rename, inspect, group into existing & new, success + failure)
        p.openFleetManager();
        for (const inp of env.getEl('cpFmBody').querySelectorAll('input')) {
            inp.value = 'Strike Force';
            inp.props.set('checked', true);
        }
        clickAllButtons(env.getEl('cpFmBody'));
        env.ajaxResponses.set('campaignApi.php:rename_fleet', { ok: false, payload: { responseJSON: { error: 'Rename err' } } });
        env.ajaxResponses.set('campaignApi.php:group_fleet', { ok: false, payload: { responseJSON: { error: 'Group err' } } });
        clickAllButtons(env.getEl('cpFmBody'));

        // 5. Non-CM user, auto phase, failed loadCampaign, failed submitPhaseReady, failed cancel, confirm=false
        env.ajaxResponses.set('campaignApi.php:details', {
            ok: true,
            payload: sampleCampaign({ dmPlayerId: 99, phase: 'campaign_supply_repair', mySlot: { slotNumber: 1, playerId: 1, username: 'Alice', role: 'PLAYER', inviteStatus: 'JOINED', faction: 'Earth Alliance', color: '#4da6ff', isReady: true, treasury: 500 } }),
        });
        p.loadCampaign(false);
        expect(env.getEl('cpCmMenuWrap').attrs.has('hidden')).toBe(true);
        expect(env.getEl('btnEndPhaseTurn').attrs.has('hidden')).toBe(true);

        env.ajaxResponses.set('campaignApi.php:details', { ok: false, payload: { responseJSON: { error: 'DB down' } } });
        p.loadCampaign(false);
        expect(env.getEl('cpCampaignTitle').textContent).toBe('DB down');

        // Error on cancel + confirm=false branch
        env.confirmResult = false;
        env.getEl('btnCloseCampaign').listeners.get('click')?.[0]?.();
        env.confirmResult = true;
        env.ajaxResponses.set('campaignApi.php:cancel', { ok: false, payload: { responseJSON: { error: 'Cancel denied' } } });
        env.getEl('btnCloseCampaign').listeners.get('click')?.[0]?.();

        // Error on loadFactionShipCatalog + removeInitialShip
        env.ajaxResponses.set('gamelobbyloader.php', { ok: false, payload: {} });
        p.state['factionShipsLoadedFor'] = null;
        p.loadFactionShipCatalog('Narn Regime');
        env.ajaxResponses.set('campaignApi.php:remove_initial_ship', { ok: false, payload: { responseJSON: { error: 'Cannot refund' } } });
        p.removeInitialShip(302);
        expect(env.getEl('cpInitialStatus').textContent).toBe('Cannot refund');
    });

    it('assesses Orders-phase fleet movement (1u/2u HSB & 3u Gate) and Colony/Outpost facility rules', () => {
        const { exports: p } = loadPlay();
        const camp = sampleCampaign({
            phase: 'campaign_orders',
            distanceUnitStep: 1,
            mapConfig: {
                width: 12,
                height: 8,
                systems: [
                    { id: 1, name: 'Sol', x: 2, y: 2, isHomeworld: true, hasJumpGate: true, hasHyperspaceBeacon: true, planets: 3, habitablePlanets: 1, asteroidBelts: 1 },
                    { id: 2, name: 'Near', x: 2.8, y: 2, isHomeworld: false, hasJumpGate: false, hasHyperspaceBeacon: true },
                    { id: 3, name: 'Mid', x: 3.6, y: 2, isHomeworld: false, hasJumpGate: false, hasHyperspaceBeacon: true },
                    { id: 4, name: 'GateFar', x: 4.5, y: 2, isHomeworld: false, hasJumpGate: true, hasHyperspaceBeacon: true },
                    { id: 5, name: 'TooFar', x: 6.0, y: 2, isHomeworld: false, hasJumpGate: true, hasHyperspaceBeacon: true },
                ],
                jumpGates: [{ from: 1, to: 4 }],
                terrainFeatures: [],
            },
        });
        p.state['campaign'] = camp;
        p.state['userId'] = 1;

        const systems = (camp['mapConfig'] as { systems: Array<Record<string, unknown>> }).systems;
        const jumpFleet = { id: 10, systemId: 1, hasJumpDrive: true };
        const slowFleet = { id: 11, systemId: 1, hasJumpDrive: false };

        const r1 = p.assessFleetMoveTarget(jumpFleet, systems[1]!);
        expect(r1['valid']).toBe(true);
        expect(r1['routeType']).toBe('HSB_1');
        expect(r1['detectionChance']).toBe(0);

        const r2 = p.assessFleetMoveTarget(jumpFleet, systems[2]!);
        expect(r2['valid']).toBe(true);
        expect(r2['routeType']).toBe('HSB_2');
        expect(r2['detectionChance']).toBe(55);

        const r3 = p.assessFleetMoveTarget(jumpFleet, systems[3]!);
        expect(r3['valid']).toBe(true);
        expect(r3['routeType']).toBe('GATE');
        expect(r3['detectionChance']).toBe(100);

        expect(p.assessFleetMoveTarget(jumpFleet, systems[4]!)['valid']).toBe(false);

        // Non-jump fleet can ONLY use Jump Gate within 3u
        expect(p.assessFleetMoveTarget(slowFleet, systems[1]!)['valid']).toBe(false);
        const s3 = p.assessFleetMoveTarget(slowFleet, systems[3]!);
        expect(s3['valid']).toBe(true);
        expect(s3['routeType']).toBe('GATE');
        expect(s3['detectionChance']).toBe(100);
        expect(p.assessFleetMoveTarget(slowFleet, systems[4]!)['valid']).toBe(false);

        // Multi-hop pathfinding: STEALTH (Run Silent) vs FASTEST (Flank Speed)
        const fastToGate = p.findFleetPath(jumpFleet, systems[3]!, 'FASTEST');
        expect(fastToGate['valid']).toBe(true);
        expect(fastToGate['etaTurns']).toBe(1);
        expect(fastToGate['overallDetectionChance']).toBe(100);

        const stealthToGate = p.findFleetPath(jumpFleet, systems[3]!, 'STEALTH');
        expect(stealthToGate['valid']).toBe(true);
        expect(stealthToGate['etaTurns']).toBe(3);
        expect(stealthToGate['overallDetectionChance']).toBe(0);

        // Build locations & Colony / Outpost placement rules
        const locs = p.getSystemBuildLocations(systems[0]!);
        expect(locs.map(l => l['name'])).toEqual(['Sol I', 'Sol II', 'Sol III', 'Sol Asteroid Belt']);

        const sysBldgs = [
            { buildingType: 'colony', status: 'ACTIVE', state: { planet: 'Sol I' } },
            { buildingType: 'outpost', status: 'ACTIVE', state: { planet: 'Sol Asteroid Belt' } },
        ];
        const bureaucracy = { type: 'bureaucracy', requires: 'colony' };
        const mining = { type: 'mining_facility', requires: 'colony_or_outpost' };
        const outpost = { type: 'outpost', requires: 'any_body' };

        expect(p.evaluateFacilityPlacement(bureaucracy, locs[0]!, sysBldgs)['allowed']).toBe(true);
        expect(p.evaluateFacilityPlacement(bureaucracy, locs[1]!, sysBldgs)['allowed']).toBe(false);
        expect(p.evaluateFacilityPlacement(bureaucracy, locs[3]!, sysBldgs)['allowed']).toBe(false);
        expect(p.evaluateFacilityPlacement(mining, locs[3]!, sysBldgs)['allowed']).toBe(true);
        expect(p.evaluateFacilityPlacement(outpost, locs[1]!, sysBldgs)['allowed']).toBe(true);
        expect(p.evaluateFacilityPlacement(outpost, locs[3]!, sysBldgs)['allowed']).toBe(false);

        // New facility icons render cleanly
        const ctx = new FakeElement('canvas').getContext();
        for (const t of ['colony', 'outpost', 'bureaucracy', 'fleet_hq']) {
            expect(p.normalizeBuildingIconType(t)).toBe(t);
            p.drawCampaignIcon(ctx, t, 40, 40, 12, '#4da6ff', false);
            expect(p.getIconSvg(t, '#4da6ff', 16)).toContain('<svg');
        }
    });

    it('computes and renders the Economy Ledger with income, expenses, repairs, builds, and 5-turn projections', () => {
        const { exports: p, env } = loadPlay();
        p.state['userId'] = 1;
        p.state['campaign'] = {
            currentTurn: 2,
            mySlot: { playerId: 1, treasury: 500 },
            economyRules: {
                baseFleetPoints: 3000,
                maxFleetPoints: 4500,
                fleetHqSizeBonus: 500,
                fleetHqMaxLevel: 4,
                fleetHqUpkeepBasePct: 2,
                shipUpkeepRate: 0.10,
                systemDefenseCap: 800,
                outpostUpkeep: 50,
                colonyBaseIncome: 150,
                homeworldIncome: 400,
            },
            facilityCatalog: [
                { type: 'fleet_hq', label: 'Fleet HQ', cost: 600 },
                { type: 'shipyard', label: 'Shipyard', cost: 500 },
            ],
            mapConfig: {
                systems: [
                    { id: 10, name: 'Sol', ownerPlayerId: 1, isHomeworld: true, colonyLevel: 'HOMEWORLD', planetQualityLabel: 'Standard', planetQualityMultiplier: 1.0, netIncome: 400 },
                    { id: 11, name: 'Proxima', ownerPlayerId: 1, isHomeworld: false, colonyLevel: 'COLONY', planetQualityLabel: 'Rich', planetQualityMultiplier: 1.2, netIncome: 180 },
                    { id: 12, name: 'Frontier', ownerPlayerId: 1, isHomeworld: false, colonyLevel: 'OUTPOST', planetQualityLabel: 'Standard', planetQualityMultiplier: 1.0, netIncome: -50 },
                ],
            },
            buildings: [
                { id: 1, playerId: 1, systemId: 10, buildingType: 'shipyard', name: 'Sol Yard', hullPercent: 75, inSupply: true, status: 'ACTIVE' },
                { id: 2, playerId: 1, systemId: 10, buildingType: 'fleet_hq', name: 'Sol HQ 2', hullPercent: 100, inSupply: true, status: 'IN_BUILD', state: { cost: 600, turnsRemaining: 1 } },
            ],
            fleets: [
                {
                    id: 201,
                    playerId: 1,
                    name: '1st Fleet',
                    systemId: 10,
                    status: 'ACTIVE',
                    stance: 'COMBAT_READY',
                    ships: [
                        { id: 301, name: 'EAS Agamemnon', shipClass: 'Omega', pointCost: 1000, status: 'DEPLOYED', hullPercent: 60, inSupply: true },
                    ],
                },
            ],
            unassignedShips: [
                { id: 302, playerId: 1, systemId: 10, name: 'EAS Nova', shipClass: 'Nova', pointCost: 700, status: 'IN_BUILD', turnsRemaining: 2 },
            ],
        };

        const ledger = p.computeEconomyLedger(p.state['campaign'] as Record<string, unknown>, 1);
        expect(ledger['grossIncome']).toBe(580);      // 400 HW + 180 Rich Colony
        expect(ledger['outpostUpkeep']).toBe(50);
        expect(ledger['totalShipUpkeep']).toBe(100);  // 10% of 1000
        expect(ledger['netIncome']).toBe(430);        // 580 - 50 - 100
        expect((ledger['damagedUnits'] as unknown[]).length).toBe(2); // Agamemnon (60%) + Sol Yard (75%)
        expect((ledger['shipBuildRows'] as unknown[]).length).toBe(1);
        expect((ledger['facilityBuildRows'] as unknown[]).length).toBe(1);

        const projections = ledger['projections'] as Array<Record<string, unknown>>;
        expect(projections.length).toBe(5);
        expect(projections[0]!['net']).toBe(430);     // Turn 2: before HQ & Nova finish
        expect(projections[1]!['net']).toBe(340);     // Turn 3: Fleet HQ Lv 2 (-90/t) kicks in
        expect(projections[2]!['net']).toBe(270);     // Turn 4: EAS Nova (-70/t) kicks in

        p.openEconomyLedger('overview');
        expect(env.getEl('cpEconomyLedgerModal').attrs.has('hidden')).toBe(false);
        p.openEconomyLedger('systems');
        p.openEconomyLedger('fleets');
        p.openEconomyLedger('builds');
        p.closeEconomyLedger();
        expect(env.getEl('cpEconomyLedgerModal').attrs.has('hidden')).toBe(true);
    });
});
