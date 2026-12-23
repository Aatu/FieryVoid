<?php declare(strict_types=1);
class CraytanHepron2085 extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 380;
        $this->faction = "Nexus Craytan Union (early)";
        $this->phpclass = "CraytanHepron2085";
        $this->imagePath = "img/ships/Nexus/craytan_hepron.png";
		$this->canvasSize = 140; //img has 200px per side
        $this->shipClass = "Hepron Cruiser (2085)";
			$this->variantOf = "Hepron Early Cruiser";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->isd = 2085;

        $this->fighters = array("assault shuttles"=>4);
		
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
         
        $this->addPrimarySystem(0, new Reactor(3, 19, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(3, 14, 0, 8, 4));
        $this->addPrimarySystem(4, new Hangar(2, 4, 4));
		$this->addPrimarySystem(5, new Magazine(3, 9));
        $this->addPrimarySystem(6, new Thruster(2, 13, 0, 5, 3));
        $this->addPrimarySystem(7, new Thruster(2, 13, 0, 5, 4));
      
        $this->addFrontSystem(8, new Thruster(2, 15, 0, 6, 1));
		$this->addFrontSystem(9, new NexusCIDS(2, 6, 2, 180, 60));
		$this->addFrontSystem(10, new MediumPlasma(2, 5, 3, 240, 60));
		$this->addFrontSystem(11, new HeavyPlasma(2, 8, 5, 300, 360));
		$this->addFrontSystem(12, new HeavyPlasma(2, 8, 5, 0, 60));
		$this->addFrontSystem(13, new MediumPlasma(2, 5, 3, 300, 120));
		$this->addFrontSystem(14, new NexusCIDS(2, 6, 2, 300, 180));
                
        $this->addAftSystem(15, new Thruster(2, 13, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(2, 13, 0, 4, 2));
		$this->addAftSystem(17, new NexusCIDS(2, 4, 2, 120, 360));
		$this->addAftSystem(18, new NexusLightSentryGun(2, 5, 1, 90, 270));
		$this->addAftSystem(19, new NexusMedSentryGun(2, 6, 2, 120, 240));
		$this->addAftSystem(20, new NexusLightSentryGun(2, 5, 1, 90, 270));
		$this->addAftSystem(21, new NexusCIDS(2, 4, 2, 0, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 33));
        $this->addAftSystem(23, new Structure( 3, 33));
        $this->addPrimarySystem(25, new Structure( 4, 36));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "Magazine",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    6 => "Heavy Plasma Cannon",
                    8 => "Medium Plasma Cannon",
					10 => "Close-In Defense System",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Close-In Defense System",
					10 => "Light Sentry Gun",
					12 => "Medium Sentry Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
