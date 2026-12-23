<?php

/**
 * Loop Step 6 (campaign_post_combat_repair — Clean Up):
 * Interactive phase where turn income & upkeep are calculated upon entry,
 * and players assign repair orders and complete post-combat clean up.
 */
class PostCombatRepairPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::POST_COMBAT_REPAIR;
    }

    public function onEnter(CampaignDB $db, int $campaignId): void
    {
        $db->runEconomyTick($campaignId);
    }
}
