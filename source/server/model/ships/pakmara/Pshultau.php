<?php declare(strict_types=1);
class Pshultau extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 750;
		$this->faction = "Pak'ma'ra Confederacy";
		$this->phpclass = "Pshultau";
		$this->imagePath = "img/ships/PakmaraPshulshi.png";
		$this->shipClass = "Pshul'tau Heavy Carrier";
		$this->shipSizeClass = 3;
		$this->limited = 33;
			$this->variantOf = "Pshul'shi Dreadnought";
			$this->occurence = "rare";		
			
		$this->fighters = array("medium"=>24);
	    
        $this->isd = 2245;

		$this->forwardDefense = 15;
		$this->sideDefense = 17;

		$this->turncost = 1.33;
		$this->turndelaycost = 1.33;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 5;

		$this->iniativebonus = -1*5;
   				
				
		/* let's replace this with appropriate two C&Cs!
		$this->addPrimarySystem(new PakmaraCnC(6, 16, 0, 0));
		*/
		$cnc = new PakmaraCnC(5, 8, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(5, 8, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		
		$this->addPrimarySystem(2, new Reactor(5, 30, 0, 0));
		$this->addPrimarySystem(3, new Scanner(5, 13, 7, 8));
		$this->addPrimarySystem(4, new Engine(5, 20, 0, 12, 3));
		$this->addPrimarySystem(5, new JumpEngine(5, 20, 4, 48));
		$this->addPrimarySystem(6, new Hangar(4, 27, 12));

		$this->addFrontSystem(7, new Thruster(3, 6, 0, 2, 1));
		$this->addFrontSystem(8, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(9, new Thruster(3, 8, 0, 3, 1));	
		$this->addFrontSystem(10, new Thruster(3, 6, 0, 2, 1));
		$this->addFrontSystem(11, new PakmaraPlasmaWeb(2, 4, 2, 240, 60));
		$this->addFrontSystem(12, new PakmaraPlasmaWeb(2, 4, 2, 300, 120));
		$this->addFrontSystem(13, new MegaPlasma(3, 10, 8, 300, 60));
		$this->addFrontSystem(14, new PlasmaBattery(2, 6, 0, 6));
		$this->addFrontSystem(15, new PlasmaBattery(2, 6, 0, 6));	


		$this->addAftSystem(16, new Thruster(3, 15, 0, 6, 2));
		$this->addAftSystem(17, new Thruster(3, 15, 0, 6, 2));
		$this->addAftSystem(18, new HeavyPlasma(3, 8, 5, 120, 240));
		$this->addAftSystem(19, new PakmaraPlasmaWeb(2, 4, 2, 120, 300));
		$this->addAftSystem(20, new PakmaraPlasmaWeb(2, 4, 2, 60, 240));


		$this->addLeftSystem(21, new Thruster(4, 15, 0, 6, 3));
		$this->addLeftSystem(22, new HeavyPlasma(5, 8, 5, 300, 360));
		$this->addLeftSystem(23, new MediumPlasma(2, 5, 3, 180, 300));
		$this->addLeftSystem(24, new MediumPlasma(2, 5, 3, 240, 360));
		$this->addLeftSystem(25, new PakmaraPlasmaWeb(2, 4, 2, 180, 360));				
		$this->addLeftSystem(26, new CargoBay(3, 12));


		$this->addRightSystem(27, new Thruster(4, 15, 0, 6, 4));
		$this->addRightSystem(28, new HeavyPlasma(5, 8, 5, 0, 60));
		$this->addRightSystem(29, new MediumPlasma(2, 5, 3, 60, 180));
		$this->addRightSystem(30, new MediumPlasma(2, 5, 3, 0, 120));
		$this->addRightSystem(31, new PakmaraPlasmaWeb(2, 4, 2, 0, 180));				
		$this->addRightSystem(32, new CargoBay(3, 12));

        
        $this->addFrontSystem(33, new Structure( 5, 42));
        $this->addAftSystem(34, new Structure( 3, 42));
        $this->addLeftSystem(35, new Structure( 4, 56));
        $this->addRightSystem(36, new Structure( 4, 56));
        $this->addPrimarySystem(38, new Structure( 6, 60));
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Jump Engine",
                        12 => "Scanner",
                        15 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "TAG:C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        7 => "Mega Plasma Cannon",
                        9 => "Plasma Web",
                        11 => "Plasma Battery",                     
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        7 => "Heavy Plasma Cannon",
                        9 => "Plasma Web",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "Thruster",
                        4 => "Heavy Plasma Cannon",
                        6 => "Medium Plasma Cannon",
                        7 => "Plasma Web",                        
						9 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "Thruster",
                        4 => "Heavy Plasma Cannon",
                        6 => "Medium Plasma Cannon",
                        7 => "Plasma Web",                        
						9 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
