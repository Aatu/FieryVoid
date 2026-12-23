<?php declare(strict_types=1);
class tfsblockaderunner extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 320;
	$this->faction = "Raiders";
        $this->phpclass = "tfsblockaderunner";
        $this->imagePath = "img/ships/RaiderTFSBlockadeRunner.png";
        $this->shipClass = "TFS Blockade Runner";
	    $this->isd = 2249;
        $this->canvasSize = 256;
	    $this->unofficial = true;

		$this->notes = "Used only by the Tirrith Free State";
//		$this->notes .= "<br>May only use half its EW offensively";
		$this->notes .= "<br>Custom version of the official unit. This can only use half of its EW offensively. This is not an option in FV just yet. Therefore, this only has 6 EW until this feature is added.";

        $this->forwardDefense = 13;
        $this->sideDefense = 12;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(4, 1, 1));
		$this->addPrimarySystem(5, new CargoBay(4, 32));
        $this->addAftSystem(6, new Thruster(4, 15, 0, 6, 1));
        $this->addAftSystem(7, new Thruster(5, 21, 0, 12, 2));

        $this->addLeftSystem(8, new StdParticleBeam(3, 4, 1, 240, 60));
        $this->addLeftSystem(9, new StdParticleBeam(3, 4, 1, 240, 60));
        $this->addLeftSystem(10, new Thruster(4, 15, 0, 6, 3));

        $this->addRightSystem(11, new StdParticleBeam(3, 4, 1, 300, 120));
        $this->addRightSystem(12, new StdParticleBeam(3, 4, 1, 300, 120));
        $this->addRightSystem(13, new Thruster(4, 15, 0, 6, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(15, new Structure(5, 32));
        $this->addLeftSystem(16, new Structure(4, 40));
        $this->addRightSystem(17, new Structure(4, 40));
    
            $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				10 => "2:Thruster",
						12 => "Cargo Bay",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				5 => "Thruster",
        				8 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				8 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
