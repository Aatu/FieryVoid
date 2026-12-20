<?php

class FleetTestRule implements JsonSerializable {

    private int $enabled = 0;    

    function __construct(int $enabled) {
        $this->enabled = $enabled;        
    }

    public function getRuleName(): string {
        return 'fleetTest';
    }

    public function jsonSerialize(): mixed {
        return $this->enabled;
    }

}
