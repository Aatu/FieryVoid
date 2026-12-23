<?php declare(strict_types=1);
class Antoph extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 470;
        $this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Antoph";
        $this->imagePath = "img/ships/antoph.png";
        $this->shipClass = "Antoph Light Cruiser";
			$this->occurence = "common";
			$this->variantOf = 'Antoph Light Cruiser (Upgraded)';
                
		$this->notes = 'Ak-Habil Conglomerate';//Corporation producing the design
		$this->isd = 2220;
		
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6 *5;

        $this->gravitic = true;

        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 6, 7));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 12, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new GraviticThruster(3, 13, 0, 5, 3));
        $this->addPrimarySystem(6, new GraviticThruster(3, 13, 0, 5, 4));
        $this->addPrimarySystem(7, new GraviticCannon(4, 6, 5, 240, 0));
        $this->addPrimarySystem(8, new GraviticCannon(4, 6, 5, 0, 120));
        
        $this->addFrontSystem(9, new GraviticThruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(10, new GraviticThruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(11, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(12, new GravitonBeam(5, 8, 8, 300, 60));
        $this->addFrontSystem(13, new GraviticBolt(3, 5, 2, 300, 120));
        
        $this->addAftSystem(14, new GraviticBolt(3, 5, 2, 120, 240));
        $this->addAftSystem(15, new GraviticThruster(4, 12, 0, 6, 2));
        $this->addAftSystem(16, new GraviticThruster(4, 12, 0, 6, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(17, new Structure( 5, 48));
        $this->addAftSystem(18, new Structure( 5, 48));
        $this->addPrimarySystem(20, new Structure( 5, 33 ));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					10 => "Gravitic Cannon",					
					12 => "Thruster",
					14 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "Gravitic Bolt",
					9 => "Graviton Beam",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					8 => "Gravitic Bolt",
					18 => "Structure",
					20 => "Primary",
			),
		);
		

    }
}
?>
