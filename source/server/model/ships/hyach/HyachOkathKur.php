<?php declare(strict_types=1);
class HyachOkathKur extends MediumShip{
	public ?ShipSystem $HyachSpecialists = null;    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 625;
		$this->faction = "Hyach Gerontocracy";
		$this->phpclass = "HyachOkathKur";
		$this->imagePath = "img/ships/HyachOkathKat.png";
		$this->shipClass = "Okath Kur Escort Frigate";
			$this->variantOf = 'Okath Kat Fast Frigate';
			$this->occurence = "uncommon";
		$this->canvasSize = 100;
        $this->gravitic = true;
        $this->agile = true;
        $this->isd = 2218;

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
		$this->addFrontSystem(11, new Maser(3, 6, 3, 240, 60));
		$this->addFrontSystem(12, new Maser(3, 6, 3, 270, 90));
		$this->addFrontSystem(13, new MediumLaser(3, 6, 5, 300, 60));
		$this->addFrontSystem(14, new Maser(3, 6, 3, 270, 90));
		$this->addFrontSystem(15, new Maser(3, 6, 3, 300, 120));
		$this->addFrontSystem(16, new Interdictor(2, 6, 1, 0, 180));

		$this->addAftSystem(17, new GraviticThruster(4, 26, 0, 10, 2));
		$this->addAftSystem(18, new Interdictor(2, 6, 1, 180, 360));
		$this->addAftSystem(19, new Maser(2, 6, 5, 120, 300));
		$this->addAftSystem(20, new Maser(2, 6, 5, 60, 240));
		$this->addAftSystem(21, new Interdictor(2, 6, 1, 0, 180));
	
        $this->addPrimarySystem(23, new Structure( 4, 72));
		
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
                        4 => "Thruster",
                        5 => "Medium Laser",
						9 => "Maser",
                        11 => "Interdictor",
                        17 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        7 => "Maser",
						9 => "Interdictor",
                        17 => "Structure",
                        20 => "Primary",
                ),
        );
    }
}



?>
