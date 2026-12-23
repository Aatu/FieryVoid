<?php declare(strict_types=1);
class DalithornHLaserMissileOSAT extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 200;
		$this->faction = 'Nexus Dalithorn Commonwealth';
        $this->phpclass = "DalithornHLaserMissileOSAT";
        $this->imagePath = "img/ships/Nexus/Dalithorn_LaserMissileOSAT2.png";
			$this->canvasSize = 90; //img has 100px per side
        $this->shipClass = "Jestorin Heavy Laser Missile OSAT";
		$this->unofficial = true;
		$this->isd = 2109;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addFrontSystem(1, new NexusHeavyLaserMissile(2, 6, 3, 300, 60));
        $this->addFrontSystem(2, new NexusAutocannon(2, 4, 1, 180, 60));
        $this->addFrontSystem(3, new NexusProtector(2, 4, 1, 0, 360));
        $this->addFrontSystem(4, new NexusAutocannon(2, 4, 1, 300, 180));
        $this->addFrontSystem(5, new NexusHeavyLaserMissile(2, 6, 3, 300, 60));
        $this->addPrimarySystem(6, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(7, new Scanner(4, 10, 3, 5));
		$this->addPrimarySystem(8, new Magazine(4, 12));
        $this->addAftSystem(9, new Thruster(3, 8, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(11, new Structure(4, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				8 => "0:Magazine",
				10 => "2:Thruster",
				12 => "1:Heavy Laser Missile",
				14 => "1:Protector",
				16 => "1:Autocannon",
				18 => "0:Scanner",
				20 => "0:Reactor",
			)
        );
    }
}

?>
