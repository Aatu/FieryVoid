<?php declare(strict_types=1);
class Pelican extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
    	$this->pointCost = 325;
        $this->faction = "Drazi Freehold (WotCR)";
        $this->phpclass = "Pelican";
        $this->imagePath = "img/ships/drazi/DraziPelican.png";
        $this->shipClass = "Pelican Military Freighter";
        $this->isd = 1941;
        $this->canvasSize = 160;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>4);        
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 20;

        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(4, 10, 0, 6, 3));
        $this->addPrimarySystem(4, new Hangar(3, 4, 2));
        $this->addFrontSystem(5, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(6, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addAftSystem(7, new Thruster(3, 10, 0, 4, 1));
        $this->addAftSystem(8, new Thruster(4, 16, 0, 6, 2));

        $this->addLeftSystem(9, new StdParticleBeam(2, 4, 1, 240, 360));
        $this->addLeftSystem(10, new Thruster(4, 11, 0, 3, 3));
        $this->addLeftSystem(11, new CargoBay(2, 24));
        $this->addLeftSystem(12, new CargoBay(2, 24));

        $this->addRightSystem(13, new StdParticleBeam(2, 4, 1, 0, 120));
        $this->addRightSystem(14, new Thruster(4, 11, 0, 3, 4));
        $this->addRightSystem(15, new CargoBay(2, 24));
        $this->addRightSystem(16, new CargoBay(2, 24));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(18, new Structure(4, 30));
        $this->addLeftSystem(19, new Structure(4, 42));
        $this->addRightSystem(20, new Structure(4, 42));
        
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
        				6 => "Thruster",
              			8 => "Standard Particle Beam",
        				11 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
              			8 => "Standard Particle Beam",
        				11 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
