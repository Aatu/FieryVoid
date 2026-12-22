-- Add fleet stance column to campaign_fleet (COMBAT_READY, EXPLORATION, FAST_MOVE)
-- Run this in MySQL Workbench against the FVCampaign database.

USE `FVCampaign`;

ALTER TABLE `campaign_fleet`
  ADD COLUMN `stance` varchar(24) NOT NULL DEFAULT 'COMBAT_READY' AFTER `status`;
