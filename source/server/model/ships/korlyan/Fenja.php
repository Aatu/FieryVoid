<?php declare(strict_types=1);
class Fenja extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 300;
		$this->faction = "Kor-Lyan Kingdoms";
        $this->phpclass = "Fenja";
        $this->imagePath = "img/ships/korlyan_axor2.png";
        $this->shipClass = "Fenja Assault Leader";
			$this->occurence = "uncommon";
			$this->variantOf = 'Axor Assault Frigate';
        $this->canvasSize = 70;
		$this->fighters = array("Breaching Pods"=>4);
	    
	    $this->isd = 2243;

	    $this->notes = 'Atmospheric Capable.';
        
        $this->forwardDefense = 10;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
		$this->iniativebonus = 65;
 
   		$this->enhancementOptionsEnabled[] = 'ELT_MRN'; //To enable Elite Marines enhancement
		$this->enhancementOptionsEnabled[] = 'EXT_MRN'; //To enable extra Marines enhancement
         
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 4, 1));
		$this->addPrimarySystem(4, new Hangar(3, 4, 2));
		$this->addPrimarySystem(5, new Thruster(3, 10, 0, 3, 3));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 3, 4));
		
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(8, new StdParticleBeam(1, 4, 1, 240, 60));
		$this->addFrontSystem(9, new GrapplingClaw(3, 0, 0, 300, 60, 4, false));
		$this->addFrontSystem(10, new LimpetBoreTorpedo(2, 0, 0, 270, 90));
		$this->addFrontSystem(11, new GrapplingClaw(3, 0, 0, 300, 60, 4, false));
        $this->addFrontSystem(12, new StdParticleBeam(1, 4, 1, 300, 120));
		
        $this->addAftSystem(13, new Thruster(3, 6, 0, 2, 2));
		$this->addAftSystem(14, new LimpetBoreTorpedo(2, 0, 0, 90, 270));
        $this->addAftSystem(15, new Thruster(3, 6, 0, 2, 2));
	
        $this->addPrimarySystem(17, new Structure( 3, 64));
        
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
                        9 => "Limpet Bore Torpedo",
						11 => "Grappling Claw",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Limpet Bore Torpedo",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}



?>
