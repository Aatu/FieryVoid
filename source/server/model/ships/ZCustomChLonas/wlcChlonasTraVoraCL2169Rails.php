<?php declare(strict_types=1);
class wlcChlonasTraVoraCL2169Rails extends BaseShipNoAft{
    /*Ch'Lonas Tra'Vora light cruiser, variant ISD 2169*/

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        $this->pointCost = 440;
	$this->faction = "Ch'Lonas Cooperative";
        $this->phpclass = "wlcChlonasTraVoraCL2169Rails";
        $this->imagePath = "img/ships/ChlonasTraVora.png";
        $this->canvasSize = 200;
        $this->shipClass = "Tra'Vora Light Cruiser";
        $this->fighters = array("normal" => 12);
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
	    
        //$this->variantOf = "Tra'Vora Light Cruiser";
	$this->isd = 2169;
	$this->unofficial = true;
        
        $this->iniativebonus = 15;
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 6, 5));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 9, 4));
        $this->addPrimarySystem(4, new Hangar(4, 2));
        $this->addAftSystem(5, new Thruster(4, 19, 0, 9, 2));

        $this->addFrontSystem(6, new ImperialLaser(3, 8, 5, 330, 30));
        $this->addFrontSystem(7, new CustomLightMatterCannon(3, 0,0, 240, 0));//Power and Structure are defined in weapon
	$this->addFrontSystem(8, new CustomLightMatterCannon(3, 0,0, 0, 120));//Power and Structure are defined in weapon
        $this->addFrontSystem(9, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(4, 10, 0, 3, 1));

        $this->addLeftSystem(11, new TacLaser(3, 6, 4, 240, 0));
        $this->addLeftSystem(12, new TacLaser(3, 6, 4, 240, 0));
	$this->addLeftSystem(13, new LightParticleBeamShip(2, 2, 1, 270, 90));
	$this->addLeftSystem(14, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addLeftSystem(15, new Thruster(4, 13, 0, 4, 3));
		$this->addLeftSystem(16, new FighterRail(4, 6, 6, 0, 'normal'));

        $this->addRightSystem(17, new TacLaser(3, 6, 4, 0, 120));
        $this->addRightSystem(18, new TacLaser(3, 6, 4, 0, 120));
	$this->addRightSystem(19, new LightParticleBeamShip(2, 2, 1, 270, 90));
	$this->addRightSystem(20, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addRightSystem(21, new Thruster(4, 13, 0, 4, 4));
		$this->addRightSystem(22, new FighterRail(4, 6, 6, 0, 'normal'));				

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 44));
        $this->addLeftSystem(24, new Structure( 4, 48));
        $this->addRightSystem(25, new Structure( 4, 48));
        $this->addPrimarySystem(27, new Structure( 4, 40));




	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Structure",
			12 => "2:Thruster",
			14 => "Scanner",
			16 => "Engine",
			18 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			7 => "Light Matter Cannon",
			10 => "Imperial Laser",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			4 => "Thruster",
			7 => "Tactical Laser",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			4 => "Thruster",
			7 => "Tactical Laser",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
	);


    }
}
?>
