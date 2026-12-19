<?php

class LadderRule implements JsonSerializable {

    private $isEnabled = false;    

    function __construct(bool $isEnabled) {
        $this->isEnabled = $isEnabled;        
    }

    public function getRuleName(): string {
        return 'ladder';
    }

    public function jsonSerialize(): mixed {
        return $this->isEnabled;
    }

    public function ladder() {
        return $this->isEnabled;
    }


}
