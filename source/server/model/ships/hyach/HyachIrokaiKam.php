<?php declare(strict_types=1);
class HyachIrokaiKam extends BaseShip{
	public ?ShipSystem $HyachSpecialists = null;    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1025;
        $this->faction = "Hyach Gerontocracy";
        $this->phpclass = "HyachIrokaiKam";
        $this->imagePath = "img/ships/HyachIrokaiKam.png";
		$this->canvasSize = 280;    
        $this->shipClass = "Irokai Kam Battlecruiser";
        $this->shipSizeClass = 3;

        $this->isd = 2023;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;
      

        $this->addPrimarySystem(0, new Reactor(5, 28, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 18, 0, 0));
		$sensors = new Scanner(5, 28, 6, 11);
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
		$this->addFrontSystem(11, new MediumLaser(4, 6, 5, 300, 60));
		$this->addFrontSystem(12, new MediumLaser(4, 6, 5, 300, 60));
		$this->addFrontSystem(13, new Maser(2, 6, 3, 300, 60));
		$this->addFrontSystem(14, new Maser(2, 6, 3, 300, 60));

		$this->addAftSystem(15, new Interdictor(2, 4, 1, 90, 270));
        $this->addAftSystem(16, new Maser(2, 6, 3, 90, 270));
        $this->addAftSystem(17, new GraviticThruster(4, 36, 0, 12, 2));
        $this->addAftSystem(18, new Maser(2, 6, 3, 90, 270));
		$this->addAftSystem(19, new Interdictor(2, 4, 1, 90, 270));

        $this->addLeftSystem(20, new GraviticThruster(4, 18, 0, 6, 3));
		$this->addLeftSystem(21, new Interdictor(2, 4, 1, 270, 90));
        $this->addLeftSystem(22, new Maser(2, 6, 3, 240, 360));
		$this->addLeftSystem(23, new MediumLaser(3, 6, 5, 180, 300));
		$this->addLeftSystem(24, new MediumLaser(3, 6, 5, 240, 360));

        $this->addRightSystem(25, new GraviticThruster(4, 18, 0, 6, 4));
		$this->addRightSystem(26, new Interdictor(2, 4, 1, 270, 90));
        $this->addRightSystem(27, new Maser(2, 6, 3, 0, 120));
		$this->addRightSystem(28, new MediumLaser(3, 6, 5, 60, 180));
		$this->addRightSystem(29, new MediumLaser(3, 6, 5, 0, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(30, new Structure( 5, 54));
        $this->addAftSystem(31, new Structure( 4, 48));
        $this->addPrimarySystem(33, new Structure( 5, 64 ));
        $this->addLeftSystem(34, new Structure( 5, 64));
        $this->addRightSystem(35, new Structure( 5, 64 ));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Structure",
     	  				11 => "Jump Engine",
        				13 => "Scanner",
						14 => 'Computer',        				
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",				
        		), 
        		1=> array(
	       				5 => "Thruster",
  	     				7 => "Spinal Laser",
        				9 => "Medium Laser",
						11 => "Maser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Maser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				6 => "Maser",
        				9 => "Medium Laser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Maser",
        				9 => "Medium Laser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

?>