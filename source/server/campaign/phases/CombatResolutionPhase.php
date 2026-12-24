<?php

/**
 * Loop Step 5 (campaign_combat_resolution — Combat Resolution):
 * Interactive phase where contested systems with an Attack declaration
 * generate and resolve tactical battles in Fiery Void.
 * Automatically skipped if no systems have active battles.
 */
class CombatResolutionPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::COMBAT_RESOLUTION;
    }

    public function onEnter(CampaignDB $db, int $campaignId): void
    {
        $db->createTacticalBattlesForTurn($campaignId);
    }
}
