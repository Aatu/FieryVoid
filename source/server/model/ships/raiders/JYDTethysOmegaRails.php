<?php declare(strict_types=1);
class JYDTethysOmegaRails extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 485;
		$this->faction = "Raiders";
        $this->phpclass = "JYDTethysOmegaRails";
        $this->imagePath = "img/ships/RaiderJYDTethys.png";
        $this->shipClass = "JYD Tethys (Omega)";
//		        $this->occurence = "unique";
        $this->canvasSize = 100;
        $this->fighters = array("light"=>6);
	    
		$this->notes = 'Used only by the Junkyard Dogs';
		$this->notes .= '<br>Only two exist';
	    $this->isd = 2260;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
		$this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 17, 0, -1));
        $this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 4, 7));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(4, 2, 2));
		$this->addPrimarySystem(5, new Thruster(3, 15, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 15, 0, 4, 4));
		$this->addPrimarySystem(7, new FighterRail(4, 3, 3, 0, 'light'));
		$this->addPrimarySystem(8, new FighterRail(4, 3, 3, 0, 'light'));        
		
        $this->addFrontSystem(9, new Thruster(3, 9, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(3, 9, 0, 3, 1));
        $this->addFrontSystem(11, new MediumPulse(3, 6, 3, 270, 90));
        $this->addFrontSystem(12, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addFrontSystem(13, new LightParticleCannon(3, 6, 5, 270, 90));
        $this->addFrontSystem(14, new StdParticleBeam(2, 4, 1, 0, 180));
        $this->addFrontSystem(15, new MediumPulse(3, 6, 3, 270, 90));
		
        $this->addAftSystem(16, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(4, 10, 0, 4, 2));
        $this->addAftSystem(18, new StdParticleBeam(2, 4, 1, 180, 360));
        $this->addAftSystem(19, new MediumPulse(3, 6, 3, 90, 270));
        $this->addAftSystem(20, new StdParticleBeam(2, 4, 1, 0, 180));
	
        $this->addPrimarySystem(22, new Structure( 4, 44));
        
		$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
                        14 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        6 => "Thruster",
                        8 => "Medium Pulse Cannon",
                        10 => "Light Particle Cannon",
                        12 => "Standard Particle Beam",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        8 => "Thruster",
                        10 => "Standard Particle Beam",
                        12 => "Medium Pulse Cannon",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );

    }

}



?>
