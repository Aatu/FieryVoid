<?php declare(strict_types=1);
class BrixadiiSentinelPlatformEarly extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 100;
		$this->faction = 'Nexus Brixadii Clans (early)';
        $this->phpclass = "BrixadiiSentinelPlatformEarly";
        $this->imagePath = "img/ships/Nexus/brixadii_osat_dual_mount.png";
        $this->shipClass = "Kranixtin Sentinel Platform (early)";
			$this->variantOf = "Kranixtin Sentinel Platform";
			$this->occurence = "common";
		$this->canvasSize = 90;
		$this->unofficial = true;
		$this->isd = 1960;
        
        $this->forwardDefense = 8;
        $this->sideDefense = 8;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addFrontSystem(1, new HvyParticleProjector(3, 8, 4, 300, 60));
        $this->addFrontSystem(2, new HvyParticleProjector(3, 8, 4, 300, 60));
        $this->addFrontSystem(3, new LightParticleBeamShip(1, 2, 1, 0, 360));
        $this->addPrimarySystem(4, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(5, new Scanner(4, 6, 3, 5));   
        $this->addAftSystem(6, new Thruster(3, 6, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(8, new Structure(4, 20));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				11 => "2:Thruster",
				14 => "1:Heavy Particle Projector",
				16 => "1:Light Particle Beam",
				18 => "Scanner",
				20 => "Reactor",
			)
        );
    }
}

?>
