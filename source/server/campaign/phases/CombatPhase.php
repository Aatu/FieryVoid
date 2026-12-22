<?php

/**
 * Loop Step 5 (campaign_combat):
 * Tactical combat is set up and resolved in Fiery Void.
 */
class CombatPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::COMBAT;
    }
}
