<?php declare(strict_types=1);
class AntophEarly extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Brakiri Syndicracy";
        $this->phpclass = "AntophEarly";
        $this->imagePath = "img/ships/antoph.png";
        $this->shipClass = "Antoph Light Cruiser (Early)";
			$this->occurence = "common";
			$this->variantOf = 'Antoph Light Cruiser (Upgraded)';
                
		$this->notes = 'Ak-Habil Conglomerate';//Corporation producing the design
		$this->notes .= '<br>Does not have a gravitic drive';
		$this->isd = 2175;
		
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.50;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6 *5;

        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 6, 7));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(4, 2, 1));
        $this->addPrimarySystem(5, new Thruster(3, 13, 0, 4, 3));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 4));
        $this->addPrimarySystem(7, new GraviticCannon(4, 6, 5, 240, 0));
        $this->addPrimarySystem(8, new GraviticCannon(4, 6, 5, 0, 120));
        
        $this->addFrontSystem(9, new Thruster(4, 8, 0, 2, 1));
        $this->addFrontSystem(10, new Thruster(4, 8, 0, 2, 1));
        $this->addFrontSystem(11, new GraviticBolt(3, 5, 2, 240, 60));
        $this->addFrontSystem(12, new GraviticBolt(3, 5, 2, 300, 120));
        
        $this->addAftSystem(13, new GraviticBolt(3, 5, 2, 120, 240));
        $this->addAftSystem(14, new Thruster(4, 12, 0, 5, 2));
        $this->addAftSystem(15, new Thruster(4, 12, 0, 5, 2));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(16, new Structure( 4, 48));
        $this->addAftSystem(17, new Structure( 4, 48));
        $this->addPrimarySystem(19, new Structure( 4, 33 ));
		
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
