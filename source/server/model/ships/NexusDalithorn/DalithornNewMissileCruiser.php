<?php declare(strict_types=1);
class DalithornNewMissileCruiser extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 440;
        $this->faction = "Nexus Dalithorn Commonwealth";
        $this->phpclass = "DalithornNewMissileCruiser";
        $this->imagePath = "img/ships/Nexus/Dalithorn_MissileCruiser2.png";
		$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Caluvion New Missile Cruiser";
			$this->variantOf = "Haveroth Light Cruiser";
			$this->occurence = "rare";
		$this->unofficial = true;
        $this->isd = 2115;

        $this->fighters = array("superheavy"=>1);
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
        
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 5, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(1, 2, 2));
		$this->addPrimarySystem(5, new Magazine(3, 12));
		$this->addPrimarySystem(6, new Catapult(1, 6));
        $this->addPrimarySystem(7, new Thruster(3, 10, 0, 4, 3));
        $this->addPrimarySystem(8, new Thruster(3, 10, 0, 4, 4));
      
        $this->addFrontSystem(9, new Thruster(3, 10, 0, 2, 1));
        $this->addFrontSystem(10, new Thruster(3, 10, 0, 2, 1));
        $this->addFrontSystem(11, new NexusLaserMissile(2, 6, 1, 300, 60));
        $this->addFrontSystem(12, new NexusAutocannon(2, 4, 1, 240, 360));
        $this->addFrontSystem(13, new NexusAutocannon(2, 4, 1, 0, 120));
        $this->addFrontSystem(14, new NexusProtector(2, 4, 1, 180, 60));
        $this->addFrontSystem(15, new NexusProtector(2, 4, 1, 300, 180));
                
        $this->addAftSystem(16, new Thruster(2, 4, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(3, 13, 0, 4, 2));
        $this->addAftSystem(18, new Thruster(2, 4, 0, 2, 2));
        $this->addAftSystem(19, new NexusLaserMissile(2, 6, 1, 300, 60));
        $this->addAftSystem(20, new NexusLaserMissile(2, 6, 1, 300, 60));
        $this->addAftSystem(21, new NexusMinigun(2, 4, 1, 120, 360));
        $this->addAftSystem(22, new NexusMinigun(2, 4, 1, 0, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure( 4, 40));
        $this->addAftSystem(24, new Structure( 4, 32));
        $this->addPrimarySystem(26, new Structure( 4, 40));
		
        $this->hitChart = array(
            0=> array(
                    6 => "Structure",
					7 => "Catapult",
					8 => "Magazine",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "Laser Missile",
                    9 => "Autocannon",
					11 => "Protector",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					8 => "Minigun",
                    10 => "Laser Missile",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
