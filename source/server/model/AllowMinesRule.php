<?php

class AllowMinesRule implements JsonSerializable {

    public function getRuleName(): string {
        return 'allowMines';
    }

    public function jsonSerialize(): mixed {
        return 1;
    }
}
