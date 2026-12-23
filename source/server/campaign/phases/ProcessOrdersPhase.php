<?php

/**
 * Loop Step 4 (campaign_process_orders):
 * Orders occur and are animated; visibility is filtered by pairwise intel level (starts at 0).
 */
class ProcessOrdersPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::PROCESS_ORDERS;
    }

    public function process(CampaignDB $db, int $campaignId): void
    {
        $db->processPendingOrders($campaignId);
    }
}
