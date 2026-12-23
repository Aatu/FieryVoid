<?php declare(strict_types=1);
class VelraxVersytheRefit extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 430;
	$this->faction = "Nexus Velrax Republic (early)";
        $this->phpclass = "VelraxVersytheRefit";
        $this->imagePath = "img/ships/Nexus/velraxVersythe.png";
        $this->shipClass = "Versythe Explorer (2070)";
			$this->variantOf = "Versythe Explorer";
			$this->occurence = "common";
        $this->limited = 10;
	    $this->isd = 2061;
        $this->canvasSize = 125;
		$this->unofficial = true;

        $this->fighters = array("normal"=>6);

        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 20;

        $this->addPrimarySystem(0, new Reactor(3, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 12, 0, 0));
        $this->addPrimarySystem(2, new ELINTScanner(3, 16, 6, 6));
        $this->addPrimarySystem(3, new Engine(3, 20, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(2, 2, 2));
        $this->addAftSystem(5, new Thruster(3, 12, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(7, new Thruster(3, 12, 0, 4, 2));
		$this->addFrontSystem(8, new JumpEngine(3, 20, 5, 35));

        $this->addLeftSystem(9, new NexusLaserSpear(3, 5, 3, 300, 60));
        $this->addLeftSystem(10, new NexusTwinIonGun(2, 4, 4, 180, 60));
        $this->addLeftSystem(11, new NexusTwinIonGun(2, 4, 4, 120, 360));
		$this->addLeftSystem(12, new Hangar(3, 3, 3));
        $this->addLeftSystem(13, new Thruster(3, 12, 0, 4, 3));
		$this->addLeftSystem(14, new ELINTScanner(3, 9, 2, 1));
		$this->addLeftSystem(15, new CargoBay(2, 30)); 

        $this->addRightSystem(16, new NexusLaserSpear(3, 5, 3, 300, 60));
        $this->addRightSystem(17, new NexusTwinIonGun(2, 4, 4, 300, 180));
        $this->addRightSystem(18, new NexusTwinIonGun(2, 4, 4, 0, 240));
		$this->addRightSystem(19, new Hangar(3, 6, 6));
        $this->addRightSystem(20, new Thruster(3, 12, 0, 4, 4));
		$this->addRightSystem(21, new ELINTScanner(3, 9, 2, 1));
		$this->addRightSystem(22, new Quarters(2, 20)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(24, new Structure(4, 36));
        $this->addLeftSystem(25, new Structure(3, 28));
        $this->addRightSystem(26, new Structure(3, 28));
    
            $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				10 => "2:Thruster",
						12 => "1:Jump Engine",
        				14 => "ELINT Scanner",
        				16 => "Engine",
						17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				3 => "Thruster",
						5 => "Cargo Bay",
						7 => "Laser Spear",
        				9 => "Twin Ion Gun",
						11 => "ELINT Scanner",
						12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				3 => "Thruster",
						5 => "Quarters",
						7 => "Laser Spear",
        				9 => "Twin Ion Gun",
						11 => "ELINT Scanner",
						12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
