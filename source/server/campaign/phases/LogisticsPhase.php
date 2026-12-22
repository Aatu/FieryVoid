<?php

/**
 * Loop Step 6 (campaign_logistics — Supply & Logistics):
 * 1. Check supply lines for all ships and buildings.
 * 2. Initiate repairs (for units in supply) and increment build orders.
 * 3. Calculate upkeep & next turn's resources, increment turn, and loop to Step 1 (Deploy).
 */
class LogisticsPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::LOGISTICS;
    }

    public function process(CampaignDB $db, int $campaignId): void
    {
        $db->checkSupplyLines($campaignId);
        $db->runSupplyRepairAndBuildTick($campaignId);
        $db->runLogisticsTick($campaignId);
    }
}
