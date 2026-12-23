<?php declare(strict_types=1);
class TethysCarrier extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 430;
		$this->faction = "Earth Alliance";
        $this->phpclass = "TethysCarrier";
        $this->imagePath = "img/ships/tethys.png";
        $this->shipClass = "Tethys Light Escort Carrier (Theta)";
        $this->canvasSize = 100;
        $this->variantOf = "Tethys Police Cutter (Kappa)";
	    
	    $this->isd = 2231;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
		$this->iniativebonus = 60;

        
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 20 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileA(), 40); //add full load of basic missiles   

        $this->addPrimarySystem(1, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(2, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(4, new Engine(4, 11, 0, 8, 2));
		$this->addPrimarySystem(5, new Hangar(4, 2, 2));
		$this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 3));
		$this->addPrimarySystem(7, new Thruster(3, 13, 0, 4, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(11, new AmmoMissileRackA(2, 4, 2, 180, 360, $ammoMagazine, false));
        $this->addFrontSystem(12, new InterceptorMkI(2, 4, 1, 270, 90));
        $this->addFrontSystem(13, new AmmoMissileRackA(2, 4, 2, 0, 180, $ammoMagazine, false));

		
        $this->addAftSystem(14, new Thruster(4, 8, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 8, 0, 4, 2));
        $this->addAftSystem(16, new Hangar(2, 6, 2, 3, "shuttles"));
        $this->addAftSystem(17, new InterceptorMkI(2, 4, 1, 180, 360));
        $this->addAftSystem(18, new InterceptorMkI(2, 4, 1, 0, 180));
	
        $this->addPrimarySystem(20, new Structure( 4, 38));
        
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
                        8 => "Class-A Missile Rack",
                        9 => "Standard Particle Beam",
                        11 => "Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Hangar",
                        12 => "Interceptor I",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}



?>
