<?php declare(strict_types=1);
class CraytanYupinarEscort extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 425;
        $this->faction = "Nexus Craytan Union";
        $this->phpclass = "CraytanYupinarEscort";
        $this->imagePath = "img/ships/Nexus/craytan_topren.png";
		$this->canvasSize = 125; //img has 200px per side
        $this->shipClass = "Yupinar Heavy Escort";
			$this->variantOf = "Topren Patrol Destroyer";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->isd = 2120;

        $this->fighters = array("assault shuttles"=>3, "normal"=>6);
		
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 6*5;
         
        $this->addPrimarySystem(0, new Reactor(5, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(4, 14, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(4, 9, 6));
        $this->addPrimarySystem(5, new Thruster(3, 13, 0, 5, 3));
        $this->addPrimarySystem(6, new Thruster(3, 13, 0, 5, 4));
      
        $this->addFrontSystem(7, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(8, new Thruster(3, 10, 0, 3, 1));
		$this->addFrontSystem(9, new NexusLightEnhPlasma(2, 5, 2, 240, 120));
		$this->addFrontSystem(10, new NexusMedEnhPlasma(3, 6, 4, 240, 360));
		$this->addFrontSystem(11, new NexusACIDS(2, 6, 2, 240, 60));
		$this->addFrontSystem(12, new NexusACIDS(2, 6, 2, 270, 90));
		$this->addFrontSystem(13, new NexusACIDS(2, 6, 2, 300, 120));
		$this->addFrontSystem(14, new NexusMedEnhPlasma(3, 6, 4, 0, 120));
                
        $this->addAftSystem(15, new Thruster(3, 13, 0, 4, 2));
        $this->addAftSystem(16, new Thruster(3, 13, 0, 4, 2));
		$this->addAftSystem(17, new NexusACIDS(2, 6, 2, 120, 360));
		$this->addAftSystem(18, new NexusLightEnhPlasma(2, 5, 2, 120, 300));
		$this->addAftSystem(19, new NexusLightEnhPlasma(2, 5, 2, 60, 240));
		$this->addAftSystem(20, new NexusACIDS(2, 6, 2, 0, 240));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 40));
        $this->addAftSystem(22, new Structure( 4, 40));
        $this->addPrimarySystem(24, new Structure( 5, 40));
		
        $this->hitChart = array(
            0=> array(
                    9 => "Structure",
                    12 => "Thruster",
                    14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    7 => "Advanced Close-In Defense System",
                    9 => "Medium Enhanced Plasma",
					11 => "Light Enhanced Plasma",
					18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Light Enhanced Plasma",
					10 => "Advanced Close-In Defense System",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
