<?php declare(strict_types=1);
class CentauriCivilianFreighter extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 125;
		$this->faction = "Civilians";
        $this->phpclass = "CentauriCivilianFreighter";
        $this->imagePath = "img/ships/CentauriCivilianFreighter.png";
        $this->shipClass = "Centauri Civilian Freighter";
        $this->canvasSize = 85;

	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>4);     

		$this->isd = 2175;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        
         
        $this->addPrimarySystem(0, new Reactor(4, 4, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 2, 4));
        $this->addPrimarySystem(3, new Engine(4, 6, 0, 4, 3));
		$this->addPrimarySystem(4, new Hangar(2, 4, 1));
		$this->addPrimarySystem(5, new TwinArray(2, 6, 2, 0, 360));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 2, 3));
		$this->addPrimarySystem(7, new Thruster(3, 10, 0, 2, 4));
		        		
		/* The hit chart addresses the holds individually ("Cargo Bay A".."Cargo Bay F"),
		   so they need the matching displayNames - a bare "Cargo Bay" matches none of
		   those entries and every cargo roll was landing on Structure instead. Same
		   pattern as TrekFederationJClass's lettered containers. Front carries A and B,
		   aft C through F, in chart order. */
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
        $cargoA = new CargoBay(2, 20); $cargoA->displayName = "Cargo Bay A";
        $cargoB = new CargoBay(2, 20); $cargoB->displayName = "Cargo Bay B";
        $this->addFrontSystem(9, $cargoA);
        $this->addFrontSystem(10, $cargoB);


        $this->addAftSystem(11, new Thruster(3, 12, 0, 4, 2));
        $cargoC = new CargoBay(2, 20); $cargoC->displayName = "Cargo Bay C";
        $cargoD = new CargoBay(2, 20); $cargoD->displayName = "Cargo Bay D";
        $cargoE = new CargoBay(2, 20); $cargoE->displayName = "Cargo Bay E";
        $cargoF = new CargoBay(2, 20); $cargoF->displayName = "Cargo Bay F";
        $this->addAftSystem(12, $cargoC);
        $this->addAftSystem(13, $cargoD);
        $this->addAftSystem(14, $cargoE);
        $this->addAftSystem(15, $cargoF);
     
               
        $this->addPrimarySystem(17, new Structure(4, 52));
		
        $this->hitChart = array (
        		0=> array (
        				7=>"Thruster",
        				9=>"Twin Array",
        				12=>"Scanner",
        				15=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				5=>"Thruster",
        				8=>"Cargo Bay A",
        				11=>"Cargo Bay B",
        				17=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				3=>"Thruster",
        				5=>"Cargo Bay C",
        				7=>"Cargo Bay D",
        				9=>"Cargo Bay E",
        				11=>"Cargo Bay F",
        				17=>"Structure",
        				20=>"Primary",
        		),
        );
    }

}



?>
