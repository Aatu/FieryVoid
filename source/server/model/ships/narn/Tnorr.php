<?php declare(strict_types=1);
class Tnorr extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 425;
		$this->faction = "Narn Regime";
        $this->phpclass = "Tnorr";
        $this->imagePath = "img/ships/trakk.png";
        $this->shipClass = "T'Norr Frigate";
        $this->forwardDefense = 10;
        $this->sideDefense = 16;
        $this->occurence = "uncommon";
	    $this->isd = 2255;
	    $this->variantOf = "T'Rakk Frigate";
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 1;
        $this->iniativebonus = 30;

        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 8, 0, 6, 3));
		$this->addPrimarySystem(4, new Hangar(3, 1, 1));
		$this->addPrimarySystem(5, new Thruster(4, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(4, 10, 0, 4, 4));
        
        $this->addFrontSystem(7, new HeavyPulse(4, 6, 4, 300, 60));
        $this->addFrontSystem(8, new HeavyPulse(4, 6, 4, 300, 60));
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(10, new LightPulse(2, 4, 2, 240, 120));

		$this->addAftSystem(11, new LightPulse(2, 4, 2, 60, 300));
        $this->addAftSystem(12, new Thruster(4, 9, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(4, 9, 0, 3, 2));

        $this->addFrontSystem(14, new Structure(4, 36));
        $this->addAftSystem(15, new Structure(4, 40));
        $this->addPrimarySystem(17, new Structure(4, 36));
		
		
		$this->hitChart = array(
			0=> array(
				7 => "Structure",
				12 => "Thruster",
				14 => "Scanner",
				16 => "Engine",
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
