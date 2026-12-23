<?php declare(strict_types=1);
class HyachIrokaiKal extends BaseShip{
	public ?ShipSystem $HyachSpecialists = null;    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1325;
	$this->faction = "Hyach Gerontocracy";
        $this->phpclass = "HyachIrokaiKal";
        $this->imagePath = "img/ships/HyachIrokaiKam.png";
		$this->canvasSize = 280;    
        $this->shipClass = "Irokai Kal Command Gunship";
			$this->variantOf = 'Irokai Kam Battlecruiser';
			$this->occurence = "rare";
        $this->shipSizeClass = 3;

		$this->notes = "Provides +5 initiative to friendly Hyach units.";

        $this->isd = 2165;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 5;
        
        $this->gravitic = true;
       

        $this->addPrimarySystem(0, new Reactor(5, 28, 0, 0));
        //$this->addPrimarySystem(new CnC(5, 26, 0, 1));
$this->addPrimarySystem(1, new FlagBridge(5, 26, 0, 1, 'Hyach Command Bonus', 60,  true, true, true, false));				
		$sensors = new Scanner(5, 30, 8, 12);
			$sensors->markHyach();
			$this->addPrimarySystem(2, $sensors); 

        $this->addPrimarySystem(3, new Engine(5, 26, 0, 12, 3));
		$this->addPrimarySystem(4, new Hangar(4, 2, 1));
		$this->addPrimarySystem(5, new JumpEngine(5, 21, 4, 20));
		$this->addPrimarySystem(6, new HyachComputer(5, 15, 0, 3));//$armour, $maxhealth, $powerReq, $output		
		$HyachSpecialists = $this->createHyachSpecialists(2); //$specTotal
			$this->addPrimarySystem(7,  $HyachSpecialists );	

        $this->addFrontSystem(8, new GraviticThruster(4, 11, 0, 3, 1));
        $this->addFrontSystem(9, new GraviticThruster(4, 11, 0, 3, 1));
		$this->addFrontSystem(10, new SpinalLaser(5, 12, 12, 330, 30));
		$this->addFrontSystem(11, new HeavyLaser(5, 8, 6, 300, 60));
		$this->addFrontSystem(12, new HeavyLaser(5, 8, 6, 300, 60));

		$this->addAftSystem(13, new HeavyLaser(5, 8, 6, 120, 240));
        $this->addAftSystem(14, new GraviticThruster(4, 36, 0, 12, 2));
		$this->addAftSystem(15, new HeavyLaser(5, 8, 6, 120, 240));

        $this->addLeftSystem(16, new GraviticThruster(4, 18, 0, 6, 3));
		$this->addLeftSystem(17, new Interdictor(2, 4, 1, 180, 360));
		$this->addLeftSystem(18, new HeavyLaser(5, 8, 6, 180, 300));
		$this->addLeftSystem(19, new HeavyLaser(5, 8, 6, 240, 360));

        $this->addRightSystem(20, new GraviticThruster(4, 18, 0, 6, 4));
		$this->addRightSystem(21, new Interdictor(2, 4, 1, 0, 180));
		$this->addRightSystem(22, new HeavyLaser(5, 8, 6, 0, 120));
		$this->addRightSystem(23, new HeavyLaser(5, 8, 6, 60, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 5, 54));
        $this->addAftSystem(25, new Structure( 4, 48));
        $this->addPrimarySystem(27, new Structure( 5, 64 ));
        $this->addLeftSystem(28, new Structure( 5, 64));
        $this->addRightSystem(29, new Structure( 5, 64 ));
        
        $this->hitChart = array(
        		0=> array(
        				9 => "Structure",
        				11 => "Jump Engine",
        				13 => "Scanner",
						14 => "Computer",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				6 => "Thruster",
        				8 => "Spinal Laser",
        				11 => "Heavy Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Heavy Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
        				8 => "Heavy Laser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				8 => "Heavy Laser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

?>