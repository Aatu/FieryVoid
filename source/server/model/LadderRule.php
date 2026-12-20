<?php

class LadderRule implements JsonSerializable {

    private bool $isEnabled = false;    

    function __construct(bool $isEnabled) {
        $this->isEnabled = $isEnabled;        
    }

    public function getRuleName(): string {
        return 'ladder';
    }

    public function jsonSerialize(): mixed {
        return $this->isEnabled;
    }

    public function ladder(): bool {
        return $this->isEnabled;
    }


}
