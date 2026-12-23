<?php declare(strict_types=1);
class motenai1935AM extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Abbai Matriarchate (WotCR)";
        $this->phpclass = "motenai1935AM";
        $this->imagePath = "img/ships/AbbaiMotenai.png";
        $this->shipClass = "Motenai Heavy Mine Layer (1935)";
			$this->occurence = "common";
			$this->variantOf = 'Motenai Heavy Mine Layer';
        $this->shipSizeClass = 3;
        $this->fighters = array("minesweeping shuttles"=>6);		
		
        $this->minesweeperbonus = 3;    	

        $this->limited = 33;
        $this->isd = 1935;
        
        $this->forwardDefense = 18;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;

		//ammo magazine itself (AND its mine options)
		$ammoMagazine = new AmmoMagazine(30); //pass magazine capacity - 5 rounds per launcher, 30 mines.
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoBistifA(), 0); //add full load of basic missiles
//	    $ammoMagazine->addAmmoEntry(new AmmoBistifB(), 0); //add full load of basic missiles 

		$this->enhancementOptionsEnabled[] = 'MINE_MLB';//add enhancement options for mines - Basic Mines
		$this->enhancementOptionsEnabled[] = 'MINE_MLW';//add enhancement options for mines - Wide-Range Mines
		$this->enhancementOptionsEnabled[] = 'IFF_SYS'; //Abilty to choose IFF enhancement.
			            
        $this->addPrimarySystem(1, new Reactor(4, 17, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(5, 16, 5, 5));  //+3 Minesweeper
        $this->addPrimarySystem(4, new Engine(4, 16, 0, 8, 4));
		$this->addPrimarySystem(5, new Hangar(4, 8, 2));
        $this->addPrimarySystem(6, new ShieldGenerator(5, 16, 4, 3));
   
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(9, new GraviticShield(0, 6, 0, 1, 300, 360));
        $this->addFrontSystem(10, new GraviticShield(0, 6, 0, 1, 0, 60));
        $this->addFrontSystem(11, new LaserCutter(3, 6, 4, 300, 60));
        $this->addFrontSystem(12, new AbbaiMineLauncher(3, 6, 0, 300, 60, $ammoMagazine, false)); 
        $this->addFrontSystem(13, new AbbaiMineLauncher(3, 6, 0, 300, 60, $ammoMagazine, false));           
        $this->addFrontSystem(14, new AbbaiMineLauncher(3, 6, 0, 300, 60, $ammoMagazine, false)); 
        $this->addFrontSystem(15, new AbbaiMineLauncher(3, 6, 0, 300, 60, $ammoMagazine, false)); 

        $this->addAftSystem(16, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(18, new GraviticShield(0, 6, 0, 1, 180, 240));
        $this->addAftSystem(19, new GraviticShield(0, 6, 0, 1, 120, 180));
        $this->addAftSystem(20, new JumpEngine(4, 12, 4, 32));

        $this->addLeftSystem(21, new AbbaiMineLauncher(3, 6, 0, 240, 360, $ammoMagazine, false)); 
        $this->addLeftSystem(22, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addLeftSystem(23, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addLeftSystem(24, new GraviticShield(0, 6, 0, 1, 240, 300));
        $this->addLeftSystem(25, new Thruster(3, 13, 0, 5, 3));

        $this->addRightSystem(26, new AbbaiMineLauncher(3, 6, 0, 0, 120, $ammoMagazine, false)); 
        $this->addRightSystem(27, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(28, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(29, new GraviticShield(0, 6, 0, 1, 60, 120));
        $this->addRightSystem(30, new Thruster(3, 13, 0, 5, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure(3, 36));
        $this->addAftSystem(32, new Structure(3, 36));
        $this->addLeftSystem(33, new Structure(3, 44));
        $this->addRightSystem(34, new Structure(3, 44));
        $this->addPrimarySystem(36, new Structure(4, 36));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					9 => "Scanner",
					12 => "Shield Generator",
					15 => "Hangar",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",	
					7 => "Laser Cutter",
               		10 => "Mine Launcher",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Gravitic Shield",	
					11 => "Jump Engine",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					3 => "Thruster",
					4 => "Gravitic Shield",
					6 => "Light Particle Beam",
               		8 => "Mine Launcher",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					3 => "Thruster",
					4 => "Gravitic Shield",
					6 => "Light Particle Beam",
              		8 => "Mine Launcher",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>