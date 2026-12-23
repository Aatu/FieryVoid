<?php declare(strict_types=1);
class LkarusRefit extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Raiders";
        $this->phpclass = "LkarusRefit";
        $this->imagePath = "img/ships/NarnPrivateerlkarusEarly.png";
        $this->shipClass = "Narn Privateer L'Karus Raider Cruiser (2244 refit)";
			$this->occurence = "common";
			$this->variantOf = "Narn Privateer L'Karus Raider Cruiser";        
		$this->canvasSize = 200; //img has 125px per side
        $this->fighters = array("normal"=>6);  
	    $this->isd = 2244;
        $this->limited = 33;

		$this->notes = "Used only by Narn privateers";
		
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(5, 8));
		$this->addPrimarySystem(5, new CargoBay(4, 10));
        
        $this->addFrontSystem(6, new LightPulse(2, 4, 2, 270, 90));        
        $this->addFrontSystem(7, new MediumPlasma(4, 5, 3, 240, 360));        
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 4, 1));        
        $this->addFrontSystem(10, new MediumPlasma(4, 5, 3, 0, 120));        
        $this->addFrontSystem(11, new LightPulse(2, 4, 2, 270, 90));
			
		$this->addAftSystem(12, new LightPulse(2, 4, 2, 90, 270));
		$this->addAftSystem(13, new LightPulse(2, 4, 2, 90, 270));
		$this->addAftSystem(14, new JumpEngine(3, 15, 3, 32));
        $this->addAftSystem(15, new Thruster(4, 16, 0, 6, 2));
        $this->addAftSystem(16, new Thruster(4, 16, 0, 6, 2));
		
		$this->addLeftSystem(17, new MediumPlasma(4, 5, 3, 240, 360));
        $this->addLeftSystem(18, new Thruster(4, 15, 0, 5, 3));
              			  
		$this->addRightSystem(19, new MediumPlasma(4, 5, 3, 0, 120));
		$this->addRightSystem(20, new Thruster(4, 15, 0, 5, 4));
        
		//structures
        $this->addFrontSystem(21, new Structure(4, 50));
        $this->addAftSystem(22, new Structure(3, 50));
        $this->addLeftSystem(23, new Structure(4, 56));
        $this->addRightSystem(24, new Structure(4, 56));
        $this->addPrimarySystem(26, new Structure(4, 50));
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				11 => "Cargo Bay",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Medium Plasma Cannon",
				10 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				9 => "Jump Engine",
				11 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				6 => "Thruster",
				9 => "Medium Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				6 => "Thruster",
				9 => "Medium Plasma Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		);        
    }	
}



?>
