<?php declare(strict_types=1);
class Simsalle extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 400;
		$this->faction = "Pak'ma'ra Confederacy";
		$this->phpclass = "Simsalle";
		$this->imagePath = "img/ships/PakmaraSimsalle.png";
		$this->shipClass = "Sim'sall'e Transport Cruiser";
		$this->shipSizeClass = 3;
		$this->fighters = array("cargo shuttles"=>4);         
	    
        $this->isd = 2195;

		$this->forwardDefense = 16;
		$this->sideDefense = 18;

		$this->turncost = 1;
		$this->turndelaycost = 1;
		$this->accelcost = 3;
		$this->rollcost = 3;
		$this->pivotcost = 4;

		$this->iniativebonus = -1*5;

		
		/* let's replace this with appropriate two C&Cs!
		$this->addPrimarySystem(new PakmaraCnC(5, 12, 0, 0));
		*/
		$cnc = new PakmaraCnC(4, 6, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(0, $cnc);
		$cnc = new SecondaryCnC(4, 6, 0, 0);
		$cnc->startArc = 0;
		$cnc->endArc = 360;
        $this->addPrimarySystem(1, $cnc);
		
		$this->addPrimarySystem(2, new Reactor(4, 18, 0, 2));
		$this->addPrimarySystem(3, new Scanner(4, 12, 6, 6));
		$this->addPrimarySystem(4, new Engine(4, 14, 0, 10, 3));
		$this->addPrimarySystem(5, new Hangar(2, 4, 2));
		$this->addPrimarySystem(6, new CargoBay(3, 20));
		$this->addPrimarySystem(7, new CargoBay(3, 20));				

		$this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(10, new PakmaraPlasmaWeb(2, 4, 2, 180, 360));
		$this->addFrontSystem(11, new PakmaraPlasmaWeb(2, 4, 2, 0, 180));	
		$this->addFrontSystem(12, new PlasmaBattery(2, 2, 0, 2)); 
		$this->addFrontSystem(13, new PlasmaBattery(2, 2, 0, 2));	


		$this->addAftSystem(14, new Thruster(2, 13, 0, 5, 2));
		$this->addAftSystem(15, new Thruster(2, 13, 0, 5, 2));
		$this->addAftSystem(16, new CargoBay(2, 8));
		$this->addAftSystem(17, new CargoBay(2, 8));
		$this->addAftSystem(18, new CargoBay(2, 8));		


		$this->addLeftSystem(19, new Thruster(4, 13, 0, 5, 3));
		$this->addLeftSystem(20, new HeavyPlasma(3, 8, 5, 240, 360));
		$this->addLeftSystem(21, new MediumPlasma(2, 5, 3, 180, 360));


		$this->addRightSystem(22, new Thruster(4, 13, 0, 5, 4));
		$this->addRightSystem(23, new HeavyPlasma(3, 8, 5, 0, 120));
		$this->addRightSystem(24, new MediumPlasma(2, 5, 3, 0, 180));

        
        $this->addFrontSystem(25, new Structure( 4, 36));
        $this->addAftSystem(26, new Structure( 2, 36));
        $this->addLeftSystem(27, new Structure( 4, 40));
        $this->addRightSystem(28, new Structure( 4, 40));
        $this->addPrimarySystem(30, new Structure( 5, 30));
		
		
		$this->hitChart = array(
                0=> array(
                        6 => "Structure",
                        10 => "Cargo Bay",
                        12 => "Scanner",
                        15 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "TAG:C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        5 => "Plasma Battery",                     
                        7 => "Plasma Web",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        9 => "Cargo Bay",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        6 => "Heavy Plasma Cannon",
                        8 => "Medium Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        6 => "Heavy Plasma Cannon",
                        8 => "Medium Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
