<?php
class LinkedWeapon extends Weapon{
	public bool $isLinked = true; //indicates that this is linked weapon, no need for overrides

    function __construct(int|array $armour, int|float $maxhealth, int|float $powerReq, int $startArc, int $endArc){
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

}
