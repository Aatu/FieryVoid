<?php

/**
 * Loop Step 6 (campaign_post_combat_repair):
 * Repair and replacements from combat.
 */
class PostCombatRepairPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::POST_COMBAT_REPAIR;
    }
}
