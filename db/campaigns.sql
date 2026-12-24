--
-- Fiery Void Campaign Layer Database & Schema
-- Creates a dedicated `FVCampaign` database separate from `B5CGM`.
-- Safe to run / re-run in MySQL Workbench or MariaDB.
--

CREATE DATABASE IF NOT EXISTS `FVCampaign`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `FVCampaign`;

CREATE TABLE IF NOT EXISTS `campaign` (
  `id`                 int(11)      NOT NULL AUTO_INCREMENT,
  `name`               varchar(100) NOT NULL,
  `rule_set`           varchar(50)  NOT NULL DEFAULT 'bkam',
  `dm_playerid`        int(11)      NOT NULL,
  `status`             varchar(20)  NOT NULL DEFAULT 'SETUP',
  `phase`              varchar(40)  NOT NULL DEFAULT 'campaign_setup',
  `current_turn`       int(11)      NOT NULL DEFAULT 0,
  `turn_ready`         tinyint(1)   NOT NULL DEFAULT 0,
  `max_players`        int(11)      NOT NULL DEFAULT 4,
  `accepted_races`     text         DEFAULT NULL,
  `map_width`          int(11)      NOT NULL DEFAULT 12,
  `map_height`         int(11)      NOT NULL DEFAULT 8,
  `map_seed`           int(11)      NOT NULL DEFAULT 104729,
  `resource_abundance` varchar(20)  NOT NULL DEFAULT 'standard',
  `habitable_rate`     int(11)      NOT NULL DEFAULT 40,
  `fallback_config`    text         DEFAULT NULL,
  `created_at`         int(11)      NOT NULL,
  `updated_at`         int(11)      NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_dm` (`dm_playerid`),
  KEY `idx_campaign_status` (`status`),
  KEY `idx_campaign_phase` (`phase`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_player` (
  `id`             int(11)      NOT NULL AUTO_INCREMENT,
  `campaign_id`    int(11)      NOT NULL,
  `slot_number`    int(11)      NOT NULL,
  `playerid`       int(11)      DEFAULT NULL,
  `role`           varchar(20)  NOT NULL DEFAULT 'PLAYER',
  `invite_status`  varchar(20)  NOT NULL DEFAULT 'OPEN',
  `faction`        varchar(100) DEFAULT NULL,
  `color`          varchar(20)  DEFAULT NULL,
  `is_ready`       tinyint(1)   NOT NULL DEFAULT 0,
  `turn_submitted`    tinyint(1)   NOT NULL DEFAULT 0,
  `treasury`          int(11)      NOT NULL DEFAULT 0,
  `gov_capital_level` tinyint(4)   NOT NULL DEFAULT 1,
  `fleet_hq_level`    tinyint(4)   NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_campaign_slot` (`campaign_id`, `slot_number`),
  KEY `idx_campaign_player_user` (`playerid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_system` (
  `id`                int(11)      NOT NULL AUTO_INCREMENT,
  `campaign_id`       int(11)      NOT NULL,
  `local_system_id`   int(11)      NOT NULL,
  `name`              varchar(80)  NOT NULL,
  `x`                 decimal(6,2) NOT NULL,
  `y`                 decimal(6,2) NOT NULL,
  `owner_race`        varchar(100) DEFAULT NULL,
  `owner_playerid`    int(11)      DEFAULT NULL,
  `is_homeworld`      tinyint(1)   NOT NULL DEFAULT 0,
  `colony_level`      varchar(20)  NOT NULL DEFAULT 'NONE',
  `planet_quality`    varchar(20)  NOT NULL DEFAULT 'standard',
  `planets`           int(11)      NOT NULL DEFAULT 0,
  `habitable_planets` int(11)      NOT NULL DEFAULT 0,
  `resources`         int(11)      NOT NULL DEFAULT 0,
  `asteroid_belts`    int(11)      NOT NULL DEFAULT 0,
  `nebulae`           int(11)      NOT NULL DEFAULT 0,
  `moons`             int(11)      NOT NULL DEFAULT 0,
  `bodies_json`       mediumtext   DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_system_camp` (`campaign_id`, `local_system_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_jump_gate` (
  `id`             int(11) NOT NULL AUTO_INCREMENT,
  `campaign_id`    int(11) NOT NULL,
  `from_system_id` int(11) NOT NULL,
  `to_system_id`   int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_gate_camp` (`campaign_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_terrain` (
  `id`           int(11)      NOT NULL AUTO_INCREMENT,
  `campaign_id`  int(11)      NOT NULL,
  `terrain_type` varchar(30)  NOT NULL,
  `name`         varchar(80)  NOT NULL,
  `x`            decimal(6,2) NOT NULL,
  `y`            decimal(6,2) NOT NULL,
  `radius`       decimal(5,2) NOT NULL DEFAULT 2.50,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_terrain_camp` (`campaign_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_building` (
  `id`              int(11)      NOT NULL AUTO_INCREMENT,
  `campaign_id`     int(11)      NOT NULL,
  `playerid`        int(11)      NOT NULL,
  `local_system_id` int(11)      NOT NULL,
  `building_type`   varchar(40)  NOT NULL DEFAULT 'shipyard',
  `fv_phpclass`     varchar(80)  NOT NULL DEFAULT 'smallBase',
  `name`            varchar(100) NOT NULL,
  `hull_percent`    int(11)      NOT NULL DEFAULT 100,
  `in_supply`       tinyint(1)   NOT NULL DEFAULT 1,
  `status`          varchar(20)  NOT NULL DEFAULT 'ACTIVE',
  `hex_col`         int(11)      DEFAULT NULL,
  `hex_row`         int(11)      DEFAULT NULL,
  `state_json`      text         DEFAULT NULL,
  `created_at`      int(11)      NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_building_camp` (`campaign_id`, `playerid`),
  KEY `idx_campaign_building_sys` (`campaign_id`, `local_system_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_fleet` (
  `id`              int(11)      NOT NULL AUTO_INCREMENT,
  `campaign_id`     int(11)      NOT NULL,
  `playerid`        int(11)      NOT NULL,
  `name`            varchar(100) NOT NULL,
  `local_system_id` int(11)      NOT NULL,
  `status`                    varchar(20)  NOT NULL DEFAULT 'ACTIVE',
  `stance`                    varchar(24)  NOT NULL DEFAULT 'COMBAT_READY',
  `reinforce_target_fleet_id` int(11)      DEFAULT NULL,
  `hex_col`                   int(11)      DEFAULT NULL,
  `hex_row`                   int(11)      DEFAULT NULL,
  `created_at`                int(11)      NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_fleet_camp` (`campaign_id`, `playerid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_commander` (
  `id`          int(11)      NOT NULL AUTO_INCREMENT,
  `campaign_id` int(11)      NOT NULL,
  `playerid`    int(11)      NOT NULL,
  `rank`        varchar(24)  NOT NULL DEFAULT 'ADMIRAL',
  `name`        varchar(80)  NOT NULL,
  `portrait`    varchar(120) DEFAULT NULL,
  `fleet_id`    int(11)      DEFAULT NULL,
  `created_at`  int(11)      NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_cmd_camp_player` (`campaign_id`, `playerid`),
  KEY `idx_cmd_fleet` (`fleet_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_ship` (
  `id`                        int(11)      NOT NULL AUTO_INCREMENT,
  `campaign_id`               int(11)      NOT NULL,
  `playerid`                  int(11)      NOT NULL,
  `fleet_id`                  int(11)      DEFAULT NULL,
  `reinforce_target_fleet_id` int(11)      DEFAULT NULL,
  `local_system_id`           int(11)      DEFAULT NULL,
  `phpclass`        varchar(100) NOT NULL,
  `ship_class`      varchar(120) NOT NULL,
  `name`            varchar(120) NOT NULL,
  `point_cost`      int(11)      NOT NULL DEFAULT 0,
  `status`          varchar(20)  NOT NULL DEFAULT 'DEPLOYED',
  `hull_percent`    int(11)      NOT NULL DEFAULT 100,
  `turns_remaining` int(11)      NOT NULL DEFAULT 0,
  `in_supply`       tinyint(1)   NOT NULL DEFAULT 1,
  `state_json`      mediumtext   DEFAULT NULL,
  `created_at`      int(11)      NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_ship_camp` (`campaign_id`, `playerid`),
  KEY `idx_campaign_ship_fleet` (`fleet_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_order` (
  `id`           int(11)     NOT NULL AUTO_INCREMENT,
  `campaign_id`  int(11)     NOT NULL,
  `playerid`     int(11)     NOT NULL,
  `turn`         int(11)     NOT NULL,
  `order_type`   varchar(30) NOT NULL,
  `payload_json` text        NOT NULL,
  `status`       varchar(20) NOT NULL DEFAULT 'PENDING',
  `created_at`   int(11)     NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_order_turn` (`campaign_id`, `turn`, `playerid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_intel` (
  `campaign_id`       int(11) NOT NULL,
  `observer_playerid` int(11) NOT NULL,
  `target_playerid`   int(11) NOT NULL,
  `intel_level`       int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`campaign_id`, `observer_playerid`, `target_playerid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `campaign_activity` (
  `id`          int(11)     NOT NULL AUTO_INCREMENT,
  `campaign_id` int(11)     NOT NULL,
  `playerid`    int(11)     DEFAULT NULL,
  `event_type`  varchar(30) NOT NULL,
  `message`     text        NOT NULL,
  `created_at`  int(11)     NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaign_activity_camp` (`campaign_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- Safe upgrades if tables already existed before these columns were added
ALTER TABLE `campaign`
  ADD COLUMN IF NOT EXISTS `phase`           varchar(40) NOT NULL DEFAULT 'campaign_setup' AFTER `status`,
  ADD COLUMN IF NOT EXISTS `fallback_config` text        DEFAULT NULL AFTER `habitable_rate`;

ALTER TABLE `campaign_player`
  ADD COLUMN IF NOT EXISTS `is_ready`          tinyint(1)  NOT NULL DEFAULT 0 AFTER `faction`,
  ADD COLUMN IF NOT EXISTS `color`             varchar(20) DEFAULT NULL AFTER `faction`,
  ADD COLUMN IF NOT EXISTS `gov_capital_level` tinyint(4)  NOT NULL DEFAULT 1 AFTER `treasury`,
  ADD COLUMN IF NOT EXISTS `fleet_hq_level`    tinyint(4)  NOT NULL DEFAULT 1 AFTER `gov_capital_level`;

ALTER TABLE `campaign_building`
  ADD COLUMN IF NOT EXISTS `hex_col` int(11) DEFAULT NULL AFTER `status`,
  ADD COLUMN IF NOT EXISTS `hex_row` int(11) DEFAULT NULL AFTER `hex_col`;

ALTER TABLE `campaign_fleet`
  ADD COLUMN IF NOT EXISTS `stance`                    varchar(24) NOT NULL DEFAULT 'COMBAT_READY' AFTER `status`,
  ADD COLUMN IF NOT EXISTS `reinforce_target_fleet_id` int(11)     DEFAULT NULL AFTER `stance`,
  ADD COLUMN IF NOT EXISTS `hex_col`                   int(11)     DEFAULT NULL AFTER `status`,
  ADD COLUMN IF NOT EXISTS `hex_row`                   int(11)     DEFAULT NULL AFTER `hex_col`;

ALTER TABLE `campaign_ship`
  ADD COLUMN IF NOT EXISTS `reinforce_target_fleet_id` int(11) DEFAULT NULL AFTER `fleet_id`;
