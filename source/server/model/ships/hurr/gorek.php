<?php declare(strict_types=1);
class gorek extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 140;
        $this->faction = "Civilians"; //as it's not a combat unit.
        $this->phpclass = "gorek";
        $this->imagePath = "img/ships/hurrGorek.png";
        $this->shipClass = " Hurr Gorek Freighter";
        $this->occurence = "common";
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
   
        $this->isd = 2230;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 4, 3));
        $this->addPrimarySystem(3, new Thruster(3, 8, 0, 3, 3));
        $this->addPrimarySystem(4, new Thruster(3, 8, 0, 3, 4));
	$this->addPrimarySystem(5, new Hangar(3, 2, 2));
        
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
	$this->addFrontSystem(8, new StdParticleBeam(3, 4, 1, 240, 60));
        $this->addFrontSystem(9, new CargoBay(3, 16));
	$this->addFrontSystem(10, new StdParticleBeam(3, 4, 1, 300, 120));
        
        $this->addAftSystem(11, new Thruster(3, 16, 0, 6, 2));
	$this->addAftSystem(12, new Engine(5, 15, 0, 6, 5));
        $this->addAftSystem(13, new CargoBay(3, 32));
        $this->addAftSystem(14, new CargoBay(3, 32));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(15, new Structure(5, 42));
        $this->addPrimarySystem(17, new Structure(5, 45));
        $this->addAftSystem(18, new Structure(5, 50));
        
        $this->hitChart = array(
        	0=> array(
        		8 => "Structure",
        		12 => "Thruster",
        		15 => "Scanner",
        		16 => "Hangar",
        		19 => "Reactor",
        		20 => "C&C",	
        	),
        	1=> array(
        		4 => "Thruster",
        		8 => "Cargo Bay",
        		11 => "Standard Particle Beam",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        	2=> array(
        		6 => "Thruster",
        		10 => "Cargo Bay",
			13 => "Engine",
        		18 => "Structure",
        		20 => "Primary",        			
        	),
        );
    }
}
?>
