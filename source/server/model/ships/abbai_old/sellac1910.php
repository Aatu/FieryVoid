<?php declare(strict_types=1);
class Sellac1910 extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 105;
		$this->faction = "Civilians";
        $this->phpclass = "Sellac1910";
        $this->imagePath = "img/ships/AbbaiSellac.png";
        $this->shipClass = "Abbai Sellac Freighter (1910)";
			$this->occurence = "common";
			$this->variantOf = 'Abbai Sellac Freighter';
        $this->canvasSize = 200;
		$this->fighters = array("cargo shuttles"=>2); 		
	    
		$this->isd = 1910;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 99;
        $this->pivotcost = 99;
		$this->iniativebonus = -20;
		
        $this->addPrimarySystem(0, new Reactor(3, 7, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 4, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 3));
        $this->addPrimarySystem(3, new Engine(4, 9, 0, 4, 4));
		$this->addPrimarySystem(4, new Hangar(3, 2, 1));
		$this->addPrimarySystem(5, new Thruster(2, 10, 0, 2, 3));
		$this->addPrimarySystem(6, new Thruster(2, 10, 0, 2, 4));
		
        $this->addFrontSystem(7, new Thruster(2, 8, 0, 3, 1));
		$this->addFrontSystem(8, new CargoBay(2, 32));
        $this->addFrontSystem(9, new CargoBay(2, 32));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 270, 90));
		
        $this->addAftSystem(11, new Thruster(2, 15, 0, 4, 2));
        $this->addAftSystem(12, new CargoBay(2, 32));
        $this->addAftSystem(13, new CargoBay(2, 32));
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 90, 270));
       
        $this->addPrimarySystem(16, new Structure( 3, 30));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Thruster",
        				11 => "Scanner",
        				13 => "Hangar",
        				16 => "Engine",
        				18 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				3 => "Thruster",
        				4 => "Light Particle Beam",
        				8 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				5 => "Light Particle Beam",
        				9 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>