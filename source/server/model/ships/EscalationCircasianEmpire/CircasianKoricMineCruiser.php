<?php declare(strict_types=1);
class CircasianKoricMineCruiser extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 450;
	$this->faction = "Escalation Wars Circasian Empire";
        $this->phpclass = "CircasianKoricMineCruiser";
        $this->imagePath = "img/ships/EscalationWars/CircasianKolanis.png";
        $this->shipClass = "Koric Mine Carrier";
			$this->variantOf = "Kolanis Cruiser";
			$this->occurence = "common";
			$this->limited = 33;			
			$this->unofficial = true;
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side


	$this->isd = 1992;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(4, 19, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 9, 3));
		$this->addPrimarySystem(4, new Hangar(4, 4, 1));
   
        $this->addFrontSystem(5, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(7, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(9, new EWPlasmaMine(2, 7, 3, 300, 60));
        $this->addFrontSystem(10, new EWPlasmaMine(2, 7, 3, 300, 60));

        $this->addAftSystem(11, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(12, new Thruster(2, 12, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(2, 12, 0, 3, 2));

		$this->addLeftSystem(14, new EWPlasmaMine(2, 7, 3, 240, 360));
		$this->addLeftSystem(15, new EWPlasmaMine(2, 7, 3, 300, 60));
        $this->addLeftSystem(16, new Thruster(2, 15, 0, 4, 3));
		$this->addLeftSystem(17, new CargoBay(1, 30));

		$this->addRightSystem(18, new EWPlasmaMine(2, 7, 3, 300, 60));
		$this->addRightSystem(19, new EWPlasmaMine(2, 7, 3, 0, 120));
        $this->addRightSystem(20, new Thruster(2, 15, 0, 4, 4));
		$this->addRightSystem(21, new CargoBay(1, 30));

        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(3, 36));
        $this->addAftSystem(23, new Structure(3, 38));
        $this->addLeftSystem(24, new Structure(3, 42));
        $this->addRightSystem(25, new Structure(3, 42));
        $this->addPrimarySystem(27, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					13 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Medium Plasma Cannon",
					9 => "Plasma Mine",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					8 => "Thruster",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Plasma Mine",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Plasma Mine",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>
