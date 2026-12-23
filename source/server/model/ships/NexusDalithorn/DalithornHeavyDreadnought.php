<?php declare(strict_types=1);
class DalithornHeavyDreadnought extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 480;
	$this->faction = "Nexus Dalithorn Commonwealth";
        $this->phpclass = "DalithornHeavyDreadnought";
        $this->imagePath = "img/ships/Nexus/Dalithorn_Dreadnought2.png";
        $this->shipClass = "Dalithor Heavy Dreadnought";
// NOTE: As an updated version of the Dreadnought, the Dalithorn have
// perfected their construction techniques. As such, the hull no longer has
// the limited 33% availability restriction.
		$this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;

        $this->fighters = array("superheavy"=>2);

		$this->isd = 2098;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 19, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 16, 5, 6));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 8, 3));
		$this->addPrimarySystem(4, new Hangar(1, 2, 2));
		$this->addPrimarySystem(5, new Magazine(4, 16));
		
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(8, new NexusMinigun(2, 4, 1, 240, 60));
		$this->addFrontSystem(9, new NexusMinigun(2, 4, 1, 300, 120));
		$this->addFrontSystem(10, new NexusAutocannon(3, 4, 1, 240, 60));
		$this->addFrontSystem(11, new NexusAutocannon(3, 4, 1, 300, 120));
		$this->addFrontSystem(12, new NexusCoilgun(2, 10, 4, 330, 30));
		$this->addFrontSystem(13, new NexusCoilgun(2, 10, 4, 330, 30));

        $this->addAftSystem(14, new Thruster(3, 10, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 14, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(3, 10, 0, 2, 2));
		$this->addAftSystem(17, new NexusAutocannon(3, 4, 1, 120, 300));
		$this->addAftSystem(18, new NexusAutocannon(3, 4, 1, 60, 240));
		$this->addAftSystem(19, new NexusMinigun(2, 4, 1, 120, 300));
		$this->addAftSystem(20, new NexusMinigun(2, 4, 1, 60, 240));
        $this->addAftSystem(21, new Catapult(1, 6));
        $this->addAftSystem(22, new Catapult(1, 6));

        $this->addLeftSystem(23, new NexusMediumChemicalLaser(3, 7, 2, 300, 360));
        $this->addLeftSystem(24, new NexusGasGun(2, 7, 2, 180, 360));
		$this->addLeftSystem(25, new NexusProtector(2, 4, 1, 180, 360));
        $this->addLeftSystem(26, new Thruster(3, 14, 0, 4, 3));

        $this->addRightSystem(27, new NexusMediumChemicalLaser(3, 7, 2, 0, 60));
        $this->addRightSystem(28, new NexusGasGun(2, 7, 2, 0, 180));
		$this->addRightSystem(29, new NexusProtector(2, 4, 1, 0, 180));
        $this->addRightSystem(30, new Thruster(3, 14, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure(4, 38));
        $this->addAftSystem(32, new Structure(4, 32));
        $this->addLeftSystem(33, new Structure(4, 35));
        $this->addRightSystem(34, new Structure(4, 35));
        $this->addPrimarySystem(36, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Magazine",
					13 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Minigun",
					9 => "Coilgun",
					11 => "Autocannon",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Catapult",
					9 => "Autocannon",
					11 => "Minigun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Medium Chemical Laser",
					8 => "Gas Gun",
					10 => "Protector",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Medium Chemical Laser",
					8 => "Gas Gun",
					10 => "Protector",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
