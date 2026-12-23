<?php declare(strict_types=1);
class MaRiu extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 340;
		$this->faction = "Raiders";
        $this->phpclass = "MaRiu";
        $this->imagePath = "img/ships/RaiderMariuFrigate.png"; //need to change
        $this->shipClass = "Ma'Ri'u Frigate";
        $this->canvasSize = 100;
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2233;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 6, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(2, 2, 2));
		$this->addPrimarySystem(5, new Thruster(4, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(4, 10, 0, 4, 4));
		$this->addPrimarySystem(7, new CargoBay(3, 10));
		$this->addPrimarySystem(8, new CargoBay(2, 12));
		        		
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(11, new MediumBolter(2, 8, 4, 240, 60));
		$this->addFrontSystem(12, new MediumLaser(3, 6, 5, 300, 60));
		$this->addFrontSystem(13, new MediumBolter(2, 8, 4, 300, 120));
		
        $this->addAftSystem(14, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(15, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addAftSystem(17, new StdParticleBeam(2, 4, 1, 90, 270));
               
        $this->addPrimarySystem(19, new Structure(3, 54));
		
        $this->hitChart = array (
        		0=> array (
        				7=>"Thruster",
        				11=>"Cargo Bay",
        				14=>"Scanner",
        				16=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				5=>"Thruster",
        				7=>"Medium Laser",
        				9=>"Medium Bolter",
        				17=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				6=>"Thruster",
        				7=>"Standard Particle Beam",
        				8=>"Light Particle Beam",
        				17=>"Structure",
        				20=>"Primary",
        		),
        );
    }

}



?>
