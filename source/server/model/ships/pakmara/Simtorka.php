<?php declare(strict_types=1);
class Simtorka extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 500;
		$this->faction = "Pak'ma'ra Confederacy";
		$this->phpclass = "Simtorka";
		$this->imagePath = "img/ships/PakmaraSimsalle.png";
		$this->shipClass = "Sim'tor'ka Survey Transport";
		$this->shipSizeClass = 3;
		$this->fighters = array("cargo shuttles"=>4); 		
		
			$this->variantOf = "Sim'sall'e Transport Cruiser";
			$this->occurence = "rare";		
	    
        $this->isd = 2190;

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
		
		$this->addPrimarySystem(2, new Reactor(4, 18, 0, 4));	
		$this->addPrimarySystem(3, new ElintScanner(4, 20, 6, 11));
		$this->addPrimarySystem(4, new Engine(4, 14, 0, 10, 3));
		$this->addPrimarySystem(5, new JumpEngine(4, 15, 4, 48));	
		$this->addPrimarySystem(6, new Hangar(2, 8, 2));
		$this->addPrimarySystem(7, new CargoBay(3, 20));
		$this->addPrimarySystem(8, new CargoBay(3, 20));				

		$this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(10, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(11, new PakmaraPlasmaWeb(2, 4, 2, 180, 360));
		$this->addFrontSystem(12, new PakmaraPlasmaWeb(2, 4, 2, 270, 90));	
		$this->addFrontSystem(13, new PakmaraPlasmaWeb(2, 4, 2, 0, 180));	
		$this->addFrontSystem(14, new PlasmaBattery(2, 2, 0, 2)); 
		$this->addFrontSystem(15, new PlasmaBattery(2, 2, 0, 2));	


		$this->addAftSystem(16, new Thruster(2, 13, 0, 5, 2));
		$this->addAftSystem(17, new Thruster(2, 13, 0, 5, 2));
		$this->addAftSystem(18, new CargoBay(2, 8));
		$this->addAftSystem(19, new CargoBay(2, 8));
		$this->addAftSystem(20, new CargoBay(2, 8));			


		$this->addLeftSystem(21, new Thruster(4, 13, 0, 5, 3));
		$this->addLeftSystem(22, new MediumPlasma(3, 5, 3, 240, 360));
		$this->addLeftSystem(23, new MediumPlasma(2, 5, 3, 180, 360));


		$this->addRightSystem(24, new Thruster(4, 13, 0, 5, 4));
		$this->addRightSystem(25, new MediumPlasma(3, 5, 3, 0, 120));
		$this->addRightSystem(26, new MediumPlasma(2, 5, 3, 0, 180));

        
        $this->addFrontSystem(27, new Structure( 4, 36));
        $this->addAftSystem(28, new Structure( 2, 36));
        $this->addLeftSystem(29, new Structure( 4, 40));
        $this->addRightSystem(30, new Structure( 4, 40));
        $this->addPrimarySystem(32, new Structure( 5, 30));
		
		
		$this->hitChart = array(
                0=> array(
                        5 => "Structure",
                        8 => "Cargo Bay",
                        10 => "Jump Engine",                       
                        12 => "ELINT Scanner",
                        15 => "Engine",
                        16 => "Hangar",
                        19 => "Reactor",
                        20 => "TAG:C&C",
                ),
                1=> array(
                        4 => "Thruster",
                        5 => "Plasma Battery",
                        8 => "Plasma Web",                        
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        9 => "Cargo Bay",                                                                     18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        8 => "Medium Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        8 => "Medium Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
