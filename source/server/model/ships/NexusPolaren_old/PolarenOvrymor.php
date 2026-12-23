<?php declare(strict_types=1);
class PolarenOvrymor extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenOvrymor";
        $this->imagePath = "img/ships/Nexus/polarenGratherin.png";
        $this->shipClass = "Ovrymor Heavy Escort";
			$this->variantOf = "Gratherin Destroyer";
			$this->occurence = "uncommon";
	    $this->isd = 2119;
        $this->canvasSize = 125;

        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 3));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(2, 3, 3));
        $this->addFrontSystem(5, new NexusSandCaster(1, 4, 2, 300, 60));
        $this->addFrontSystem(6, new NexusSandCaster(1, 4, 2, 0, 360));
        $this->addAftSystem(7, new Thruster(3, 12, 0, 6, 1));
        $this->addAftSystem(8, new Thruster(3, 15, 0, 8, 2));

        $this->addLeftSystem(9, new Maser(3, 6, 3, 240, 60));
        $this->addLeftSystem(10, new Maser(2, 6, 3, 240, 60));
        $this->addLeftSystem(11, new Thruster(4, 12, 0, 4, 3));
        $this->addLeftSystem(12, new Maser(2, 6, 3, 180, 360));
        $this->addLeftSystem(13, new LtBlastCannon(2, 4, 1, 240, 360));
		$this->addLeftSystem(14, new LtBlastCannon(2, 4, 1, 180, 360));

        $this->addRightSystem(15, new Maser(3, 6, 3, 300, 120));
        $this->addRightSystem(16, new Maser(2, 6, 3, 300, 120));
        $this->addRightSystem(17, new Thruster(4, 12, 0, 4, 4));
        $this->addRightSystem(18, new Maser(2, 6, 3, 0, 180));
        $this->addRightSystem(19, new LtBlastCannon(2, 4, 1, 0, 120));
		$this->addRightSystem(20, new LtBlastCannon(2, 4, 1, 0, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(22, new Structure(4, 32));
        $this->addLeftSystem(23, new Structure(3, 36));
        $this->addRightSystem(24, new Structure(3, 36));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
						10 => "1:Sand Caster",
        				12 => "2:Thruster",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				5 => "Thruster",
        				8 => "Maser",
						10 => "Light Blast Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				8 => "Maser",
						10 => "Light Blast Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
