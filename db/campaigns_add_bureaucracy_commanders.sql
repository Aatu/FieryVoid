--
-- Fiery Void Campaign: Bureaucracy, Upgradeable Homeworld Facilities,
-- Admirals & Raid Commanders, and Auto-Reinforcement Convoys.
-- Safe to run / re-run in MySQL Workbench or MariaDB.
--

USE `FVCampaign`;

-- 1. Upgradeable Homeworld Government Capital & Fleet HQ levels on campaign_player
ALTER TABLE `campaign_player`
  ADD COLUMN IF NOT EXISTS `gov_capital_level` tinyint(4) NOT NULL DEFAULT 1 AFTER `treasury`,
  ADD COLUMN IF NOT EXISTS `fleet_hq_level`    tinyint(4) NOT NULL DEFAULT 1 AFTER `gov_capital_level`;

-- 2. Commander roster (Admirals & Raid Commanders)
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

-- 3. Auto-reinforcement convoy target on fleets and in-build ships
ALTER TABLE `campaign_fleet`
  ADD COLUMN IF NOT EXISTS `reinforce_target_fleet_id` int(11) DEFAULT NULL AFTER `stance`;

ALTER TABLE `campaign_ship`
  ADD COLUMN IF NOT EXISTS `reinforce_target_fleet_id` int(11) DEFAULT NULL AFTER `fleet_id`;
