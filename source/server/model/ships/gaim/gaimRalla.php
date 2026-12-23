<?php declare(strict_types=1);
class gaimRalla extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 425;
		$this->faction = "Gaim Intelligence";
        $this->phpclass = "gaimRalla";
        $this->imagePath = "img/ships/GaimRoka.png";
        $this->shipClass = "Ralla Escort Carrier";
			$this->variantOf = "Roka Auxiliary Cruiser";
			$this->occurence = "uncommon";
        $this->canvasSize = 100;
		
		$this->fighters = array("light"=>12);

        $this->isd = 2251;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
		$this->iniativebonus = 0;
		
        $this->addPrimarySystem(0, new Reactor(4, 9, 0, 4));
        $this->addPrimarySystem(1, new Scanner(4, 12, 4, 5));
		$this->addPrimarySystem(2, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(3, new Hangar(3, 2, 1));
        $this->addPrimarySystem(4, new Engine(3, 12, 0, 6, 3));
		$this->addPrimarySystem(5, new Thruster(3, 10, 0, 3, 3));
		$this->addPrimarySystem(6, new Thruster(3, 10, 0, 3, 4));
		$this->addPrimarySystem(7, new LightPulse(2, 4, 2, 0, 360));
		
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 6, 1));
        $this->addFrontSystem(9, new LightPulse(2, 4, 2, 180, 60));
        $this->addFrontSystem(10, new LightPulse(2, 4, 2, 300, 180));
        //$this->addFrontSystem(new Hangar(0, 6));
        //$this->addFrontSystem(new Hangar(0, 6));
		$this->addFrontSystem(11, new Hangar(0, 6, 6, 0, 'fighters', array(), false, array('gaimReskaFighter'))); //Reska-only bay
		$this->addFrontSystem(12, new Hangar(0, 6, 6, 0, 'fighters', array(), false, array('gaimReskaFighter'))); //Reska-only bay				
		$this->addFrontSystem(13, new MediumPulse(3, 6, 3, 300, 60));
		$this->addFrontSystem(14, new MediumPulse(3, 6, 3, 300, 60));
		$this->addFrontSystem(15, new Bulkhead(0, 3));
		
        $this->addAftSystem(16, new Thruster(3, 12, 0, 6, 2));
        $this->addAftSystem(17, new LightPulse(2, 4, 2, 120, 360));
        $this->addAftSystem(18, new LightPulse(2, 4, 2, 0, 240));
		$this->addAftSystem(19, new CargoBay(2, 20));
		$this->addAftSystem(20, new CargoBay(2, 20));
		$this->addAftSystem(21, new Bulkhead(0, 3));
       
        $this->addPrimarySystem(23, new Structure( 4, 56));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
						9 => "Light Pulse Cannon",
						12 => "Scanner",
						15 => "Engine",
						17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				3 => "Thruster",
        				5 => "Medium Pulse Cannon",
        				7 => "Light Pulse Cannon",
						10 => "Hangar",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				3 => "Thruster",
						7 => "Cargo Bay",
        				11 => "Light Pulse Cannon",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
