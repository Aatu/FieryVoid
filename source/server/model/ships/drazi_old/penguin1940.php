<?php declare(strict_types=1);
class Penguin1940 extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 330;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "Penguin1940";
        $this->imagePath = "img/ships/drazi/DraziPenguin.png";
        $this->shipClass = "Penguin Landing Ship (1940)";
			$this->occurence = 'common'; 
			$this->variantOf = "Penguin Landing Ship";
        $this->isd = 1940;
        $this->canvasSize = 160;

	    $this->notes = 'Atmospheric.';
        $this->fighters = array("assault shuttles"=>6);
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 10, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(3, 7, 2));
        $this->addFrontSystem(5, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(6, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addAftSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addAftSystem(8, new Thruster(4, 16, 0, 6, 2));

        $this->addLeftSystem(9, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addLeftSystem(10, new Thruster(4, 11, 0, 3, 3));

        $this->addRightSystem(11, new StdParticleBeam(2, 4, 1, 0, 120));
        $this->addRightSystem(12, new Thruster(4, 11, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(14, new Structure(4, 30));
        $this->addLeftSystem(15, new Structure(4, 42));
        $this->addRightSystem(16, new Structure(4, 42));
    
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				11 => "2:Thruster",
               			12 => "1:Standard Particle Beam",
        				14 => "Scanner",
        				16 => "Engine",
        				18 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				7 => "Thruster",
						9 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				7 => "Thruster",
						9 => "Standard Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>