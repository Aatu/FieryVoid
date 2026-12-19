<?php

class DesperateRule implements JsonSerializable {

    private $appliesToTeams = -1;    

    function __construct(int $appliesToTeams) {
        $this->appliesToTeams = $appliesToTeams;        
    }

    public function getRuleName(): string {
        return 'desperate';
    }

    public function jsonSerialize(): mixed {
        return $this->appliesToTeams;
    }

}

