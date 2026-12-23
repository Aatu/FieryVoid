<?php declare(strict_types=1);
class ProviderFreighter extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 110;
	$this->faction = "Civilians";
        $this->phpclass = "providerfreighter";
        $this->imagePath = "img/ships/DenethProvider.png";
        $this->shipClass = "Deneth Provider Freighter";
        $this->canvasSize = 200;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
	    
	$this->isd = 2210;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	$this->iniativebonus = -20;
		
        $this->addPrimarySystem(0, new Reactor(4, 6, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 8, 2, 3));
        $this->addPrimarySystem(3, new Engine(4, 10, 0, 6, 3));
	$this->addPrimarySystem(4, new Hangar(4, 2, 1));
	$this->addPrimarySystem(5, new TwinArray(2, 6, 2, 0, 360));
	$this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 3));
	$this->addPrimarySystem(7, new Thruster(3, 10, 0, 4, 4));
		
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 2, 1));
	$this->addFrontSystem(9, new Thruster(3, 8, 0, 2, 1));
	$this->addFrontSystem(10, new CargoBay(4, 30));
        $this->addFrontSystem(11, new CargoBay(4, 30));
		
        $this->addAftSystem(12, new Thruster(3, 8, 0, 3, 2));
	$this->addAftSystem(13, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(14, new CargoBay(4, 30));
        $this->addAftSystem(15, new CargoBay(4, 30));
       
        $this->addPrimarySystem(17, new Structure( 3, 30));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Thruster",
        				10 => "Twin Array",
        				13 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				10 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				5 => "Thruster",
        				10 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
