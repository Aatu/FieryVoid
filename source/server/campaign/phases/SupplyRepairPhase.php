<?php

/**
 * Loop Step 1 (campaign_supply_repair):
 * Ships and buildings in supply repair or increment build orders.
 */
class SupplyRepairPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::SUPPLY_REPAIR;
    }

    public function process(CampaignDB $db, int $campaignId): void
    {
        $db->runSupplyRepairAndBuildTick($campaignId);
    }
}
