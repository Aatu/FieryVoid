<?php declare(strict_types=1);
class HyachSenchlatKes extends HeavyCombatVessel{
    public ?ShipSystem $HyachSpecialists = null;
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 775;
        $this->faction = "Hyach Gerontocracy";
        $this->phpclass = "HyachSenchlatKes";
        $this->imagePath = "img/ships/HyachSenchlatKam.png";          
        $this->shipClass = "Senchlat Kes Combat Scout";
			$this->variantOf = 'Senchlat Kam Light Cruiser';
			$this->occurence = "uncommon";
        $this->limited = 33;
        $this->gravitic = true;

        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
      
		
        $this->isd = 2219;

        $this->addPrimarySystem(0, new Reactor(4, 21, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 15, 0, 0));
		$sensors = new ElintScanner(4, 30, 7, 12);
			$sensors->markHyachELINT();
			$this->addPrimarySystem(2, $sensors); 
        $this->addPrimarySystem(3, new Engine(4, 20, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new GraviticThruster(4, 18, 0, 5, 3));
        $this->addPrimarySystem(6, new GraviticThruster(4, 18, 0, 5, 4));
		$this->addPrimarySystem(7, new HyachComputer(4, 10, 0, 2));//$armour, $maxhealth, $powerReq, $output        
		$HyachSpecialists = $this->createHyachSpecialists(2); //$specTotal
			$this->addPrimarySystem(8,  $HyachSpecialists );	

        $this->addFrontSystem(9, new GraviticThruster(4, 9, 0, 3, 1));
        $this->addFrontSystem(10, new MediumLaser(3, 6, 5, 240, 60));
        $this->addFrontSystem(11, new BlastLaser(3, 10, 5, 300, 60));
        $this->addFrontSystem(12, new Interdictor(2, 4, 1, 270, 90));
        $this->addFrontSystem(13, new Maser(2, 6, 3, 270, 90));
        $this->addFrontSystem(14, new BlastLaser(3, 10, 5, 300, 60));
        $this->addFrontSystem(15, new MediumLaser(3, 6, 5, 300, 120));
        $this->addFrontSystem(16, new GraviticThruster(4, 9, 0, 3, 1));

        $this->addAftSystem(17, new Maser(2, 6, 3, 120, 300));
        $this->addAftSystem(18, new GraviticThruster(4, 32, 0, 10, 2));
        $this->addAftSystem(19, new Interdictor(2, 4, 1, 90, 270));
        $this->addAftSystem(20, new Maser(2, 6, 3, 60, 240));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 64));
        $this->addAftSystem(22, new Structure( 4, 48));
        $this->addPrimarySystem(24, new Structure( 4, 72));
		
		$this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "Thruster",
					13 => "ELINT Scanner",
					14 => "Hangar",
					15 => "Computer",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					6 => "Blast Laser",
					7 => "Medium Laser",
                    8 => "Maser",
                    9 => "Interdictor",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Maser",
					9 => "Interdictor",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
