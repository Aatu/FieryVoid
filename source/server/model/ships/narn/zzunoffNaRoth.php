<?php declare(strict_types=1);
class zzunoffNaRoth extends MediumShip{
	/*Narn Na'Roth Armored Lander; source: Showdowns-10*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 200;
		$this->faction = "Narn Regime";
        $this->phpclass = "zzunoffNaRoth";
        $this->imagePath = "img/ships/NarnNaRoth.png";
        $this->shipClass = "Na'Roth Armored Lander";
        $this->canvasSize = 100;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 11;

        $this->limited = 33;
		$this->isd = 2217;
 		$this->unofficial = 'S'; //design released after AoG demise

        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
		$this->iniativebonus = 25;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 9, 0, 3));
        $this->addPrimarySystem(1, new CnC(6, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 9, 2, 4));
        $this->addPrimarySystem(3, new Engine(5, 8, 0, 6, 4));
		$this->addPrimarySystem(4, new Hangar(5, 1, 1));
		$this->addPrimarySystem(5, new Thruster(5, 8, 0, 3, 3));
		$this->addPrimarySystem(6, new Thruster(5, 8, 0, 3, 4));
		
				
        $this->addFrontSystem(7, new Thruster(5, 8, 0, 3, 1));
        $this->addFrontSystem(8, new StdParticleBeam(4, 4, 1, 300, 60));
        $this->addFrontSystem(9, new StdParticleBeam(4, 4, 1, 300, 60));		
		
        $this->addAftSystem(10, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(11, new Thruster(5, 8, 0, 3, 2));
        $this->addAftSystem(12, new Quarters(5, 9));
        $this->addAftSystem(13, new Quarters(5, 9));        
		$this->addAftSystem(14, new TwinArray(4, 6, 2, 0, 360));
        
       
        $this->addPrimarySystem(16, new Structure( 6, 45));			
	
		$this->hitChart = array(
			0=> array( //PRIMARY
				9 => "Thruster",
				12 => "Scanner",
				15 => "Engine",
				16 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array( //Fwd
				3 => "Thruster",
				7 => "Standard Particle Beam",
				17 => "Structure",
				20 => "Primary",
			),
			2=> array( //Aft
				5 => "Thruster",
				7 => "Twin Array",
				10 => "Quarters",				
				17 => "Structure",
				20 => "Primary",
			),
		);				
    }
}
?>
