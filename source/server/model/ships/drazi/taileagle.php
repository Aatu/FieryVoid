<?php declare(strict_types=1);
class Taileagle extends MediumShipLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 325;
		$this->faction = "Drazi Freehold";
        $this->phpclass = "Taileagle";
        $this->imagePath = "img/ships/drazi/DraziStareagle.png";
        $this->shipClass = "Taileagle Escort Frigate";
        $this->agile = true;

        $this->occurence = "uncommon";
        $this->variantOf = "Stareagle Frigate";
		$this->isd = 2162;
        $this->canvasSize = 100;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 11;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.25;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 1;
		$this->iniativebonus = 12 *3; //lowered due to low crew training

        $this->addFrontSystem(0, new StdParticleBeam(4, 4, 1, 240, 120));
        $this->addPrimarySystem(1, new Reactor(5, 10, 0, 2));
        $this->addPrimarySystem(2, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 10, 3, 6));
        $this->addPrimarySystem(4, new Engine(5, 10, 0, 7, 2));
		$this->addPrimarySystem(5, new Hangar(4, 1, 1));
		$this->addAftSystem(6, new Thruster(4, 10, 0, 4, 1));
		$this->addAftSystem(7, new Thruster(4, 8, 0, 3, 1));
		$this->addAftSystem(8, new Thruster(5, 14, 0, 7, 2));
		
        $this->addLeftSystem(9, new Thruster(4, 11, 0, 4, 3));
        $this->addLeftSystem(10, new StdParticleBeam(4, 4, 1, 240, 60));
        $this->addLeftSystem(11, new StdParticleBeam(4, 4, 1, 240, 60));
		
        $this->addRightSystem(12, new Thruster(4, 11, 0, 4, 4));
        $this->addRightSystem(13, new StdParticleBeam(4, 4, 1, 300, 120));
        $this->addRightSystem(14, new StdParticleBeam(4, 4, 1, 300, 120));
		
        $this->addPrimarySystem(16, new Structure( 5, 36));
    
                    $this->hitChart = array(
        		0=> array(
        				9 => "2:Thruster",
        				10 => "1:Standard Particle Beam",
					13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		3=> array(
        				5 => "Thruster",
        				9 => "Standard Particle Beam",
					17 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				9 => "Standard Particle Beam",
					17 => "Structure",
        				20 => "Primary",
        		),
        );
    
    }
}
?>
