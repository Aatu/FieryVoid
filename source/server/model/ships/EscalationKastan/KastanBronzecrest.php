<?php declare(strict_types=1);
class KastanBronzecrest extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 275;
	$this->faction = "Escalation Wars Kastan Monarchy";
        $this->phpclass = "KastanBronzecrest";
        $this->imagePath = "img/ships/EscalationWars/KastanIroncrest.png";
        $this->shipClass = "Bronzecrest Auxiliary Carrier";
			$this->variantOf = "Ironcrest Fleet Tender";
			$this->occurence = "uncommon";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;

        $this->fighters = array("normal"=>30);

		$this->isd = 1893;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = -10;
        
        $this->addPrimarySystem(0, new Reactor(3, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 2, 5));
        $this->addPrimarySystem(3, new Engine(3, 13, 0, 6, 4));
		$this->addPrimarySystem(4, new Hangar(3, 6, 3));

		$bronzeHangar = new Hangar(3, 34, 12);
		$bronzeHangar->directions = array(1, 2, 4, 5); //port + starboard launch bays — player picks per launch
		$this->addPrimarySystem(5, $bronzeHangar);
//		$this->addPrimarySystem(new Hangar(3, 34, 12));
   
        $this->addFrontSystem(6, new Thruster(3, 13, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 13, 0, 3, 1));
		$this->addFrontSystem(8, new EWRoyalLaser(2, 6, 4, 300, 60));

        $this->addAftSystem(9, new Thruster(3, 21, 0, 6, 2));
        $this->addAftSystem(10, new EWDualLaserBolt(2, 6, 4, 180, 300));
        $this->addAftSystem(11, new EWDualLaserBolt(2, 6, 4, 60, 180));

        $this->addLeftSystem(12, new EWDualLaserBolt(2, 6, 4, 240, 360));
        $this->addLeftSystem(13, new Thruster(3, 13, 0, 3, 3));
		
        $this->addRightSystem(14, new EWDualLaserBolt(2, 6, 4, 0, 120));
        $this->addRightSystem(15, new Thruster(3, 13, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(16, new Structure(3, 30));
        $this->addAftSystem(17, new Structure(3, 30));
        $this->addLeftSystem(18, new Structure(3, 40));
        $this->addRightSystem(19, new Structure(3, 40));
        $this->addPrimarySystem(21, new Structure(4, 38));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Scanner",
					13 => "Engine",
					18 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					6 => "Thruster",
					8 => "Royal Laser",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Dual Laser Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					6 => "Thruster",
					8 => "Dual Laser Bolt",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					6 => "Thruster",
					8 => "Dual Laser Bolt",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
