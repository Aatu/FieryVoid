<?php declare(strict_types=1);
class VelraxKareshAssaultCarrierRefit2 extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 355;
	$this->faction = "Nexus Velrax Republic";
        $this->phpclass = "VelraxKareshAssaultCarrierRefit2";
        $this->imagePath = "img/ships/Nexus/velraxHisshrim.png";
        $this->shipClass = "Karesh Assault Carrier (2115)";
			$this->variantOf = "Hisshrim Patrol Carrier (2105)";
			$this->occurence = "uncommon";
	    $this->isd = 2115;
        $this->canvasSize = 125;
		$this->unofficial = true;

        $this->fighters = array("assault shuttles"=>12, "Breaching Pods"=>2);

        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(new Reactor(4, 14, 0, 0));
        $this->addPrimarySystem(new CnC(4, 16, 0, 0));
        $this->addPrimarySystem(new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(new Engine(4, 15, 0, 8, 4));
        $this->addAftSystem(new Thruster(3, 15, 0, 6, 1));
        $this->addAftSystem(new Thruster(4, 20, 0, 8, 2));

        $this->addLeftSystem(new Quarters(3, 12));
        $this->addLeftSystem(new NexusStreakInterceptor(2, 4, 1, 180, 60));
        $this->addLeftSystem(new DualIonBolter(2, 4, 4, 240, 60));
        $this->addLeftSystem(new DualIonBolter(2, 4, 4, 120, 300));
		$this->addLeftSystem(new Hangar(3, 8, 6, 3));
        $this->addLeftSystem(new Thruster(3, 12, 0, 4, 3));

        $this->addRightSystem(new CargoBay(3, 12));
        $this->addRightSystem(new NexusStreakInterceptor(2, 4, 1, 300, 180));
        $this->addRightSystem(new DualIonBolter(2, 4, 4, 300, 120));
        $this->addRightSystem(new DualIonBolter(2, 4, 4, 60, 240));
		$this->addRightSystem(new Hangar(3, 8, 6, 3));
        $this->addRightSystem(new Thruster(3, 12, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(new Structure(4, 50));
        $this->addLeftSystem(new Structure(4, 50));
        $this->addRightSystem(new Structure(4, 50));
    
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
        				6 => "Dual Ion Bolter",
						8 => "Quarters",
						10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Dual Ion Bolter",
						8 => "Cargo Bay",
						10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
