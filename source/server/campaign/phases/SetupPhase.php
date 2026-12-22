<?php

class SetupPhase extends CampaignPhaseHandler
{
    public function getKey(): string
    {
        return CampaignPhases::SETUP;
    }
}
