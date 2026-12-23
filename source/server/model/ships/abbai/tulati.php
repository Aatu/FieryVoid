<?php declare(strict_types=1);
class Tulati extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 300;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Tulati";
        $this->imagePath = "img/ships/AbbaiTulati.png";
        $this->shipClass = "Tulati Frigate";
        $this->canvasSize = 100;
	    
	$this->isd = 2228;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
	$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
	$this->iniativebonus = +60;
		
        $this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 4, 7));
        $this->addPrimarySystem(3, new Engine(4, 11, 0, 6, 2));
	$this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(4, 8, 2, 1));
	$this->addPrimarySystem(6, new Thruster(3, 11, 0, 4, 3));
	$this->addPrimarySystem(7, new Thruster(3, 11, 0, 4, 4));
		
        $this->addFrontSystem(8, new QuadArray(2, 0, 0, 180, 60));
        $this->addFrontSystem(9, new QuadArray(2, 0, 0, 300, 180));
        $this->addFrontSystem(10, new GraviticShield(0, 6, 0, 2, 270, 90));
        $this->addFrontSystem(11, new Thruster(3, 13, 0, 4, 1));
		
        $this->addAftSystem(12, new Particleimpeder(2, 0, 0, 180, 360));
        $this->addAftSystem(13, new Particleimpeder(2, 0, 0, 0, 180));
        $this->addAftSystem(14, new GraviticShield(0, 6, 0, 2, 90, 270));
        $this->addAftSystem(15, new Thruster(3, 14, 0, 6, 2));
       
        $this->addPrimarySystem(17, new Structure(4, 48));
        
        $this->hitChart = array(
        		0=> array(
					7 => "Thruster",
					9 => "Shield Generator",
					12 => "Scanner",
					15 => "Engine",
					16 => "Hangar",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Gravitic Shield",	
					10 => "Quad Array",
					16 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					8 => "Gravitic Shield",	
					10 => "Particle Impeder",
					16 => "Structure",
					20 => "Primary",
        		),
        );
    }
}
?>
