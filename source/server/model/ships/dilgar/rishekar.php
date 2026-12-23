<?php declare(strict_types=1);
class Rishekar extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 275;
	$this->faction = "Dilgar Imperium";
        $this->phpclass = "Rishekar";
        $this->imagePath = "img/ships/rishekar.png";
        $this->shipClass = "Rishekar Early Frigate";
        $this->canvasSize = 100;
                $this->isd = 2210;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 13;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.66;
        $this->accelcost = 1;
        $this->rollcost = 1;
        $this->pivotcost = 1;
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new LightLaser(1, 4, 3, 240, 360));
        $this->addPrimarySystem(1, new LightLaser(1, 4, 3, 0, 120));
        $this->addPrimarySystem(2, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(3, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(4, new Scanner(4, 10, 3, 5));
        $this->addPrimarySystem(5, new Engine(4, 9, 0, 4, 2));
        $this->addPrimarySystem(6, new Hangar(2, 1, 1));
        $this->addPrimarySystem(7, new Thruster(2, 8, 0, 3, 3));
        $this->addPrimarySystem(8, new Thruster(2, 8, 0, 3, 4));

        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 240, 360));
        $this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 300, 60));
        $this->addFrontSystem(11, new MediumPlasma(3, 5, 3, 0, 120));
        $this->addFrontSystem(12, new Thruster(2, 6, 0, 2, 1));
        $this->addFrontSystem(13, new Thruster(2, 6, 0, 2, 1));

        $this->addAftSystem(14, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(15, new Engine(2, 4, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(2, 8, 0, 3, 2));
        $this->addAftSystem(17, new LightPlasma(1, 4, 2, 180, 300));
        $this->addAftSystem(18, new LightPlasma(1, 4, 2, 60, 180));

        $this->addPrimarySystem(20, new Structure( 4, 40));
	
	$this->hitChart = array(
		0=> array(
			8 => "Thruster",
			10 => "Light Laser",
			13 => "Scanner",
			15 => "Engine",
			16 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			4 => "Thruster",
			8 => "Medium Plasma Cannon",
			17 => "Structure",
			20 => "Primary",
		),
		2=> array(
			7 => "Thruster",
			9 => "Light Plasma Cannon",
			10 => "Engine",
			17 => "Structure",
			20 => "Primary",
		),
	 );
	    
    
    }
}
?>
