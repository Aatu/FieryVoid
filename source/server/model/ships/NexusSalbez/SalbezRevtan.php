<?php declare(strict_types=1);
class SalbezRevTan extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 200;
		$this->faction = 'Nexus Sal-bez Coalition';
        $this->phpclass = "SalbezRevTan";
        $this->imagePath = "img/ships/Nexus/salbez_revtan3.png";
			$this->canvasSize = 65; //img has 100px per side
        $this->shipClass = "Rev'tan OSAT";
//			$this->variantOf = "Rev'tan OSAT";
//			$this->occurence = "common";
		$this->unofficial = true;
		$this->isd = 2114;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MediumLaser(3, 6, 5, 300, 60));
        $this->addPrimarySystem(2, new NexusRangedSwarmTorpedo(3, 5, 2, 270, 90));
        $this->addPrimarySystem(3, new NexusImprovedParticleBeam(2, 3, 1, 0, 360));
        $this->addPrimarySystem(4, new NexusImprovedParticleBeam(2, 3, 1, 0, 360));
        $this->addPrimarySystem(5, new NexusRangedSwarmTorpedo(3, 5, 2, 270, 90));
        $this->addPrimarySystem(6, new MediumLaser(3, 6, 5, 300, 60));
        $this->addPrimarySystem(7, new Reactor(4, 14, 0, 0));
        $this->addPrimarySystem(8, new Scanner(4, 7, 3, 5));
        $this->addPrimarySystem(9, new Thruster(3, 6, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(11, new Structure(4, 36));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				10 => "Thruster",
				12 => "Ranged Swarm Torpedo",
				14 => "Medium Laser",
				16 => "Improved Particle Beam",
				18 => "Scanner",
				20 => "Reactor",
			)
        );
    }
}

?>
