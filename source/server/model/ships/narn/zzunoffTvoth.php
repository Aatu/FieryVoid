<?php declare(strict_types=1);
class zzunoffTVoth extends BaseShip{
    	/*Narn T'Voth Command Cruiser, Showdowns-10 (unofficial)*/

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
		$this->faction = "Narn Regime";
        $this->phpclass = "zzunoffTVoth";
        $this->imagePath = "img/ships/tloth.png";
        $this->shipClass = "T'Voth Command Cruiser";
        $this->fighters = array("normal"=>12, "assault shuttles"=>12);
        

	$this->variantOf = "T'Loth Assault Cruiser";
	$this->occurence = "rare";
	$this->isd = 2231;
 		$this->unofficial = 'S'; //design released after AoG demise


        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 5; //+1 Init


        $this->addPrimarySystem(0, new Reactor(5, 21, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 21, 3, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 3));
		$this->addPrimarySystem(4, new JumpEngine(5, 24, 3, 20));
		$this->addPrimarySystem(5, new Hangar(5, 26, 12));
        
	//fwd
        $this->addFrontSystem(6, new EnergyPulsar(2, 6, 3, 270, 90));
        $this->addFrontSystem(7, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(8, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(9, new EnergyPulsar(2, 6, 3, 270, 90));
      
		//aft
		$this->addAftSystem(10, new LightBolter(2, 6, 2, 90, 270));
		$this->addAftSystem(11, new LightBolter(2, 6, 2, 90, 270));
		$this->addAftSystem(12, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(13, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(14, new Thruster(4, 9, 0, 3, 2));
		$this->addAftSystem(15, new Thruster(4, 9, 0, 3, 2));
        
		//left
		$this->addLeftSystem(16, new ScatterPulsar(2, 4, 2, 180, 0));
		$this->addLeftSystem(17, new ImperialLaser(4, 8, 5, 300, 0));
		$this->addLeftSystem(18, new MediumBolter(4, 8, 4, 300, 0));
        $this->addLeftSystem(19, new Thruster(4, 15, 0, 4, 3));
              
		//right
		$this->addRightSystem(20, new ScatterPulsar(2, 4, 2, 0, 180));
		$this->addRightSystem(21, new ImperialLaser(4, 8, 5, 0, 60));
		$this->addRightSystem(22, new MediumBolter(4, 8, 4, 0, 60));
		$this->addRightSystem(23, new Thruster(4, 15, 0, 4, 4));

		//structures
        $this->addFrontSystem(24, new Structure(4, 44));
        $this->addAftSystem(25, new Structure(4, 48));
        $this->addLeftSystem(26, new Structure(4, 62));
        $this->addRightSystem(27, new Structure(4, 62));
        $this->addPrimarySystem(29, new Structure(5, 45));
		
		
		$this->hitChart = array(
			0=> array(
				9 => "Structure",
				10 => "Jump Engine",
				12 => "Scanner",
				14 => "Engine",
				17 => "Hangar",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				5 => "Thruster",
				8 => "Energy Pulsar",
				18 => "Structure",
				20 => "Primary",
			),
			2=> array(
				10 => "Thruster",
				12 => "Light Bolter",
				18 => "Structure",
				20 => "Primary",
			),
			3=> array(
				4 => "Thruster",
				6 => "Imperial Laser",
				7 => "Medium Bolter",
				9 => "Scatter Pulsar",
				18 => "Structure",
				20 => "Primary",
			),
			4=> array(
				4 => "Thruster",
				6 => "Imperial Laser",
				7 => "Medium Bolter",
				9 => "Scatter Pulsar",
				18 => "Structure",
				20 => "Primary",
			),
		);	
    }
}
?>
