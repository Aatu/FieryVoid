<?php declare(strict_types=1);

class AllowMinesRule implements JsonSerializable {

    public function getRuleName(): string {
        return 'allowMines';
    }

    public function jsonSerialize(): mixed {
        return 1;
    }
}
