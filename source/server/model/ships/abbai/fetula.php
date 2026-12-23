<?php declare(strict_types=1);
class Fetula extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 470;
		$this->faction = "Abbai Matriarchate";
        $this->phpclass = "Fetula";
        $this->imagePath = "img/ships/AbbaiShyarie.png";
        $this->shipClass = "Fetula Warrant Cutter";
        $this->canvasSize = 100;
        $this->fighters = array("assault shuttles" => 3);
	
        $this->occurence = "rare";
        $this->variantOf = 'Shyarie Jammer Frigate'; 
		$this->isd = 2180;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 1;
		$this->iniativebonus = +60;
		
        $this->addPrimarySystem(0, new Reactor(4, 12, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 9, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 6, 8));
        $this->addPrimarySystem(3, new Engine(4, 12, 0, 9, 2));
		$this->addPrimarySystem(4, new Hangar(2, 6, 2));
        $this->addPrimarySystem(5, new ShieldGenerator(4, 10, 3, 3));
		$this->addPrimarySystem(6, new Thruster(3, 13, 0, 5, 3));
		$this->addPrimarySystem(7, new Thruster(3, 13, 0, 5, 4));
		
        $this->addFrontSystem(8, new CommDisruptor(3, 0, 0, 240, 60));
        $this->addFrontSystem(9, new QuadArray(3, 0, 0, 270, 90));
        $this->addFrontSystem(10, new CommDisruptor(3, 0, 0, 300, 120));
        $this->addFrontSystem(11, new GraviticShield(0, 6, 0, 2, 240, 360));
        $this->addFrontSystem(12, new GraviticShield(0, 6, 0, 2, 0, 120));
        $this->addFrontSystem(13, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(14, new Thruster(3, 8, 0, 3, 1));

        $this->addAftSystem(15, new QuadArray(3, 0, 0, 180, 360));	
        $this->addAftSystem(16, new QuadArray(3, 0, 0, 0, 180));	
        $this->addAftSystem(17, new Particleimpeder(2, 0, 0, 180, 360));
        $this->addAftSystem(18, new Particleimpeder(2, 0, 0, 0, 180));
        $this->addAftSystem(19, new GraviticShield(0, 6, 0, 2, 180, 240));
        $this->addAftSystem(20, new GraviticShield(0, 6, 0, 2, 120, 180));
        $this->addAftSystem(21, new Thruster(3, 8, 0, 5, 2));
        $this->addAftSystem(22, new Thruster(3, 8, 0, 5, 2));
       
        $this->addPrimarySystem(24, new Structure(4, 54));
        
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
					8 => "Comm Disruptor",
					10 => "Quad Array",
					16 => "Structure",
					20 => "Primary",
			),
			2=> array(
					3 => "Thruster",
					5 => "Gravitic Shield",
					7 => "Quad Array",
					9 => "Particle Impeder",
					16 => "Structure",
					20 => "Primary",
        		),
        );
    }
}
?>
