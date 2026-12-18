<?php

class Ammo extends Weapon
{
    public bool $ballistic = true;
    public $amount = 0;
    public int|float $cost = 0;
    //public $surCharge = 0;
    public $damage = 0; // is Warhead value
    public $range = 0;
    public int $distanceRange = 0;
    public int|float $hitChanceMod = 0;
    public $priority = 4;
    
    function __construct(int|array $armour, int|float $maxhealth, int|float $powerReq, int $startArc, int $endArc, $fireControl = null){
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        
        if($fireControl != null){
            $this->fireControl = $fireControl;
        }else{
            $this->fireControl = array(0, 0, 0);
        }
    }

    public function stripForJson() {
        $strippedSystem = parent::stripForJson();

        $strippedSystem->amount = $this->amount;
       
        return $strippedSystem;
    }
    
    public function getDamage($fireOrder)
    {
        return $this->damage;
    }
    
    public function setMinDamage(): void{     $this->minDamage = $this->damage;      }
    public function setMaxDamage(): void{     $this->maxDamage = $this->damage;      }    
    
	/*not used anywhere
    public function setRangeMod($rangeMod){
        $this->range = $this->range + $rangeMod;
        $this->distanceRange = $this->distanceRange + $rangeMod;
    }
	*/
    
    /*no longer needed?
    public function getRange($fireOrder)
    {
        return $this->range;
    }
    */
        
    
    public function setAmount($newAmount): void{
        $this->amount = $newAmount;
    }
    
    public function getAmount(){
        return $this->amount;
    }
}

class MissileB extends Ammo
{
    public $name = "missileB";
    public string $missileClass = "B";
    public int|string|null $displayName = "Basic Missile";
    public int|float $cost = 0;
    //public $surCharge = 0;
    public $damage = 20;
    public $amount = 0;
    public $range = 20;
    public int $distanceRange = 60;
    public int|float $hitChanceMod = 3;
    //public $ballistic = true;
    public $priority = 6;

    function __construct(int|array $startArc, int|float $endArc, int|float|array|null $fireControl = null){
        parent::__construct(0, 0, 0, $startArc, $endArc, $fireControl);
    }

    public function setSystemDataWindow($turn): void
    {
        $this->data["Weapon type"] = "Missile";
        $this->data["Damage type"] = "Standard";
        $this->data["Ammo"] = "Basic missile";

        parent::setSystemDataWindow($turn);
    }
    
    /* no longer needed?
    public function getWeaponHitChanceMod($turn)
    {
        return $this->hitChanceMod;
    }
    
     public function getRange($fireOrder)
    {
        return $this->range;
    }
    */

    public function getDamage($fireOrder)
    {
        return $this->damage;
    }
    
    public function setMinDamage(): void{     $this->minDamage = $this->damage;      }
    public function setMaxDamage(): void{     $this->maxDamage = $this->damage;      }    
}



class MissileFB extends Ammo
{
    public $name = "missileFB";
    public string $missileClass = "FB";
    public int|string|null $displayName = "Basic Fighter Missile";
    public int|float $cost = 8;
    //public $surCharge = 0;
    public $damage = 10;
    //public $amount = 0;
    public $range = 10;
    public int $distanceRange = 30;
    public int|float $hitChanceMod = 3;
    //public $ballistic = true;
    public $priority = 4;
    
    function __construct(int|array $startArc, int|float $endArc, int|float|array|null $fireControl = null){
        parent::__construct(0, 0, 0, $startArc, $endArc, $fireControl);
    }

    
    
    public function getDamage($fireOrder){        return 10;   }
    public function setMinDamage(): void{     $this->minDamage = 10;      }
    public function setMaxDamage(): void{     $this->maxDamage = 10;      }        
}

class MissileFY extends MissileFB
{
    public $name = "missileFY";
    public string $missileClass = "FY";
    public int|string|null $displayName = "Dogfight Missile";
    public int|float $cost = 2;
    public $damage = 6;
    public $range = 8;
    public int $distanceRange = 16;
    public $priority = 3;
    
    function __construct(int|array $startArc, int|float $endArc, int|float|array|null $fireControl = null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage($fireOrder): int{  return 6;   }
    public function setMinDamage(): void{     $this->minDamage = 6;      }
    public function setMaxDamage(): void{     $this->maxDamage = 6;      }        
}



class LightBallisticTorpedo extends MissileFB
{
    public $name = "lightBallisticTorpedo";
    public string $missileClass = "LBT";
    public int|string|null $displayName = "Light Ballistic Torpedo";
    public int|float $cost = 8;
    //public $surCharge = 0;
    public $damage = 10;
    public $amount = 0;
    public $range = 25;
    public int $distanceRange = 25;
    public int|float $hitChanceMod = 0;
    public $priority = 3;
    
    function __construct(int|array $startArc, int|float $endArc, int|float|array|null $fireControl){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage($fireOrder){        return Dice::d(6,2);   }
    public function setMinDamage(): void{     $this->minDamage = 2;      }
    public function setMaxDamage(): void{     $this->maxDamage = 12;      }        
}


class LightIonTorpedo extends MissileFB
{
    public $name = "lightIonTorpedo";
    public string $missileClass = "LIT";
    public int|string|null $displayName = "Light Ion Torpedo";
    public int|float $cost = 8;
    //public $surCharge = 0;
    public $damage = 10;
    public $amount = 0;
    public $range = 20;
    public int $distanceRange = 20;
    public int|float $hitChanceMod = 0;
    public $priority = 4;
    
    function __construct(int|array $startArc, int|float $endArc, int|float|array|null $fireControl = null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage($fireOrder): int{        return 10;   }
    public function setMinDamage(): void{     $this->minDamage = 10;      }
    public function setMaxDamage(): void{     $this->maxDamage = 10;      }        
}
