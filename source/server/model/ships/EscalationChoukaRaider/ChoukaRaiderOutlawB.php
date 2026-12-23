<?php declare(strict_types=1);
class ChoukaRaiderOutlawB extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 300;
        $this->faction = "Escalation Wars Chouka Raider";
        $this->phpclass = "ChoukaRaiderOutlawB";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRaiderHighwaymanCargo.png";
        $this->shipClass = "Outlaw-B Carrier";
			$this->variantOf = "Highwayman-A Sloop";
			$this->occurence = "rare";
		$this->unofficial = true;
        $this->canvasSize = 100;
	    $this->isd = 1821;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 10;

        $this->fighters = array("normal"=>6);
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;
         
        $this->addPrimarySystem(0, new Reactor(2, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(2, 9, 4, 4));
        $this->addPrimarySystem(3, new Engine(2, 9, 0, 10, 2));
        $this->addPrimarySystem(4, new Hangar(2, 1, 1));
        $this->addPrimarySystem(5, new Thruster(1, 8, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(1, 8, 0, 5, 4));     
        $this->addPrimarySystem(7, new Hangar(1, 3, 3));
        $this->addPrimarySystem(8, new Hangar(1, 3, 3));     
		$this->addPrimarySystem(9, new EWPointPlasmaGun(1, 3, 2, 240, 60));
		$this->addPrimarySystem(10, new EWPointPlasmaGun(1, 3, 2, 300, 120));
        
        $this->addFrontSystem(11, new LightParticleCannon(1, 6, 5, 240, 60));
        $this->addFrontSystem(12, new LightParticleCannon(1, 6, 5, 300, 120));
		$this->addFrontSystem(13, new LightParticleBeamShip(1, 2, 1, 270, 90));
		$this->addFrontSystem(14, new LightParticleBeamShip(1, 2, 1, 270, 90));
        $this->addFrontSystem(15, new Thruster(1, 5, 0, 3, 1));
        $this->addFrontSystem(16, new Thruster(1, 5, 0, 3, 1));
	    
		$this->addAftSystem(17, new LightParticleBeamShip(1, 2, 1, 90, 270));
        $this->addAftSystem(18, new Thruster(1, 7, 0, 5, 2));    
        $this->addAftSystem(19, new Thruster(1, 7, 0, 5, 2));    
       
        $this->addPrimarySystem(21, new Structure(3, 42));


	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			7 => "Thruster",
			9 => "Point Plasma Gun",
			12 => "Scanner",
			4 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			7 => "Light Particle Cannon",
			9 => "Light Particle Beam",
			16 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			8 => "Light Particle Beam",
			16 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
