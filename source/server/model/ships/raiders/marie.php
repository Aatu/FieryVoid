<?php declare(strict_types=1);
class MaRie extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 310;
		$this->faction = "Raiders";
        $this->phpclass = "MaRie";
        $this->imagePath = "img/ships/RaiderMarieCarrier.png"; //need to change
        $this->shipClass = "Ma'Ri'e Light Carrier";
        $this->canvasSize = 100;
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2237;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
        $this->fighters = array("light"=>6);
         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 6, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 12, 2));
		$this->addPrimarySystem(4, new Hangar(2, 8, 3));
		$this->addPrimarySystem(5, new Thruster(4, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(4, 10, 0, 4, 4));
		$this->addPrimarySystem(7, new CargoBay(2, 12));
		        		
        $this->addFrontSystem(8, new Thruster(3, 8, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(10, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addFrontSystem(11, new MediumBolter(3, 8, 4, 300, 60));
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 300, 120));
        
        $this->addAftSystem(13, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(14, new Thruster(2, 10, 0, 5, 2));
        $this->addAftSystem(15, new LightParticleBeamShip(2, 2, 1, 0, 360));
        $this->addAftSystem(16, new StdParticleBeam(2, 4, 1, 90, 270));
               
        $this->addPrimarySystem(18, new Structure(3, 54));
		
        $this->hitChart = array (
        		0=> array (
        				8=>"Thruster",
        				10=>"Cargo Bay",
        				12=>"Scanner",
        				14=>"Engine",
        				17=>"Hangar",
        				19=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				5=>"Thruster",
        				7=>"Medium Bolter",
        				9=>"Standard Particle Beam",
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
