<?php declare(strict_types=1);
class JannakaQship extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 230;
	$this->faction = "Civilians";
        $this->phpclass = "JannakaQship";
        $this->imagePath = "img/ships/jonkur.png";
        $this->shipClass = "Dilgar Jannaka Q-ship";
        $this->canvasSize = 100;
        $this->isd = 2212;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>2);         
        
        $this->forwardDefense = 11;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = 20;

        $this->addPrimarySystem(0, new LightLaser(2, 4, 3, 0, 360));
        $this->addPrimarySystem(1, new Reactor(3, 12, 0, 0));
        $this->addPrimarySystem(2, new CnC(3, 5, 0, 0));
        $this->addPrimarySystem(3, new Scanner(3, 9, 1, 4));
        $this->addPrimarySystem(4, new Engine(3, 8, 0, 4, 3));
        $this->addPrimarySystem(5, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(6, new Thruster(2, 8, 0, 3, 4));

        $this->addFrontSystem(7, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(9, new Hangar(2, 2, 1));
        $this->addFrontSystem(10, new MediumPlasma(2, 5, 3, 240, 360));
        $this->addFrontSystem(11, new MediumPlasma(2, 5, 3, 0, 120));

        $this->addAftSystem(12, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(13, new Engine(2, 6, 0, 2, 3));
        $this->addAftSystem(14, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(15, new MediumPlasma(2, 5, 3, 180, 300));
        $this->addAftSystem(16, new MediumPlasma(2, 5, 3, 60, 180));

        $this->addPrimarySystem(18, new Structure( 4, 42));
	
	$this->hitChart = array(
		0=> array(
			9 => "Thruster",
			12 => "Light Laser",
			14 => "Scanner",
			16 => "Engine",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			5 => "Hangar",
			9 => "Medium Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),
		2=> array(
			5 => "Thruster",
			7 => "Engine",
			10 => "Medium Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),
	 );
	    
    
    }
}
?>
