<?php declare(strict_types=1);
class HyperionAegis extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 800;
		$this->faction = "Earth Alliance";
        $this->phpclass = "HyperionAegis";
        $this->imagePath = "img/ships/hyperion.png";
        $this->shipClass = "Hyperion Aegis Cruiser (Lambda)";
			$this->variantOf = 'Hyperion Heavy Cruiser (Theta)'; 
	        $this->occurence = "rare";
       
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6);
	    
	    $this->isd = 2257;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
		
        //ammo magazine itself (AND its missile options)
        $ammoMagazine = new AmmoMagazine(40); //pass magazine capacity - 20 rounds per launcher
        $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
        $ammoMagazine->addAmmoEntry(new AmmoMissileA(), 40); //add full load of basic missiles        
         
        $this->addPrimarySystem(1, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 18, 3, 6));
        $this->addPrimarySystem(4, new Engine(6, 18, 0, 7, 4));
        $hyperionHangar = new Hangar(5, 8, 8);
        $hyperionHangar->directions = array(1, 5); //port + starboard launch bays — player picks per launch
        $this->addPrimarySystem(5, $hyperionHangar);        
        $this->addPrimarySystem(6, new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(7, new StdParticleBeam(2, 4, 1, 0, 360));
		$this->addPrimarySystem(8, new StdParticleBeam(2, 4, 1, 0, 360));
        
		
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(11, new StdParticleBeam(2, 4, 1, 270, 90));
		$this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 270, 90));
        $this->addFrontSystem(13, new InterceptorMkII(2, 4, 2, 240, 60));
        $this->addFrontSystem(14, new InterceptorMkII(2, 4, 2, 300, 120));

        $this->addAftSystem(15, new Thruster(4, 9, 0, 2, 2));
		$this->addAftSystem(16, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 9, 0, 2, 2));
        $this->addAftSystem(18, new JumpEngine(4, 16, 3, 24));
		$this->addAftSystem(19, new InterceptorMkII(2, 4, 2, 120, 300));
        $this->addAftSystem(20, new InterceptorMkII(2, 4, 2, 60, 240));
        
		$this->addLeftSystem(21, new Thruster(3, 13, 0, 5, 3));
		$this->addLeftSystem(22, new AegisSensorPod(0, 0, 0, 0, 360, 3));
		$this->addLeftSystem(23, new AmmoMissileRackA(4, 6, 0, 180, 0, $ammoMagazine, false));
		$this->addLeftSystem(24, new StdParticleBeam(2, 4, 1, 180, 0));
		$this->addLeftSystem(25, new StdParticleBeam(2, 4, 1, 180, 0));
		
		$this->addRightSystem(26, new Thruster(3, 13, 0, 5, 4));
		$this->addRightSystem(27, new AegisSensorPod(0, 0, 0, 0, 360, 3));
		$this->addRightSystem(28, new AmmoMissileRackA(4, 6, 0, 0, 180, $ammoMagazine, false));
		$this->addRightSystem(29, new StdParticleBeam(2, 4, 1, 0, 180));
		$this->addRightSystem(30, new StdParticleBeam(2, 4, 1, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure( 5, 52));
        $this->addAftSystem(32, new Structure( 4, 42));
        $this->addLeftSystem(33, new Structure( 4, 60));
        $this->addRightSystem(34, new Structure( 4, 60));
        $this->addPrimarySystem(36, new Structure( 5, 54));


            $this->hitChart = array(
            0=> array(
                    10 => "Structure",
                    12 => "Standard Particle Beam",
                    14 => "Scanner",
                    16 => "Engine",
                    18 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
                    8 => "Standard Particle Beam",
                    12 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    10 => "Jump Engine",
                    13 => "Interceptor II",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    4 => "Thruster",
                    6 => "Class-A Missile Rack",
                    8 => "Standard Particle Beam",
                    11 => "Aegis Sensor Pod",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    6 => "Class-A Missile Rack",
                    8 => "Standard Particle Beam",
                    11 => "Aegis Sensor Pod",
                    18 => "Structure",
                    20 => "Primary",
            ),
    );


    }
}
