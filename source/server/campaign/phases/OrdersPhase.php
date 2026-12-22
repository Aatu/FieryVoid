<?php

/**
 * Loop Step 3 (campaign_orders):
 * Player turns: place build, move, and scout orders.
 */
class OrdersPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::ORDERS;
    }
}
