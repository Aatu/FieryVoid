<?php declare(strict_types=1);
class QomYominOoruRail extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 440;
        $this->faction = "Nexus Makar Federation (early)";
        $this->phpclass = "QomYominOoruRail";
        $this->imagePath = "img/ships/Nexus/makar_mayol.png";
		$this->canvasSize = 105; //img has 200px per side
        $this->shipClass = "Ooru Drone Destroyer";
			$this->variantOf = "Ma Yol Heavy Destroyer";
			$this->occurence = "common";
		$this->unofficial = true;
        $this->isd = 2053;

        $this->fighters = array("normal"=>6, "light"=>6);

	    $this->notes = '<br>Unreliable Ship:';
 	    $this->notes .= '<br> - Sluggish';
		$this->notes .= '<br>Ramming damage is +33% greater due to large quantities of on board water.';
//		$this->notes .= '<br>Design using the original plasma charge.';
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';

        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 23;

		//Need this to boost the Qom Yomin ramming factor to account for all of the water on board
		//Qom Yomin manned units typically have a +33% to ram
	    $hitBonus = 0; //there is no bonus to hit
	    $rammingAttack = new RammingAttack(0, 0, 360, 175, $hitBonus, true, 0); //actual damage - NOT calculated, but designed (130)
		$this->addPrimarySystem(0, $rammingAttack);
         
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 4));
        $this->addPrimarySystem(2, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(3, new Scanner(4, 16, 3, 6));
		$this->addFrontSystem(4, new HKControlNode(3, 12, 2, 2));
        $this->addPrimarySystem(5, new Engine(4, 18, 0, 6, 3));
        $this->addAftSystem(6, new Thruster(3, 13, 0, 6, 1));
        $this->addAftSystem(7, new Thruster(3, 15, 0, 8, 2));
		$this->addPrimarySystem(8, new Hangar(2, 8, 6));
		
        $this->addLeftSystem(9, new Thruster(3, 15, 0, 6, 3));
		$this->addLeftSystem(10, new EWHeavyRocketLauncher(3, 6, 2, 300, 60));
		$this->addLeftSystem(11, new NexusLightChargeCannon(3, 4, 1, 180, 360));
		$this->addLeftSystem(12, new NexusLightChargeCannon(3, 4, 1, 180, 360));
		$this->addLeftSystem(13, new NexusLightChargeCannon(3, 4, 1, 180, 360));
		$this->addLeftSystem(14, new NexusWaterCaster(1, 4, 1, 180, 360));
		$this->addLeftSystem(15, new FighterRail(4, 3, 3, 0, 'normal'));
		
        $this->addRightSystem(16, new Thruster(3, 15, 0, 6, 4));
		$this->addRightSystem(17, new EWHeavyRocketLauncher(3, 6, 2, 300, 60));
		$this->addRightSystem(18, new NexusLightChargeCannon(3, 4, 1, 0, 180));
		$this->addRightSystem(19, new NexusLightChargeCannon(3, 4, 1, 0, 180));
		$this->addRightSystem(20, new NexusLightChargeCannon(3, 4, 1, 0, 180));
		$this->addRightSystem(21, new NexusWaterCaster(1, 4, 1, 0, 180));
 		$this->addRightSystem(22, new FighterRail(4, 3, 3, 0, 'normal'));
       
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addLeftSystem(23, new Structure( 4, 48));
        $this->addRightSystem(24, new Structure( 4, 48));
        $this->addPrimarySystem(25, new Structure( 4, 40));
		
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
					8 => "Hangar",
					10 => "1:HK Control Node",
                    13 => "2:Thruster",
                    15 => "Scanner",
					17 => "Engine",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            3=> array(
                    4 => "Thruster",
                    6 => "Heavy Rocket Launcher",
                    9 => "Light Charge Cannon",
					11 => "Water Caster",
					18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    4 => "Thruster",
                    6 => "Heavy Rocket Launcher",
                    9 => "Light Charge Cannon",
					11 => "Water Caster",
					18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>
