<?php declare(strict_types=1);
class Vyshesh extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 120;
		$this->faction = "Civilians";
        $this->phpclass = "Vyshesh";
        $this->imagePath = "img/ships/VreeVymish.png";
        $this->shipClass = "Vree Vyshesh Free Trader";
  	    $this->canvasSize = 100;  
		$this->fighters = array("cargo shuttles"=>2); 		      
	    
	    $this->isd = 2172;

        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 0;
        $this->gravitic = true;             
        
        $this->iniativebonus = -4 *5;

        
        $this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 6, 2, 3));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 3));
		$this->addPrimarySystem(4, new Hangar(2, 2, 1));
		$this->addPrimarySystem(5, new CargoBay(1, 25));		
		$this->addPrimarySystem(6, new GraviticThruster(2, 10, 0, 6, 3));
        $this->addPrimarySystem(7, new GraviticThruster(2, 10, 0, 6, 4));
        $this->addPrimarySystem(8, new GraviticThruster(2, 10, 0, 6, 1)); 
        $this->addPrimarySystem(9, new GraviticThruster(2, 10, 0, 6, 2));                        
        $this->addPrimarySystem(10, new AntiprotonDefender(2, 0, 0, 0, 360));
		        
        $this->addFrontSystem(11, new CargoBay(1, 25));
        $this->addFrontSystem(12, new CargoBay(1, 25));

        $this->addAftSystem(13, new CargoBay(1, 25));
        $this->addAftSystem(14, new CargoBay(1, 25));       
       

		//structures
        $this->addPrimarySystem(16, new Structure(3, 55));
		
		$this->hitChart = array(
			0=> array(
				9 => "Cargo Bay",
				10 => "Antiproton Defender",
				12 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "0:Thruster",			
				9 => "Cargo Bay",			
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "0:Thruster",			
				9 => "Cargo Bay",			
				17 => "Structure",
				20 => "Primary",
			),
		); 
    }
}
