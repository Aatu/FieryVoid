<?php declare(strict_types=1);
class Trashue extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 105;
		$this->faction = "Civilians";
        $this->phpclass = "Trashue";
        $this->imagePath = "img/ships/PakmaraTrashuli.png";
        $this->shipClass = "Pak'ma'ra Tra'shu'e Freighter";
        $this->canvasSize = 100;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup

        $this->isd = 2195;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
		$this->iniativebonus = -6*5;
		
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 2));
        $this->addPrimarySystem(1, new Scanner(3, 6, 4, 5));
		$this->addPrimarySystem(2, new ProtectedCnC(4, 8, 0, 0));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(2, 4, 2));
		$this->addPrimarySystem(5, new Thruster(4, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(4, 10, 0, 4, 4));
		$this->addPrimarySystem(7, new CargoBay(2, 36));
		$this->addPrimarySystem(8, new CargoBay(2, 36));	
		$this->addPrimarySystem(9, new CargoBay(2, 16));			
		
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(12, new PlasmaBattery(2, 2, 0, 2));	
		
        $this->addAftSystem(13, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(14, new Thruster(2, 10, 0, 5, 2));
		$this->addAftSystem(15, new PakmaraPlasmaWeb(2, 4, 2, 0, 360));   			
       
        $this->addPrimarySystem(17, new Structure( 3, 54));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
						12 => "Cargo Bay",
						14 => "Scanner",
						16 => "Engine",
        				17 => "Hangar",
						19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
                        7 => "Plasma Battery",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
                        8 => "Plasma Web",        				        		
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
