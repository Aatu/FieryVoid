<?php declare(strict_types=1);
class wlcChlonasNaKashiDDA extends HeavyCombatVesselLeftRight{
    /*Ch'Lonas Na'Kashi assault destroyer (Es'Kashi variant), variant ISD 2245*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 385;
        $this->phpclass = "wlcChlonasNaKashiDDA";
        $this->imagePath = "img/ships/ChlonasEsKashi.png";
        $this->canvasSize = 200;
        $this->shipClass = "Na'Kashi Assault Destroyer";
        $this->occurence = "uncommon";
        $this->fighters = array("assault shuttles"=>6);
	    
	$this->faction = "Ch'Lonas Cooperative";
        $this->variantOf = "Es'Kashi Destroyer";
	$this->isd = 2245;
	$this->unofficial = true;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 14, 0, 2));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 3, 5));
        $this->addPrimarySystem(3, new Engine(5, 11, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(3, 10));
        $this->addAftSystem(5, new Thruster(4, 15, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(4, 21, 0, 8, 2));
        $this->addFrontSystem(7, new MatterCannon(4, 7, 4, 300, 60));
        
        $this->addLeftSystem(8, new Thruster(4, 15, 0, 4, 3));
        $this->addLeftSystem(9, new customStrikeLaser(3, 0, 0, 240, 60));
        $this->addLeftSystem(10, new MatterCannon(3, 7, 4, 240, 360));
        $this->addLeftSystem(11, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addLeftSystem(12, new LightParticleBeamShip(2, 2, 1, 180, 300));

        $this->addRightSystem(13, new Thruster(4, 15, 0, 4, 4));
        $this->addRightSystem(14, new customStrikeLaser(3, 0, 0, 300, 120));
        $this->addRightSystem(15, new MatterCannon(3, 7, 4, 0, 120));
        $this->addRightSystem(16, new LightParticleBeamShip(2, 2, 1, 0, 120));
        $this->addRightSystem(17, new LightParticleBeamShip(2, 2, 1, 60, 180));
        
        
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addLeftSystem(18, new Structure( 4, 44));
        $this->addRightSystem(19, new Structure( 4, 44));
        $this->addPrimarySystem(21, new Structure( 5, 36 ));
        
        
	//d20 hit chart
	$this->hitChart = array(
		0=> array(
			5 => "Structure",
			7 => "1:Matter Cannon",
			11 => "2:Thruster",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		3=> array(
			4 => "Thruster",
			7 => "Strike Laser",
			10 => "Matter Cannon",
			12 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			4 => "Thruster",
			7 => "Strike Laser",
			10 => "Matter Cannon",
			12 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
	);
    }
}
?>
