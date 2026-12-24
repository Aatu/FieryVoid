-- Seed a 2-player test campaign already in Phase 4: Combat Declaration
-- with 2 opposing fleets in the exact same contested system (System 4: Contested Crossroads)
-- and the exact same hex (Hex 1414).
--
-- Run in MySQL Workbench against FVCampaign, or via PowerShell:
--   Get-Content db\seed_combat_declaration_test.sql | docker compose exec -T mariadb mariadb -uroot -pfieryvoid

USE `FVCampaign`;

-- Automatically pick players m1 and m2 from B5CGM.player
SET @p1 = COALESCE(
  (SELECT id FROM B5CGM.player WHERE LOWER(username) = 'm1' LIMIT 1),
  (SELECT id FROM B5CGM.player ORDER BY id ASC LIMIT 1),
  1
);
SET @p2 = COALESCE(
  (SELECT id FROM B5CGM.player WHERE LOWER(username) = 'm2' LIMIT 1),
  (SELECT id FROM B5CGM.player WHERE id != @p1 ORDER BY id ASC LIMIT 1),
  @p1 + 1
);
SET @now = UNIX_TIMESTAMP();

-- 1. Create the active test campaign in Combat Declaration phase (campaign_combat)
INSERT INTO `campaign`
  (`name`, `rule_set`, `dm_playerid`, `status`, `phase`, `current_turn`, `turn_ready`, `max_players`,
   `accepted_races`, `map_width`, `map_height`, `map_seed`, `resource_abundance`, `habitable_rate`,
   `fallback_config`, `created_at`, `updated_at`)
VALUES
  ('Combat Declaration Test', 'fv_test_campaign', @p1, 'ACTIVE', 'campaign_combat', 2, 0, 2,
   '["Minbari Federation","Earth Alliance"]', 12, 8, 99123, 'standard', 40,
   '{"jumpGateCorridors":1}', @now, @now);

SET @cid = LAST_INSERT_ID();

-- 2. Add the 2 joined players
INSERT INTO `campaign_player`
  (`campaign_id`, `slot_number`, `playerid`, `role`, `invite_status`, `faction`, `color`, `is_ready`, `turn_submitted`, `treasury`)
VALUES
  (@cid, 1, @p1, 'CM',     'JOINED', 'Minbari Federation', '#4da6ff', 0, 0, 650),
  (@cid, 2, @p2, 'PLAYER', 'JOINED', 'Earth Alliance',     '#ff5c5c', 0, 0, 650);

-- 3. Create 7 star systems (3 per player + 1 central contested system at x=6.0, y=4.0)
INSERT INTO `campaign_system`
  (`campaign_id`, `local_system_id`, `name`, `x`, `y`, `owner_race`, `owner_playerid`,
   `is_homeworld`, `colony_level`, `planet_quality`,
   `planets`, `habitable_planets`, `resources`, `asteroid_belts`, `nebulae`, `moons`, `bodies_json`)
VALUES
  (@cid, 1, 'Minbari Prime',        3.20, 4.00, 'Minbari Federation', @p1,  1, 'HOMEWORLD', 'standard', 5, 1, 9, 1, 0, 4, NULL),
  (@cid, 2, 'Minbari Colony I',     1.80, 2.80, 'Minbari Federation', @p1,  0, 'COLONY',    'standard', 4, 1, 6, 1, 0, 3, NULL),
  (@cid, 3, 'Minbari Colony II',    1.80, 5.20, 'Minbari Federation', @p1,  0, 'COLONY',    'rich',     3, 1, 7, 1, 0, 2, NULL),
  (@cid, 4, 'Contested Crossroads', 6.00, 4.00, NULL,                 NULL, 0, 'NONE',      'rich',     4, 1, 8, 1, 0, 3, NULL),
  (@cid, 5, 'Sol',                  8.80, 4.00, 'Earth Alliance',     @p2,  1, 'HOMEWORLD', 'standard', 5, 1, 9, 1, 0, 4, NULL),
  (@cid, 6, 'Proxima',             10.20, 2.80, 'Earth Alliance',     @p2,  0, 'COLONY',    'standard', 4, 1, 6, 1, 0, 3, NULL),
  (@cid, 7, 'Orion',               10.20, 5.20, 'Earth Alliance',     @p2,  0, 'COLONY',    'standard', 3, 1, 5, 1, 0, 2, NULL);

-- 4. Connect Homeworlds to Contested Crossroads via Jump Gates (2.8u <= 3u Gate range for Retreat testing)
INSERT INTO `campaign_jump_gate` (`campaign_id`, `from_system_id`, `to_system_id`)
VALUES
  (@cid, 1, 4),
  (@cid, 4, 5);

-- 5. Spawn Homeworld facilities for both players
INSERT INTO `campaign_building`
  (`campaign_id`, `playerid`, `local_system_id`, `building_type`, `fv_phpclass`, `name`,
   `hull_percent`, `in_supply`, `status`, `hex_col`, `hex_row`, `state_json`, `created_at`)
VALUES
  (@cid, @p1, 1, 'shipyard',       'smallBase', 'Minbari Prime Starship Yard',       100, 1, 'ACTIVE', 10, 10, '{"planet":"Minbari Prime I"}', @now),
  (@cid, @p1, 1, 'sensor_station', 'smallBase', 'Minbari Prime Sensor Station',      100, 1, 'ACTIVE', 11, 10, '{"sensorRange":3}',            @now),
  (@cid, @p1, 1, 'supply_base',    'smallBase', 'Minbari Prime Supply Base',         100, 1, 'ACTIVE', 10, 11, '{}',                           @now),
  (@cid, @p2, 5, 'shipyard',       'smallBase', 'Sol Starship Yard',                 100, 1, 'ACTIVE', 10, 10, '{"planet":"Sol I"}',           @now),
  (@cid, @p2, 5, 'sensor_station', 'smallBase', 'Sol Sensor Station',                100, 1, 'ACTIVE', 11, 10, '{"sensorRange":3}',            @now),
  (@cid, @p2, 5, 'supply_base',    'smallBase', 'Sol Supply Base',                   100, 1, 'ACTIVE', 10, 11, '{}',                           @now);

-- 6. Place BOTH players' fleets in System 4 (Contested Crossroads) at the EXACT SAME HEX (14, 14)
INSERT INTO `campaign_fleet`
  (`campaign_id`, `playerid`, `name`, `local_system_id`, `status`, `stance`, `hex_col`, `hex_row`, `created_at`)
VALUES
  (@cid, @p1, 'Minbari Strike Force',       4, 'ACTIVE', 'COMBAT_READY', 14, 14, @now);
SET @f1 = LAST_INSERT_ID();

INSERT INTO `campaign_fleet`
  (`campaign_id`, `playerid`, `name`, `local_system_id`, `status`, `stance`, `hex_col`, `hex_row`, `created_at`)
VALUES
  (@cid, @p2, 'EarthForce Task Group Alpha', 4, 'ACTIVE', 'COMBAT_READY', 14, 14, @now);
SET @f2 = LAST_INSERT_ID();

-- 7. Populate both fleets with active ships
INSERT INTO `campaign_ship`
  (`campaign_id`, `playerid`, `fleet_id`, `local_system_id`, `phpclass`, `ship_class`, `name`,
   `point_cost`, `status`, `hull_percent`, `turns_remaining`, `in_supply`, `state_json`, `created_at`)
VALUES
  (@cid, @p1, @f1, 4, 'sharlin',  'Sharlin War Cruiser',      'Valen''s Pride',   1200, 'DEPLOYED', 100, 0, 1, '{"jumpEngine":true}', @now),
  (@cid, @p1, @f1, 4, 'tinashi',  'Tinashi War Frigate',      'Tinashi #1',        750, 'DEPLOYED', 100, 0, 1, '{"jumpEngine":true}', @now),
  (@cid, @p1, @f1, 4, 'troligan', 'Troligan Armored Cruiser', 'Troligan #1',       800, 'DEPLOYED', 100, 0, 1, '{"jumpEngine":true}', @now),
  (@cid, @p2, @f2, 4, 'omega',    'Omega Destroyer',          'EAS Agamemnon',     950, 'DEPLOYED', 100, 0, 1, '{"jumpEngine":true}', @now),
  (@cid, @p2, @f2, 4, 'hyperion', 'Hyperion Cruiser',         'EAS Clarkstown',    600, 'DEPLOYED', 100, 0, 1, '{"jumpEngine":true}', @now),
  (@cid, @p2, @f2, 4, 'novaalpha', 'Nova Dreadnought',      'EAS Schwarzkopf',   850, 'DEPLOYED', 100, 0, 1, '{"jumpEngine":true}', @now);

-- 8. Pairwise intel & initial activity log
INSERT INTO `campaign_intel` (`campaign_id`, `observer_playerid`, `target_playerid`, `intel_level`)
VALUES
  (@cid, @p1, @p2, 2),
  (@cid, @p2, @p1, 2);

INSERT INTO `campaign_activity` (`campaign_id`, `playerid`, `event_type`, `message`, `created_at`)
VALUES
  (@cid, @p1, 'PHASE', 'Test scenario seeded in 4. Combat Declaration with two fleets at Contested Crossroads (Hex 1414).', @now);

SELECT @cid AS new_campaign_id, @p1 AS player1_id, @p2 AS player2_id,
       CONCAT('http://localhost/campaignPlay.php?id=', @cid) AS open_url;
