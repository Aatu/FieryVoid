<?php

/**
 * campaign_initial:
 * - Grants each joined player 3000 pts for initial fleet construction.
 * - Spawns a Starship Yard (FV Civilians `smallBase`) at each player's homeworld.
 * - Initializes pairwise intel levels between all players at 0.
 * - Resets player ready flags so each player can build & lock in their initial fleet.
 */
class InitialPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::INITIAL;
    }

    public function onEnter(CampaignDB $db, int $campaignId): void
    {
        $db->initializeCampaignInitialPhase($campaignId);
    }
}
