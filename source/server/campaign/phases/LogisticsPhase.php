<?php

/**
 * Loop Step 1 (campaign_logistics — Supply & Logistics):
 * 1. Check supply lines for all ships and buildings.
 * 2. Initiate repairs (for units in supply) and increment build orders.
 * 3. Increment turn counter and advance to Step 2 (Deploy).
 *    (Income & upkeep are calculated in Step 6: Clean Up.)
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
