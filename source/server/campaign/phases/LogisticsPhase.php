<?php

/**
 * Loop Step 7 (campaign_logistics):
 * Supply lines, upkeep, and next turn's resources are calculated; increments turn and loops to Step 1.
 */
class LogisticsPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::LOGISTICS;
    }

    public function process(CampaignDB $db, int $campaignId): void
    {
        $db->runLogisticsTick($campaignId);
    }
}
