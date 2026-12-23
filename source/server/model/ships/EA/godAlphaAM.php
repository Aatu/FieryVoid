<?php declare(strict_types=1);
class GODAlphaAM extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 700;
		//$this->faction = "Earth Alliance (defenses)";
        $this->faction = "Earth Alliance";       
        $this->phpclass = "GODAlphaAM";
        $this->imagePath = "img/ships/god.png";
        $this->shipClass = "GOD Heavy Satellite (Alpha)";
        $this->isd = 2252;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;


        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(240); //pass magazine capacity - 60 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 240); //add full load of basic missiles
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-F
	    $this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-H
		$this->enhancementOptionsEnabled[] = 'AMMO_I';//add enhancement options for other missiles - Class-I	    
	    $this->enhancementOptionsEnabled[] = 'AMMO_K';//add enhancement options for other missiles - Class-K   
	    $this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
	    $this->enhancementOptionsEnabled[] = 'AMMO_M';//add enhancement options for other missiles - Class-M	    
		$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		$this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X
		$this->enhancementOptionsEnabled[] = 'AMMO_Z';//add enhancement options for other missiles - Class-Z           				

        $this->addFrontSystem(1, new AmmoMissileRackB(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(2, new AmmoMissileRackB(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(3, new AmmoMissileRackB(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(4, new AmmoMissileRackB(3, 0, 0, 270, 90, $ammoMagazine, true)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(5, new HeavyLaser(3, 8, 6, 300, 60));
        $this->addFrontSystem(6, new HeavyLaser(3, 8, 6, 300, 60));
        $this->addAftSystem(7, new LightPulse(2, 4, 2, 180, 360));
        $this->addAftSystem(8, new LightPulse(2, 4, 2, 180, 360));
        $this->addAftSystem(9, new LightPulse(2, 4, 2, 0, 180));
        $this->addAftSystem(10, new LightPulse(2, 4, 2, 0, 180));
        $this->addAftSystem(11, new InterceptorMkII(2, 4, 2, 0, 360));
        $this->addAftSystem(12, new InterceptorMkII(2, 4, 2, 0, 360));

        $this->addPrimarySystem(13, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(14, new Reactor(4, 24, 0, 0));
        $this->addPrimarySystem(15, new Scanner(4, 16, 3, 6));   
        $this->addAftSystem(16, new Thruster(4, 20, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(18, new Structure(4, 60));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');

		$this->hitChart = array(
                0=> array(
                        6 => "Structure",
                        8 => "2:Thruster",
                        10 => "1:Heavy Laser",
                        13 => "1:Class-B Missile Rack",
                        15 => "2:Light Pulse Cannon",
                        17 => "Scanner",
                        19 => "Reactor",
                        20 => "2:Interceptor II",
                ),
        );
    }
}

?>
