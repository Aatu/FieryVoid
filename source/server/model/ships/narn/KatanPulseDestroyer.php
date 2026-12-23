<?php declare(strict_types=1);

class KatanPulseDestroyer extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 600;
        $this->faction = "Narn Regime";
        $this->phpclass = "KatanPulseDestroyer";
        $this->imagePath = "img/ships/katoc.png";
        $this->shipClass = "Ka'Tan Pulse Destroyer";
        $this->occurence = "uncommon";
	    $this->variantOf = "Ka'Toc Battle Destroyer";
	    $this->isd = 2258;
        $this->fighters = array("normal"=>6);        
        
        $this->forwardDefense = 12;
        $this->sideDefense = 15;
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 30;
        
        $this->addPrimarySystem(0, new Reactor(5, 16, 0, 4));
        $this->addPrimarySystem(1, new CnC(5, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(5, 8));
        $this->addPrimarySystem(5, new Thruster(4, 15, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(4, 15, 0, 4, 4));
                
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new LightPulse(2, 4, 2, 270, 90));
        $this->addFrontSystem(10, new LightPulse(2, 4, 2, 270, 90));
        $this->addFrontSystem(11, new HeavyPulse(4, 6, 4, 240, 0));
        $this->addFrontSystem(12, new HeavyPulse(4, 6, 4, 300, 60));
        $this->addFrontSystem(13, new HeavyPulse(4, 6, 4, 0, 120));
        
        $this->addAftSystem(14, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(15, new Thruster(3, 12, 0, 5, 2));
        $this->addAftSystem(16, new LightPulse(2, 4, 2, 90, 270));
        $this->addAftSystem(17, new LightPulse(2, 4, 2, 90, 270));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(18, new Structure( 5, 56));
        $this->addAftSystem(19, new Structure( 4, 54));
        $this->addPrimarySystem(21, new Structure( 5, 50));
			
			
		$this->hitChart = array(
			0=> array(
				8 => "Structure",
				11 => "Thruster",
				13 => "Scanner",
				15 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
				),
			1=> array(
				4 => "Thruster",
				8 => "Heavy Pulse Cannon",
				10 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
				),
			2=> array(
				6 => "Thruster",
				8 => "Light Pulse Cannon",
				18 => "Structure",
				20 => "Primary",
			),
		); 
    }
	
}

?>
