<?php declare(strict_types=1);
class hermesFastAlphaAM extends HeavyCombatVessel{
	//Richard Bax design - its presence explains A LOT of strange things about Hermes Priority Transport!
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 340;
        $this->faction = "Civilians";
        $this->phpclass = "hermesFastAlphaAM";
        $this->imagePath = "img/ships/hermes.png";
        $this->shipClass = "Hermes Fast Transport (Alpha)";
        $this->variantOf = "Hermes Priority Transport (Beta)";        
	    $this->unofficial = true;
        $this->isd = 2168;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
        
        $this->fighters = array("normal" => 6);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 6 *5;
        
         
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(24); //pass magazine capacity - 12 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 24); //add full load of basic missiles		
        //$this->enhancementOptionsEnabled[] = 'AMMO_L';//add enhancement options for other missiles - Class-L
        //$this->enhancementOptionsEnabled[] = 'AMMO_H';//add enhancement options for other missiles - Class-L
        //$this->enhancementOptionsEnabled[] = 'AMMO_F';//add enhancement options for other missiles - Class-L
        //$this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-L
        //$this->enhancementOptionsEnabled[] = 'AMMO_P';//add enhancement options for other missiles - Class-P
		//$this->enhancementOptionsEnabled[] = 'AMMO_X';//add enhancement options for other missiles - Class-X	        		
		//Fast Transport is nice and well armed, but not really top priority (might be civilian, too) - and it's old... so no special missiles
		
        $this->addPrimarySystem(1, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 10, 4, 4));
        $this->addPrimarySystem(4, new Engine(4, 13, 0, 8, 2));
        $this->addPrimarySystem(5, new Hangar(3, 8, 6));
		$this->addPrimarySystem(6, new CargoBay(3, 30));
        $this->addPrimarySystem(7, new Thruster(3, 11, 0, 3, 3));
        $this->addPrimarySystem(8, new Thruster(3, 11, 0, 3, 4));    
        $this->addPrimarySystem(9, new AmmoMissileRackSO(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(10, new AmmoMissileRackSO(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        $this->addFrontSystem(11, new InterceptorPrototype(2, 4, 1, 270, 90));
        $this->addFrontSystem(12, new Thruster(3, 7, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(3, 7, 0, 2, 1));
        $this->addFrontSystem(14, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 0, 120));

        
        $this->addAftSystem(16, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 4, 2));
		$this->addAftSystem(18, new CargoBay(3, 30));
        $this->addAftSystem(19, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addAftSystem(21, new InterceptorPrototype(2, 4, 1, 90, 270));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 3, 36));
        $this->addAftSystem(23, new Structure( 3, 36));
        $this->addPrimarySystem(25, new Structure( 4, 41));
        
        $this->hitChart = array(
                0=> array(
                        6 => "Structure",
                        8 => "Cargo Bay",
                        10 => "Thruster",
                        12 => "Class-SO Missile Rack",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Light Particle Beam",
                        8 => "Interceptor Prototype",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Light Particle Beam",
                        10 => "Interceptor Prototype",
                        12 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
        
    }

}



?>
