<?php declare(strict_types=1);
class Hawk extends MediumShipLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 210;
		$this->faction = "Raiders";
        $this->phpclass = "Hawk";
        $this->imagePath = "img/ships/RaiderHawkFrigate.png"; 
        $this->shipClass = "Hawk Frigate";
        $this->canvasSize = 128;
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2162;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 30;

		$this->addPrimarySystem(0, new CnC(4, 6, 0, 0));
		$this->addFrontSystem(1, new LightParticleCannon(2, 6, 5, 300, 60));
		$this->addAftSystem(2, new Thruster(2, 8, 0, 4, 1));
		$this->addAftSystem(3, new Thruster(2, 11, 0, 6, 2));
		$this->addPrimarySystem(4, new Scanner(4, 8, 3, 4));
		$this->addPrimarySystem(5, new Engine(4, 10, 0, 6, 3));
		$this->addPrimarySystem(6, new Hangar(2, 1, 1));
		$this->addPrimarySystem(7, new Reactor(4, 8, 0, 0));
		
		$this->addLeftSystem(8, new Thruster(3, 8, 0, 2, 3));
		$this->addLeftSystem(9, new StdParticleBeam(2, 4, 1, 240, 360));
		$this->addLeftSystem(10, new CargoBay(3, 10));
		
		$this->addRightSystem(11, new Thruster(3, 8, 0, 2, 4));
		$this->addRightSystem(12, new StdParticleBeam(2, 4, 1, 0, 120));
		$this->addRightSystem(13, new CargoBay(3, 10));
		
        $this->addPrimarySystem(15, new Structure( 3, 32));
        
        $this->hitChart = array (
        		0=> array (
        				8=>"2:Thruster",
        				10=>"1:Light Particle Cannon",
        				13=>"Scanner",
        				15=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		3=> array (
        				5=>"Thruster",
        				7=>"Standard Particle Beam",
        				11=>"Cargo Bay",
        				17=>"Structure",
        				20=>"Primary",
        		),
        		4=> array(
        				5=>"Thruster",
        				7=>"Standard Particle Beam",
        				11=>"Cargo Bay",
        				17=>"Structure",
        				20=>"Primary",
        		),
        );
    }
}

?>
