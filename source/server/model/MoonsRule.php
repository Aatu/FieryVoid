<?php declare(strict_types=1);
/*
class MoonsRule implements JsonSerializable {

    private $numberOfMoons = 0;    

    function __construct($numberOfMoons) {
        $this->numberOfMoons = $numberOfMoons;        
    }

    public function getRuleName() {
        return 'moons';
    }

    public function jsonSerialize(): mixed {
        return $this->numberOfMoons;
    }

}
*/
class MoonsRule implements JsonSerializable {

    private ?int $small = null;
    private ?int $medium = null;
    private ?int $large = null;

    function __construct(int $small, int $medium, int $large) {
        $this->small = (int)$small;
        $this->medium = (int)$medium;
        $this->large = (int)$large;
    }

    public function getRuleName(): string {
        return 'moons';
    }

    public function jsonSerialize(): mixed {
        return [
            'small' => $this->small,
            'medium' => $this->medium,
            'large' => $this->large
        ];
    }
}
