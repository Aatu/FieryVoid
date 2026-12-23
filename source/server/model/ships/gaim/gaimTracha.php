<?php declare(strict_types=1);
class gaimTracha extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 425;
		$this->faction = "Gaim Intelligence";
		$this->phpclass = "gaimTracha";
		$this->imagePath = "img/ships/GaimTracha.png";
		$this->shipClass = "Tracha Troop Transport";
		$this->shipSizeClass = 3;

		$this->notes = 'Atmospheric Capable';

		$this->fighters = array("assault shuttles"=>6);
	    
        $this->isd = 2255;

		$this->forwardDefense = 15;
		$this->sideDefense = 13;

		$this->turncost = 0.66;
		$this->turndelaycost = 1;
		$this->accelcost = 3;
		$this->rollcost = 2;
		$this->pivotcost = 2;

		$this->iniativebonus = 0;

		$this->addPrimarySystem(0, new Reactor(4, 15, 0, 2));
		$this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 16, 5, 6));
		$this->addPrimarySystem(3, new Engine(4, 16, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(4, 8, 3));

		$this->addFrontSystem(5, new ScatterGun(3, 8, 3, 240, 120));

		$this->addAftSystem(6, new ScatterGun(3, 8, 3, 60, 300));

		$this->addFrontSystem(7, new Thruster(4, 10, 0, 3, 1));
		$this->addLeftSystem(8, new Thruster(4, 13, 0, 5, 3));
		$this->addAftSystem(9, new Thruster(4, 10, 0, 5, 2));
		$this->addLeftSystem(10, new PacketTorpedo(3, 6, 5, 240, 360));

		$this->addFrontSystem(11, new Thruster(4, 10, 0, 3, 1));
		$this->addRightSystem(12, new Thruster(4, 13, 0, 5, 4));
		$this->addAftSystem(13, new Thruster(4, 10, 0, 5, 2));
		$this->addRightSystem(14, new PacketTorpedo(3, 6, 5, 0, 120));
        
        $this->addFrontSystem(15, new Structure( 4, 32));
        $this->addAftSystem(16, new Structure( 4, 32));
        $this->addLeftSystem(17, new Structure( 4, 40));
        $this->addRightSystem(18, new Structure( 4, 40));
        $this->addPrimarySystem(20, new Structure( 4, 64));
		
		
		$this->hitChart = array(
                0=> array(
                        12 => "Structure",
                        14 => "Scanner",
                        16 => "Engine",
                        17 => "Hangar",
                        19 => "Reactor",
                        20 => "C&C",
                ),
                1=> array(
                        3 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                2=> array(
                        3 => "Scattergun",
                        18 => "Structure",
                        20 => "Primary",
                ),
                3=> array(
                        3 => "1:Thruster",                        
                        7 => "Thruster",
                        10 => "2:Thruster",                
						12 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
                4=> array(
                        3 => "1:Thruster",                        
                        7 => "Thruster",
                        10 => "2:Thruster",                
						12 => "Packet Torpedo",
                        18 => "Structure",
                        20 => "Primary",
                ),
        );

    }
}
?>
