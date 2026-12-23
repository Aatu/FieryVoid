<?php declare(strict_types=1);
class Axor extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 250;
		$this->faction = "Kor-Lyan Kingdoms";
        $this->phpclass = "Axor";
        $this->imagePath = "img/ships/korlyan_axor2.png";
        $this->shipClass = "Axor Assault Frigate";
        $this->canvasSize = 70;
		$this->fighters = array("Breaching Pods"=>4);
	    
	    $this->isd = 2223;

	    $this->notes = 'Atmospheric Capable.';
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
		$this->iniativebonus = 60;

		//ammo magazine itself (AND its options)
		$ammoMagazine = new AmmoMagazine(40); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMissileI(), 40); //add full load of basic missiles	    
	       
	    $this->enhancementOptionsEnabled[] = 'AMMO_C';//add enhancement options for other missiles - Class-C
	    $this->enhancementOptionsEnabled[] = 'AMMO_A';//add enhancement options for other missiles - Class-A
	    
   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement	    	    	    

         
        $this->addPrimarySystem(1, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(2, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 8, 3, 4));
        $this->addPrimarySystem(4, new Engine(3, 9, 0, 4, 1));
		$this->addPrimarySystem(5, new Hangar(3, 4, 2));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 3, 3));
		$this->addPrimarySystem(7, new Thruster(3, 10, 0, 3, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(9, new StdParticleBeam(1, 4, 1, 240, 60));
		$this->addFrontSystem(10, new GrapplingClaw(3, 0, 0, 300, 60, 6, false));
        $this->addFrontSystem(11, new AmmoMissileRackD(2, 0, 0, 270, 90, $ammoMagazine, false));
		$this->addFrontSystem(12, new GrapplingClaw(3, 0, 0, 300, 60, 6, false));
        $this->addFrontSystem(13, new StdParticleBeam(1, 4, 1, 300, 120));
		
        $this->addAftSystem(14, new Thruster(3, 6, 0, 2, 2));
        $this->addAftSystem(15, new AmmoMissileRackD(2, 0, 0, 90, 270, $ammoMagazine, false));
        $this->addAftSystem(16, new Thruster(3, 6, 0, 2, 2));
	
        $this->addPrimarySystem(18, new Structure( 3, 64));
        
		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        14 => "Engine",
						15 => "Hangar",
                        18 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
						7 => "Standard Particle Beam",
                        9 => "Class-D Missile Rack",
						11 => "Grappling Claw",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Class-D Missile Rack",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}



?>
