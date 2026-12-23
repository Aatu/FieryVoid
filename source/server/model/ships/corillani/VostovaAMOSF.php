<?php declare(strict_types=1);
class VostovaAMOSF extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Civilians";
        $this->phpclass = "VostovaAMOSF";
        $this->imagePath = "img/ships/CorillaniVostovaOSF.png";
        $this->shipClass = "Vostova Freighter (OSF)";
        $this->shipSizeClass = 3;
        $this->fighters = array("cargo shuttles"=>8);
	    $this->isd = 2237;
		$this->notes = "Orillani Space Forces (OSF)";
 		$this->unofficial = 'S'; //design released after AoG demise
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup

		
		$this->occurence = "common";
		$this->variantOf = "Vostova Freighter (CPN)";
		
        $this->forwardDefense = 16;
        $this->sideDefense = 19;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;


        $this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 8, 5));
        $this->addPrimarySystem(4, new Hangar(4, 4, 2));
        $this->addPrimarySystem(5, new Hangar(4, 4, 2));
		
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));      
        $this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 300, 60)); 
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(10, new TwinArray(2, 6, 2, 270, 90));                
        $this->addFrontSystem(11, new TwinArray(2, 6, 2, 270, 90));                
		
        $this->addAftSystem(12, new Thruster(3, 5, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(3, 5, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 5, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 5, 0, 2, 2));
		
        
        $this->addLeftSystem(16, new TwinArray(2, 6, 2, 180, 360));
        $this->addLeftSystem(17, new TwinArray(2, 6, 2, 180, 360));
        $this->addLeftSystem(18, new Thruster(3, 5, 0, 2, 3));
        $this->addLeftSystem(19, new Thruster(3, 3, 0, 2, 3));
        $this->addLeftSystem(20, new CargoBay(3, 28));
		$this->addLeftSystem(21, new CargoBay(3, 28));

        $this->addRightSystem(22, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(23, new TwinArray(2, 6, 2, 0, 180));
        $this->addRightSystem(24, new Thruster(3, 5, 0, 2, 4));
        $this->addRightSystem(25, new Thruster(3, 3, 0, 2, 4));
        $this->addRightSystem(26, new CargoBay(3, 28));        
		$this->addRightSystem(27, new CargoBay(3, 28));        

		
        $this->addFrontSystem(28, new Structure(4, 36));
        $this->addAftSystem(29, new Structure(4, 30));
        $this->addLeftSystem(30, new Structure(4, 44));
        $this->addRightSystem(31, new Structure(4, 44));
        $this->addPrimarySystem(33, new Structure(4, 36));
		
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				11 => "Scanner",
				13 => "Engine",
				16 => "Hangar",
				18 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "Thruster",
				8 => "Medium Plasma Cannon",
				10 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				9 => "Thruster",
				10 => "TAG:Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				6 => "Thruster",
				11 => "Cargo Bay",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				6 => "Thruster",
				11 => "Cargo Bay",
				12 => "Twin Array",
				18 => "Structure",
				20 => "Primary",
			),
		);
    }
}



?>
