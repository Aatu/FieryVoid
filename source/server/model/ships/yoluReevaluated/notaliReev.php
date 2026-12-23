<?php declare(strict_types=1);
class NotaliReev extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
        $this->pointCost = 1150;
        $this->faction = "Yolu Confederation (reevaluated)";
        $this->phpclass = "NotaliReev";
        $this->imagePath = "img/ships/notali.png";
        $this->shipClass = "Notali Carrier";
        $this->gravitic = true;

        $this->isd = 2096;

        $this->forwardDefense = 15;
        $this->sideDefense = 17;

        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        $this->limited = 33;
        $this->fighters = array("normal"=>24, "Breaching Pods"=>2);

        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 28, 4, 12));
        $this->addPrimarySystem(3, new Engine(5, 23, 0, 10, 5));
        $this->addPrimarySystem(4, new Hangar(4, 4, 2));

        $this->addFrontSystem(5, new GraviticThruster(5, 21, 0, 6, 1));
        $this->addFrontSystem(6, new FusionCannon(3, 8, 1, 240, 60));
        $this->addFrontSystem(7, new FusionAgitator(4, 10, 4, 300, 60));
        $this->addFrontSystem(8, new MolecularFlayer(4, 8, 4, 330, 30));
        $this->addFrontSystem(9, new FusionAgitator(4, 10, 4, 300, 60));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 300, 120));

        $this->addAftSystem(11, new GraviticThruster(5, 28, 0, 10, 2));
        $this->addAftSystem(12, new FusionCannon(3, 8, 1, 120, 300));
        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 60, 240));

        $this->addLeftSystem(14, new GraviticThruster(5, 21, 0, 5, 3));
        $this->addLeftSystem(15, new MolecularDisruptor(4, 8, 6, 120, 240));
        $this->addLeftSystem(16, new FusionCannon(3, 8, 1, 180, 360));
        $this->addLeftSystem(17, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addLeftSystem(18, new Hangar(5, 12, 12, 5));

        $this->addRightSystem(19, new GraviticThruster(5, 21, 0, 5, 4));
        $this->addRightSystem(20, new MolecularDisruptor(4, 8, 6, 120, 240));
        $this->addRightSystem(21, new FusionCannon(3, 8, 1, 0, 180));
        $this->addRightSystem(22, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addRightSystem(23, new Hangar(5, 12, 12, 1));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 6, 52));
        $this->addAftSystem(25, new Structure( 5, 52));
        $this->addPrimarySystem(27, new Structure( 6, 60 ));
        $this->addLeftSystem(28, new Structure( 6, 66));
        $this->addRightSystem(29, new Structure( 6, 66 ));

        $this->hitChart = array(
        		0=> array(
        				12 => "Structure",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Fusion Agitator",
        				7 => "Molecular Flayer",
        				9 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
        				8 => "Molecular Disruptor",
        				10 => "Fusion Cannon",
        				12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				8 => "Molecular Disruptor",
        				10 => "Fusion Cannon",
        				12 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }

}



?>
