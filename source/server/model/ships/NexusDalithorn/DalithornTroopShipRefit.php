<?php declare(strict_types=1);
class DalithornTroopShipRefit extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 320;
        $this->faction = "Nexus Dalithorn Commonwealth";
        $this->phpclass = "DalithornTroopShipRefit";
        $this->imagePath = "img/ships/Nexus/Dalithorn_Carrier2.png";
		$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Brethvar Troop Ship (2112)";
			$this->variantOf = "Haveroth Light Cruiser";
			$this->occurence = "uncommon";
		$this->unofficial = true;
        $this->isd = 2112;
        $this->limited = 33;

		$this->notes = "May carry assault cutters/pinnaces as common variants.";	

        $this->fighters = array("superheavy"=>2);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(new Reactor(3, 16, 0, 0));
        $this->addPrimarySystem(new CnC(3, 14, 0, 0));
        $this->addPrimarySystem(new Scanner(3, 14, 5, 5));
        $this->addPrimarySystem(new Engine(3, 16, 0, 8, 3));
        $this->addPrimarySystem(new Hangar(1, 2, 2));
		$this->addPrimarySystem(new Quarters(3, 12));
		$this->addPrimarySystem(new Catapult(1, 6));
        $this->addPrimarySystem(new Thruster(2, 10, 0, 4, 3));
        $this->addPrimarySystem(new Thruster(2, 10, 0, 4, 4));
      
        $this->addFrontSystem(new Thruster(2, 10, 0, 2, 1));
        $this->addFrontSystem(new Thruster(2, 10, 0, 2, 1));
        $this->addFrontSystem(new Catapult(2, 6));
        $this->addFrontSystem(new NexusMinigun(2, 4, 1, 240, 360));
        $this->addFrontSystem(new NexusMinigun(2, 4, 1, 0, 120));
        $this->addFrontSystem(new NexusProtector(2, 4, 1, 180, 60));
        $this->addFrontSystem(new NexusProtector(2, 4, 1, 300, 180));
                
        $this->addAftSystem(new Thruster(1, 4, 0, 2, 2));
        $this->addAftSystem(new Thruster(2, 13, 0, 4, 2));
        $this->addAftSystem(new Thruster(1, 4, 0, 2, 2));
        $this->addAftSystem(new CargoBay(2, 16));
        $this->addAftSystem(new CargoBay(2, 16));
        $this->addAftSystem(new NexusMinigun(2, 4, 1, 120, 300));
        $this->addAftSystem(new NexusMinigun(2, 4, 1, 60, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(new Structure( 3, 40));
        $this->addAftSystem(new Structure( 3, 32));
        $this->addPrimarySystem(new Structure( 4, 40));
		
        $this->hitChart = array(
            0=> array(
                    6 => "Structure",
					7 => "Catapult",
					8 => "Quarters",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "Catapult",
                    9 => "Minigun",
					11 => "Protector",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Minigun",
                    10 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
