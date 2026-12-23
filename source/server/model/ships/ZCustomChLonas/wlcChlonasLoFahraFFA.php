<?php declare(strict_types=1);
class wlcChlonasLoFahraFFA extends MediumShipLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 375;
        $this->phpclass = "wlcChlonasLoFahraFFA";
        $this->imagePath = "img/ships/ChlonasLoFahra.png";
        $this->canvasSize = 200;
        $this->shipClass = "Lo'Fahra Attack Frigate";
        $this->agile = true;
	    
	$this->faction = "Ch'Lonas Cooperative";
       // $this->variantOf = "Es'Kashi Destroyer";
	$this->isd = 2230;
	$this->unofficial = true;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 1;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	$this->iniativebonus = 65;
         
		 
		 
        $this->addPrimarySystem(0, new Reactor(5, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(3, new Engine(5, 10, 0, 5, 2));
	$this->addPrimarySystem(4, new Hangar(4, 1));
	
	$this->addAftSystem(5, new Thruster(3, 10, 0, 3, 1));
	$this->addAftSystem(6, new Thruster(3, 14, 0, 5, 2));
	
	$this->addFrontSystem(7, new MatterCannon(4, 7, 4, 330, 30));
	$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 240, 120));
	$this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 120));

		
        $this->addLeftSystem(10, new Thruster(3, 11, 0, 3, 3));
        $this->addLeftSystem(11, new AssaultLaser(3, 6, 4, 240, 0));
        $this->addLeftSystem(12, new CustomLightMatterCannon(3, 5, 2, 240, 0));
		
        $this->addRightSystem(13, new Thruster(3, 11, 0, 3, 4));
        $this->addRightSystem(14, new AssaultLaser(3, 6, 4, 0, 120));
        $this->addRightSystem(15, new CustomLightMatterCannon(3, 5, 2, 0, 120));
       
        $this->addPrimarySystem(17, new Structure( 4, 45));


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "2:Thruster",
			10 => "1:Matter Cannon",
			12 => "1:Light Particle Beam",
			14 => "Scanner",
			16 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		3=> array(
			5 => "Thruster",
			7 => "Light Matter Cannon",
			9 => "Assault Laser",
			17 => "Structure",
			20 => "Primary",
		),

		4=> array(
			5 => "Thruster",
			7 => "Light Matter Cannon",
			9 => "Assault Laser",
			17 => "Structure",
			20 => "Primary",
		),


	);


    }
}
?>
