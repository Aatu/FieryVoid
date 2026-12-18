<?php

class FriendlyFireRule implements JsonSerializable {

    public function getRuleName(): string {
        return 'friendlyFire';
    }

    public function jsonSerialize(): mixed {
        return 1;
    }
}
