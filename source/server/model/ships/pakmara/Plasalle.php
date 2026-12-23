<?php declare(strict_types=1);
class Plasalle extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 550;
		$this->faction = "Pak'ma'ra Confederacy";
		$this->phpclass = "Plasalle";
		$this->imagePath = "img/ships/PakmaraSimsalle.png";
		$this->shipClass = "Pla'sall'e Wave Cruiser";
		$this->shipSizeClass = 3;
		$this->fighters = array("cargo shuttles"=>4); 		
		
			$this->variantOf = "Sim'sall'e Transport Cruiser";
			$this->occurence = "rare";		
	    
        $this->isd = 2231;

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
		
		$this->addPrimarySystem(2, new Reactor(4, 18, 0, 0));
		$this->addPrimarySystem(3, new Scanner(4, 12, 6, 6));
		$this->addPrimarySystem(4, new Engine(4, 14, 0, 10, 3));
		$this->addPrimarySystem(5, new Hangar(2, 4, 2));
		$this->addPrimarySystem(6, new CargoBay(3, 20));
		$this->addPrimarySystem(7, new CargoBay(3, 20));				

		$this->addFrontSystem(8, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(9, new Thruster(3, 10, 0, 4, 1));
		$this->addFrontSystem(10, new PlasmaWaveTorpedo(3, 7, 4, 300, 60));		
		$this->addFrontSystem(11, new PakmaraPlasmaWeb(2, 4, 2, 180, 360));
		$this->addFrontSystem(12, new PakmaraPlasmaWeb(2, 4, 2, 0, 180));	
		$this->addFrontSystem(13, new PlasmaBattery(2, 2, 0, 2));//armor, structure, power req, output 
		$this->addFrontSystem(14, new PlasmaBattery(2, 2, 0, 2));	


		$this->addAftSystem(15, new Thruster(2, 13, 0, 5, 2));
		$this->addAftSystem(16, new Thruster(2, 13, 0, 5, 2));
		$this->addAftSystem(17, new PlasmaWaveTorpedo(3, 7, 4, 120, 240));	
		$this->addAftSystem(18, new PakmaraPlasmaWeb(2, 4, 2, 180, 360));
		$this->addAftSystem(19, new PakmaraPlasmaWeb(2, 4, 2, 0, 180));
		$this->addAftSystem(20, new PlasmaBattery(2, 2, 0, 2));//armor, structure, power req, output 
		$this->addAftSystem(21, new PlasmaBattery(2, 2, 0, 2));				


		$this->addLeftSystem(22, new Thruster(4, 13, 0, 5, 3));
		$this->addLeftSystem(23, new PlasmaWaveTorpedo(3, 7, 4, 240, 360));	
		$this->addLeftSystem(24, new MediumPlasma(2, 5, 3, 180, 360));


		$this->addRightSystem(25, new Thruster(4, 13, 0, 5, 4));
		$this->addRightSystem(26, new PlasmaWaveTorpedo(3, 7, 4, 0, 120));	
		$this->addRightSystem(27, new MediumPlasma(2, 5, 3, 0, 180));

        
        $this->addFrontSystem(28, new Structure( 4, 36));
        $this->addAftSystem(29, new Structure( 2, 36));
        $this->addLeftSystem(30, new Structure( 4, 40));
        $this->addRightSystem(31, new Structure( 4, 40));
        $this->addPrimarySystem(33, new Structure( 5, 30));
		
		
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
                        5 => "Plasma Wave",                     
                        6 => "Plasma Battery",
                        8 => "Plasma Web",                        
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        5 => "Thruster",
                        6 => "Plasma Wave",
                        8 => "Plasma Web", 
                        9 => "Plasma Battery",                                                                      18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        4 => "Thruster",
                        6 => "Plasma Wave",
                        8 => "Medium Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        4 => "Thruster",
                        6 => "Plasma Wave",
                        8 => "Medium Plasma Cannon",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
