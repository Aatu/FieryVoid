<?php

/**
 * Loop Step 4 (campaign_combat — Combat Declaration):
 * Players with fleets in contested systems choose Attack or Retreat.
 * If either player chooses Attack, combat ensues in Combat Resolution.
 * Mutual Retreat queues a locked fastest-route retreat order for the next Orders phase.
 * Automatically skipped if no contested systems exist.
 */
class CombatPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::COMBAT;
    }
}
