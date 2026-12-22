<?php

/**
 * Loop Step 2 (campaign_deploy):
 * Allows players to deploy newly built ships at shipyards.
 */
class DeployPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::DEPLOY;
    }
}
