<?php declare(strict_types=1);
class WhiteStarCmd extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 825;
        $this->faction = "Minbari Federation";
        $this->phpclass = "WhiteStarCmd";
        $this->imagePath = "img/ships/whitestar.png";
        $this->shipClass = "Command White Star";
        $this->variantOf = "White Star";
        $this->occurence = "rare";
		
        $this->limited = 33;
		$this->notes = "Unlimited deployment in IA service.";
		
        $this->agile = true;
        $this->canvasSize = 100;
        $this->gravitic = true;
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 14 *5; //+1 compared to vanilla
        $this->isd = 2260;
        $this->fighters = array("flyers"=>2);

        $this->addPrimarySystem(0, new Reactor(5, 20, 0, -7));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));//+2 compared to vanilla
        $this->addPrimarySystem(2, new Scanner(5, 15, 3, 10));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new GraviticThruster(4, 12, 0, 5, 3));
        $this->addPrimarySystem(6, new GraviticThruster(4, 12, 0, 5, 4));
        $this->addPrimarySystem(7, new EMShield(3, 6, 0, 2, 180, 360));
        $this->addPrimarySystem(8, new EMShield(3, 6, 0, 2, 0, 180));
        $this->addPrimarySystem(9, new TractorBeam(4, 4, 0, 0));
        $this->addPrimarySystem(10, new Jammer(4, 8, 7));
        $this->addPrimarySystem(11, new SelfRepair(5, 6, 3)); //armor, structure, output
		
		$AAC = $this->createAdaptiveArmorController(3, 1, 0); //$AAtotal, $AApertype, $AApreallocated
		$this->addPrimarySystem(12,  $AAC );
		

        $this->addFrontSystem(13, new MolecularPulsar(4, 8, 2, 300, 60));
        $this->addFrontSystem(14, new MolecularPulsar(4, 8, 2, 300, 60));
        $this->addFrontSystem(15, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(16, new ImprovedNeutronLaser(4, 11, 7, 330, 30));
        $this->addFrontSystem(17, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(18, new MolecularPulsar(4, 8, 2, 300, 60));
        $this->addFrontSystem(19, new MolecularPulsar(4, 8, 2, 300, 60));

        $this->addAftSystem(20, new GraviticThruster(4, 10, 0, 4, 2));
        $this->addAftSystem(21, new GraviticThruster(4, 12, 0, 4, 2));
        $this->addAftSystem(22, new JumpEngine(5, 20, 4, 24));
        $this->addAftSystem(23, new GraviticThruster(4, 10, 0, 4, 2));

        $this->addPrimarySystem(25, new Structure( 5, 52));//+4 compared to vanilla
        
		//d20 hit chart
		$this->hitChart = array(
			
			0=> array(
				7 => "Thruster",
				8 => "Self Repair",
				10 => "Jammer",
				12 => "Tractor Beam",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				4 => "Thruster",
				5 => "Improved Neutron Laser",
				9 => "Molecular Pulsar",
				11 => "0:EM Shield",
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "Thruster",
				9 => "Jump Engine",
				11 => "0:EM Shield",
				17 => "Structure",
				20 => "Primary",
			),
		);
    }
}
?>
