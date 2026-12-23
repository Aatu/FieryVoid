<?php declare(strict_types=1);
class ChoukaRaiderOathbreakerRail extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 250;
        $this->faction = "Escalation Wars Chouka Raider";
        $this->phpclass = "ChoukaRaiderOathbreakerRail";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRaiderHeresy.png";
        $this->shipClass = "Oathbreaker Raiding Barge";
		$this->unofficial = true;
        $this->canvasSize = 75;
	    $this->isd = 1938;

        $this->fighters = array("heavy"=>12);
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
        $this->iniativebonus = -20;
         
		$this->addPrimarySystem(0, new Reactor(3, 9, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 6, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 10, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 10, 0, 6, 2));
        $this->addPrimarySystem(4, new Hangar(3, 4, 1));
        $this->addPrimarySystem(5, new Thruster(2, 11, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 11, 0, 3, 4));        
		$this->addPrimarySystem(7, new CargoBay(3, 15));
        
		$this->addFrontSystem(8, new MediumPlasma(2, 5, 3, 300, 60));
		$this->addFrontSystem(9, new LightPlasma(1, 4, 2, 240, 60));
		$this->addFrontSystem(10, new LightPlasma(1, 4, 2, 300, 120));
 		$this->addFrontSystem(11, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addFrontSystem(12, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addFrontSystem(13, new Thruster(2, 13, 0, 3, 1));

		$this->addAftSystem(14, new LightPlasma(1, 4, 2, 120, 240));
		$this->addAftSystem(15, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addAftSystem(16, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addAftSystem(17, new Thruster(2, 18, 0, 6, 2));    
		$this->addAftSystem(18, new FighterRail(3, 6, 6, 0, 'heavy'));
		$this->addAftSystem(19, new FighterRail(3, 6, 6, 0, 'heavy'));
       
        $this->addPrimarySystem(21, new Structure(3, 56));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			7 => "Structure",
			10 => "Thruster",
			12 => "Cargo Bay",
			14 => "Scanner",
			16 => "Engine",
			18 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			5 => "Thruster",
			7 => "Light Plasma Cannon",
			8 => "Medium Plasma Cannon",
			10 => "Point Plasma Gun",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Point Plasma Gun",
			10 => "Light Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
