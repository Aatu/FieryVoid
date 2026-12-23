<?php declare(strict_types=1);
class Bisaria extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 500;
	$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Bisaria";
        $this->imagePath = "img/ships/AbbaiTiraca.png";
        $this->shipClass = "Bisaria Escort Frigate";
        $this->canvasSize = 100;
	    
        $this->occurence = "uncommon";
        $this->variantOf = 'Tiraca Attack Frigate';
	$this->isd = 2235;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
	$this->agile = true;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.3;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
	$this->iniativebonus = +60;
		
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 5, 8));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 9, 2));
	$this->addPrimarySystem(4, new Hangar(3, 1, 1));
        $this->addPrimarySystem(5, new ShieldGenerator(4, 12, 3, 2));
	$this->addPrimarySystem(6, new Thruster(3, 13, 0, 5, 3));
	$this->addPrimarySystem(7, new Thruster(3, 13, 0, 5, 4));
		
        $this->addFrontSystem(8, new CommDisruptor(3, 0, 0, 300, 60));
        $this->addFrontSystem(9, new QuadArray(2, 0, 0, 180, 60));
        $this->addFrontSystem(10, new QuadArray(2, 0, 0, 300, 60));
        $this->addFrontSystem(11, new QuadArray(2, 0, 0, 300, 180));
        $this->addFrontSystem(12, new GraviticShield(0, 6, 0, 3, 240, 360));
        $this->addFrontSystem(13, new GraviticShield(0, 6, 0, 3, 0, 120));
        $this->addFrontSystem(14, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(15, new Thruster(3, 8, 0, 3, 1));
		
        $this->addAftSystem(16, new Particleimpeder(2, 0, 0, 180, 360));
        $this->addAftSystem(17, new Particleimpeder(2, 0, 0, 0, 180));
        $this->addAftSystem(18, new GraviticShield(0, 6, 0, 2, 180, 240));
        $this->addAftSystem(19, new GraviticShield(0, 6, 0, 2, 120, 180));
        $this->addAftSystem(20, new Thruster(3, 8, 0, 5, 2));
        $this->addAftSystem(21, new Thruster(3, 8, 0, 5, 2));
       
        $this->addPrimarySystem(23, new Structure(4, 54));
        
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
					7 => "Comm Disruptor",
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
