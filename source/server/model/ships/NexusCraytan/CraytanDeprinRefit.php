<?php declare(strict_types=1);
class CraytanDeprinRefit extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 700;
		$this->faction = "Nexus Craytan Union";
        $this->phpclass = "CraytanDeprinRefit";
        $this->imagePath = "img/ships/Nexus/craytan_deprin.png";
        $this->shipClass = "Deprin (2132)";
		$this->canvasSize = 160; 
		$this->unofficial = true;
        $this->isd = 2132;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 12;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 16, 3, 6));   
		$this->addPrimarySystem(3, new Magazine(4, 18));
		$this->addAftSystem(4, new NexusACIDS(2, 6, 2, 180, 360));
		$this->addAftSystem(5, new NexusACIDS(2, 6, 2, 180, 360));
		$this->addFrontSystem(6, new NexusMedEnhPlasma(3, 6, 4, 300, 60));
		$this->addFrontSystem(7, new NexusAssaultCannonBattery(4, 16, 10, 0, 360));
		$this->addFrontSystem(8, new NexusAssaultCannonBattery(4, 16, 10, 0, 360));
		$this->addFrontSystem(9, new NexusMedEnhPlasma(3, 6, 4, 300, 60));
		$this->addAftSystem(10, new NexusACIDS(2, 6, 2, 0, 180));
		$this->addAftSystem(11, new NexusACIDS(2, 6, 2, 0, 180));
        $this->addAftSystem(12, new Thruster(4, 20, 0, 0, 2));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(14, new Structure(4, 80));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
				6 => "Structure",
				8 => "2:Thruster",
				10 => "1:Medium Enhanced Plasma",
				13 => "1:Assault Cannon Battery",
				15 => "2:Advanced Close-In Defense System",
				17 => "0:Scanner",
				19 => "0:Reactor",
				20 => "0:Magazine",
			)
        );
    }
}

?>
