<?php declare(strict_types=1);
class PolarenNorevetRefit extends MediumShipLeftRight{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Nexus Polaren Confederacy (early)";
        $this->phpclass = "PolarenNorevetRefit";
        $this->imagePath = "img/ships/Nexus/polarenNorevet.png";
        $this->shipClass = "Norevet Heavy Frigate (refit)";
			$this->variantOf = "Norevet Heavy Frigate";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 110;
	    $this->isd = 2118;

	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;

		$this->agile = true;        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 9, 3, 6));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 9, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
        $this->addAftSystem(5, new Thruster(2, 8, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(2, 13, 0, 9, 2));        
		$this->addFrontSystem(7, new NexusSandCaster(1, 4, 2, 0, 360));
        
		$this->addLeftSystem(8, new NexusHeavyMaser(2, 7, 4, 240, 360));
		$this->addLeftSystem(9, new Maser(2, 6, 3, 240, 60));
		$this->addLeftSystem(10, new Maser(2, 6, 3, 120, 300));
        $this->addLeftSystem(11, new Thruster(2, 10, 0, 5, 3));
		$this->addLeftSystem(12, new LtBlastCannon(2, 4, 1, 180, 60));
	    
		$this->addRightSystem(13, new NexusHeavyMaser(2, 7, 4, 0, 120));
		$this->addRightSystem(14, new Maser(2, 6, 3, 300, 120));
		$this->addRightSystem(15, new Maser(2, 6, 3, 60, 240));
        $this->addRightSystem(16, new Thruster(2, 10, 0, 5, 4));
		$this->addRightSystem(17, new LtBlastCannon(2, 4, 1, 300, 180));
        
        $this->addPrimarySystem(19, new Structure(4, 33));

		//d20 hit chart
		$this->hitChart = array(
		
			0=> array(
				9 => "Structure",
				11 => "2:Thruster",
				12 => "1:Sand Caster",
				14 => "Scanner",
				16 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),

			3=> array(
				4 => "Thruster",
				6 => "Heavy Maser",
				8  => "Maser",
				10 => "Light Blast Cannon",
				17 => "Structure",
				20 => "Primary",
			),

			4=> array(
				4 => "Thruster",
				6 => "Heavy Maser",
				8  => "Maser",
				10 => "Light Blast Cannon",
				17 => "Structure",
				20 => "Primary",
			),

		);
        
    }

}
?>
