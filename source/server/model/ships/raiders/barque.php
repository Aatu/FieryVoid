<?php declare(strict_types=1);
class Barque extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 525;
        $this->faction = "Raiders";
        $this->phpclass = "Barque";
        $this->imagePath = "img/ships/RaiderBarque.png"; //need to change
        $this->shipClass = "Barque";
        $this->occurence = "common";
		$this->canvasSize = 100; //img has 140px per side
        $this->fighters = array("normal"=>6);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";

		$this->isd = 2244;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(4, 21, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 9, 2));
        $this->addPrimarySystem(4, new CargoBay(3, 6));
        $this->addPrimarySystem(5, new CargoBay(3, 6));
        $this->addPrimarySystem(6, new Thruster(4, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(4, 13, 0, 4, 4));
		$this->addPrimarySystem(8, new Hangar(3, 8));
        
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(4, 8, 0, 3, 1));
		$this->addFrontSystem(11, new MediumPulse(3, 6, 3, 240, 0));
		$this->addFrontSystem(12, new MediumPulse(3, 6, 3, 0, 120));
		$this->addFrontSystem(13, new TwinArray(2, 6, 2, 240, 60));
		$this->addFrontSystem(14, new TwinArray(2, 6, 2, 300, 120));
		$this->addFrontSystem(15, new HeavyPlasma(3, 8, 5, 300, 60));		
        
        $this->addAftSystem(16, new Thruster(3, 9, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 9, 0, 3, 2));
        $this->addAftSystem(19, new StdParticleBeam(2, 4, 1, 180, 300));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 60, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 50));
        $this->addPrimarySystem(23, new Structure( 4, 50));
        $this->addAftSystem(24, new Structure( 4, 42));
        
        $this->hitChart = array(
        	0=> array(
        		7 => "Structure",
        		9 => "Cargo Bay",
        		12 => "Thruster",
        		14 => "Scanner",
        		16 => "Engine",
        		17 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		4 => "Thruster",
        		6 => "Medium Pulse Cannon",
        		8 => "Twin Array",
        		9 => "Heavy Plasma Cannon",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		7 => "Thruster",
        		9 => "Standard Particle Beam",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        );
    }
}


?>
