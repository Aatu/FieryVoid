<?php declare(strict_types=1);
class TethysMissileAM extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 375;
		$this->faction = "Earth Alliance";
		$this->phpclass = "TethysMissileAM";
		$this->imagePath = "img/ships/tethys.png";
		$this->shipClass = "Tethys Missile Boat (Zeta)";
		$this->canvasSize = 100;
		$this->occurence = "rare";
	        $this->variantOf = 'Tethys Police Cutter (Kappa)';
	        $this->isd = 2212;

		$this->forwardDefense = 13;
		$this->sideDefense = 13;

		$this->turncost = 0.33;
		$this->turndelaycost = 0.5;
		$this->accelcost = 2;
		$this->rollcost = 1;
		$this->pivotcost = 1;
		$this->iniativebonus = 60;
		
		
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(60); //pass magazine capacity - 20 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 60); //add full load of basic missiles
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
		//frankly I don't see a glorified police ship getting full special missile selection, but... glorified police ships tend to be quite powerful in this game :)

		$this->addPrimarySystem(1, new Reactor(4, 13, 0, 3));
		$this->addPrimarySystem(2, new CnC(4, 9, 0, 0));
		$this->addPrimarySystem(3, new Scanner(4, 10, 3, 5));
		$this->addPrimarySystem(4, new Engine(4, 11, 0, 8, 3));
		$this->addPrimarySystem(5, new Hangar(4, 2, 2));
		$this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 3));
		$this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(10, new AmmoMissileRackS(3, 0, 0, 180, 0, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(11, new AmmoMissileRackS(3, 0, 0, 0, 180, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(13, new InterceptorMkI(2, 4, 1, 270, 90));
		
        $this->addAftSystem(14, new Thruster(4, 8, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 8, 0, 4, 2));
        $this->addAftSystem(16, new AmmoMissileRackS(2, 0, 0, 90, 270, $ammoMagazine, false)); //$armour, $health (0=auto), $power (0=auto), $startArc, $endArc, $magazine, $base
        $this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 180, 0));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addAftSystem(19, new InterceptorMkI(2, 4, 1, 90, 270));
	
        $this->addPrimarySystem(21, new Structure( 4, 38));
		
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        14 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        8 => "Class-S Missile Rack",
                        9 => "Standard Particle Beam",
                        11 => "Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        9 => "Class-S Missile Rack",
                        11 => "Standard Particle Beam",
                        12 => "Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }

}
?>
