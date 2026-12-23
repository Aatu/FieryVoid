<?php declare(strict_types=1);
class HyachSenchlatKirNew extends HeavyCombatVessel{
    public ?ShipSystem $HyachSpecialists = null;
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 800;
        $this->faction = "Hyach Gerontocracy";
        $this->phpclass = "HyachSenchlatKirNew";
        $this->imagePath = "img/ships/HyachSenchlatKam.png";           
        $this->shipClass = "Senchlat Kir Ballistic Cruiser";
			$this->variantOf = 'Senchlat Kam Light Cruiser';
			$this->occurence = "rare";
        $this->gravitic = true;

        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 30;
		
        $this->isd = 2258;
       

        $this->addPrimarySystem(0, new Reactor(4, 21, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 15, 0, 0));
		$sensors = new Scanner(4, 26, 6, 10);
			$sensors->markHyach();
			$this->addPrimarySystem(2, $sensors); 
        $this->addPrimarySystem(3, new Engine(4, 20, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new GraviticThruster(4, 18, 0, 5, 3));
        $this->addPrimarySystem(6, new GraviticThruster(4, 18, 0, 5, 4));
		$this->addPrimarySystem(7, new HyachComputer(4, 15, 0, 3));//$armour, $maxhealth, $powerReq, $output	        
		$HyachSpecialists = $this->createHyachSpecialists(2); //$specTotal
			$this->addPrimarySystem(8,  $HyachSpecialists );	

        $this->addFrontSystem(9, new GraviticThruster(4, 9, 0, 3, 1));
        /*
			$TargeterA = new ProximityLaser(3, 0, 0, 0, 360, 'A');
			$LauncherA = new ProximityLaserLauncher(0, 1, 0, 240, 60, 'A'); 
			$TargeterA->addLauncher($LauncherA);
			$this->addFrontSystem($TargeterA);
			$this->addFrontSystem($LauncherA);
		$TargeterA->addTag("Front Proximity Laser");				
			$TargeterB = new ProximityLaser(3, 0, 0, 0, 360, 'B');
			$LauncherB = new ProximityLaserLauncher(0, 1, 0, 300, 60, 'B'); 
			$TargeterB->addLauncher($LauncherB);
			$this->addFrontSystem($TargeterB);
			$this->addFrontSystem($LauncherB);
		$TargeterB->addTag("Front Proximity Laser");
        */
		$this->addFrontSystem(10, new ProximityLaserNew(3, 0, 0, 240, 60));
		$this->addFrontSystem(11, new ProximityLaserNew(3, 0, 0, 300, 60));        				
        $this->addFrontSystem(12, new Interdictor(2, 4, 1, 270, 90));
        $this->addFrontSystem(13, new Maser(2, 6, 3, 270, 90));
		$this->addFrontSystem(14, new ProximityLaserNew(3, 0, 0, 300, 60));
		$this->addFrontSystem(15, new ProximityLaserNew(3, 0, 0, 300, 120));        
        /*
			$TargeterC = new ProximityLaser(3, 0, 0, 0, 360, 'C');
			$LauncherC = new ProximityLaserLauncher(0, 1, 0, 300, 60, 'C'); 
			$TargeterC->addLauncher($LauncherC);
			$this->addFrontSystem($TargeterC);
			$this->addFrontSystem($LauncherC);
		$TargeterC->addTag("Front Proximity Laser");				
			$TargeterD = new ProximityLaser(3, 0, 0, 0, 360, 'D');
			$LauncherD = new ProximityLaserLauncher(0, 1, 0, 300, 120, 'D'); 
			$TargeterD->addLauncher($LauncherD);
			$this->addFrontSystem($TargeterD);
			$this->addFrontSystem($LauncherD);
		$TargeterD->addTag("Front Proximity Laser");	
        */			
        $this->addFrontSystem(16, new GraviticThruster(4, 9, 0, 3, 1));

        /* 
			$TargeterE = new ProximityLaser(3, 0, 0, 0, 360, 'E');
			$LauncherE = new ProximityLaserLauncher(0, 1, 0, 120, 300, 'E'); 
			$TargeterE->addLauncher($LauncherE);
			$this->addAftSystem($TargeterE);
			$this->addAftSystem($LauncherE);
		$TargeterE->addTag("Aft Proximity Laser");	
        */	
		$this->addAftSystem(17, new ProximityLaserNew(3, 0, 0, 120, 300));
        $this->addAftSystem(18, new Maser(2, 6, 3, 90, 270));                 		
        $this->addAftSystem(19, new GraviticThruster(4, 32, 0, 10, 2));
        $this->addAftSystem(20, new Interdictor(2, 4, 1, 90, 270));
		$this->addAftSystem(21, new ProximityLaserNew(3, 0, 0, 60, 240));         
        /*
			$TargeterF = new ProximityLaser(3, 0, 0, 0, 360, 'F');
			$LauncherF = new ProximityLaserLauncher(0, 1, 0, 60, 240, 'F'); 
			$TargeterF->addLauncher($LauncherF);
			$this->addAftSystem($TargeterF);
			$this->addAftSystem($LauncherF);
		$TargeterF->addTag("Aft Proximity Laser");
        */				

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 64));
        $this->addAftSystem(23, new Structure( 4, 48));
        $this->addPrimarySystem(25, new Structure( 4, 72));
		
		$this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "Thruster",
					13 => "Scanner",
					14 => "Hangar",
					15 => "Computer",
                    17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    5 => "Thruster",
					7 => "Proximity Laser",
                    8 => "Maser",
                    9 => "Interdictor",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    5 => "Thruster",
					7 => "Proximity Laser",                    
					8 => "Maser",
					9 => "Interdictor",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
