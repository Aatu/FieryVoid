<?php declare(strict_types=1);

class Ammo extends Weapon implements JsonSerializable
{
    /* The warhead value was $damage until 2026-12-18; it clashed with ShipSystem::$damage (the DamageEntry array) and is
       now $warheadDamage. The JSON keeps the old key ('damage'): jsonSerialize() below for json_encode of a whole ship
       (static ship file, blueprints) and MissileRack::stripForJson for gamedata. */
    const JSON_KEYS = array('warheadDamage' => 'damage');

    /* As json_encode would encode the object (its public properties, in order), with the JSON_KEYS renamed. */
    public function jsonSerialize(): mixed {
        $vars = \Closure::bind(static function ($o) { return get_object_vars($o); }, null, null)($this); //no class scope: public properties only
        $out = new stdClass();
        foreach ($vars as $key => $value) $out->{self::JSON_KEYS[$key] ?? $key} = $value;
        return $out;
    }

    public bool $ballistic = true;
    public $amount = 0;
    public int|float $cost = 0;
    //public $surCharge = 0;
    public int $warheadDamage = 0; // is Warhead value
    public int|float $range = 0;
    public int $distanceRange = 0;
    public int|float $hitChanceMod = 0;
    public int $priority = 4;
    
    function __construct(int $armour, int $maxhealth, int $powerReq, int|float $startArc, int|float $endArc, ?array $fireControl = null){
        parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        
        if($fireControl != null){
            $this->fireControl = $fireControl;
        }else{
            $this->fireControl = array(0, 0, 0);
        }
    }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();

        $strippedSystem->amount = $this->amount;
       
        return $strippedSystem;
    }
    
    public function getDamage(?FireOrder $fireOrder): int|float
    {
        return $this->warheadDamage;
    }
    
    public function setMinDamage(): void{     $this->minDamage = $this->warheadDamage;      }
    public function setMaxDamage(): void{     $this->maxDamage = $this->warheadDamage;      }    
    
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
    public ?string $name = "missileB";
    public string $missileClass = "B";
    public int|string|null $displayName = "Basic Missile";
    public int|float $cost = 0;
    //public $surCharge = 0;
    public int $warheadDamage = 20;
    public $amount = 0;
    public int|float $range = 20;
    public int $distanceRange = 60;
    public int|float $hitChanceMod = 3;
    //public $ballistic = true;
    public int $priority = 6;

    function __construct(int|float $startArc, int|float $endArc, ?array $fireControl = null){
        parent::__construct(0, 0, 0, $startArc, $endArc, $fireControl);
    }

    public function setSystemDataWindow(int|float|null $turn): void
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

    public function getDamage(?FireOrder $fireOrder): int
    {
        return $this->warheadDamage;
    }
    
    public function setMinDamage(): void{     $this->minDamage = $this->warheadDamage;      }
    public function setMaxDamage(): void{     $this->maxDamage = $this->warheadDamage;      }    
}



class MissileFB extends Ammo
{
    public ?string $name = "missileFB";
    public string $missileClass = "FB";
    public int|string|null $displayName = "Basic Fighter Missile";
    public int|float $cost = 8;
    //public $surCharge = 0;
    public int $warheadDamage = 10;
    //public $amount = 0;
    public int|float $range = 10;
    public int $distanceRange = 30;
    public int|float $hitChanceMod = 3;
    //public $ballistic = true;
    public int $priority = 4;
    
    function __construct(int|float $startArc, int|float $endArc, ?array $fireControl = null){
        parent::__construct(0, 0, 0, $startArc, $endArc, $fireControl);
    }

    
    
    public function getDamage(?FireOrder $fireOrder): int|float{        return 10;   }
    public function setMinDamage(): void{     $this->minDamage = 10;      }
    public function setMaxDamage(): void{     $this->maxDamage = 10;      }        
}

class MissileFY extends MissileFB
{
    public ?string $name = "missileFY";
    public string $missileClass = "FY";
    public int|string|null $displayName = "Dogfight Missile";
    public int|float $cost = 2;
    public int $warheadDamage = 6;
    public int|float $range = 8;
    public int $distanceRange = 16;
    public int $priority = 3;
    
    function __construct(int $startArc, int $endArc, ?array $fireControl = null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int{  return 6;   }
    public function setMinDamage(): void{     $this->minDamage = 6;      }
    public function setMaxDamage(): void{     $this->maxDamage = 6;      }        
}



class LightBallisticTorpedo extends MissileFB
{
    public ?string $name = "lightBallisticTorpedo";
    public string $missileClass = "LBT";
    public int|string|null $displayName = "Light Ballistic Torpedo";
    public int|float $cost = 8;
    //public $surCharge = 0;
    public int $warheadDamage = 10;
    public $amount = 0;
    public int|float $range = 25;
    public int $distanceRange = 25;
    public int|float $hitChanceMod = 0;
    public int $priority = 3;
    
    function __construct(int|float $startArc, int|float $endArc, array $fireControl){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6,2);   }
    public function setMinDamage(): void{     $this->minDamage = 2;      }
    public function setMaxDamage(): void{     $this->maxDamage = 12;      }        
}


class LightIonTorpedo extends MissileFB
{
    public ?string $name = "lightIonTorpedo";
    public string $missileClass = "LIT";
    public int|string|null $displayName = "Light Ion Torpedo";
    public int|float $cost = 8;
    //public $surCharge = 0;
    public int $warheadDamage = 10;
    public $amount = 0;
    public int|float $range = 20;
    public int $distanceRange = 20;
    public int|float $hitChanceMod = 0;
    public int $priority = 4;
    
    function __construct(int $startArc, int $endArc, ?array $fireControl = null){
        parent::__construct($startArc, $endArc, $fireControl);
    }

    public function getDamage(?FireOrder $fireOrder): int{        return 10;   }
    public function setMinDamage(): void{     $this->minDamage = 10;      }
    public function setMaxDamage(): void{     $this->maxDamage = 10;      }        
}
