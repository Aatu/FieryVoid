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
        $this->addPrimarySystem($ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileA(), 40); //add full load of basic missiles   

        $this->addPrimarySystem(new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(new Engine(4, 11, 0, 8, 2));
		$this->addPrimarySystem(new Hangar(4, 2, 2));
		$this->addPrimarySystem(new Thruster(3, 13, 0, 4, 3));
		$this->addPrimarySystem(new Thruster(3, 13, 0, 4, 4));
		
        $this->addFrontSystem(new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(new Thruster(3, 7, 0, 3, 1));
        $this->addFrontSystem(new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(new AmmoMissileRackA(2, 4, 2, 180, 360, $ammoMagazine, false));
        $this->addFrontSystem(new InterceptorMkI(2, 4, 1, 270, 90));
        $this->addFrontSystem(new AmmoMissileRackA(2, 4, 2, 0, 180, $ammoMagazine, false));

		
        $this->addAftSystem(new Thruster(4, 8, 0, 4, 2));
        $this->addAftSystem(new Thruster(4, 8, 0, 4, 2));
        $this->addAftSystem(new Hangar(2, 6, 2, 3, "shuttles"));
        $this->addAftSystem(new InterceptorMkI(2, 4, 1, 180, 360));
        $this->addAftSystem(new InterceptorMkI(2, 4, 1, 0, 180));
	
        $this->addPrimarySystem(new Structure( 4, 38));
        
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
