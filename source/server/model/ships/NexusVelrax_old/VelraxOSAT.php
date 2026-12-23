<?php declare(strict_types=1);
class VelraxOSAT extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 170;
		$this->faction = 'Nexus Velrax Republic (early)';
        $this->phpclass = "VelraxOSAT";
        $this->imagePath = "img/ships/Nexus/velraxOSAT.png";
			$this->canvasSize = 90; //img has 100px per side
        $this->shipClass = "Tesskith OSAT";
//	    $this->variantOf = "Brixadii Weapons Platform";
//		$this->limited = 33;
		$this->unofficial = true;
		$this->isd = 2057;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new NexusRangedPlasmaWave(3, 7, 4, 270, 90));
        $this->addPrimarySystem(2, new NexusTwinIonGun(2, 4, 4, 180, 360));
        $this->addPrimarySystem(3, new NexusHeavyLaserSpear(3, 6, 4, 300, 60));
        $this->addPrimarySystem(4, new NexusTwinIonGun(2, 4, 4, 0, 180));
        $this->addPrimarySystem(5, new NexusRangedPlasmaWave(3, 7, 4, 270, 90));
        $this->addPrimarySystem(6, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(7, new Scanner(3, 10, 4, 5));
        $this->addPrimarySystem(8, new Thruster(3, 8, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(10, new Structure(3, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				10 => "Heavy Laser Spear",
				12 => "Ranged Plasma Wave",
				14 => "Twin Ion Gun",
				16 => "Thruster",
				18 => "Scanner",
				20 => "Reactor",
			)
        );
    }
}

?>
