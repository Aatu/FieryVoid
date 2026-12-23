<?php declare(strict_types=1);
class MakarCorrenRefit extends OSAT{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 140;
	$this->faction = "Nexus Makar Federation (early)";
        $this->phpclass = "MakarCorrenRefit";
        $this->imagePath = "img/ships/Nexus/makar_corren2.png";
        $this->canvasSize = 60;
        $this->shipClass = 'Corren OSAT (2031)';
			$this->variantOf = "Corren OSAT";
			$this->occurence = "common";
        
        $this->isd = 2031;
        $this->unofficial = true;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 9;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));        
        $this->addPrimarySystem(1, new Reactor(3, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 7, 2, 4)); 

        $this->addFrontSystem(3, new EWRangedDualHeavyRocketLauncher(3, 8, 4, 300, 60)); 
        $this->addFrontSystem(4, new EWRangedDualHeavyRocketLauncher(3, 8, 4, 300, 60)); 
        $this->addFrontSystem(5, new NexusDefenseGun(1, 4, 1, 0, 360));

        $this->addAftSystem(6, new Thruster(3, 8, 0, 0, 2)); 
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(8, new Structure(3, 25));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
        
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					14 => "1:Ranged Dual Heavy Rocket Launcher",
					16 => "1:Defense Gun",
					18 => "0:Scanner",
					20 => "0:Reactor",
			)
		);
    
    
        
    }
}
?>
