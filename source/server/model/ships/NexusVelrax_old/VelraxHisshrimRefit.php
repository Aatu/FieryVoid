<?php declare(strict_types=1);
class VelraxHisshrimRefit extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 380;
	$this->faction = "Nexus Velrax Republic (early)";
        $this->phpclass = "VelraxHisshrimRefit";
        $this->imagePath = "img/ships/Nexus/velraxHisshrim.png";
        $this->shipClass = "Hisshrim Patrol Carrier (2059)";
			$this->variantOf = "Hisshrim Patrol Carrier";
			$this->occurence = "common";
	    $this->isd = 2059;
        $this->canvasSize = 125;
		$this->unofficial = true;

        $this->fighters = array("light"=>6, "heavy"=>6);

        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 8, 4));
        $this->addAftSystem(4, new Thruster(3, 15, 0, 6, 1));
        $this->addAftSystem(5, new Thruster(4, 20, 0, 8, 2));

        $this->addLeftSystem(6, new PlasmaWaveTorpedo(3, 7, 4, 300, 0));
        $this->addLeftSystem(7, new NexusDartInterceptor(2, 4, 1, 180, 60));
        $this->addLeftSystem(8, new NexusTwinIonGun(2, 4, 4, 240, 60));
        $this->addLeftSystem(9, new NexusTwinIonGun(2, 4, 4, 120, 300));
		$this->addLeftSystem(10, new Hangar(3, 8, 6, 3));
        $this->addLeftSystem(11, new Thruster(3, 12, 0, 4, 3));

        $this->addRightSystem(12, new PlasmaWaveTorpedo(3, 7, 4, 300, 60));
        $this->addRightSystem(13, new NexusDartInterceptor(2, 4, 1, 300, 180));
        $this->addRightSystem(14, new NexusTwinIonGun(2, 4, 4, 300, 120));
        $this->addRightSystem(15, new NexusTwinIonGun(2, 4, 4, 60, 240));
		$this->addRightSystem(16, new Hangar(3, 8, 6, 3));
        $this->addRightSystem(17, new Thruster(3, 12, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(19, new Structure(4, 50));
        $this->addLeftSystem(20, new Structure(3, 50));
        $this->addRightSystem(21, new Structure(3, 50));
    
            $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				12 => "2:Thruster",
        				15 => "Scanner",
        				17 => "Engine",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				4 => "Thruster",
						6 => "Plasma Wave",
        				8 => "Twin Ion Gun",
						10 => "Dart Interceptor",
						12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
						6 => "Plasma Wave",
        				8 => "Twin Ion Gun",
						10 => "Dart Interceptor",
						12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
