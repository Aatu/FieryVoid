<?php declare(strict_types=1);
class HermesAM extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 420;
        $this->faction = "Civilians";
        $this->phpclass = "HermesAM";
        $this->imagePath = "img/ships/hermes.png";
        $this->shipClass = "Hermes Priority Transport (Beta)";
        $this->isd = 2195; //RBax explanations (which make A LOT of sense suggest that Priority variant is actually much later - nonetheless 2168 is official)
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
        
        $this->fighters = array("normal" => 6);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
         
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 20 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 40); //add full load of basic missiles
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
		//Hermes is really top priority ship, and should have all loadouts available
		
        $this->addPrimarySystem(1, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 4, 5));
        $this->addPrimarySystem(4, new Engine(4, 15, 0, 10, 2));
        $this->addPrimarySystem(5, new Hangar(4, 10, 2));
		$this->addPrimarySystem(6, new CargoBay(4, 30));
        $this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(8, new Thruster(3, 13, 0, 4, 4));    
        $this->addPrimarySystem(9, new AmmoMissileRackS(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addPrimarySystem(10, new AmmoMissileRackS(3, 0, 0, 0, 360, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        
        $this->addFrontSystem(11, new InterceptorMkI(2, 4, 1, 270, 90));
        $this->addFrontSystem(12, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(14, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addFrontSystem(15, new StdParticleBeam(2, 4, 1, 0, 120));

        
        $this->addAftSystem(16, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(17, new Thruster(3, 12, 0, 5, 2));        
        $this->addAftSystem(18, new JumpEngine(4, 15, 3, 24));
        $this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addAftSystem(21, new InterceptorMkI(2, 4, 1, 90, 270));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 40));
        $this->addAftSystem(23, new Structure( 6, 38));
        $this->addPrimarySystem(25, new Structure( 4, 36));
        
        $this->hitChart = array(
                0=> array(
                        6 => "Structure",
                        8 => "Cargo Bay",
                        10 => "Thruster",
                        12 => "Class-S Missile Rack",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        6 => "Standard Particle Beam",
                        8 => "Interceptor I",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Standard Particle Beam",
                        10 => "Interceptor I",
                        12 => "Jump Engine",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );
        
    }

}



?>
