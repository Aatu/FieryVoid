<?php declare(strict_types=1);
class JashakarN extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 425;
	$this->faction = "Dilgar Imperium";
        $this->phpclass = "JashakarN";
        $this->imagePath = "img/ships/jashakar.png";
        $this->shipClass = "Jashakar-N Minesweeper";
        $this->canvasSize = 100;
        $this->isd = 2228;
                
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
	$this->iniativebonus = 65;

        $this->occurence = "uncommon";
        $this->variantOf = "Jashakar Frigate";
        $this->minesweeperbonus = 4;
        $this->fighters = array("shuttles"=> 2);
        
        $this->addPrimarySystem(0, new LightBolter(1, 6, 2, 240, 360));
        $this->addPrimarySystem(1, new LightBOlter(1, 6, 2, 0, 120));
        $this->addPrimarySystem(2, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(3, new CnC(4, 11, 0, 0));
        $this->addPrimarySystem(4, new Scanner(4, 16, 5, 6));
        $this->addPrimarySystem(5, new Engine(4, 9, 0, 4, 2));
	$this->addPrimarySystem(6, new Hangar(2, 2, 1));
	$this->addPrimarySystem(7, new Thruster(2, 8, 0, 3, 3));
	$this->addPrimarySystem(8, new Thruster(2, 8, 0, 3, 4));
		
        $this->addFrontSystem(9, new MediumBolter(3, 8, 4, 240, 360));
        $this->addFrontSystem(10, new MediumBolter(3, 8, 4, 300, 60));
        $this->addFrontSystem(11, new MediumBolter(3, 8, 4, 300, 60));
        $this->addFrontSystem(12, new MediumBolter(3, 8, 4, 0, 120));
        $this->addFrontSystem(13, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(14, new Thruster(2, 6, 0, 2, 1));
        
        $this->addAftSystem(15, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(16, new Engine(2, 5, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(18, new LightBolter(1, 6, 2, 240, 360));
        $this->addAftSystem(19, new PlasmaTorch(1, 4, 2, 120, 300));
        $this->addAftSystem(20, new PlasmaTorch(1, 4, 2, 60, 240));
        $this->addAftSystem(21, new LightBolter(1, 6, 2, 0, 120));
		
        $this->addPrimarySystem(23, new Structure( 4, 48));
	
	$this->hitChart = array(
		0=> array(
			8 => "Thruster",
			10 => "Light Bolter",
			13 => "Scanner",
			15 => "Engine",
			16 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			8 => "Medium Bolter",
			17 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Light Bolter",
			10 => "Plasma Torch",
			11 => "Engine",
			17 => "Structure",
			20 => "Primary",
		),
	);
    }
}
?>
