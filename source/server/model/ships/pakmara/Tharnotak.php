<?php declare(strict_types=1);
class Tharnotak extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 775;
		$this->faction = "Pak'ma'ra Confederacy";
		$this->phpclass = "Tharnotak";
		$this->imagePath = "img/ships/PakmaraTharnotak.png";
		$this->shipClass = "Thar'not'ak Plasma Cruiser";
		$this->shipSizeClass = 3;
		$this->limited = 10;		
	    
        $this->isd = 2248;

		$this->forwardDefense = 14;
		$this->sideDefense = 16;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 4;

		$this->iniativebonus = -1*5;
		  				

		/* let's replace this with appropriate two C&Cs!
		$this->addPrimarySystem(new PakmaraCnC(6, 14, 0, 0));
		*/
		$cnc = new PakmaraCnC(5, 7, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(5, 7, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		
		$this->addPrimarySystem(2, new Reactor(5, 28, 0, 0));
		$this->addPrimarySystem(3, new Scanner(5, 12, 6, 7));
		$this->addPrimarySystem(4, new Engine(5, 18, 0, 10, 2));
		$this->addPrimarySystem(5, new Hangar(3, 2, 1));
		$this->addPrimarySystem(6, new CargoBay(2, 8));
		$this->addPrimarySystem(7, new CargoBay(2, 8));				

		$this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(10, new PakmaraPlasmaWeb(2, 4, 2, 240, 60));
		$this->addFrontSystem(11, new PakmaraPlasmaWeb(2, 4, 2, 300, 120));
		$this->addFrontSystem(12, new MegaPlasma(3, 10, 8, 300, 60));
		$this->addFrontSystem(13, new HeavyPlasma(3, 8, 5, 300, 60));
		$this->addFrontSystem(14, new HeavyPlasma(3, 8, 5, 300, 60));				
		$this->addFrontSystem(15, new PlasmaBattery(2, 2, 0, 2));
		$this->addFrontSystem(16, new PlasmaBattery(2, 2, 0, 2));	

		$this->addAftSystem(17, new Thruster(3, 13, 0, 5, 2));
		$this->addAftSystem(18, new Thruster(3, 13, 0, 5, 2));
		$this->addAftSystem(19, new MegaPlasma(3, 10, 8, 120, 240));
		$this->addAftSystem(20, new PakmaraPlasmaWeb(2, 4, 2, 120, 300));
		$this->addAftSystem(21, new PakmaraPlasmaWeb(2, 4, 2, 60, 240));

		$this->addLeftSystem(22, new Thruster(4, 15, 0, 5, 3));
		$this->addLeftSystem(23, new MegaPlasma(5, 10, 8, 240, 360));

		$this->addRightSystem(24, new Thruster(4, 13, 0, 5, 4));
		$this->addRightSystem(25, new MegaPlasma(5, 10, 8, 0, 120));

        
        $this->addFrontSystem(26, new Structure( 5, 40));
        $this->addAftSystem(27, new Structure( 3, 40));
        $this->addLeftSystem(28, new Structure( 4, 48));
        $this->addRightSystem(29, new Structure( 4, 48));
        $this->addPrimarySystem(31, new Structure( 6, 50));
		
		
		$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "Cargo Bay",
                        12 => "Scanner",
                        15 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "TAG:C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        5 => "Mega Plasma Cannon",
                        7 => "Heavy Plasma Cannon",                        
                        9 => "Plasma Web",
                        11 => "Plasma Battery",                     
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        6 => "Mega Plasma Cannon",
                        8 => "Plasma Web",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        7 => "Mega Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        7 => "Mega Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
