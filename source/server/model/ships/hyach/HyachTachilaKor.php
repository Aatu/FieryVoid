<?php declare(strict_types=1);
class HyachTachilaKor extends BaseShip{
	public ?ShipSystem $HyachSpecialists = null;    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1025;
	$this->faction = "Hyach Gerontocracy";
        $this->phpclass = "HyachTachilaKor";
        $this->imagePath = "img/ships/HyachTachilaKor.png";
        $this->shipClass = "Tachila Kor Scout Carrier";
        $this->shipSizeClass = 3;
        $this->limited = 33;

        $this->fighters = array("normal"=>24);

        $this->isd = 2215;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;
      

        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 19, 0, 0));
		$sensors = new ElintScanner(5, 34, 7, 13);
			$sensors->markHyachELINT();
			$this->addPrimarySystem(2, $sensors); 
 //       $this->addPrimarySystem(new Scanner(5, 28, 6, 11));
        $this->addPrimarySystem(3, new Engine(5, 22, 0, 9, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 21, 4, 20));
		$this->addPrimarySystem(5, new HyachComputer(5, 10, 0, 2));//$armour, $maxhealth, $powerReq, $output			
		$HyachSpecialists = $this->createHyachSpecialists(2); //$specTotal
			$this->addPrimarySystem(6,  $HyachSpecialists );	

        $this->addFrontSystem(7, new GraviticThruster(4, 11, 0, 3, 1));
        $this->addFrontSystem(8, new GraviticThruster(4, 11, 0, 3, 1));
		$this->addFrontSystem(9, new BlastLaser(3, 10, 5, 300, 60));
		$hangar = new Hangar(4, 26, 12);
		$hangar->directions = array(1, 5); //port + starboard launch bays — player picks when launching
		$this->addFrontSystem(10, $hangar);		
		$this->addFrontSystem(11, new Maser(2, 6, 3, 270, 90));
		$this->addFrontSystem(12, new Maser(2, 6, 3, 270, 90));
		$this->addFrontSystem(13, new Interdictor(2, 4, 1, 270, 90));

        $this->addAftSystem(14, new Maser(2, 6, 3, 90, 270));
        $this->addAftSystem(15, new GraviticThruster(4, 32, 0, 9, 2));
        $this->addAftSystem(16, new Maser(2, 6, 3, 90, 270));

        $this->addLeftSystem(17, new GraviticThruster(4, 18, 0, 4, 3));
		$this->addLeftSystem(18, new Interdictor(2, 4, 1, 180, 360));
        $this->addLeftSystem(19, new Maser(2, 6, 3, 240, 60));

        $this->addRightSystem(20, new GraviticThruster(4, 18, 0, 4, 4));
		$this->addRightSystem(21, new Interdictor(2, 4, 1, 0, 180));
        $this->addRightSystem(22, new Maser(2, 6, 3, 300, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 48));
        $this->addAftSystem(24, new Structure( 4, 44));
        $this->addPrimarySystem(26, new Structure( 5, 60 ));
        $this->addLeftSystem(27, new Structure( 4, 60));
        $this->addRightSystem(28, new Structure( 4, 60 ));
        
        $this->hitChart = array(
        		0=> array(
        				9 => "Structure",
        				11 => "Jump Engine",
        				14 => "ELINT Scanner",
						15 => "Computer",
        				17 => "Engine",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				6 => "Blast Laser",
        				8 => "Maser",
						10 => "Hangar",
						11 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Maser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				5 => "Thruster",
        				7 => "Maser",
						9 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				5 => "Thruster",
        				7 => "Maser",
						9 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

?>