<?php declare(strict_types=1);
class ChoukaSuppliantAuxiliaryCarrier extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 200;
        $this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaSuppliantAuxiliaryCarrier";
        $this->imagePath = "img/ships/EscalationWars/ChoukaRevelation.png";
        $this->shipClass = "Suppliant Auxiliary Carrier";
			$this->variantOf = "Revelation War Barge";
			$this->occurence = "uncommon";		
		$this->unofficial = true;
        $this->canvasSize = 75;
	    $this->isd = 1957;

        $this->fighters = array("normal"=>12);
        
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
		$this->addPrimarySystem(5, new CargoBay(3, 16));
        $this->addPrimarySystem(6, new Thruster(2, 11, 0, 3, 3));
        $this->addPrimarySystem(7, new Thruster(2, 11, 0, 3, 4));        
        
		$this->addFrontSystem(8, new LightPlasma(2, 4, 2, 240, 360));
		$this->addFrontSystem(9, new LightPlasma(2, 4, 2, 0, 120));
        $this->addFrontSystem(10, new LightPlasma(2, 4, 2, 300, 60));	
		$this->addFrontSystem(11, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addFrontSystem(12, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addFrontSystem(13, new Thruster(2, 13, 0, 3, 1));

		$this->addAftSystem(14, new Hangar(2, 12, 6, 3));
		$this->addAftSystem(15, new EWPointPlasmaGun(1, 3, 2, 180, 360));
		$this->addAftSystem(16, new EWPointPlasmaGun(1, 3, 2, 0, 180));
        $this->addAftSystem(17, new Thruster(2, 18, 0, 6, 2));    
       
        $this->addPrimarySystem(19, new Structure(3, 56));

	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			8 => "Thruster",
			11 => "Cargo Bay",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),

		1=> array(
			4 => "Thruster",
			8 => "Light Plasma Cannon",
			10 => "Point Plasma Gun",
			17 => "Structure",
			20 => "Primary",
		),

		2=> array(
			5 => "Thruster",
			7 => "Point Plasma Gun",
			10 => "Hangar",
			17 => "Structure",
			20 => "Primary",
		),

	);

        
        }
    }
?>
