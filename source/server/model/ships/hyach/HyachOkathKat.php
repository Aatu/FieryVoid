<?php declare(strict_types=1);
class HyachOkathKat extends MediumShip{
	public ?ShipSystem $HyachSpecialists = null;    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Hyach Gerontocracy";
		$this->phpclass = "HyachOkathKat";
		$this->imagePath = "img/ships/HyachOkathKat.png";
		$this->shipClass = "Okath Kat Fast Frigate";
		$this->canvasSize = 100;
        $this->gravitic = true;
        $this->agile = true;
        $this->isd = 2215;

		$this->forwardDefense = 13;
		$this->sideDefense = 14;

		$this->turncost = 0.5;
		$this->turndelaycost = 0.5;
		$this->accelcost = 2;
		$this->rollcost = 2;
		$this->pivotcost = 2;
		$this->iniativebonus = 60;
		

		$this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 11, 0, 0));
		$sensors = new Scanner(4, 22, 5, 9);
			$sensors->markHyach();
			$this->addPrimarySystem(2, $sensors); 
		$this->addPrimarySystem(3, new Engine(4, 20, 0, 10, 2));
		$this->addPrimarySystem(4, new Hangar(4, 1, 1));
		$this->addPrimarySystem(5, new GraviticThruster(4, 16, 0, 5, 3));
		$this->addPrimarySystem(6, new GraviticThruster(4, 16, 0, 5, 4));
		$this->addPrimarySystem(7, new HyachComputer(4, 8, 0, 2));//$armour, $maxhealth, $powerReq, $output		
		$HyachSpecialists = $this->createHyachSpecialists(1); //$specTotal
			$this->addPrimarySystem(8,  $HyachSpecialists );	

		$this->addFrontSystem(9, new GraviticThruster(4, 15, 0, 6, 1));
		$this->addFrontSystem(10, new Interdictor(2, 6, 1, 180, 360));
		$this->addFrontSystem(11, new MediumLaser(3, 6, 5, 240, 360));
		$this->addFrontSystem(12, new MediumLaser(3, 6, 5, 300, 60));
		$this->addFrontSystem(13, new MediumLaser(3, 6, 5, 0, 120));
		$this->addFrontSystem(14, new Interdictor(2, 6, 1, 0, 180));

		$this->addAftSystem(15, new GraviticThruster(4, 26, 0, 10, 2));
		$this->addAftSystem(16, new MediumLaser(2, 6, 5, 180, 300));
		$this->addAftSystem(17, new MediumLaser(2, 6, 5, 60, 180));
	
        $this->addPrimarySystem(19, new Structure( 4, 72));
		
				$this->hitChart = array(
                0=> array(
                        8 => "Thruster",
                        11 => "Scanner",
						12 => "Hangar",
						14 => "Computer",
                        17 => "Engine",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        5 => "Thruster",
                        8 => "Medium Laser",
                        10 => "Interdictor",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        6 => "Thruster",
                        8 => "Medium Laser",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}



?>
