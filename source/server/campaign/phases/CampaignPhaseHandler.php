<?php

abstract class CampaignPhaseHandler
{
    abstract public function getKey(): string;

    /**
     * Runs when the campaign enters this phase.
     */
    public function onEnter(CampaignDB $db, int $campaignId): void
    {
        // Default no-op; phases override as needed.
    }

    /**
     * Runs automated server-side work for this phase, if any.
     */
    public function process(CampaignDB $db, int $campaignId): void
    {
        // Default no-op; automated loop phases override as needed.
    }
}
