<?php declare(strict_types=1);
class VelraxThristenCorvetteRefit extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 265;
        $this->faction = "Nexus Velrax Republic (early)";
        $this->phpclass = "VelraxThristenCorvetteRefit";
        $this->imagePath = "img/ships/Nexus/velraxThristen.png";
        $this->shipClass = "Thristen Corvette (2059)";
			$this->variantOf = "Thristen Corvette";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 2059;

	    $this->notes = 'Atmospheric Capable.';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 10;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(4, 8, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 11, 4, 5));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 8, 3));
        $this->addPrimarySystem(4, new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 4));        
        
		$this->addFrontSystem(6, new NexusLaserSpear(2, 5, 3, 300, 60));
		$this->addFrontSystem(7, new NexusTwinIonGun(1, 4, 4, 180, 60));
		$this->addFrontSystem(8, new NexusTwinIonGun(1, 4, 4, 300, 180));
		$this->addFrontSystem(9, new LightPlasma(2, 4, 2, 240, 60));
		$this->addFrontSystem(10, new LightPlasma(2, 4, 2, 300, 120));
        $this->addFrontSystem(11, new Thruster(2, 12, 0, 4, 1));
	    
        $this->addAftSystem(12, new Thruster(2, 9, 0, 4, 2));    
        $this->addAftSystem(13, new Thruster(2, 9, 0, 4, 2));    
        $this->addAftSystem(14, new Hangar(1, 2, 2));
		$this->addAftSystem(15, new NexusIonGun(1, 2, 2, 120, 360));
		$this->addAftSystem(16, new NexusIonGun(1, 2, 2, 0, 240));
       
        $this->addPrimarySystem(18, new Structure(3, 40));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			13 => "Scanner",
			16 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			7 => "Light Plasma Cannon",
			9 => "Laser Spear",
			11 => "Twin Ion Gun",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			7 => "Thruster",
			9 => "Hangar",
			11 => "Ion Gun",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
