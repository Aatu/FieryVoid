-- Add colony_level and planet_quality columns to campaign_system
-- Run this in MySQL Workbench against the FVCampaign database.

USE `FVCampaign`;

ALTER TABLE `campaign_system`
  ADD COLUMN `colony_level`   varchar(20) NOT NULL DEFAULT 'NONE' AFTER `is_homeworld`,
  ADD COLUMN `planet_quality` varchar(20) NOT NULL DEFAULT 'standard' AFTER `colony_level`;

-- Backfill existing systems safely
UPDATE `campaign_system`
  SET `colony_level` = 'HOMEWORLD', `planet_quality` = 'standard'
  WHERE `is_homeworld` = 1 AND `colony_level` = 'NONE';

UPDATE `campaign_system`
  SET `colony_level` = 'COLONY', `planet_quality` = 'standard'
  WHERE `is_homeworld` = 0 AND `owner_playerid` IS NOT NULL AND `colony_level` = 'NONE';
