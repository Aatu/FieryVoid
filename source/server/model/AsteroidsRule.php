<?php declare(strict_types=1);

class AsteroidsRule implements JsonSerializable {

    private int $numberOfAsteroids = 0;    

    function __construct(int $numberOfAsteroids) {
        $this->numberOfAsteroids = $numberOfAsteroids;        
    }

    public function getRuleName(): string {
        return 'asteroids';
    }
/*
    public function getAsteroidCount() {
        return $this->numberOfAsteroids;
    }
*/
    public function jsonSerialize(): mixed {
        return $this->numberOfAsteroids;
    }

}

