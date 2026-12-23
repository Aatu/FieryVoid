<?php declare(strict_types=1);
class MakarValkar extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 400;
        $this->faction = "Nexus Makar Federation (early)";
        $this->phpclass = "MakarValkar";
        $this->imagePath = "img/ships/Nexus/makar_valkar2.png";
		$this->canvasSize = 120; //img has 200px per side
        $this->shipClass = "Valkar Carrier";
			$this->variantOf = "Maleen Heavy Frigate";
			$this->occurence = "uncommon";
		$this->unofficial = true;
        $this->isd = 1928;

		$this->critRollMod += 1;
	    $this->notes = '<br>Unreliable Ship:';
 	    $this->notes .= '<br> - Sensor Fluctuations';
 	    $this->notes .= '<br> - Sluggish';
// 	    $this->notes .= '<br> - Vulnerable to Criticals';
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';
		$this->enhancementOptionsDisabled[] = 'IMPR_SENS';

        $this->forwardDefense = 15;
        $this->sideDefense = 15;

        $this->fighters = array("assault shuttles"=>12);
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 6*5;
         
        $this->addPrimarySystem(0, new Reactor(4, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
		$sensors = new Scanner(3, 16, 4, 6);
			$sensors->markSensorFlux();
			$this->addPrimarySystem(2, $sensors);
        $this->addPrimarySystem(3, new Hangar(0, 2, 2));
		$this->addPrimarySystem(4, new NexusDefenseGun(1, 4, 1, 0, 360));
		$this->addPrimarySystem(5, new NexusDefenseGun(1, 4, 1, 0, 360));
        $this->addPrimarySystem(6, new Thruster(2, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(2, 13, 0, 4, 4));
      
        $this->addFrontSystem(8, new Thruster(3, 12, 0, 2, 1));
        $this->addFrontSystem(9, new Thruster(3, 12, 0, 2, 1));
		$this->addFrontSystem(10, new EWRocketLauncher(3, 4, 1, 240, 60));
		$this->addFrontSystem(11, new Hangar(1, 6, 6));
		$this->addFrontSystem(12, new EWHeavyRocketLauncher(3, 6, 2, 300, 60));
		$this->addFrontSystem(13, new Hangar(1, 6, 6));
		$this->addFrontSystem(14, new EWRocketLauncher(3, 4, 1, 300, 120));
        $this->addFrontSystem(15, new ConnectionStrut(3));
                
        $this->addAftSystem(16, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(18, new Engine(4, 16, 0, 6, 4));
		$this->addAftSystem(19, new NexusDefenseGun(1, 4, 1, 180, 360));
		$this->addAftSystem(20, new PlasmaTorch(1, 4, 2, 180, 360));
		$this->addAftSystem(21, new PlasmaTorch(1, 4, 2, 0, 180));
		$this->addAftSystem(22, new NexusDefenseGun(1, 4, 1, 0, 180));
        $this->addAftSystem(23, new ConnectionStrut(3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 3, 75));
        $this->addAftSystem(25, new Structure( 3, 68));
        $this->addPrimarySystem(27, new Structure( 3, 72));
		
        $this->hitChart = array(
            0=> array(
                    8 => "Structure",
					10 => "Defense Gun",
                    12 => "Thruster",
                    15 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Hangar",
                    8 => "Heavy Rocket Launcher",
                    10 => "Rocket Launcher",
					16 => "Structure",
					18 => "Connection Strut",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
                    6 => "Defense Gun",
					8 => "Plasma Torch",
					10 => "Engine",
                    16 => "Structure",
					18 => "Connection Strut",
                    20 => "Primary",
            ),
        );
    }
}
?>
