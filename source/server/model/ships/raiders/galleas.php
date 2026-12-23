<?php declare(strict_types=1);
class Galleas extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
  		$this->pointCost = 400;
  		$this->faction = "Raiders";
        $this->phpclass = "Galleas";
        $this->imagePath = "img/ships/RaiderGalleas.png"; //needs to be changed
        $this->shipClass = "Galleas";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>18);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2233;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 13;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
         
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 16, 2, 5));
        $this->addPrimarySystem(3, new Hangar(2, 7));
		
		$this->addFrontSystem(4, new MediumBolter(3, 8, 4, 240, 360));
		$this->addFrontSystem(5, new MediumBolter(3, 8, 4, 0, 120));
			
        $this->addAftSystem(6, new Engine(3, 16, 0, 6, 3));
		$this->addAftSystem(7, new TwinArray(3, 6, 2, 90, 270));
		
		$temp1 = new Thruster(4, 10, 0, 3, 1);
			//$temp1->displayName = "Retro Thruster";
		$temp2 = new Thruster(3, 13, 0, 3, 3);
			//$temp2->displayName = "Port Thruster";
		$temp3 = new Thruster(3, 10, 0, 3, 2);
			//$temp3->displayName = "Main Thruster";
		$temp4 = new Thruster(4, 10, 0, 3, 1);
			//$temp4->displayName = "Retro Thruster";
		$temp5 = new Thruster(3, 13, 0, 3, 4);
			//$temp5->displayName = "Starboard Thruster";
		$temp6 = new Thruster(3, 10, 0, 3, 2);
			//$temp6->displayName = "Main Thruster";
		
		$this->addLeftSystem(8, new TwinArray(3, 6, 2, 240, 60));
		$this->addLeftSystem(9, new Hangar(2, 6, 3));
		$this->addFrontSystem(10, $temp1);
		$this->addLeftSystem(11, $temp2);
		$this->addAftSystem(12, $temp3);
		
		$this->addRightSystem(13, new TwinArray(3, 6, 2, 300, 120));
		$this->addRightSystem(14, new Hangar(2, 6, 3));
		$this->addFrontSystem(15, $temp4);
		$this->addRightSystem(16, $temp5);
		$this->addAftSystem(17, $temp6);
		
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 4, 24));
        $this->addAftSystem(19, new Structure( 4, 24));
        $this->addLeftSystem(20, new Structure( 4, 32));
        $this->addRightSystem(21, new Structure( 4, 32));
        $this->addPrimarySystem(23, new Structure( 4, 64));
        
        $this->hitChart = array(
        		0=> array(
        				12 => "Structure",
        				15 => "Scanner",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Medium Bolter",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Twin Array",
        				7 => "Engine",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				3 => "1:Thruster",
        				6 => "Thruster",
        				8 => "2:Thruster",
        				11 => "Twin Array",
        				13 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				3 => "1:Thruster",
        				6 => "Thruster",
        				8 => "2:Thruster",
        				11 => "Twin Array",
        				13 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}