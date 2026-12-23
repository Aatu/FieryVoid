<?php declare(strict_types=1);
class BrixadiiWeaponsPlatform2107 extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 130;
		$this->faction = 'Nexus Brixadii Clans';
        $this->phpclass = "BrixadiiWeaponsPlatform2107";
        $this->imagePath = "img/ships/Nexus/brixadii_osat_single_mount.png";
			$this->canvasSize = 90; //img has 100px per side
        $this->shipClass = "Tor'xii Weapons Platform (2107)";
		$this->unofficial = true;
		$this->isd = 2107;

        
        $this->forwardDefense = 8;
        $this->sideDefense = 8;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addFrontSystem(1, new ParticleHammer(1, 12, 6, 300, 60));
        $this->addFrontSystem(2, new NexusChaffLauncher(1, 2, 1, 0, 360));
        $this->addFrontSystem(3, new ScatterPulsar(2, 4, 2, 0, 360));
        $this->addPrimarySystem(4, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(5, new Scanner(4, 6, 3, 5));   
        $this->addAftSystem(6, new Thruster(3, 6, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(8, new Structure(4, 20));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				9 => "2:Thruster",
				13 => "1:Particle Hammer",
				14 => "1:Chaff Launcher",
				16 => "1:Scatter Pulsar",
				18 => "Scanner",
				20 => "Reactor",
			)
        );
    }
}

?>
