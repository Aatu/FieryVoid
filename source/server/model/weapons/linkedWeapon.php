<?php declare(strict_types=1);
class LinkedWeapon extends Weapon{
	public bool $isLinked = true; //indicates that this is linked weapon, no need for overrides

    function __construct(int $armour, int $maxhealth, int $powerReq, int|float $startArc, int|float $endArc){
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

}
