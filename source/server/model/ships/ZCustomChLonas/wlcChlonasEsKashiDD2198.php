<?php declare(strict_types=1);
class wlcChlonasEsKashiDD2198 extends HeavyCombatVesselLeftRight{
    /*Ch'Lonas Es'Kashi destroyer, variant ISD 2198*/
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->phpclass = "wlcChlonasEsKashiDD2198";
        $this->imagePath = "img/ships/ChlonasEsKashi.png";
        $this->canvasSize = 200;
        $this->shipClass = "Es'Kashi Destroyer";
        //$this->fighters = array("medium"=>6);
        
	$this->faction = "Ch'Lonas Cooperative";
        //$this->variantOf = "Es'Kashi Destroyer";
	$this->isd = 2198;
	$this->unofficial = true;
	    
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 35;
        
         
        $this->addPrimarySystem(0, new Reactor(5, 14, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 4, 5));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2));
        $this->addAftSystem(5, new Thruster(4, 15, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(3, 21, 0, 8, 2));
        $this->addFrontSystem(7, new ImperialLaser(3, 8, 5, 300, 60));
        
        $this->addLeftSystem(8, new Thruster(4, 15, 0, 4, 3));
        $this->addLeftSystem(9, new TacLaser(3, 5, 4, 240, 60));
        $this->addLeftSystem(10, new MatterCannon(3, 7, 4, 240, 360));
        $this->addLeftSystem(11, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addLeftSystem(12, new LightParticleBeamShip(2, 2, 1, 180, 300));

        $this->addRightSystem(13, new Thruster(4, 15, 0, 4, 4));
        $this->addRightSystem(14, new TacLaser(3, 5, 4, 300, 120));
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
			7 => "1:Imperial Laser",
			11 => "2:Thruster",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		3=> array(
			4 => "Thruster",
			7 => "Tactical Laser",
			10 => "Matter Cannon",
			12 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			4 => "Thruster",
			7 => "Tactical Laser",
			10 => "Matter Cannon",
			12 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
	);
    }
}
?>
