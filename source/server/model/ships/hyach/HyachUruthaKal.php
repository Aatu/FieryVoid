<?php declare(strict_types=1);
class HyachUruthaKal extends BaseShip{
	public ?ShipSystem $HyachSpecialists = null;    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1300;
	$this->faction = "Hyach Gerontocracy";
        $this->phpclass = "HyachUruthaKal";
        $this->imagePath = "img/ships/HyachUruthaKal.png";
        $this->shipClass = "Urutha Kal Dreadnought";
        $this->shipSizeClass = 3;
        $this->limited = 33;

        $this->fighters = array("normal"=>12);
		$this->canvasSize = 280;
        $this->isd = 2207;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1.5;
        $this->turndelaycost = 1.5;
        $this->accelcost = 5;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 0;
        
        $this->gravitic = true;
             

        $this->addPrimarySystem(0, new Reactor(5, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 25, 0, 0));
		$sensors = new Scanner(5, 30, 6, 12);
			$sensors->markHyach();
			$this->addPrimarySystem(2, $sensors); 

        $this->addPrimarySystem(3, new Engine(5, 28, 0, 13, 3));
		$this->addPrimarySystem(4, new Hangar(4, 14));
		$this->addPrimarySystem(5, new JumpEngine(5, 25, 4, 20));
		$this->addPrimarySystem(6, new HyachComputer(5, 20, 0, 4));//$armour, $maxhealth, $powerReq, $output
		$HyachSpecialists = $this->createHyachSpecialists(3); //$specTotal
			$this->addPrimarySystem(7,  $HyachSpecialists );						

        $this->addFrontSystem(8, new GraviticThruster(5, 15, 0, 5, 1));
        $this->addFrontSystem(9, new GraviticThruster(5, 15, 0, 5, 1));
		$this->addFrontSystem(10, new Interdictor(2, 4, 1, 270, 90));
		$this->addFrontSystem(11, new BlastLaser(3, 10, 5, 300, 60));
		$this->addFrontSystem(12, new SpinalLaser(6, 12, 12, 330, 30));
		$this->addFrontSystem(13, new BlastLaser(3, 10, 5, 300, 60));
		$this->addFrontSystem(14, new Interdictor(2, 4, 1, 270, 90));

		$this->addAftSystem(15, new Maser(2, 6, 3, 90, 270));
		$this->addAftSystem(16, new MediumLaser(3, 6, 5, 180, 300));
        $this->addAftSystem(17, new GraviticThruster(4, 40, 0, 13, 2));
		$this->addAftSystem(18, new MediumLaser(3, 6, 5, 60, 180));
		$this->addAftSystem(19, new Maser(2, 6, 3, 90, 270));

        $this->addLeftSystem(20, new GraviticThruster(4, 20, 0, 6, 3));
		$this->addLeftSystem(21, new Interdictor(2, 4, 1, 180, 360));
		$this->addLeftSystem(22, new MediumLaser(3, 6, 5, 300, 60));
		$this->addLeftSystem(23, new MediumLaser(3, 6, 5, 240, 360));
		$this->addLeftSystem(24, new Maser(3, 6, 3, 240, 360));
		$this->addLeftSystem(25, new Maser(2, 6, 3, 240, 360));

        $this->addRightSystem(26, new GraviticThruster(4, 20, 0, 6, 4));
		$this->addRightSystem(27, new Interdictor(2, 4, 1, 0, 180));
		$this->addRightSystem(28, new MediumLaser(3, 6, 5, 300, 60));
		$this->addRightSystem(29, new MediumLaser(3, 6, 5, 0, 120));
		$this->addRightSystem(30, new Maser(3, 6, 3, 0, 120));
		$this->addRightSystem(31, new Maser(2, 6, 3, 0, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(32, new Structure( 6, 66));
        $this->addAftSystem(33, new Structure( 4, 60));
        $this->addPrimarySystem(35, new Structure( 5, 80));
        $this->addLeftSystem(36, new Structure( 5, 80));
        $this->addRightSystem(37, new Structure( 5, 80 ));
        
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
        				4 => "Thruster",
        				6 => "Spinal Laser",
        				8 => "Blast Laser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Maser",
						10 => "Medium Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
						7 => "Maser",
        				9 => "Medium Laser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
						7 => "Maser",
        				9 => "Medium Laser",
						10 => "Interdictor",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

?>