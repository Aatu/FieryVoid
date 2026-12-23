<?php declare(strict_types=1);
class Hactrus extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 325;
		$this->faction = "Raiders";
        $this->phpclass = "Hactrus";
        $this->imagePath = "img/ships/RaiderHactrus.png"; 
        $this->shipClass = "Raider Hactrus Corvette";
        $this->canvasSize = 100;
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";

		$this->unofficial = true;



		$this->isd = 2218;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 12;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 5, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 11, 0, 6, 3));
		$this->addPrimarySystem(4, new Hangar(3, 1, 1));
		$this->addPrimarySystem(5, new Thruster(2, 11, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(2, 11, 0, 4, 4));


		$this->addPrimarySystem(7, new LightParticleBeamShip(2, 1, 1, 180, 60));
		$this->addPrimarySystem(8, new LightParticleBeamShip(2, 1, 1, 240, 120));
		$this->addPrimarySystem(9, new LightParticleBeamShip(2, 1, 1, 240, 120));
		$this->addPrimarySystem(10, new LightParticleBeamShip(2, 1, 1, 300, 180));
		        		
        $this->addFrontSystem(11, new Thruster(3, 8, 0, 4, 1));
		$this->addFrontSystem(12, new MediumPlasma(2, 5, 3, 240, 60));
		$this->addFrontSystem(13, new MediumPlasma(2, 5, 3, 300, 120));
		
        $this->addAftSystem(14, new Thruster(3, 12, 0, 6, 2));
               
        $this->addPrimarySystem(16, new Structure(3, 36));
		
        $this->hitChart = array (
        		0=> array (
        				8=>"Thruster",
        				11=>"Scanner",
        				14=>"Engine",
        				16=>"Hangar",
        				18=>"Reactor",
        				20=>"C&C",
        		),
        		1=> array (
        				5=>"Thruster",
        				7=>"Medium Plasma Cannon",
        				9=>"0:Light Particle Beam",
        				17=>"Structure",
        				20=>"Primary",
        		),
        		2=> array(
        				6=>"Thruster",
        				17=>"Structure",
        				20=>"Primary",
        		),
        );
    }

}



?>
