<?php

/**
 * Loop Step 5 (campaign_post_combat_repair — Repair Orders):
 * Interactive phase where players assign repair orders using only remaining resources from that turn
 * (before Supply & Logistics runs and awards next turn's resources).
 */
class PostCombatRepairPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::POST_COMBAT_REPAIR;
    }
}
