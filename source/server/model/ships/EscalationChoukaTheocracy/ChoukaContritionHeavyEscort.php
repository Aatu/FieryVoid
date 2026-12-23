<?php declare(strict_types=1);
class ChoukaContritionHeavyEscort extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaContritionHeavyEscort";
        $this->imagePath = "img/ships/EscalationWars/ChoukaPenitent.png";
        $this->shipClass = "Contrition Heavy Escort";
			$this->variantOf = "Penitent Patrol Ship";
			$this->occurence = "rare";		
		$this->unofficial = true;
        $this->canvasSize = 95;
	    $this->isd = 1968;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
        $this->iniativebonus = 60;
        
		$this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 15, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(3, 2, 2));
        $this->addPrimarySystem(5, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 10, 0, 4, 4));        
        
        $this->addFrontSystem(7, new HeavyPlasma(3, 8, 5, 300, 60));	
		$this->addFrontSystem(8, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addFrontSystem(9, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addFrontSystem(10, new EWHeavyPointPlasmaGun(2, 7, 3, 270, 90));
		$this->addFrontSystem(11, new EWHeavyPointPlasmaGun(2, 7, 3, 270, 90));
		$this->addFrontSystem(12, new EWPointPlasmaGun(2, 3, 2, 0, 180));
		$this->addFrontSystem(13, new EWPointPlasmaGun(2, 3, 2, 0, 180));
        $this->addFrontSystem(14, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(15, new Thruster(3, 8, 0, 3, 1));
	    
		$this->addAftSystem(16, new EWHeavyPointPlasmaGun(2, 7, 3, 180, 360));
		$this->addAftSystem(17, new EWHeavyPointPlasmaGun(2, 7, 3, 0, 180));
        $this->addAftSystem(18, new Thruster(3, 18, 0, 8, 2));    
       
        $this->addPrimarySystem(20, new Structure(4, 64));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Thruster",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			3 => "Thruster",
			5 => "Heavy Plasma Cannon",
			7 => "Point Plasma Gun",
			10 => "Heavy Point Plasma Gun",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			6 => "Thruster",
			9 => "Heavy Point Plasma Gun",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
