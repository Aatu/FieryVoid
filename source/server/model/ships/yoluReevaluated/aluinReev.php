<?php declare(strict_types=1);
class AluinReev extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
        $this->pointCost = 1400;
        $this->faction = "Yolu Confederation (reevaluated)";
        $this->phpclass = "AluinReev";
        $this->imagePath = "img/ships/aluin.png";
        $this->shipClass = "Aluin Gunship";
        $this->gravitic = true;

        $this->isd = 2110;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
         
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 2));
        $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 28, 4, 12));
        $this->addPrimarySystem(3, new Engine(6, 23, 0, 10, 5));
        $this->addPrimarySystem(4, new Hangar(5, 3, 1));
        
        $this->addFrontSystem(5, new GraviticThruster(5, 21, 0, 6, 1));
        $this->addFrontSystem(6, new DestabilizerBeam(4, 10, 8, 300, 60));
        $this->addFrontSystem(7, new DestabilizerBeam(4, 10, 8, 300, 60));
        $this->addFrontSystem(8, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addFrontSystem(9, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addFrontSystem(10, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addFrontSystem(11, new MolecularDisruptor(4, 8, 6, 300, 60));
        $this->addFrontSystem(12, new JumpEngine(6, 20, 6, 18));

        $this->addAftSystem(13, new GraviticThruster(6, 28, 0, 10, 2));
        $this->addAftSystem(14, new MolecularDisruptor(4, 8, 6, 120, 240));
        $this->addAftSystem(15, new MolecularDisruptor(4, 8, 6, 120, 240));
        
        $this->addLeftSystem(16, new GraviticThruster(5, 18, 0, 5, 3));
        $this->addLeftSystem(17, new MolecularDisruptor(4, 8, 6, 240, 360));
        $this->addLeftSystem(18, new FusionCannon(3, 8, 1, 180, 360));
        $this->addLeftSystem(19, new FusionCannon(3, 8, 1, 180, 360));
        $this->addLeftSystem(20, new MolecularDisruptor(4, 8, 6, 180, 300));
        
        $this->addRightSystem(21, new GraviticThruster(5, 18, 0, 5, 4));
        $this->addRightSystem(22, new MolecularDisruptor(4, 8, 6, 0, 120));
        $this->addRightSystem(23, new FusionCannon(3, 8, 1, 0, 180));
        $this->addRightSystem(24, new FusionCannon(3, 8, 1, 0, 180));
        $this->addRightSystem(25, new MolecularDisruptor(4, 8, 6, 60, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 6, 56));
        $this->addAftSystem(27, new Structure( 6, 56));
        $this->addPrimarySystem(29, new Structure( 6, 64 ));
        $this->addLeftSystem(30, new Structure( 6, 70));
        $this->addRightSystem(31, new Structure( 6, 70));
        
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
        				6 => "Destabilizer Beam",
        				9 => "Molecular Disruptor",
        				11 => "Jump Engine",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Molecular Disruptor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
        				8 => "Molecular Disruptor",
        				12 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				8 => "Molecular Disruptor",
        				12 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}
?>
